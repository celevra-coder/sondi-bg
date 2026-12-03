import { createAdminClient } from "@/lib/supabase-admin";

import { createClient } from "@/lib/supabase-server";

import {
  sanitizeForumReport,
  FORUM_REPORT_CSP
} from "@/lib/sondi-forum-report-sanitizer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const titles: Record<string, string> = {
  groundwater: "Анализ за подземни води",
  mineral_water: "Анализ за минерални води",
  lithology: "Литоложки анализ"
};

const headers = {

  "Content-Type": "text/html; charset=utf-8",

  "Cache-Control":
    "private, no-store, max-age=0, must-revalidate",

  "Content-Security-Policy": FORUM_REPORT_CSP,

  "X-Content-Type-Options": "nosniff",

  "X-Frame-Options": "SAMEORIGIN",

  "Referrer-Policy": "no-referrer",

  "X-Robots-Tag": "noindex, nofollow",

  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=()"

};

function unavailable(status = 404) {

  return new Response(
    "<!doctype html><html lang='bg'>" +
    "<meta charset='utf-8'>" +
    "<title>SONDI.BG</title>" +
    "<p>Анализът не е достъпен.</p></html>",
    { status, headers }
  );

}

function render(
  raw: string,
  kind: string,
  preview: boolean
) {

  if (!titles[kind]) return unavailable();

  let clean: ReturnType<typeof sanitizeForumReport>;

  try {

    // Defense in depth: sanitize again when serving.

    clean = sanitizeForumReport(raw);

  } catch {

    return unavailable(422);

  }

  const title = titles[kind];

  const html = `<!doctype html>
<html lang="bg">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | SONDI.BG</title>
<style>
*{box-sizing:border-box}
html{background:#edf5f6}
body{
  margin:0;
  color:#173f48;
  font-family:Arial,sans-serif;
  overflow-wrap:anywhere
}
.report-header{
  padding:18px 22px;
  background:#14596a;
  color:#fff
}
.report-header strong{font-size:20px}
.report-header p{
  margin:6px 0 0;
  color:#d5edf1;
  font-size:13px
}
.report-wrapper{
  width:min(1550px,100%);
  margin:18px auto;
  padding:0 12px
}
img,svg{max-width:100%}
table{max-width:100%}
details{margin:8px 0}
summary{cursor:pointer}
@media(max-width:760px){
  .report-wrapper{padding:0 5px}
  .report-wrapper div[style*="grid-template-columns"]{
    grid-template-columns:minmax(0,1fr)!important
  }
  .report-wrapper table{
    display:block;
    overflow-x:auto
  }
}
</style>
</head>
<body>
<header class="report-header">
<strong>SONDI.BG</strong>
<p>${preview
  ? "Личен преглед преди публикуване"
  : "Графично копие, споделено в общността"}</p>
</header>
<main class="report-wrapper">
${clean.html}
</main>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers
  });

}

export async function GET(
  request: Request,
  context: {
    params: Promise<{ id: string }>
  }
) {

  const { id } = await context.params;

  if (!uuidPattern.test(id)) {
    return unavailable();
  }

  const admin = createAdminClient();

  const preview =
    new URL(request.url).searchParams.get("preview") === "1";

  // Private preview: the ID is a draft ID.

  if (preview) {

    const supabase = await createClient();

    const { data: { user }, error } =
      await supabase.auth.getUser();

    if (error || !user) {
      return unavailable(401);
    }

    const draft = await admin
      .from("forum_share_drafts")
      .select("id")
      .eq("id", id)
      .eq("user_id", user.id)
      .in("status", ["draft", "ready"])
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    if (draft.error || !draft.data) {
      return unavailable();
    }

    const report = await admin
      .from("forum_shared_reports")
      .select("report_kind,report_html")
      .eq("draft_id", id)
      .eq("owner_id", user.id)
      .maybeSingle();

    if (report.error || !report.data) {
      return unavailable();
    }

    return render(
      report.data.report_html,
      report.data.report_kind,
      true
    );

  }

  // Public viewing: the ID must be a published share ID.

  const share = await admin
    .from("forum_shared_content")
    .select("id,author_id,topic_id,post_id,content_type")
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();

  if (
    share.error ||
    !share.data ||
    !share.data.author_id ||
    !titles[share.data.content_type] ||
    Boolean(share.data.topic_id) === Boolean(share.data.post_id)
  ) {
    return unavailable();
  }

  let topicId = share.data.topic_id;

  if (share.data.post_id) {

    const post = await admin
      .from("forum_posts")
      .select("topic_id")
      .eq("id", share.data.post_id)
      .eq("status", "published")
      .maybeSingle();

    if (post.error || !post.data) {
      return unavailable();
    }

    topicId = post.data.topic_id;

  }

  if (!topicId) return unavailable();

  const topic = await admin
    .from("forum_topics")
    .select("category_id")
    .eq("id", topicId)
    .eq("status", "published")
    .maybeSingle();

  if (topic.error || !topic.data) {
    return unavailable();
  }

  const category = await admin
    .from("forum_categories")
    .select("parent_id")
    .eq("id", topic.data.category_id)
    .eq("is_active", true)
    .maybeSingle();

  if (category.error || !category.data) {
    return unavailable();
  }

  if (category.data.parent_id) {

    const parent = await admin
      .from("forum_categories")
      .select("id")
      .eq("id", category.data.parent_id)
      .eq("is_active", true)
      .maybeSingle();

    if (parent.error || !parent.data) {
      return unavailable();
    }

  }

  const report = await admin
    .from("forum_shared_reports")
    .select("report_kind,report_html")
    .eq("share_id", id)
    .eq("owner_id", share.data.author_id)
    .eq("report_kind", share.data.content_type)
    .not("published_at", "is", null)
    .maybeSingle();

  if (report.error || !report.data) {
    return unavailable();
  }

  // Recheck withdrawal immediately before rendering.

  const current = await admin
    .from("forum_shared_content")
    .select("id")
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();

  if (current.error || !current.data) {
    return unavailable();
  }

  return render(
    report.data.report_html,
    report.data.report_kind,
    false
  );

}