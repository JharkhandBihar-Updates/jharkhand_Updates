import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import {
  ArrowUp, ArrowDown, Trash2, Type, Heading2, ImagePlus, Link2, Quote, Loader2, X,
} from "lucide-react";
import { FaYoutube, FaXTwitter, FaFacebook, FaInstagram } from "react-icons/fa6";
import { API_BASE, FONT_OPTIONS, fontFor, detectProvider, isHttpUrl } from "./newsContent";

export const newBlockId = () => `b_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

const PROVIDER_META = {
  youtube: { Icon: FaYoutube, color: "#ef4444", label: "YouTube video" },
  twitter: { Icon: FaXTwitter, color: "#111827", label: "X (Twitter) post" },
  facebook: { Icon: FaFacebook, color: "#1877f2", label: "Facebook post" },
  instagram: { Icon: FaInstagram, color: "#d62976", label: "Instagram post" },
  link: { Icon: Link2, color: "#6b7280", label: "Link preview" },
};

/** Textarea that grows with its content. */
function AutoTextarea({ className, value, onChange, onFocus, placeholder, style }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea ref={ref} rows={1} value={value || ""} onChange={(e) => onChange(e.target.value)} onFocus={onFocus}
      placeholder={placeholder} style={style}
      className={`w-full resize-none overflow-hidden bg-transparent outline-none placeholder:text-gray-400 ${className}`} />
  );
}

/**
 * Block editor for a news article. New blocks go right below the block the author last
 * focused, so images and embeds can be placed between paragraphs.
 */
export default function NewsBlockEditor({ blocks, setBlocks, fontStyle, setFontStyle, token }) {
  const [focusedId, setFocusedId] = useState(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLoading, setLinkLoading] = useState(false);
  const fileRef = useRef(null);
  const font = fontFor(fontStyle);

  const insert = (block) => {
    setBlocks((prev) => {
      const i = prev.findIndex((b) => b.id === focusedId);
      const at = i === -1 ? prev.length : i + 1;
      return [...prev.slice(0, at), block, ...prev.slice(at)];
    });
    setFocusedId(block.id);
    return block.id;
  };
  const update = (id, patch) => setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const remove = (id) => setBlocks((prev) => prev.filter((b) => b.id !== id));
  const move = (id, dir) =>
    setBlocks((prev) => {
      const i = prev.findIndex((b) => b.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const onImagePicked = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Please choose an image file");
    if (file.size > 15 * 1024 * 1024) return toast.error("Image must be smaller than 15 MB");
    const localUrl = URL.createObjectURL(file);
    const dims = await new Promise((res) => {
      const img = new Image();
      img.onload = () => res({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => res({});
      img.src = localUrl;
    });
    const id = insert({ id: newBlockId(), type: "image", localUrl, uploading: true, caption: "", ...dims });
    try {
      const form = new FormData();
      form.append("image", file);
      const r = await axios.post(`${API_BASE}/state-news/upload-image`, form, {
        headers: { "Content-Type": "multipart/form-data", Authorization: `Bearer ${token}` },
      });
      update(id, { url: r.data.data.url, publicId: r.data.data.publicId, uploading: false });
    } catch (err) {
      remove(id);
      toast.error(err.response?.data?.message || "Image upload failed. Please try again.");
    }
  };

  const addEmbed = async () => {
    const url = linkUrl.trim();
    if (!isHttpUrl(url)) return toast.error("Paste a full link starting with https://");
    setLinkLoading(true);
    let preview = {};
    try {
      const r = await axios.get(`${API_BASE}/link-preview`, { params: { url }, headers: { Authorization: `Bearer ${token}` } });
      const { url: _u, provider: _p, ...rest } = r.data.data || {};
      preview = rest;
    } catch (err) {
      if (err.response?.status === 400) {
        setLinkLoading(false);
        return toast.error(err.response?.data?.message || "This link cannot be embedded");
      }
      // Preview service unreachable: still embed it, readers get a plain link card
    }
    setLinkLoading(false);
    setLinkOpen(false);
    setLinkUrl("");
    insert({ id: newBlockId(), type: "embed", url, provider: detectProvider(url), preview });
  };

  const actionBtn = "w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center disabled:opacity-30";
  const toolBtn = "flex items-center gap-2 px-3 py-2 rounded-xl bg-green-50 border border-green-200 text-green-800 text-sm font-semibold hover:bg-green-100 transition";

  const renderBody = (b) => {
    const onFocus = () => setFocusedId(b.id);
    if (b.type === "paragraph") {
      return <AutoTextarea className="text-[17px] leading-8 text-gray-900 min-h-[64px]" style={{ fontFamily: font.family }}
        value={b.text} onChange={(t) => update(b.id, { text: t })} onFocus={onFocus} placeholder="Write the paragraph..." />;
    }
    if (b.type === "heading") {
      return (
        <div>
          <AutoTextarea className={`${b.level === 3 ? "text-lg" : "text-2xl"} font-bold text-gray-900`} style={{ fontFamily: font.family }}
            value={b.text} onChange={(t) => update(b.id, { text: t })} onFocus={onFocus} placeholder="Write a subheading..." />
          <div className="flex gap-2 mt-2">
            {[2, 3].map((lv) => (
              <button key={lv} type="button" onClick={() => update(b.id, { level: lv })}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${b.level === lv ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-500"}`}>
                {lv === 2 ? "H2 · Large" : "H3 · Small"}
              </button>
            ))}
          </div>
        </div>
      );
    }
    if (b.type === "quote") {
      return (
        <div className="border-l-4 border-green-500 pl-3">
          <AutoTextarea className="text-[17px] leading-8 italic text-gray-900" style={{ fontFamily: font.family }}
            value={b.text} onChange={(t) => update(b.id, { text: t })} onFocus={onFocus} placeholder="Quoted statement..." />
          <input value={b.cite || ""} onChange={(e) => update(b.id, { cite: e.target.value })} onFocus={onFocus}
            placeholder="Who said it? (optional)" className="w-full mt-1 text-sm text-gray-700 outline-none bg-transparent placeholder:text-gray-400" />
        </div>
      );
    }
    if (b.type === "image") {
      return (
        <div>
          <div className="relative">
            <img src={b.url || b.localUrl} alt="" className="w-full max-h-[420px] object-contain rounded-xl bg-gray-100" />
            {b.uploading && (
              <div className="absolute inset-0 rounded-xl bg-black/45 flex flex-col items-center justify-center text-white text-sm font-semibold gap-2">
                <Loader2 className="animate-spin" /> Uploading...
              </div>
            )}
          </div>
          <input value={b.caption || ""} onChange={(e) => update(b.id, { caption: e.target.value })} onFocus={onFocus}
            placeholder="Add a caption (optional)" className="w-full mt-2 py-1.5 text-sm text-gray-700 border-b border-gray-100 outline-none bg-transparent placeholder:text-gray-400" />
        </div>
      );
    }
    if (b.type === "embed") {
      const meta = PROVIDER_META[b.provider] || PROVIDER_META.link;
      const p = b.preview || {};
      const { Icon } = meta;
      const title = (b.provider === "youtube" || b.provider === "link") && p.title ? p.title : b.url;
      return (
        <button type="button" onClick={onFocus} className="w-full flex text-left rounded-xl border border-gray-200 overflow-hidden">
          {p.image && <img src={p.image} alt="" className="w-28 h-24 object-cover bg-gray-100 shrink-0" />}
          <div className="p-3 min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-bold text-gray-500"><Icon size={14} style={{ color: meta.color }} /> {p.siteName || meta.label}</p>
            <p className="mt-1 text-sm font-semibold text-gray-900 line-clamp-2">{title}</p>
            <p className="mt-0.5 text-xs text-gray-400 truncate">{b.url}</p>
          </div>
        </button>
      );
    }
    return null;
  };

  const labelFor = (b) =>
    b.type === "heading" ? (b.level === 3 ? "Subheading (small)" : "Subheading")
      : b.type === "embed" ? (PROVIDER_META[b.provider] || PROVIDER_META.link).label
        : b.type.charAt(0).toUpperCase() + b.type.slice(1);

  return (
    <div>
      {/* Font */}
      <p className="font-semibold text-gray-700 mb-2">Article font</p>
      <div className="flex flex-wrap gap-2 mb-5">
        {FONT_OPTIONS.map((f) => (
          <button key={f.key} type="button" onClick={() => setFontStyle(f.key)}
            className={`px-4 py-2 rounded-xl border-2 text-center min-w-[84px] transition ${f.key === font.key ? "border-green-500 bg-green-50 text-green-800" : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"}`}>
            <span className="block text-lg font-bold" style={{ fontFamily: f.family }}>Aa अ</span>
            <span className="block text-[11px] font-semibold opacity-70">{f.label}</span>
          </button>
        ))}
      </div>

      {/* Blocks */}
      <p className="font-semibold text-gray-700 mb-2">Article body *</p>
      {blocks.length === 0 && (
        <p className="text-sm text-gray-400 mb-3">Start with a paragraph, then add subheadings, images and embeds where you need them.</p>
      )}
      <div className="space-y-3">
        {blocks.map((b, i) => (
          <div key={b.id} className={`rounded-2xl border-2 bg-white p-3 transition ${b.id === focusedId ? "border-green-500" : "border-gray-100"}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold tracking-wider text-gray-400 uppercase">{labelFor(b)}</span>
              <div className="flex gap-1">
                <button type="button" className={actionBtn} disabled={i === 0} onClick={() => move(b.id, -1)} title="Move up"><ArrowUp size={15} /></button>
                <button type="button" className={actionBtn} disabled={i === blocks.length - 1} onClick={() => move(b.id, 1)} title="Move down"><ArrowDown size={15} /></button>
                <button type="button" className={actionBtn} onClick={() => remove(b.id)} title="Remove"><Trash2 size={15} className="text-red-500" /></button>
              </div>
            </div>
            {renderBody(b)}
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <p className="text-xs text-gray-400 mt-3 mb-2">{focusedId ? "New items are added below the selected block" : "New items are added at the end"}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={toolBtn} onClick={() => insert({ id: newBlockId(), type: "paragraph", text: "" })}><Type size={16} /> Paragraph</button>
        <button type="button" className={toolBtn} onClick={() => insert({ id: newBlockId(), type: "heading", level: 2, text: "" })}><Heading2 size={16} /> Subheading</button>
        <button type="button" className={toolBtn} onClick={() => fileRef.current?.click()}><ImagePlus size={16} /> Image</button>
        <button type="button" className={toolBtn} onClick={() => setLinkOpen(true)}><FaYoutube size={16} /> Embed / Link</button>
        <button type="button" className={toolBtn} onClick={() => insert({ id: newBlockId(), type: "quote", text: "", cite: "" })}><Quote size={16} /> Quote</button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onImagePicked} />
      </div>

      {/* Embed dialog */}
      {linkOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => !linkLoading && setLinkOpen(false)}>
          <div className="w-full max-w-md bg-white rounded-2xl p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <h3 className="text-lg font-bold text-gray-900">Embed a link</h3>
              <button type="button" onClick={() => setLinkOpen(false)} className="text-gray-400 hover:text-gray-700"><X size={20} /></button>
            </div>
            <p className="text-sm text-gray-500 mt-1">YouTube, X (Twitter), Facebook, Instagram or any news/web link. Its featured image or video is shown in the article.</p>
            <input autoFocus type="url" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addEmbed(); } }}
              placeholder="https://..." className="w-full mt-4 border-2 border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-green-500" />
            <div className="flex justify-end gap-2 mt-4">
              <button type="button" onClick={() => setLinkOpen(false)} className="px-4 py-2 rounded-xl text-gray-600 font-semibold hover:bg-gray-100">Cancel</button>
              <button type="button" onClick={addEmbed} disabled={linkLoading}
                className="px-5 py-2 rounded-xl bg-green-600 text-white font-bold min-w-[84px] flex justify-center disabled:opacity-70">
                {linkLoading ? <Loader2 className="animate-spin" size={20} /> : "Add"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
