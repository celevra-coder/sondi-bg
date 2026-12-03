import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "forum-private-images";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const headers = {
  "Cache-Control":
    "private, no-store, max-age=0, must-revalidate",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Resource-Policy": "same-origin"
};

function unavailable(status = 404) {
  return new Response(null, {
    status,
    headers
  });
}

export async function GET(
  _request: Request,
  context: {
    params: Promise<{ id: string }>
  }
) {

  const { id } = await context.params;

  if (!uuidPattern.test(id)) {
    return unavailable();
  }

  const supabase = await createClient();

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {
    return unavailable(401);
  }

  // Read through the user's RLS permissions first.

  const allowed = await supabase
    .from("forum_private_attachments")
    .select("id,message_id")
    .eq("id", id)
    .maybeSingle();

  if (
    allowed.error ||
    !allowed.data ||
    !allowed.data.message_id
  ) {
    return unavailable();
  }

  const admin = createAdminClient();

  const attachment = await admin
    .from("forum_private_attachments")
    .select(
      "id,message_id,uploader_id,recipient_id,storage_path,file_size"
    )
    .eq("id", id)
    .eq("message_id", allowed.data.message_id)
    .maybeSingle();

  if (
    attachment.error ||
    !attachment.data
  ) {
    return unavailable();
  }

  const row = attachment.data;

  if (
    user.id !== row.uploader_id &&
    user.id !== row.recipient_id
  ) {
    return unavailable();
  }

  const message = await supabase
    .from("forum_private_messages")
    .select("id,sender_id,conversation_id")
    .eq("id", row.message_id)
    .maybeSingle();

  if (
    message.error ||
    !message.data ||
    message.data.sender_id !== row.uploader_id
  ) {
    return unavailable();
  }

  const conversation = await supabase
    .from("forum_private_conversations")
    .select("participant_a,participant_b")
    .eq("id", message.data.conversation_id)
    .maybeSingle();

  if (conversation.error || !conversation.data) {
    return unavailable();
  }

  const participants = [
    conversation.data.participant_a,
    conversation.data.participant_b
  ];

  if (
    !participants.includes(user.id) ||
    !participants.includes(row.uploader_id) ||
    !participants.includes(row.recipient_id)
  ) {
    return unavailable();
  }

  if (
    row.storage_path !==
      row.uploader_id + "/" + row.id + ".webp" ||
    row.file_size < 1 ||
    row.file_size > 2097152
  ) {
    return unavailable();
  }

  const stored = await admin.storage
    .from(BUCKET)
    .download(row.storage_path);

  if (
    stored.error ||
    !stored.data ||
    stored.data.size !== row.file_size
  ) {
    return unavailable();
  }

  // Recheck the attachment before returning the bytes.

  const current = await supabase
    .from("forum_private_attachments")
    .select("id,message_id")
    .eq("id", id)
    .eq("message_id", row.message_id)
    .maybeSingle();

  if (current.error || !current.data) {
    return unavailable();
  }

  return new Response(stored.data, {
    status: 200,
    headers: {
      ...headers,
      "Content-Type": "image/webp",
      "Content-Length": String(stored.data.size),
      "Content-Disposition": "inline"
    }
  });

}


// Cancel a prepared image before sending.

export async function DELETE(
  request: Request,
  context: {
    params: Promise<{ id: string }>
  }
) {

  if (
    request.headers.get("origin") !==
    new URL(request.url).origin
  ) {
    return unavailable(403);
  }

  const { id } = await context.params;

  if (!uuidPattern.test(id)) {
    return unavailable();
  }

  const supabase = await createClient();

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {
    return unavailable(401);
  }

  const admin = createAdminClient();

  const removed = await admin
    .from("forum_private_attachments")
    .delete()
    .eq("id", id)
    .eq("uploader_id", user.id)
    .is("message_id", null)
    .select("id")
    .maybeSingle();

  if (removed.error) {
    return unavailable(409);
  }

  if (!removed.data) {
    return unavailable();
  }

  return new Response(null, {
    status: 204,
    headers
  });

}