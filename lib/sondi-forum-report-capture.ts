"use client";

export type ForumReportKind =
  "groundwater" |
  "mineral_water" |
  "lithology";

const MAX_BYTES = 3 * 1024 * 1024;
const MAX_NODES = 18000;

const reportNames: Record<ForumReportKind, string> = {
  groundwater: "Анализ за подземни води",
  mineral_water: "Анализ за минерални води",
  lithology: "Литоложки анализ"
};

const excluded = [
  "script", "style", "link", "meta",
  "iframe", "object", "embed",
  "input", "textarea", "select",
  "button", "form",
  "nav", "footer", "header",
  "noscript", "template",
  "video", "audio",
  ".sondi-analysis-toolbar",
  "[data-sondi-private]",
  "[aria-hidden='true']",
  "[hidden]"
].join(",");

const properties = [
  "color",
  "background-color",
  "border-top",
  "border-bottom",
  "border-left",
  "border-right",
  "border-radius",
  "border-collapse",
  "padding-top",
  "padding-bottom",
  "padding-left",
  "padding-right",
  "margin-top",
  "margin-bottom",
  "margin-left",
  "margin-right",
  "font-size",
  "font-weight",
  "font-style",
  "line-height",
  "text-align",
  "text-decoration",
  "white-space",
  "vertical-align",
  "display",
  "grid-template-columns",
  "gap",
  "flex-direction",
  "flex-wrap",
  "align-items",
  "justify-content",
  "fill",
  "stroke",
  "stroke-width",
  "opacity"
];

const inherited = new Set([
  "color",
  "font-size",
  "font-weight",
  "font-style",
  "line-height",
  "text-align",
  "white-space"
]);

const safeAttributes = new Set([
  "colspan", "rowspan", "scope",
  "span", "alt",
  "width", "height",
  "xmlns", "viewBox",
  "preserveAspectRatio",
  "x", "y", "x1", "x2", "y1", "y2",
  "cx", "cy", "r", "rx", "ry",
  "dx", "dy",
  "d", "points",
  "fill", "stroke", "stroke-width",
  "transform", "text-anchor",
  "font-size", "font-weight",
  "open", "dir", "lang"
]);

function getReportRoots(kind: ForumReportKind): Element[] {

  const visible = (element: Element) =>
    element.getBoundingClientRect().width > 0 &&
    element.getBoundingClientRect().height > 0;

  if (kind === "groundwater") {

    const grids = Array.from(
      document.querySelectorAll(".sondi-pro-grid")
    ).filter(visible);

    if (grids.length) return grids;

  }

  if (kind === "lithology") {

    const report = document.querySelector(
      ".sondi-lithology-print-report"
    );

    if (report && visible(report)) return [report];

  }

  const main = document.querySelector("main");

  return main && visible(main) ? [main] : [];

}

function getRasterCopy(
  source: HTMLImageElement | HTMLCanvasElement
): HTMLImageElement | null {

  try {

    const width =
      source instanceof HTMLImageElement
        ? source.naturalWidth
        : source.width;

    const height =
      source instanceof HTMLImageElement
        ? source.naturalHeight
        : source.height;

    if (!width || !height) return null;

    const scale = Math.min(
      1,
      1600 / Math.max(width, height)
    );

    const canvas = document.createElement("canvas");

    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));

    const context = canvas.getContext("2d");

    if (!context) return null;

    context.drawImage(
      source,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const data = canvas.toDataURL("image/webp", 0.85);

    if (
      !/^data:image\/(?:png|jpeg|webp);base64,/.test(data) ||
      data.length > 1000000
    ) {
      return null;
    }

    const image = document.createElement("img");

    image.src = data;

    image.alt =
      source instanceof HTMLImageElement
        ? source.alt
        : "Графика от анализа";

    image.style.maxWidth = "100%";
    image.style.height = "auto";

    return image;

  } catch {

    // Unavailable or cross-origin raster data.
    // Never fetch additional remote resources.

    return null;

  }

}

