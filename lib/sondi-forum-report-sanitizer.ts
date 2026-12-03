import "server-only";

import sanitizeHtml from "sanitize-html";
import { createHash } from "node:crypto";

const MAX_REPORT_BYTES = 3 * 1024 * 1024;

const allowedTags = [
  "main", "section", "article", "div", "span",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "p", "br", "hr", "strong", "b", "em", "i",
  "small", "sub", "sup", "mark",
  "ul", "ol", "li", "dl", "dt", "dd",
  "table", "thead", "tbody", "tfoot",
  "tr", "td", "th", "caption", "colgroup", "col",
  "figure", "figcaption", "img",
  "details", "summary", "blockquote", "pre",
  "svg", "g", "path", "rect", "circle",
  "ellipse", "line", "polyline", "polygon",
  "text", "tspan", "title", "desc"
];

const blockedTags = [
  "script", "style", "iframe", "object", "embed",
  "form", "button", "input", "select", "textarea",
  "noscript", "template", "audio", "video",
  "foreignObject", "foreignobject",
  "animate", "animateMotion", "animateTransform",
  "set", "use"
];

const safeStyleValue =
  /^(?!.*(?:url\s*\(|expression\s*\(|javascript|@import|\\|[<>]))[a-zA-Z0-9\s#.,%()+\-/'"]{1,500}$/i;

const styleProperties = [
  "color", "background", "background-color",
  "border", "border-color", "border-width",
  "border-style", "border-radius",
  "border-top", "border-right",
  "border-bottom", "border-left",
  "border-collapse", "border-spacing",
  "padding", "padding-top", "padding-right",
  "padding-bottom", "padding-left",
  "margin", "margin-top", "margin-right",
  "margin-bottom", "margin-left",
  "width", "min-width", "max-width",
  "height", "min-height", "max-height",
  "font-size", "font-family", "font-weight",
  "font-style", "line-height", "letter-spacing",
  "text-align", "text-decoration",
  "white-space", "overflow-wrap", "word-break",
  "vertical-align", "display",
  "grid-template-columns", "grid-template-rows",
  "grid-column", "grid-row",
  "gap", "row-gap", "column-gap",
  "flex", "flex-direction", "flex-wrap",
  "flex-grow", "flex-shrink", "flex-basis",
  "align-items", "align-self", "justify-content",
  "box-sizing", "box-shadow",
  "fill", "stroke", "stroke-width",
  "opacity", "transform", "transform-origin"
];

const allowedStyles = Object.fromEntries(
  styleProperties.map(property => [
    property,
    [safeStyleValue]
  ])
);

const rasterDataImage =
  /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/i;

export function sanitizeForumReport(input: unknown) {

  if (
    typeof input !== "string" ||
    Buffer.byteLength(input, "utf8") < 100 ||
    Buffer.byteLength(input, "utf8") > MAX_REPORT_BYTES
  ) {
    throw new Error("FORUM_REPORT_SIZE_INVALID");
  }

  const clean = sanitizeHtml(input, {

    allowedTags,

    nonTextTags: blockedTags,

    disallowedTagsMode: "discard",

    allowedAttributes: {

      "*": ["style", "dir", "lang"],

      img: ["src", "alt", "width", "height"],

      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan", "scope"],
      col: ["span"],

      svg: [
        "xmlns", "viewBox", "width", "height",
        "preserveAspectRatio"
      ],

      g: ["transform", "fill", "stroke"],

      path: [
        "d", "fill", "stroke",
        "stroke-width", "transform"
      ],

      rect: [
        "x", "y", "width", "height",
        "rx", "ry", "fill", "stroke",
        "stroke-width", "transform"
      ],

      circle: [
        "cx", "cy", "r", "fill",
        "stroke", "stroke-width"
      ],

      ellipse: [
        "cx", "cy", "rx", "ry",
        "fill", "stroke", "stroke-width"
      ],

      line: [
        "x1", "y1", "x2", "y2",
        "stroke", "stroke-width"
      ],

      polygon: ["points", "fill", "stroke"],
      polyline: ["points", "fill", "stroke"],

      text: [
        "x", "y", "dx", "dy",
        "fill", "font-size", "font-weight",
        "text-anchor", "transform"
      ],

      tspan: [
        "x", "y", "dx", "dy", "fill",
        "font-size", "font-weight"
      ],

      details: ["open"]

    },

    allowedStyles: {
      "*": allowedStyles
    },

    allowedSchemes: [],

    allowedSchemesByTag: {
      img: ["data"]
    },

    allowedSchemesAppliedToAttributes: [
      "src", "href", "xlink:href"
    ],

    allowProtocolRelative: false,

    parser: {
      lowerCaseTags: false,
      lowerCaseAttributeNames: false
    },

    transformTags: {

      "*": (tagName, attribs) => {

        const attributes = { ...attribs };

        for (const [name, value] of Object.entries(attributes)) {

          if (
            /^on/i.test(name) ||
            /^(?:href|xlink:href|srcset|id|class)$/i.test(name)
          ) {
            delete attributes[name];
            continue;
          }

          if (
            name !== "src" &&
            name !== "style" &&
            /(?:url\s*\(|javascript\s*:|expression\s*\()/i.test(value)
          ) {
            delete attributes[name];
          }

        }

        if (tagName === "img") {

          if (
            !attributes.src ||
            !rasterDataImage.test(attributes.src)
          ) {
            delete attributes.src;
          }

        }

        return {
          tagName,
          attribs: attributes
        };

      }

    }

  }).trim();

  const bytes = Buffer.byteLength(clean, "utf8");

  if (bytes < 100 || bytes > MAX_REPORT_BYTES) {
    throw new Error("FORUM_REPORT_SANITIZED_SIZE_INVALID");
  }

  const plainText = sanitizeHtml(clean, {
    allowedTags: [],
    allowedAttributes: {}
  }).replace(/\s+/g, " ").trim();

  if (plainText.length < 20) {
    throw new Error("FORUM_REPORT_CONTENT_INVALID");
  }

  return {
    html: clean,
    bytes,
    hash: createHash("sha256")
      .update(clean, "utf8")
      .digest("hex")
  };

}

export const FORUM_REPORT_CSP = [
  "default-src 'none'",
  "script-src 'none'",
  "style-src 'unsafe-inline'",
  "img-src data:",
  "font-src 'none'",
  "connect-src 'none'",
  "object-src 'none'",
  "frame-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'self'",
  "sandbox"
].join("; ");