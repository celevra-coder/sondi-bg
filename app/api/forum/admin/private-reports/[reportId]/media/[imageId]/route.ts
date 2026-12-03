import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "forum-private-images";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const headers = {
  "Cache-Control": "private, no-store, max-age=0, must-revalidate",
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
    params: Promise<{
      reportId: string;
      imageId: string;
    }>
  }
) {

  const { reportId, imageId } =
    await context.params;

  if (
    !uuidPattern.test(reportId) ||
    !uuidPattern.test(imageId)
  ) {
    return unavailable();
  }

  const supabase = await createClient();

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {
    return unavailable(401);
  }

  const permission =
    await supabase.rpc("forum_is_admin");

  if (
    permission.error ||
    permission.data !== true
  ) {
    return unavailable();
  }

  const admin = createAdminClient();

  const report = await admin
    .from("forum_private_reports")
    .select(
      "id,message_id,reporter_id,reported_user_id,attachment_count"
    )
    .eq("id", reportId)
    .maybeSingle();

  if (
    report.error ||
    !report.data ||
    !report.data.message_id ||
    !report.data.reporter_id ||
    !report.data.reported_user_id ||
    report.data.attachment_count < 1
  ) {
    return unavailable();
  }

  const evidence = report.data;

  const attachment = await admin
    .from("forum_private_attachments")
    .select(
      "id,message_id,uploader_id,recipient_id,storage_path,file_size"
    )
    .eq("id", imageId)
    .eq("message_id", evidence.message_id)
    .maybeSingle();

  if (
    attachment.error ||
    !attachment.data
  ) {
    return unavailable();
  }

  const image = attachment.data;

  if (
    image.uploader_id !==
      evidence.reported_user_id ||

    image.recipient_id !==
      evidence.reporter_id ||

    image.storage_path !==
      image.uploader_id + "/" + image.id + ".webp" ||

    !Number.isInteger(image.file_size) ||

    image.file_size < 1 ||

    image.file_size > 2097152
  ) {
    return unavailable();
  }

  const message = await admin
    .from("forum_private_messages")
    .select("id,sender_id,conversation_id")
    .eq("id", evidence.message_id)
    .maybeSingle();

  if (
    message.error ||
    !message.data ||
    message.data.sender_id !== image.uploader_id
  ) {
    return unavailable();
  }

  const conversation = await admin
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
    !participants.includes(image.uploader_id) ||
    !participants.includes(image.recipient_id)
  ) {
    return unavailable();
  }

  const stored = await admin.storage
    .from(BUCKET)
    .download(image.storage_path);

  if (
    stored.error ||
    !stored.data ||
    stored.data.size !== image.file_size
  ) {
    return unavailable();
  }

  // Recheck authorization and evidence before delivery.

  const [
    currentPermission,
    currentReport,
    currentAttachment
  ] = await Promise.all([

    supabase.rpc("forum_is_admin"),

    admin
      .from("forum_private_reports")
      .select("id")
      .eq("id", reportId)
      .eq("message_id", evidence.message_id)
      .eq("reporter_id", evidence.reporter_id)
      .eq("reported_user_id", evidence.reported_user_id)
      .maybeSingle(),

    admin
      .from("forum_private_attachments")
      .select("id")
      .eq("id", imageId)
      .eq("message_id", evidence.message_id)
      .eq("storage_path", image.storage_path)
      .eq("uploader_id", evidence.reported_user_id)
      .eq("recipient_id", evidence.reporter_id)
      .maybeSingle()

  ]);

  if (
    currentPermission.error ||
    currentPermission.data !== true ||
    currentReport.error ||
    !currentReport.data ||
    currentAttachment.error ||
    !currentAttachment.data
  ) {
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