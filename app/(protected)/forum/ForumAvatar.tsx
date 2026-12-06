"use client";

import { useState } from "react";

type Props = {
  userId?: string | null;
  username?: string | null;
  hasAvatar?: boolean;
  editorialAvatarUrl?: string | null;
  version?: string | null;
  size?: "small" | "normal" | "large";
};

export default function ForumAvatar({
  userId,
  username,
  hasAvatar,
  editorialAvatarUrl,
  version,
  size = "normal",
}: Props) {

  const safeEditorialAvatar =
    editorialAvatarUrl &&
    /^(?:\/forum-avatars\/(?:water|funny|animals|professions)\/(?:0[1-9]|1[0-2])\.webp|\/api\/forum\/avatar-library\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(editorialAvatarUrl)
      ? editorialAvatarUrl
      : null;

  const url =
    safeEditorialAvatar ??
    (userId && hasAvatar
      ? "/api/forum/media/" + userId +
        "?kind=avatar&v=" +
        encodeURIComponent(version ?? "1")
      : null);

  const [failedUrl, setFailedUrl] =
    useState<string | null>(null);

  const dimensions =
    size === "large"
      ? "h-24 w-24 text-3xl"
      : size === "small"
        ? "h-10 w-10 text-base"
        : "h-12 w-12 text-lg";

  return (
    <div
      className={
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e5f2f4] font-bold text-[#177f98] " +
        dimensions
      }
    >
      {url && failedUrl !== url ? (

        <img
          src={url}
          alt={username ? "Профил на " + username : "Профилна снимка"}
          loading="lazy"
          decoding="async"
          onError={() => setFailedUrl(url)}
          className="h-full w-full object-cover"
        />

      ) : (

        <span aria-hidden="true">
          {(username || "?").slice(0, 1).toUpperCase()}
        </span>

      )}
    </div>
  );
}