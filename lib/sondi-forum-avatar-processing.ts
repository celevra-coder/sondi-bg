import "server-only";

import sharp from "sharp";
import { createHash } from "node:crypto";

export const AVATAR_CATEGORIES = [
  "water",
  "funny",
  "animals",
  "professions"
] as const;

export type AvatarCategory =
  typeof AVATAR_CATEGORIES[number];

export const AVATAR_STYLE_PROMPTS:
  Record<AvatarCategory, string> = {

  water: `
    Detailed artistic profile avatars inspired by
    water and nature. Water droplets, crystal springs,
    mountain rivers, waterfalls, lakes, underwater
    worlds and imaginative water characters.
    Vibrant natural colors, cinematic lighting,
    rich textures, professional digital illustration.
  `,

  funny: `
    Humorous expressive cartoon portraits.
    Funny exaggerated faces, eccentric fictional
    characters, playful expressions, amusing hats,
    glasses and unusual hairstyles.
    Detailed colorful caricature illustration,
    polished lighting and distinctive personalities.
  `,

  animals: `
    Expressive portraits of different animals.
    Wolves, foxes, cats, dogs, owls, bears,
    rabbits, eagles and other wildlife.
    Detailed fur and feathers, expressive eyes,
    colorful artistic backgrounds, professional
    high-quality digital illustration.
  `,

  professions: `
    Distinctive fictional illustrated characters
    inspired by professions and hobbies.
    Gardeners, farmers, fishermen, engineers,
    mechanics, explorers, musicians, cooks
    and outdoor enthusiasts.
    Detailed colorful caricature portraits,
    recognizable accessories and expressive faces.
  `
};

export function buildAvatarSheetPrompt(
  category: AvatarCategory
) {

  return `
    Create exactly sixteen different square
    profile avatar illustrations.

    Arrange them in a precise 4 by 4 grid
    of sixteen equally sized square cells.

    No margins. No borders. No spacing.
    No text. No letters. No numbers.
    No logos or watermarks.

    Every cell is a complete standalone avatar.
    No objects crossing between cells.

    Compose each subject centrally so that
    circular profile cropping preserves
    its important visual features.

    ${AVATAR_STYLE_PROMPTS[category]}

    All sixteen images must be substantially
    different in composition, subject, expression,
    colors and accessories.

    Avoid near-identical variants.
    Do not depict identifiable real people.
    Do not use minimalist geometric icons.
    Use rich detailed artistic illustrations
    with strong individual visual identity.
  `.trim();
}

export async function avatarFingerprint(
  buffer: Buffer
) {

  const pixels = await sharp(buffer)
    .flatten({ background: "#ffffff" })
    .resize(9, 8, { fit: "fill" })
    .greyscale()
    .raw()
    .toBuffer();

  let bits = "";

  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {

      bits += pixels[y * 9 + x] >
              pixels[y * 9 + x + 1]
        ? "1" : "0";
    }
  }

  return bits;
}

export function fingerprintDistance(
  a: string,
  b: string
) {

  if (
    !/^[01]{64}$/.test(a) ||
    !/^[01]{64}$/.test(b)
  ) {
    throw new Error("INVALID_FINGERPRINT");
  }

  let distance = 0;

  for (let i = 0; i < 64; i++) {
    if (a[i] !== b[i]) distance++;
  }

  return distance;
}

export async function processAvatarSheet(
  input: Buffer
) {

  if (
    !input.length ||
    input.length > 30 * 1024 * 1024
  ) {
    throw new Error("INVALID_SHEET_SIZE");
  }

  const metadata = await sharp(input, {
    limitInputPixels: 25000000,
    failOn: "error"
  }).metadata();

  if (
    !metadata.width ||
    !metadata.height ||
    metadata.width !== metadata.height ||
    metadata.width < 1024 ||
    metadata.width % 4 !== 0 ||
    (metadata.pages ?? 1) !== 1 ||
    !["png", "jpeg", "webp"].includes(
      metadata.format ?? ""
    )
  ) {
    throw new Error("INVALID_SHEET_FORMAT");
  }

  const cell = metadata.width / 4;

  const results: Array<{
    index: number;
    buffer: Buffer;
    sha256: string;
    fingerprint: string;
    bytes: number;
    duplicateCandidate: boolean;
  }> = [];

  for (let row = 0; row < 4; row++) {

    for (let column = 0; column < 4; column++) {

      const image = await sharp(input, {
        limitInputPixels: 25000000
      })
        .extract({
          left: column * cell,
          top: row * cell,
          width: cell,
          height: cell
        })
        .resize(256, 256, {
          fit: "cover"
        })
        .flatten({
          background: "#ffffff"
        })
        .webp({
          quality: 86,
          effort: 5
        })
        .toBuffer();

      if (
        image.length < 100 ||
        image.length > 524288
      ) {
        throw new Error("INVALID_AVATAR_OUTPUT");
      }

      const sha256 = createHash("sha256")
        .update(image)
        .digest("hex");

      const fingerprint =
        await avatarFingerprint(image);

      const duplicateCandidate =
        results.some(item =>
          item.sha256 === sha256 ||
          fingerprintDistance(
            item.fingerprint,
            fingerprint
          ) <= 5
        );

      results.push({
        index: row * 4 + column,
        buffer: image,
        sha256,
        fingerprint,
        bytes: image.length,
        duplicateCandidate
      });
    }
  }

  return results;
}