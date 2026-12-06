import "server-only";

import { createClient } from "@/lib/supabase-server";

export type EditorialPublicProfile = {
  id: string;
  username: string;
  avatar_url: string | null;
  bio: string;
  public_identity: "virtual_editorial";
};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const AVATAR =
  /^(?:\/forum-avatars\/(?:water|funny|animals|professions)\/(?:0[1-9]|1[0-2])\.webp|\/api\/forum\/avatar-library\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export async function loadEditorialPublicProfiles(
  values: Array<string | null | undefined>
): Promise<Map<string, EditorialPublicProfile>> {

  const result =
    new Map<string, EditorialPublicProfile>();

  const ids = [...new Set(
    values.filter(
      (value): value is string =>
        typeof value === "string" &&
        UUID.test(value)
    )
  )];

  if (!ids.length) {
    return result;
  }

  const supabase = await createClient();

  const batchSize = 100;

  for (
    let offset = 0;
    offset < ids.length;
    offset += batchSize
  ) {

    const batch = ids.slice(
      offset,
      offset + batchSize
    );

    const response = await supabase
      .from("forum_editorial_public_profiles")
      .select(
        "id,username,avatar_url,bio,public_identity"
      )
      .in("id", batch);

    if (response.error) {
      console.error(
        "EDITORIAL_PUBLIC_PROFILE_LOAD_FAILED",
        response.error.code
      );
      continue;
    }

    for (const row of response.data ?? []) {

      if (
        typeof row.id !== "string" ||
        !UUID.test(row.id) ||
        typeof row.username !== "string" ||
        row.public_identity !== "virtual_editorial"
      ) {
        continue;
      }

      result.set(row.id, {

        id: row.id,

        username:
          row.username.trim().slice(0, 40) ||
          "Редакционен участник",

        avatar_url:
          typeof row.avatar_url === "string" &&
          AVATAR.test(row.avatar_url)
            ? row.avatar_url
            : null,

        bio:
          typeof row.bio === "string"
            ? row.bio.slice(0, 1000)
            : "",

        public_identity: "virtual_editorial"
      });
    }
  }

  return result;
}

export async function loadEditorialPublicationModes(
  topicIds: string[]
): Promise<Map<string, "manual" | "scheduled">> {

  const result = new Map<string, "manual" | "scheduled">();

  const ids = [...new Set(
    topicIds.filter(id => UUID.test(id))
  )];

  if (!ids.length) return result;

  const supabase = await createClient();

  for (let offset = 0; offset < ids.length; offset += 50) {

    const response = await supabase
      .from("forum_editorial_publication_modes")
      .select("topic_id,post_id,content_type,publication_mode")
      .in("topic_id", ids.slice(offset, offset + 50));

    if (response.error) {
      console.error(
        "EDITORIAL_PUBLICATION_MODE_LOAD_FAILED",
        response.error.code
      );
      continue;
    }

    for (const row of response.data ?? []) {

      const id = row.content_type === "topic"
        ? row.topic_id
        : row.post_id;

      if (
        typeof id === "string" &&
        UUID.test(id) &&
        ["manual", "scheduled"].includes(row.publication_mode)
      ) {
        result.set(id, row.publication_mode);
      }
    }
  }

  return result;
}
