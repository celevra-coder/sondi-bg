import { greekRemoteJson } from "@/lib/sondi-gr-remote-client";

import {
  spawn,
  type ChildProcessWithoutNullStreams,
} from "node:child_process";

import { createInterface } from "node:readline";

import {
  assertSondiCountryMatch,
} from "./sondi-country-context";

export interface GreekProviderQuery {
  country: "GR";
  longitude: number;
  latitude: number;
  radius_m?: number;
  limit?: number;
  categories?: string[];
  domains?: string[];
}

export interface GreekProviderResult {
  status: "OK" | "OUTSIDE_MAPPED_GR";
  country: "GR" | null;
  reference_count: number;
  references: Record<string, unknown>[];
  direct_context: Record<string, unknown> | null;
  analysis_performed: false;
  [key: string]: unknown;
}

interface Pending {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

export class SondiGreekProvider {

  private child!: ChildProcessWithoutNullStreams;
  private remote = false;
  private pending = new Map<number, Pending>();
  private sequence = 0;
  private closed = false;
  private ready: Promise<void>;
  private closePromise?: Promise<void>;

  constructor(
    pythonExecutable?: string,
    workerPath?: string,
    private timeoutMs = 120000
  ) {

    if (!pythonExecutable && !workerPath) {
      this.remote = true;
      this.ready = Promise.resolve();
      return;
    }

    if (!pythonExecutable || !workerPath) {
      throw new Error("GR_PROVIDER_CONFIGURATION_INVALID");
    }

    this.child = spawn(
      pythonExecutable,
      ["-u", workerPath],
      {
        shell: false,
        windowsHide: true,
        env: {
          ...process.env,
          PYTHONIOENCODING: "utf-8",
        },
        stdio: ["pipe", "pipe", "pipe"],
      }
    );

    this.child.stderr.on("data", chunk => {
      process.stderr.write(chunk);
    });

    const lines = createInterface({
      input: this.child.stdout,
      crlfDelay: Infinity,
    });

    this.ready = new Promise<void>(
      (resolve, reject) => {

        const timer = setTimeout(() => {
          reject(new Error("GR_PROVIDER_START_TIMEOUT"));
          this.child.kill();
        }, this.timeoutMs);

        const fail = (error: Error) => {
          clearTimeout(timer);
          reject(error);
          this.failPending(error);
          this.closed = true;
        };

        this.child.on("error", fail);

        this.child.on("exit", () => {
          fail(new Error("GR_PROVIDER_EXITED"));
        });

        this.child.stdin.on("error", fail);

        lines.on("line", line => {

          try {

            const message = JSON.parse(line);

            if (message.status === "READY") {

              assertSondiCountryMatch(
                "GR", message.country
              );

              if (message.protocol !== 1) {
                throw new Error(
                  "GR_PROTOCOL_MISMATCH"
                );
              }

              clearTimeout(timer);
              resolve();
              return;
            }

            const item = this.pending.get(
              message.id
            );

            if (!item) return;

            clearTimeout(item.timer);
            this.pending.delete(message.id);

            if (message.status === "ERROR") {

              item.reject(
                new Error(String(message.error))
              );

            } else {

              item.resolve(message.result);
            }

          } catch (error) {

            fail(
              error instanceof Error
                ? error
                : new Error(String(error))
            );

            this.child.kill();
          }
        });
      }
    );

    // Avoid unhandled rejection before first query.
    void this.ready.catch(() => {});
  }

  private failPending(error: Error): void {

    for (const item of this.pending.values()) {
      clearTimeout(item.timer);
      item.reject(error);
    }

    this.pending.clear();
  }

  private async send(
    method: string,
    params?: GreekProviderQuery
  ): Promise<unknown> {

    await this.ready;

    if (this.closed) {
      throw new Error("GR_PROVIDER_CLOSED");
    }

    const id = ++this.sequence;

    return new Promise((resolve, reject) => {

      const timer = setTimeout(() => {

        this.pending.delete(id);

        reject(
          new Error("GR_PROVIDER_QUERY_TIMEOUT")
        );

        this.child.kill();

      }, this.timeoutMs);

      this.pending.set(id, {
        resolve,
        reject,
        timer,
      });

      this.child.stdin.write(
        JSON.stringify({
          id,
          method,
          params,
        }) + "\n"
      );
    });
  }

  async query(
    params: GreekProviderQuery
  ): Promise<GreekProviderResult> {

    assertSondiCountryMatch(
      "GR", params.country
    );

    if (
      !Number.isFinite(params.longitude) ||
      !Number.isFinite(params.latitude)
    ) {
      throw new Error("INVALID_COORDINATES");
    }

    if (this.closed) {
      throw new Error("GR_PROVIDER_CLOSED");
    }

    if (this.remote && (params.categories || params.domains)) {
      throw new Error("GR_REMOTE_FILTERS_UNSUPPORTED");
    }

    const result = (
      this.remote
        ? await greekRemoteJson("context", {
            country: params.country,
            longitude: params.longitude,
            latitude: params.latitude,
            radius_m: params.radius_m,
            limit: params.limit
          })
        : await this.send("query", params)
    ) as GreekProviderResult;

    if (result.status === "OK") {

      assertSondiCountryMatch(
        "GR", result.country
      );

      for (const reference of result.references) {

        assertSondiCountryMatch(
          "GR", reference.country
        );
      }

    } else if (
      result.status !== "OUTSIDE_MAPPED_GR" ||
      result.country !== null ||
      result.references.length !== 0 ||
      result.direct_context !== null
    ) {

      throw new Error("INVALID_GR_RESPONSE");
    }

    return result;
  }

  close(): Promise<void> {
    if (this.remote) {
      this.closed = true;
      return Promise.resolve();
    }


    if (!this.closePromise) {

      this.closePromise = (async () => {

        try {

          if (!this.closed) {
            await this.send("close");
          }

        } finally {

          this.closed = true;
          this.child.stdin.end();
          this.child.kill();
        }

      })();
    }

    return this.closePromise;
  }
}
