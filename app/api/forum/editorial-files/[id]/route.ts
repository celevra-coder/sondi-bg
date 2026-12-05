import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";
import { getEditorialFile } from "@/lib/sondi-forum-editorial-files";
import { privateDocumentUuid } from "@/lib/sondi-private-document-validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = {
  params: Promise<{ id: string }>
};

export async function GET(
  _request: Request,
  context: Context
) {
  const { id } = await context.params;
  return getEditorialFile(id);
}

export async function DELETE(
  request: Request,
  context: Context
) {
  const headers = {
    "Cache-Control": "private, no-store"
  };

  function result(status: number) {
    return new Response(null, { status, headers });
  }

  if (
    request.headers.get("origin") !==
    new URL(request.url).origin
  ) return result(403);

  const { id } = await context.params;

  if (!privateDocumentUuid.test(id)) {
    return result(404);
  }

  const supabase = await createClient();
  const { data: { user }, error } =
    await supabase.auth.getUser();

  if (error || !user) return result(401);

  const admin = createAdminClient();

  const removed = await admin
    .from("forum_editorial_attachments")
    .delete()
    .eq("id", id)
    .eq("uploader_id", user.id)
    .is("message_id", null)
    .select("id")
    .maybeSingle();

  if (removed.error) return result(409);

  return result(removed.data ? 204 : 404);
}