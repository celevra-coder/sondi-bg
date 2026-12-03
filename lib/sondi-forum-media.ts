import "server-only";
import sharp from "sharp";

export const FORUM_MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

export const forumUuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function processForumImage(
  file: File,
  avatar: boolean
) {
  if (
    file.size < 1 ||
    file.size > FORUM_MAX_UPLOAD_BYTES
  ) {
    throw new Error("FORUM_IMAGE_SIZE_INVALID");
  }

  const input = Buffer.from(
    await file.arrayBuffer()
  );

  const image = sharp(input, {
    limitInputPixels: 25000000,
    failOn: "error",
  });

  const metadata = await image.metadata();

  if (
    !metadata.format ||
    !["jpeg", "png", "webp"].includes(metadata.format) ||
    !metadata.width ||
    !metadata.height ||
    (metadata.pages ?? 1) > 1
  ) {
    throw new Error("FORUM_IMAGE_FORMAT_INVALID");
  }

  const size = avatar ? 512 : 1600;
  const maxBytes = avatar ? 524288 : 2097152;

  for (const quality of [82, 70, 55, 40]) {

    const result = await image
      .clone()
      .rotate()
      .resize({
        width: size,
        height: size,
        fit: avatar ? "cover" : "inside",
        withoutEnlargement: true,
      })
      .webp({ quality })
      .toBuffer({ resolveWithObject: true });

    if (result.data.length <= maxBytes) {

      return {
        buffer: result.data,
        width: result.info.width,
        height: result.info.height,
        fileSize: result.data.length,
        mimeType: "image/webp" as const,
      };

    }
  }

  throw new Error("FORUM_IMAGE_COMPRESSION_FAILED");
}