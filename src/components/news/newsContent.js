// Rich news article helpers (same format as the mobile app and NewsContentService on the backend).
//
// An article body is a JSON array of blocks:
//   { type: 'paragraph', text }
//   { type: 'heading', level: 2 | 3, text }
//   { type: 'quote', text, cite? }
//   { type: 'image', url, caption?, width?, height? }
//   { type: 'embed', url, provider: 'youtube'|'twitter'|'facebook'|'instagram'|'link',
//     preview?: { title, description, image, video, siteName, videoId } }

export const API_BASE = "https://api.jharkhandbiharupdates.com/api/v1";

// Same keys as the app. Families are loaded from Google Fonts in index.html.
export const FONT_OPTIONS = [
  { key: "default", label: "Default", family: "inherit" },
  { key: "hind", label: "Hind", family: "'Hind', 'Noto Sans Devanagari', sans-serif" },
  { key: "mukta", label: "Mukta", family: "'Mukta', 'Noto Sans Devanagari', sans-serif" },
  { key: "serif", label: "Serif", family: "'Noto Serif Devanagari', Georgia, serif" },
];

export const fontFor = (key) => FONT_OPTIONS.find((f) => f.key === key) || FONT_OPTIONS[0];

const YT_ID = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;
const X_STATUS = /(?:twitter|x)\.com\/[^/]+\/status(?:es)?\/(\d+)/i;
const IG_POST = /instagram\.com\/(?:p|reel|tv)\/([A-Za-z0-9_-]+)/i;

export const youtubeId = (url = "") => (YT_ID.exec(url) || [])[1] || null;
export const instagramId = (url = "") => (IG_POST.exec(url) || [])[1] || null;

export const detectProvider = (url = "") => {
  if (youtubeId(url)) return "youtube";
  if (X_STATUS.test(url)) return "twitter";
  if (/^https?:\/\/([a-z0-9-]+\.)*(facebook\.com|fb\.watch|fb\.com)\//i.test(url)) return "facebook";
  if (instagramId(url)) return "instagram";
  return "link";
};

export const isFacebookVideo = (url = "") => /(\/videos\/|\/watch|fb\.watch|\/reel\/|\/share\/v\/)/i.test(url);

export const isHttpUrl = (s = "") => /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(s.trim());

export const parseBlocks = (json) => {
  if (!json) return null;
  try {
    const arr = typeof json === "string" ? JSON.parse(json) : json;
    return Array.isArray(arr) && arr.length ? arr : null;
  } catch {
    return null;
  }
};

/** Plain text stored in `content` (lists, search, share snippets, older app versions). */
export const blocksToPlainText = (blocks = []) =>
  blocks
    .map((b) => {
      if (b.type === "paragraph" || b.type === "heading") return b.text || "";
      if (b.type === "quote") return b.text ? `“${b.text}”` : "";
      if (b.type === "image") return b.caption || "";
      if (b.type === "embed") return b.url || "";
      return "";
    })
    .map((t) => t.trim())
    .filter(Boolean)
    .join("\n\n");

/** Blocks ready to send: trims text, drops empty/unfinished blocks and editor-only fields. */
/** Copy of an object without the given keys. */
export const omit = (obj, keys) => Object.fromEntries(Object.entries(obj).filter(([k]) => !keys.includes(k)));

const EDITOR_ONLY = ["id", "uploading", "localUrl", "publicId"];

export const cleanBlocks = (blocks = []) =>
  blocks
    .map((raw) => {
      const b = omit(raw, EDITOR_ONLY);
      if (b.type === "paragraph" || b.type === "heading" || b.type === "quote") {
        const text = (b.text || "").trim();
        if (!text) return null;
        return { ...b, text, ...(b.cite ? { cite: b.cite.trim() } : {}) };
      }
      if (b.type === "image") return b.url ? { ...b, caption: (b.caption || "").trim() || undefined } : null;
      if (b.type === "embed") return b.url ? b : null;
      return null;
    })
    .filter(Boolean);

/** SEO URL when the article has a slug, otherwise the old id URL. */
export const newsPath = (news) =>
  news?.slug ? `/news/${news.slug}` : `/statenews/details/${news?.id}`;
