import { createClient } from "@/lib/supabase-server";
import { getEditorialFile } from "@/lib/sondi-forum-editorial-files";
import { createAdminClient } from "@/lib/supabase-admin";

import {
  PRIVATE_DOCUMENT_BUCKET,
  documentFilename,
  privateDocumentUuid
} from "@/lib/sondi-private-document-validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer"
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

  if (!privateDocumentUuid.test(id)) {
    return unavailable();
  }

  const supabase = await createClient();

  const { data: { user }, error } =
    await supabase.auth.getUser();

  if (error || !user) {
    return unavailable(401);
  }

  // The participant RLS policy must authorize access.

  const allowed = await supabase
    .from("forum_private_attachments")
    .select("id,message_id")
    .eq("id", id)
    .maybeSingle();

  if (allowed.error) {
    return unavailable();
  }

  if (!allowed.data?.message_id) {
    return getEditorialFile(id, true);
  }

  const admin = createAdminClient();

  const attachment = await admin
    .from("forum_private_attachments")
    .select(
      "id,message_id,uploader_id,recipient_id,storage_path,original_filename,verified_at"
    )
    .eq("id", id)
    .eq("message_id", allowed.data.message_id)
    .eq("attachment_kind", "document")
    .maybeSingle();

  const row = attachment.data;

  if (
    attachment.error ||
    !row ||
    !row.verified_at ||
    (
      row.uploader_id !== user.id &&
      row.recipient_id !== user.id
    ) ||
    row.storage_path !==
      `${row.uploader_id}/${id}.bin`
  ) {
    return unavailable();
  }

  const filename =
    documentFilename(row.original_filename);

  if (!filename) {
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

  if (
    conversation.error ||
    !conversation.data
  ) {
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

  const signed = await admin.storage
    .from(PRIVATE_DOCUMENT_BUCKET)
    .createSignedUrl(
      row.storage_path,
      60,
      { download: filename.name }
    );

  if (signed.error || !signed.data?.signedUrl) {
    return unavailable(502);
  }

  return new Response(null, {
    status: 302,
    headers: {
      ...headers,
      Location: signed.data.signedUrl
    }
  });

}