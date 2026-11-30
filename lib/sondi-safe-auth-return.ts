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