"use client";

import { useEffect, useState } from "react";

type Avatar = {
  id: string;
  image_url: string;
};

export function useAvailableAvatars(
  category: string,
  enabled: boolean
) {
  const [avatars, setAvatars] =
    useState<Avatar[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  useEffect(() => {
    if (!enabled) return;

    const controller = new AbortController();

    setAvatars([]);
    setLoading(true);
    setError("");

    fetch(
      "/api/forum/avatars?category=" +
      encodeURIComponent(category),
      {
        credentials: "same-origin",
        cache: "no-store",
        signal: controller.signal
      }
    )
      .then(async response => {
        const data = await response.json();

        if (!response.ok || !data.ok) {
          throw new Error("GALLERY_FAILED");
        }

        if (!controller.signal.aborted) {
          setAvatars(data.avatars ?? []);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError("Галерията не може да бъде заредена.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();

  }, [category, enabled]);

  return { avatars, loading, error };
}