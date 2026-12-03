import {
  requireMailAdmin,
  updateMail
} from "@/lib/sondi-zoho-mail";

export async function POST(request: Request) {
  const reply = (data: object, status = 200) =>
    Response.json(data, {
      status,
      headers: { "Cache-Control": "no-store" }
    });

  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return reply({ ok: false }, 403);
  }

  if (!(await requireMailAdmin())) {
    return reply({ ok: false }, 403);
  }

  const size = Number(request.headers.get("content-length"));

  if (!size || size > 4096) {
    return reply({ ok: false }, 413);
  }

  try {
    const raw = await request.text();
    if (raw.length > 4096) {
      return reply({ ok: false }, 413);
    }

    const { messageId, action } = JSON.parse(raw);

    if (
      typeof messageId !== "string" ||
      !/^\d{1,40}$/.test(messageId) ||
      !["read", "unread", "archive", "unarchive", "trash"]
        .includes(action)
    ) {
      return reply({ ok: false }, 400);
    }

    await updateMail(messageId, action);
    return reply({ ok: true });

  } catch {
    return reply({ ok: false }, 502);
  }
}