export function captureForumReport(
  kind: ForumReportKind
) {

  const roots = getReportRoots(kind);

  if (!roots.length) {
    throw new Error(
      "Анализът още не е зареден."
    );
  }

  const container = document.createElement("article");

  container.style.color = "#173f48";
  container.style.backgroundColor = "#ffffff";
  container.style.padding = "18px";
  container.style.fontSize = "14px";
  container.style.lineHeight = "1.5";
  container.style.maxWidth = "1500px";
  container.style.marginLeft = "auto";
  container.style.marginRight = "auto";

  const heading = document.createElement("h1");

  heading.textContent = reportNames[kind];

  heading.style.fontSize = "24px";
  heading.style.color = "#14596a";

  container.appendChild(heading);

  let nodes = 0;
  let rasterImages = 0;
  let omittedImages = 0;

  function copy(
    node: Node,
    parentStyle?: CSSStyleDeclaration,
    root = false
  ): Node | null {

    nodes++;

    if (nodes > MAX_NODES) {
      throw new Error(
        "Анализът е прекалено голям за споделяне."
      );
    }

    if (node.nodeType === Node.TEXT_NODE) {

      return document.createTextNode(
        node.textContent ?? ""
      );

    }

    if (!(node instanceof Element)) return null;

    if (!root && node.matches(excluded)) {
      return null;
    }

    const computed = window.getComputedStyle(node);

    if (
      !root &&
      (
        computed.display === "none" ||
        computed.visibility === "hidden"
      )
    ) {
      return null;
    }

    if (
      node instanceof HTMLImageElement ||
      node instanceof HTMLCanvasElement
    ) {

      const image = getRasterCopy(node);

      if (image) {
        rasterImages++;
      } else {
        omittedImages++;
      }

      return image;

    }

    let clone: Element;

    if (node.tagName.toLowerCase() === "a") {

      clone = document.createElement("span");

    } else {

      clone = node.cloneNode(false) as Element;

    }

    for (const attr of Array.from(clone.attributes)) {

      if (!safeAttributes.has(attr.name)) {
        clone.removeAttribute(attr.name);
      }

    }

    const style =
      clone instanceof HTMLElement ||
      clone instanceof SVGElement
        ? clone.style
        : null;

    if (style) {

      for (const property of properties) {

        const value = computed
          .getPropertyValue(property)
          .trim();

        if (!value) continue;

        if (
          /url\s*\(|expression\s*\(|javascript:/i
            .test(value)
        ) {
          continue;
        }

        if (
          parentStyle &&
          inherited.has(property) &&
          value === parentStyle
            .getPropertyValue(property)
            .trim()
        ) {
          continue;
        }

        style.setProperty(property, value);

      }

      if (root) {

        style.width = "100%";
        style.maxWidth = "100%";
        style.height = "auto";

      }

      if (
        node.classList.contains("sondi-pro-card")
      ) {

        style.height = "auto";
        style.maxHeight = "none";
        style.minWidth = "0";

      }

    }

    for (const child of Array.from(node.childNodes)) {

      const copied = copy(child, computed);

      if (copied) clone.appendChild(copied);

    }

    return clone;

  }

  for (const root of roots) {

    const copied = copy(root, undefined, true);

    if (copied) container.appendChild(copied);

  }

  const text = (container.textContent ?? "")
    .replace(/\s+/g, " ")
    .trim();

  if (text.length < 50) {
    throw new Error(
      "Анализът не съдържа достатъчно данни."
    );
  }

  const html = container.outerHTML;

  const bytes = new TextEncoder()
    .encode(html)
    .byteLength;

  if (bytes > MAX_BYTES) {
    throw new Error(
      "Графичното копие надхвърля допустимия размер."
    );
  }

  const sections = Array.from(
    container.querySelectorAll("h2,h3")
  )
    .map(element =>
      (element.textContent ?? "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 120)
    )
    .filter(Boolean);

  return {

    kind,

    title: reportNames[kind],

    html,

    bytes,

    summary: {

      sections: Array.from(
        new Set(sections)
      ).slice(0, 6)

    },

    diagnostics: {

      nodes,
      rasterImages,
      omittedImages,
      rootCount: roots.length

    }

  };

}