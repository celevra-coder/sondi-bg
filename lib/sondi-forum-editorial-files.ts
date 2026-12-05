import "server-only";

import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";
import {
  documentFilename,
  privateDocumentUuid
} from "@/lib/sondi-private-document-validation";

const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Resource-Policy": "same-origin"
};

function unavailable(status = 404) {
  return new Response(null, { status, headers });
}

export async function getEditorialFile(
  id: string,
  documentsOnly = false
) {
  if (!privateDocumentUuid.test(id)) {
    return unavailable();
  }

  const supabase = await createClient();
  const { data: { user }, error } =
    await supabase.auth.getUser();

  if (error || !user) return unavailable(401);

  const allowed = await supabase
    .from("forum_editorial_attachments")
    .select("id,message_id")
    .eq("id", id)
    .maybeSingle();

  if (allowed.error) return unavailable();

  const admin = createAdminClient();

  let moderator = false;

  if (!allowed.data?.message_id) {

    const permission = await supabase.rpc("forum_is_admin");

    moderator =
      !permission.error && permission.data === true;

    if (!moderator) return unavailable();
  }

  const found = await admin
    .from("forum_editorial_attachments")
    .select(
      "id,conversation_id,message_id,uploader_id,attachment_kind,storage_path,original_filename,file_size,verified_at"
    )
    .eq("id", id)
    .maybeSingle();

  const row = found.data;

  if (
    found.error ||
    !row ||
    !row.message_id ||
    !row.verified_at
  ) return unavailable();

  if (!moderator &&
      row.message_id !== allowed.data?.message_id) {
    return unavailable();
  }

  const [conversation, message] = await Promise.all([
    admin.from("forum_editorial_conversations")
      .select("user_id")
      .eq("id", row.conversation_id)
      .maybeSingle(),

    admin.from("forum_editorial_messages")
      .select("id,conversation_id,sender_type")
      .eq("id", row.message_id)
      .maybeSingle()
  ]);

  if (
    conversation.error ||
    message.error ||
    !conversation.data ||
    !message.data ||
    message.data.conversation_id !== row.conversation_id ||
    (!moderator && conversation.data.user_id !== user.id)
  ) return unavailable();

  if (
    message.data.sender_type === "user" &&
    row.uploader_id !== conversation.data.user_id
  ) return unavailable();

  if (row.attachment_kind === "document") {

    const filename =
      documentFilename(row.original_filename);

    if (
      !filename ||
      row.storage_path !== `${row.uploader_id}/${id}.bin`
    ) return unavailable();

    const signed = await admin.storage
      .from("forum-editorial-documents")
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

  if (
    documentsOnly ||
    row.attachment_kind !== "image" ||
    row.file_size < 1 ||
    row.file_size > 2097152 ||
    row.storage_path !== `${row.uploader_id}/${id}.webp`
  ) return unavailable();

  const stored = await admin.storage
    .from("forum-editorial-images")
    .download(row.storage_path);

  if (
    stored.error ||
    !stored.data ||
    stored.data.size !== row.file_size
  ) return unavailable();

  return new Response(stored.data, {
    headers: {
      ...headers,
      "Content-Type": "image/webp",
      "Content-Length": String(stored.data.size),
      "Content-Disposition": "inline"
    }
  });
}