"use client";

export type ForumShareDraft = {
  id: string;
  destination_type:
    "new_topic" | "existing_topic";
  destination_topic_id: string | null;
  category_id: string | null;
  source_type:
    "pending" |
    "map_point" |
    "groundwater" |
    "mineral_water" |
    "lithology" |
    "pdf";
  source_analysis_id: string | null;
  title: string;
  body: string;
  latitude: number | null;
  longitude: number | null;
  location_label: string | null;
  include_coordinates: boolean;
  status: string;
  updated_at: string;
  expires_at: string;
  prepared_display_title?: string | null;
  prepared_snapshot?: {
    schema_version?: number;
    kind?: string;
    report_text?: string;
  };
  prepared_at?: string | null;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function readForumShareContext(
  url: string
): string | null {

  try {

    const parsed = new URL(
      url,
      window.location.origin
    );

    const id =
      parsed.searchParams.get("forum_share");

    return id && uuidPattern.test(id)
      ? id
      : null;

  } catch {
    return null;
  }
}

export function withForumShareContext(
  path: string,
  draftId: string
): string {

  if (
    !uuidPattern.test(draftId) ||
    !path.startsWith("/") ||
    path.startsWith("//")
  ) {
    throw new Error("INVALID_FORUM_SHARE_CONTEXT");
  }

  const url = new URL(
    path,
    window.location.origin
  );

  if (url.origin !== window.location.origin) {
    throw new Error("INVALID_FORUM_SHARE_ORIGIN");
  }

  url.searchParams.set(
    "forum_share",
    draftId
  );

  return (
    url.pathname +
    url.search +
    url.hash
  );
}

async function shareRequest(
  payload: Record<string, unknown>
) {

  const response = await fetch(
    "/api/forum/share",
    {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }
  );

  const data = await response
    .json()
    .catch(() => null);

  if (!response.ok || !data?.ok) {
    throw new Error(
      data?.error ||
      "Споделянето временно не е достъпно."
    );
  }

  return data;
}

export async function createForumShareDraft(
  options: {
    destination_type:
      "new_topic" | "existing_topic";
    destination_topic_id?: string;
    title?: string;
    body?: string;
  }
): Promise<ForumShareDraft> {

  const data = await shareRequest({
    action: "create",
    ...options,
  });

  return data.draft;
}

export async function loadForumShareDraft(
  draftId: string
): Promise<ForumShareDraft> {

  if (!uuidPattern.test(draftId)) {
    throw new Error("Невалидна чернова.");
  }

  const response = await fetch(
    "/api/forum/share?id=" +
    encodeURIComponent(draftId),
    {
      credentials: "same-origin",
      cache: "no-store",
    }
  );

  const data = await response
    .json()
    .catch(() => null);

  if (!response.ok || !data?.ok) {
    throw new Error(
      data?.error ||
      "Черновата не може да бъде заредена."
    );
  }

  return data.draft;
}

export async function updateForumShareDraft(
  draft: ForumShareDraft,
  fields: {
    title?: string;
    body?: string;
    category_id?: string;
    include_coordinates?: boolean;
    location_label?: string;
  }
): Promise<ForumShareDraft> {

  const data = await shareRequest({
    action: "update",
    draft_id: draft.id,
    expected_updated_at: draft.updated_at,
    ...fields,
  });

  return data.draft;
}

export async function attachForumMapPoint(
  draft: ForumShareDraft,
  latitude: number,
  longitude: number
): Promise<ForumShareDraft> {

  const data = await shareRequest({
    action: "attach_point",
    draft_id: draft.id,
    expected_updated_at: draft.updated_at,
    latitude,
    longitude,
  });

  return data.draft;
}

export async function publishForumShare(
  draft: ForumShareDraft,
  confirmed: boolean
) {

  if (!confirmed) {
    throw new Error(
      "Необходимо е потвърждение за публикуване."
    );
  }

  return shareRequest({
    action: "publish",
    draft_id: draft.id,
    expected_updated_at: draft.updated_at,
    confirm_public: true,
  });
}

export async function cancelForumShare(
  draftId: string
) {

  return shareRequest({
    action: "cancel",
    draft_id: draftId,
  });
}

export async function withdrawForumShare(
  shareId: string
) {

  return shareRequest({
    action: "withdraw",
    share_id: shareId,
  });
}

export function forumShareReturnPath(
  draft: ForumShareDraft
) {

  if (
    draft.destination_type === "existing_topic" &&
    draft.destination_topic_id &&
    uuidPattern.test(draft.destination_topic_id)
  ) {
    return withForumShareContext(
      "/forum/topic/" +
      draft.destination_topic_id,
      draft.id
    ) + "#forum-share-composer";
  }

  return withForumShareContext(
    "/forum/new",
    draft.id
  );
}

export async function attachForumAnalysis(
  draft: ForumShareDraft,
  analysis: {
    kind: "groundwater" | "mineral_water" | "lithology";
    analysis_id?: string;
    latitude: number;
    longitude: number;
    report_text: string;
  }
): Promise<ForumShareDraft> {

  const data = await shareRequest({
    action: "attach_analysis",
    draft_id: draft.id,
    expected_updated_at: draft.updated_at,
    ...analysis,
  });

  return data.draft;
}