export const LUNA_REACTIONS = [
  "smile",
  "thinking",
  "reading",
  "explaining",
  "confused",
  "surprised",
  "success"
] as const;

export type LunaMessageReaction =
  typeof LUNA_REACTIONS[number];

export type LunaMessageDocument = {
  title: string;
  url: string;
  hostname: string;
  format: "pdf" | "web";
};

export type LunaRichMessage = {
  text: string;
  reaction: LunaMessageReaction;
  documents: LunaMessageDocument[];
  recommendServices?: boolean;
};

const PREFIX = "SONDI_LUNA_MESSAGE_V1:";

export function validLunaReaction(
  value: unknown
): value is LunaMessageReaction {
  return typeof value === "string" &&
    LUNA_REACTIONS.includes(
      value as LunaMessageReaction
    );
}

export function safeLunaDocumentUrl(
  value: unknown
): string | null {
  if (
    typeof value !== "string" ||
    value.length > 2000
  ) return null;

  try {
    const url = new URL(value);

    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      (url.port &&
       !["80", "443"].includes(url.port)) ||
      !url.hostname.includes(".") ||
      !/^[a-z0-9.-]+$/i.test(url.hostname) ||
      /^[0-9.]+$/.test(url.hostname) ||
      /\.(local|internal|localhost)$/i.test(url.hostname)
    ) return null;

    for (const key of url.searchParams.keys()) {
      if (
        /token|signature|secret|password|credential|api.?key|auth/i
          .test(key)
      ) return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

export function isLunaServiceUrl(url: string): boolean {
  try {
    const parsed = new URL(url);

    return (
      parsed.protocol === "https:" &&
      (
        parsed.hostname === "www.sondi.bg" ||
        parsed.hostname === "sondi.bg"
      ) &&
      parsed.pathname.replace(/\/+$/, "") === "/services" &&
      !parsed.search &&
      !parsed.hash
    );

  } catch {
    return false;
  }
}

export function lunaDocumentDisplayTitle(
  url: string,
  relatedTitle?: string | null
): string {

  const parsed = new URL(url);

  let path = parsed.pathname;

  try {
    path = decodeURIComponent(path);
  } catch {}

  const filename =
    path.split("/").filter(Boolean).pop() || "";

  const lower = filename.toLowerCase();

  const context =
    typeof relatedTitle === "string"
      ? relatedTitle.trim().slice(0, 180)
      : "";

  const legalTitlePattern =
    /^(?:\u0417\u0430\u043a\u043e\u043d|\u041d\u0430\u0440\u0435\u0434\u0431\u0430|\u0422\u0430\u0440\u0438\u0444\u0430)\s/i;

  if (context && legalTitlePattern.test(context)) {
    return context;
  }

  const registerTitle =
    "\u0420\u0435\u0433\u0438\u0441\u0442\u044a\u0440";

  const balneoTitle =
    "\u0411\u0430\u043b\u043d\u0435\u043e\u043b\u043e\u0433\u0438\u0447\u043d\u0430 \u043e\u0446\u0435\u043d\u043a\u0430";

  const sourceTitle =
    "\u041e\u0440\u0438\u0433\u0438\u043d\u0430\u043b\u0435\u043d \u0438\u0437\u0442\u043e\u0447\u043d\u0438\u043a";

  if (
    /register|registri|registar|registur|\u0440\u0435\u0433\u0438\u0441\u0442\u044a\u0440|\u0440\u0435\u0433\u0438\u0441\u0442\u0440/.test(lower)
  ) {
    return registerTitle + " \u2014 " +
      parsed.hostname;
  }

  if (
    /balneo|\u0431\u0430\u043b\u043d\u0435\u043e/.test(lower) ||
    (
      /(^|\.)mh\.government\.bg$/i.test(parsed.hostname) &&
      /^\d+-.*(?:sondaz|sondaj).*\.pdf$/i.test(lower)
    )
  ) {

    if (
      context.toLowerCase().startsWith(
        balneoTitle.toLowerCase()
      )
    ) {
      return context;
    }

    return balneoTitle +
      (context ? " \u2014 " + context : "");
  }

  if (/\.pdf$/i.test(filename)) {

    const readable = filename
      .replace(/\.pdf$/i, "")
      .replace(/[_-]+/g, " ")
      .trim();

    if (readable.length >= 5) {
      return readable.slice(0, 180);
    }
  }

  return sourceTitle + " \u2014 " +
    parsed.hostname;
}

export function encodeLunaMessage(
  message: LunaRichMessage
): string {
  return PREFIX + JSON.stringify(message);
}

export function decodeLunaMessage(
  answer: string
): LunaRichMessage {

  const fallback: LunaRichMessage = {
    text: typeof answer === "string" ? answer : "",
    reaction: "explaining",
    documents: [],
    recommendServices: false
  };

  if (
    typeof answer !== "string" ||
    !answer.startsWith(PREFIX)
  ) return fallback;

  try {
    const data = JSON.parse(
      answer.slice(PREFIX.length)
    );

    if (typeof data.text !== "string") {
      return fallback;
    }

    const documents: LunaMessageDocument[] = [];
    const seen = new Set<string>();

    let recommendServices =
      data.recommendServices === true;

    if (Array.isArray(data.documents)) {
      for (const item of data.documents.slice(0, 5)) {

        const url = safeLunaDocumentUrl(item?.url);

        if (!url || seen.has(url)) continue;

        if (isLunaServiceUrl(url)) {
          recommendServices = true;
          continue;
        }

        seen.add(url);

        documents.push({
          title: lunaDocumentDisplayTitle(
            url,
            typeof item.title === "string"
              ? item.title
              : null
          ),
          url,
          hostname: new URL(url).hostname,
          format: /\.pdf$/i.test(
            new URL(url).pathname
          ) ? "pdf" : "web"
        });
      }
    }

    return {
      text: data.text,
      reaction: validLunaReaction(data.reaction)
        ? data.reaction
        : "explaining",
      documents,
      recommendServices
    };

  } catch {
    return fallback;
  }
}