import "server-only";

export function sanitizeEditorialContext(
  value: unknown,
  maximum = 4000
): string {

  if (typeof value !== "string") {
    return "";
  }

  return value

    .normalize("NFKC")

    .replace(
      /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g,
      ""
    )

    .replace(
      /<[^>]*>/g,
      " "
    )

    .replace(
      /\bhttps?:\/\/[^\s<>]+/gi,
      "[ПРЕМАХНАТ ЛИНК]"
    )

    .replace(
      /\bwww\.[^\s<>]+/gi,
      "[ПРЕМАХНАТ ЛИНК]"
    )

    .replace(
      /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu,
      "[ПРЕМАХНАТ ИМЕЙЛ]"
    )

    .replace(
      /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
      "[ПРЕМАХНАТ IP АДРЕС]"
    )

    .replace(
      /[-+]?\d{1,3}\.\d{4,}\s*[,; ]\s*[-+]?\d{1,3}\.\d{4,}/g,
      "[ПРЕМАХНАТИ КООРДИНАТИ]"
    )

    .replace(
      /(?:\+359|00359|0)[\s().-]*[1-9](?:[\s().-]*\d){7,8}(?!\d)/g,
      "[ПРЕМАХНАТ ТЕЛЕФОН]"
    )

    .replace(
      /\b\d{10,13}\b/g,
      "[ПРЕМАХНАТ НОМЕР]"
    )

    .replace(
      /(?:^|\n)[^\n]*(?:адрес\s*:|ул\.\s|бул\.\s|ЕГН\s*:|ЛНЧ\s*:|IBAN\s*:)[^\n]*/giu,
      "\n[ПРЕМАХНАТИ ЛИЧНИ ДАННИ]"
    )

    .replace(
      /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g,
      ""
    )

    .trim()
    .slice(0, maximum);
}