
import {
  getSondiCountryContext,
  assertSondiCountryMatch,
  makeSondiCountryCacheKey,
  type SondiCountry,
  type SondiCountryContext,
} from "./sondi-country-context";

import type {
  GreekProviderQuery,
  GreekProviderResult,
} from "./sondi-gr-provider";

export interface NationalLocationQuery {
  country?: SondiCountry;
  longitude: number;
  latitude: number;
  radius_m?: number;
  limit?: number;
  categories?: string[];
  domains?: string[];
}

export interface BulgarianLocationQuery
  extends NationalLocationQuery {
  country: "BG";
}

export interface BulgarianProvider<T> {
  query(
    request: BulgarianLocationQuery
  ): Promise<T>;
}

export interface GreekProvider {
  query(
    request: GreekProviderQuery
  ): Promise<GreekProviderResult>;
}

export type NationalProviderResult<T> =
  | {
      country: "BG";
      context: SondiCountryContext;
      data: T;
    }
  | {
      country: "GR";
      context: SondiCountryContext;
      data: GreekProviderResult;
    };

export class SondiNationalProvider<T> {

  constructor(
    private readonly bulgarian:
      BulgarianProvider<T>,
    private readonly greek?: GreekProvider
  ) {}

  async query(
    request: NationalLocationQuery
  ): Promise<NationalProviderResult<T>> {

    const context = getSondiCountryContext(
      request.country
    );

    if (
      !Number.isFinite(request.longitude) ||
      !Number.isFinite(request.latitude) ||
      request.longitude < -180 ||
      request.longitude > 180 ||
      request.latitude < -90 ||
      request.latitude > 90
    ) {
      throw new Error("INVALID_COORDINATES");
    }

    if (context.country === "BG") {

      const data = await this.bulgarian.query({
        ...request,
        country: "BG",
      });

      return {
        country: "BG",
        context,
        data,
      };
    }

    if (!this.greek) {
      throw new Error("GR_PROVIDER_UNAVAILABLE");
    }

    // Never substitute Bulgarian data
    // when the Greek provider fails.

    const data = await this.greek.query({
      ...request,
      country: "GR",
    });

    if (data.status === "OK") {

      assertSondiCountryMatch(
        "GR", data.country
      );

      if (
        data.reference_count !==
        data.references.length
      ) {
        throw new Error(
          "GR_REFERENCE_COUNT_MISMATCH"
        );
      }

      for (const reference of data.references) {

        assertSondiCountryMatch(
          "GR", reference.country
        );
      }

    } else if (
      data.status !== "OUTSIDE_MAPPED_GR" ||
      data.country !== null ||
      data.reference_count !== 0 ||
      data.references.length !== 0 ||
      data.direct_context !== null
    ) {
      throw new Error("INVALID_GR_RESPONSE");
    }

    return {
      country: "GR",
      context,
      data,
    };
  }

  cacheKey(
    country: SondiCountry | undefined,
    existingKey: string
  ): string {

    return makeSondiCountryCacheKey(
      country,
      existingKey
    );
  }
}
