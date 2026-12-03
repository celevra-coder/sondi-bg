import { requireMailAdmin, sendMail } from "@/lib/sondi-zoho-mail";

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

  if (!size || size > 4000000) {
    return reply({ ok: false }, 413);
  }

  try {
    let input: any;

    if(request.headers.get("content-type")?.startsWith("multipart/form-data")) {
      const form = await request.formData();

      const files = form.getAll("files");

      if(files.length>5 ||
        files.some(f=>!(f instanceof File)) ||
        files.reduce((n,f)=>n+(f instanceof File?f.size:0),0)>3000000)
        return reply({ok:false,error:"Максимум 5 файла, общо до 3 MB."},413);

      input = {
        to:form.get("to"),
        subject:form.get("subject"),
        content:form.get("content"),
        replyTo:form.get("replyTo") || undefined,
        files
      };
    } else {
      const raw = await request.text();
      if(raw.length>700000)
        return reply({ok:false},413);

      input = JSON.parse(raw);
      if(input && typeof input === "object")
        delete input.files;
    }

    if (
      !input ||
      typeof input.to !== "string" ||
      typeof input.subject !== "string" ||
      typeof input.content !== "string" ||
      (input.replyTo !== undefined &&
        (typeof input.replyTo !== "string" ||
          !/^\d{1,40}$/.test(input.replyTo)))
    ) {
      return reply({ ok: false }, 400);
    }

    await sendMail(input);
    return reply({ ok: true });

  } catch (error) {
    if (error instanceof Error &&
        error.message === "INVALID_MAIL_INPUT") {
      return reply({
        ok: false,
        error: "Провери получателя, темата и текста."
      }, 400);
    }

    return reply({
      ok: false,
      error: "Изпращането не е потвърдено. Провери папка Изпратени."
    }, 502);
  }
}