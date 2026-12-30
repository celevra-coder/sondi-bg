export function isSafeSondiAuthReturn(
  value: unknown
): value is string {

  if (
    typeof value !== "string" ||
    value.length > 8192 ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\x00-\x20\x7f\\]/.test(value)
  ) {
    return false;
  }

  try {

    const base = "https://www.sondi.bg";
    const parsed = new URL(value, base);

    if (parsed.origin !== base) {
      return false;
    }

    const decodedPath =
      decodeURIComponent(parsed.pathname);

    if (
      !decodedPath.startsWith("/") ||
      decodedPath.startsWith("//") ||
      /[\x00-\x20\x7f\\]/.test(decodedPath) ||
      /%[0-9a-f]{2}/i.test(decodedPath)
    ) {
      return false;
    }

    const normalized =
      new URL(decodedPath, base);

    if (normalized.origin !== base) {
      return false;
    }

    return true;

  } catch {

    return false;
  }
}

export function isPrivateForumChatReturn(
  value: unknown
): value is string {

  if (!isSafeSondiAuthReturn(value)) {
    return false;
  }

  return /^\/forum\/messages(?:\?to=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?$/i.test(
    value
  );

}

export function decodeSondiAuthReturnCookie(
  value: string | null | undefined
): string {

  if (!value) return "";

  if (isSafeSondiAuthReturn(value)) {
    return value;
  }

  try {

    const decoded =
      decodeURIComponent(value);

    return isSafeSondiAuthReturn(decoded)
      ? decoded
      : "";

  } catch {

    return "";

  }

}

export function resolveSondiAndroidReturn(
  value: string | null | undefined
): string {
  const target = decodeSondiAuthReturnCookie(value);

  const greekMobileTargets = [
    "/mobile?country=GR",
    "/mobile?country=GR&tab=profile",
    "/mobile?tab=profile&country=GR",
    "/mobile?country=GR&tab=map",
    "/mobile?tab=map&country=GR"
  ];

  return greekMobileTargets.includes(target)
    ? target
    : "/mobile?tab=profile";
}
