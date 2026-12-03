const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function safeForumProfileReturn(
  value: unknown
): string {
  // SONDI_PRIVATE_CHAT_RETURN_V1
  if (typeof value === "string") {

    const privateChatMatch = value.match(
      /^\/forum\/messages(?:\?to=([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}))?$/i
    );

    if (privateChatMatch) {

      return "/forum/messages" +
        (privateChatMatch[1]
          ? "?to=" + privateChatMatch[1].toLowerCase()
          : "");

    }

  }


  if (
    typeof value !== "string" ||
    value.length > 2000 ||
    !value.startsWith("/forum") ||
    value.startsWith("//") ||
    /[\u0000-\u001f\u007f\\]/.test(value)
  ) {
    return "/forum";
  }

  try {

    const base = "https://www.sondi.bg";
    const url = new URL(value, base);

    if (url.origin !== base) {
      return "/forum";
    }

    const topicId =
      url.pathname.startsWith("/forum/topic/")
        ? url.pathname.slice("/forum/topic/".length)
        : "";

    const isTopic = uuidPattern.test(topicId);

    if (
      url.pathname !== "/forum" &&
      url.pathname !== "/forum/new" &&
      url.pathname !== "/forum/users" &&
      !isTopic
    ) {
      return "/forum";
    }

    const result = new URL(url.pathname, base);

    const category = url.searchParams.get("category");

    if (
      url.pathname === "/forum/new" &&
      category &&
      /^[a-z0-9-]{1,100}$/.test(category)
    ) {
      result.searchParams.set("category", category);
    }

    const share = url.searchParams.get("forum_share");

    if (
      (isTopic || url.pathname === "/forum/new") &&
      share &&
      uuidPattern.test(share)
    ) {
      result.searchParams.set("forum_share", share);
    }

    const page = url.searchParams.get("page");

    if (
      isTopic &&
      page &&
      /^[1-9][0-9]{0,4}$/.test(page) &&
      Number(page) <= 10000
    ) {
      result.searchParams.set("page", page);
    }

    if (isTopic) {
      result.hash = "forum-profile-continuation";
    }

    return result.pathname +
      result.search +
      result.hash;

  } catch {
    return "/forum";
  }

}

export function forumIdentityHref(
  destination: string
) {

  return "/forum/profile?next=" +
    encodeURIComponent(
      safeForumProfileReturn(destination)
    );

}