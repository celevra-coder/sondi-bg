export const PRIVATE_DOCUMENT_BUCKET =
  "forum-private-documents";

export const MAX_PRIVATE_DOCUMENT_SIZE =
  20 * 1024 * 1024;

export const PRIVATE_DOCUMENT_EXTENSIONS = [
  "pdf", "doc", "docx",
  "xls", "xlsx",
  "txt", "csv", "dat",
  "kml", "kmz", "gpx", "geojson"
] as const;

export const privateDocumentUuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function documentFilename(value: unknown) {

  if (typeof value !== "string") {
    return null;
  }

  const name = value.normalize("NFC").trim();

  if (
    !name ||
    Array.from(name).length > 255 ||
    /[\u0000-\u001f\u007f/\\\u202a-\u202e\u2066-\u2069]/u.test(name)
  ) {
    return null;
  }

  const extension =
    name.split(".").pop()?.toLowerCase() ?? "";

  if (
    !name.includes(".") ||
    !(PRIVATE_DOCUMENT_EXTENSIONS as readonly string[])
      .includes(extension)
  ) {
    return null;
  }

  return { name, extension };
}

export function validDocumentSize(value: unknown) {

  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 1 &&
    value <= MAX_PRIVATE_DOCUMENT_SIZE
  );
}

export function validateDocumentBytes(
  bytes: Buffer,
  extension: string
): boolean {

  if (!validDocumentSize(bytes.length)) {
    return false;
  }

  const starts = (signature: number[]) =>
    bytes.length >= signature.length &&
    signature.every(
      (value, index) => bytes[index] === value
    );

  // Reject common executable formats.

  if (
    starts([0x4d, 0x5a]) ||
    starts([0x7f, 0x45, 0x4c, 0x46]) ||
    starts([0xca, 0xfe, 0xba, 0xbe]) ||
    starts([0x23, 0x21])
  ) {
    return false;
  }

  if (extension === "pdf") {

    return (
      bytes.subarray(0, 5).toString("ascii") === "%PDF-" &&
      bytes.subarray(
        Math.max(0, bytes.length - 2048)
      ).includes(Buffer.from("%%EOF"))
    );

  }

  if (extension === "doc" || extension === "xls") {

    return starts([
      0xd0, 0xcf, 0x11, 0xe0,
      0xa1, 0xb1, 0x1a, 0xe1
    ]);

  }

  if (
    extension === "docx" ||
    extension === "xlsx" ||
    extension === "kmz"
  ) {

    if (!starts([0x50, 0x4b, 0x03, 0x04])) {
      return false;
    }

    // Inspect ZIP entry names without extracting files.

    const minimum =
      Math.max(0, bytes.length - 65557);

    let end = -1;

    for (
      let i = bytes.length - 22;
      i >= minimum;
      i--
    ) {

      if (
        bytes.readUInt32LE(i) === 0x06054b50 &&
        i + 22 + bytes.readUInt16LE(i + 20) ===
          bytes.length
      ) {
        end = i;
        break;
      }

    }

    if (end < 0) return false;

    const disk = bytes.readUInt16LE(end + 4);
    const centralDisk = bytes.readUInt16LE(end + 6);
    const diskCount = bytes.readUInt16LE(end + 8);
    const total = bytes.readUInt16LE(end + 10);
    const centralSize = bytes.readUInt32LE(end + 12);
    const offset = bytes.readUInt32LE(end + 16);

    if (
      disk !== 0 ||
      centralDisk !== 0 ||
      diskCount !== total ||
      total < 1 ||
      total > 5000 ||
      offset + centralSize > end
    ) {
      return false;
    }

    const names = new Set<string>();

    let position = offset;
    let expanded = 0;

    for (let i = 0; i < total; i++) {

      if (
        position + 46 > end ||
        bytes.readUInt32LE(position) !==
          0x02014b50
      ) {
        return false;
      }

      const flags =
        bytes.readUInt16LE(position + 8);

      const uncompressed =
        bytes.readUInt32LE(position + 24);

      const nameLength =
        bytes.readUInt16LE(position + 28);

      const extraLength =
        bytes.readUInt16LE(position + 30);

      const commentLength =
        bytes.readUInt16LE(position + 32);

      const next =
        position + 46 +
        nameLength + extraLength + commentLength;

      if (
        flags & 1 ||
        next > offset + centralSize ||
        !nameLength
      ) {
        return false;
      }

      expanded += uncompressed;

      if (expanded > 200 * 1024 * 1024) {
        return false;
      }

      const name = bytes.subarray(
        position + 46,
        position + 46 + nameLength
      ).toString("utf8");

      if (
        name.startsWith("/") ||
        name.includes("\\") ||
        name.split("/").includes("..") ||
        /[\u0000-\u001f\u007f]/.test(name) ||
        /(?:^|\/)vbaProject\.bin$/i.test(name) ||
        /\.(exe|dll|apk|bat|cmd|ps1|msi|vbs|scr|com|js|jar|lnk)$/i
          .test(name) ||
        names.has(name)
      ) {
        return false;
      }

      names.add(name);

      position = next;

    }

    if (position !== offset + centralSize) {
      return false;
    }

    if (extension === "docx") {

      return (
        names.has("[Content_Types].xml") &&
        names.has("word/document.xml")
      );

    }

    if (extension === "xlsx") {

      return (
        names.has("[Content_Types].xml") &&
        names.has("xl/workbook.xml")
      );

    }

    return [...names].some(
      name => name.toLowerCase().endsWith(".kml")
    );

  }

  // DAT files may contain proprietary binary data.

  if (extension === "dat") {
    return true;
  }

  let text: string;

  try {

    text = new TextDecoder(
      "utf-8",
      { fatal: true }
    ).decode(bytes);

  } catch {
    return false;
  }

  if (text.includes("\u0000")) {
    return false;
  }

  if (
    extension === "kml" ||
    extension === "gpx"
  ) {

    if (/<!DOCTYPE|<!ENTITY/i.test(text)) {
      return false;
    }

    return extension === "kml"
      ? /<(?:[\w.-]+:)?kml(?:\s|>)/i.test(text)
      : /<(?:[\w.-]+:)?gpx(?:\s|>)/i.test(text);

  }

  if (extension === "geojson") {

    try {

      const parsed = JSON.parse(text);

      return (
        parsed !== null &&
        typeof parsed === "object" &&
        [
          "FeatureCollection",
          "Feature",
          "Point",
          "MultiPoint",
          "LineString",
          "MultiLineString",
          "Polygon",
          "MultiPolygon",
          "GeometryCollection"
        ].includes(parsed.type)
      );

    } catch {
      return false;
    }

  }

  return extension === "txt" ||
    extension === "csv";

}