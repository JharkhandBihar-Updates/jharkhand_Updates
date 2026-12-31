import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  ArrowLeftCircle, Plus, Gift, Pencil, Trash2, Users, Download, Shuffle, Trophy, X, Upload, Loader2, Search, Phone,
  ChevronUp, ChevronDown, Smartphone, Globe, LayoutGrid, Sparkles, RefreshCw, MessageCircle,
} from "lucide-react";
import { adminApi, errMsg, fmtDay, fmtDateTime, toServer, toInput, fromServer, DEFAULT_ACCENT } from "../lib/campaigns";

const STATE = {
  LIVE: ["Live", "bg-emerald-100 text-emerald-700"],
  SCHEDULED: ["Scheduled", "bg-blue-100 text-blue-700"],
  ENDED: ["Ended", "bg-gray-100 text-gray-600"],
  DISABLED: ["Paused", "bg-amber-100 text-amber-700"],
};
const PLATFORMS = [
  ["APP", "App only", Smartphone],
  ["WEB", "Website only", Globe],
  ["BOTH", "App + Website", LayoutGrid],
];
const FIELD_TYPES = [["text", "Text"], ["textarea", "Long text"], ["phone", "Mobile"], ["email", "Email"], ["number", "Number"], ["checkbox", "Checkbox"]];
const ACCENTS = ["#0F766E", "#047857", "#B45309", "#BE123C", "#6D28D9", "#1D4ED8", "#111827"];
const STANDARD_FIELDS = [
  { key: "name", label: "Full name", type: "text", required: true },
  { key: "mobile", label: "Mobile number", type: "phone", required: true },
  { key: "email", label: "Email address", type: "email", required: true },
  { key: "liked", label: "What did you like about the app?", type: "textarea", required: false },
  { key: "changes", label: "What changes should we make?", type: "textarea", required: false },
  { key: "consent", label: "I agree that my details may be used for this campaign and to contact me if I win.", type: "checkbox", required: true },
];
let uid = 0;
const withIds = (fs) => fs.map((f) => ({ ...f, _id: ++uid }));

export default function AdminCampaigns() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null | {} (new) | campaign
  const [viewing, setViewing] = useState(null); // campaign for entries

  useEffect(() => {
    if (!localStorage.getItem("accessToken")) navigate("/login");
  }, [navigate]);

  const load = useCallback(async () => {
    try {
      setItems((await adminApi.list()) || []);
    } catch (e) {
      toast.error(errMsg(e, "Could not load campaigns"));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const toggle = async (c) => {
    try {
      const u = await adminApi.setEnabled(c.id, !c.enabled);
      setItems((l) => l.map((x) => (x.id === c.id ? u : x)));
      toast.success(u.enabled ? "Campaign turned on" : "Campaign paused");
    } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (c) => {
    if (!window.confirm(`Delete "${c.title}"?\n\nAll ${c.totalEntries || 0} entries and draw history will be deleted permanently. This cannot be undone.`)) return;
    try {
      await adminApi.remove(c.id);
      setItems((l) => l.filter((x) => x.id !== c.id));
      toast.success("Campaign deleted");
    } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="min-h-screen w-full bg-gray-50 text-gray-800">
      <ToastContainer position="top-right" autoClose={2500} />
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between bg-white shadow-sm border-b border-gray-200 p-4 sm:p-6 gap-3">
        <button onClick={() => navigate("/dashboard")} className="flex items-center text-gray-700 hover:text-green-700 font-semibold">
          <ArrowLeftCircle size={26} className="mr-2" /> Dashboard
        </button>
        <div className="text-center">
          <h1 className="text-xl sm:text-2xl font-bold text-green-800">Campaigns & Lucky Draws</h1>
          <p className="text-sm text-gray-500">Posters, timelines, forms, entries and winners — for the app and the website</p>
        </div>
        <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={() => setEditing({})}
          className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-semibold shadow-sm">
          <Plus size={18} /> New campaign
        </motion.button>
      </header>

      <main className="max-w-6xl mx-auto p-4 sm:p-6">
        {loading ? (
          <div className="grid place-items-center py-24"><Loader2 className="animate-spin text-emerald-600" size={36} /></div>
        ) : items.length === 0 ? (
          <div className="text-center py-24">
            <Gift size={52} className="mx-auto text-gray-300" />
            <h2 className="mt-4 text-xl font-bold">No campaigns yet</h2>
            <p className="text-gray-500 mt-1 max-w-md mx-auto">Create a lucky draw, contest or survey. Choose the poster, dates, form fields and where it shows.</p>
            <button onClick={() => setEditing({})} className="mt-6 px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold">Create campaign</button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((c) => {
              const [label, cls] = STATE[c.state] || STATE.ENDED;
              const P = PLATFORMS.find((p) => p[0] === c.platform);
              const PIcon = P?.[2];
              return (
                <motion.div key={c.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                  <button onClick={() => setViewing(c)} className="relative aspect-[16/10] bg-gray-100 overflow-hidden">
                    {c.posterUrl ? <img src={c.posterUrl} alt="" className="w-full h-full object-cover object-top" /> : (
                      <div className="w-full h-full grid place-items-center" style={{ background: c.accentColor || DEFAULT_ACCENT }}><Gift size={44} className="text-amber-200" /></div>
                    )}
                    <span className={`absolute top-3 left-3 text-xs font-bold px-2.5 py-1 rounded-full ${cls}`}>{label}</span>
                    {P && <span className="absolute top-3 right-3 text-xs font-semibold px-2.5 py-1 rounded-full bg-black/60 text-white flex items-center gap-1"><PIcon size={12} />{P[1]}</span>}
                  </button>
                  <div className="p-4 flex-1 flex flex-col">
                    <h3 className="font-bold text-lg leading-snug">{c.title}</h3>
                    <p className="text-xs text-gray-500 mt-1">{fmtDay(c.startAt)} → {fmtDay(c.endAt)}</p>
                    <div className="grid grid-cols-3 mt-4 bg-gray-50 rounded-xl py-2 text-center">
                      <Stat v={c.totalEntries ?? 0} l="Entries" /><Stat v={c.todayEntries ?? 0} l="Today" /><Stat v={c.winners ?? 0} l="Winners" />
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 cursor-pointer text-sm font-semibold">
                        <span onClick={() => toggle(c)} className={`relative w-10 h-6 rounded-full transition ${c.enabled ? "bg-emerald-500" : "bg-gray-300"}`}>
                          <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${c.enabled ? "left-[18px]" : "left-0.5"}`} />
                        </span>
                        {c.enabled ? "On" : "Off"}
                      </label>
                      <div className="flex gap-1.5">
                        <IconBtn onClick={() => setViewing(c)} title="Entries"><Users size={16} /></IconBtn>
                        <IconBtn onClick={() => setEditing(c)} title="Edit"><Pencil size={16} /></IconBtn>
                        <IconBtn onClick={() => remove(c)} title="Delete" danger><Trash2 size={16} /></IconBtn>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </main>

      <AnimatePresence>
        {editing && <Editor key="editor" initial={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
        {viewing && <Entries key="entries" campaign={viewing} onClose={() => { setViewing(null); load(); }} />}
      </AnimatePresence>
    </div>
  );
}

const Stat = ({ v, l }) => (<div><p className="text-lg font-bold">{v}</p><p className="text-[11px] text-gray-500 font-medium">{l}</p></div>);
const IconBtn = ({ children, danger, ...p }) => (
  <button {...p} className={`w-9 h-9 grid place-items-center rounded-lg border transition ${danger ? "border-red-200 text-red-600 hover:bg-red-50" : "border-gray-200 text-gray-700 hover:bg-gray-50"}`}>{children}</button>
);

function Drawer({ title, onClose, children, footer, wide }) {
  return (
    <motion.div className="fixed inset-0 z-50 flex justify-end bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
      <motion.div onMouseDown={(e) => e.stopPropagation()} initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 60, opacity: 0 }} transition={{ type: "spring", damping: 26, stiffness: 260 }}
        className={`h-full w-full ${wide ? "max-w-3xl" : "max-w-2xl"} bg-gray-50 shadow-2xl flex flex-col`}>
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-white border-b">
          <div className="min-w-0">{title}</div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100" aria-label="Close"><X size={20} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="px-5 py-4 bg-white border-t">{footer}</div>}
      </motion.div>
    </motion.div>
  );
}

const Section = ({ title, sub, children }) => (
  <section className="bg-white rounded-2xl border border-gray-100 p-5 mb-4">
    <h3 className="font-bold text-gray-900">{title}</h3>
    {sub && <p className="text-xs text-gray-500 mt-0.5 mb-3">{sub}</p>}
    <div className={sub ? "" : "mt-3"}>{children}</div>
  </section>
);
const inputCls = "w-full rounded-xl border-2 border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white transition";
const Field = ({ label, hint, children }) => (
  <label className="block mb-3"><span className="block text-sm font-semibold text-gray-800 mb-1">{label}</span>{children}{hint && <span className="block text-xs text-gray-500 mt-1">{hint}</span>}</label>
);
const Toggle = ({ label, sub, value, onChange }) => (
  <div className="flex items-center gap-3 py-2">
    <div className="flex-1"><p className="text-sm font-semibold">{label}</p>{sub && <p className="text-xs text-gray-500">{sub}</p>}</div>
    <button type="button" onClick={() => onChange(!value)} className={`relative w-11 h-6 rounded-full transition ${value ? "bg-emerald-500" : "bg-gray-300"}`} aria-pressed={value}>
      <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${value ? "left-[22px]" : "left-0.5"}`} />
    </button>
  </div>
);

function Editor({ initial, onClose, onSaved }) {
  const isNew = !initial.id;
  const now = new Date();
  const week = new Date(now.getTime() + 7 * 86400000);
  week.setHours(23, 59, 0, 0);
  const [f, setF] = useState(() => ({
    title: initial.title || "", badgeLabel: initial.badgeLabel ?? "Lucky Draw", tagline: initial.tagline || "", description: initial.description || "",
    rules: initial.rules || "", posterUrl: initial.posterUrl || "", posterPublicId: initial.posterPublicId || "",
    accentColor: initial.accentColor || DEFAULT_ACCENT, ctaLabel: initial.ctaLabel ?? "Participate now",
    successTitle: initial.successTitle ?? "You're in!",
    successMessage: initial.successMessage ?? "Your entry has been received. Winners will be contacted on their mobile number. Good luck!",
    platform: initial.platform || "APP", enabled: initial.enabled ?? true, showPopup: initial.showPopup ?? true, oneEntryPerMobile: initial.oneEntryPerMobile ?? true,
    startAt: toInput(initial.startAt) || toServer(now).slice(0, 16), endAt: toInput(initial.endAt) || toServer(week).slice(0, 16),
  }));
  const [fields, setFields] = useState(() => withIds(initial.formFields?.length ? initial.formFields : STANDARD_FIELDS));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef();
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));

  const upload = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Please choose an image or GIF");
    if (file.size > 20 * 1024 * 1024) return toast.error("Poster must be under 20 MB");
    setUploading(true);
    try {
      const r = await adminApi.uploadPoster(file);
      setF((o) => ({ ...o, posterUrl: r.url, posterPublicId: r.publicId }));
    } catch (e) { toast.error(errMsg(e, "Upload failed")); } finally { setUploading(false); }
  };
  const duration = (days) => {
    const s = fromServer(f.startAt) || new Date();
    set("endAt", toServer(new Date(s.getTime() + days * 86400000)).slice(0, 16));
  };
  const upd = (id, p) => setFields((l) => l.map((x) => (x._id === id ? { ...x, ...p } : x)));
  const move = (i, d) => setFields((l) => { const j = i + d; if (j < 0 || j >= l.length) return l; const n = [...l]; [n[i], n[j]] = [n[j], n[i]]; return n; });

  const save = async () => {
    if (!f.title.trim()) return toast.error("Please enter a title");
    if (!f.startAt || !f.endAt) return toast.error("Please set the start and end");
    if (fromServer(f.endAt) <= fromServer(f.startAt)) return toast.error("End must be after the start");
    if (!fields.length) return toast.error("Add at least one form field");
    if (fields.some((x) => !x.label.trim())) return toast.error("Every form field needs a label");
    const body = { ...f, startAt: `${f.startAt}:00`, endAt: `${f.endAt}:00`, formFields: fields.map(({ _id, ...x }) => x) };
    setSaving(true);
    try {
      if (isNew) await adminApi.create(body); else await adminApi.update(initial.id, body);
      toast.success(isNew ? "Campaign created" : "Changes saved");
      onSaved();
    } catch (e) { toast.error(errMsg(e, "Could not save")); } finally { setSaving(false); }
  };

  return (
    <Drawer onClose={onClose} title={<h2 className="font-bold text-lg">{isNew ? "New campaign" : "Edit campaign"}</h2>}
      footer={
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-gray-200 font-semibold">Cancel</button>
          <button onClick={save} disabled={saving || uploading} className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white font-bold disabled:opacity-60 flex items-center gap-2">
            {saving && <Loader2 size={16} className="animate-spin" />}{isNew ? "Create campaign" : "Save changes"}
          </button>
        </div>
      }>
      <Section title="Poster" sub="Image or GIF, 4:5 works best (e.g. 1080×1350). Shown in the popup and on the campaign page.">
        <div className="flex gap-4 items-start">
          <div onClick={() => !uploading && fileRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files?.[0]); }}
            className="w-40 shrink-0 aspect-[4/5] rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 grid place-items-center overflow-hidden cursor-pointer hover:border-emerald-400">
            {uploading ? <Loader2 className="animate-spin text-emerald-600" /> : f.posterUrl ? <img src={f.posterUrl} alt="" className="w-full h-full object-cover" /> : (
              <div className="text-center text-emerald-700 text-xs font-semibold px-2"><Upload className="mx-auto mb-1" size={22} />Click or drop poster</div>
            )}
          </div>
          <div className="space-y-2">
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
            <button onClick={() => fileRef.current?.click()} className="px-3 py-2 rounded-lg border border-gray-200 text-sm font-semibold flex items-center gap-2"><Upload size={15} />{f.posterUrl ? "Replace" : "Upload"}</button>
            {f.posterUrl && <button onClick={() => setF((o) => ({ ...o, posterUrl: "", posterPublicId: "" }))} className="px-3 py-2 rounded-lg border border-red-200 text-red-600 text-sm font-semibold flex items-center gap-2"><Trash2 size={15} />Remove</button>}
          </div>
        </div>
      </Section>

      <Section title="Details">
        <Field label="Title *"><input className={inputCls} maxLength={160} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="New Year Lucky Draw" /></Field>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Header badge" hint='Short label on the "Win" pill, e.g. Lucky Draw'><input className={inputCls} maxLength={40} value={f.badgeLabel} onChange={(e) => set("badgeLabel", e.target.value)} /></Field>
          <Field label="Button text"><input className={inputCls} maxLength={60} value={f.ctaLabel} onChange={(e) => set("ctaLabel", e.target.value)} /></Field>
        </div>
        <Field label="Tagline"><input className={inputCls} maxLength={300} value={f.tagline} onChange={(e) => set("tagline", e.target.value)} /></Field>
        <Field label="Description"><textarea className={inputCls} rows={4} maxLength={5000} value={f.description} onChange={(e) => set("description", e.target.value)} /></Field>
        <Field label="Rules & terms" hint="One rule per line"><textarea className={inputCls} rows={6} maxLength={10000} value={f.rules} onChange={(e) => set("rules", e.target.value)} /></Field>
      </Section>

      <Section title="Timeline" sub="The campaign appears and disappears automatically between these times (IST).">
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Starts"><input type="datetime-local" className={inputCls} value={f.startAt} onChange={(e) => set("startAt", e.target.value)} /></Field>
          <Field label="Ends"><input type="datetime-local" className={inputCls} value={f.endAt} onChange={(e) => set("endAt", e.target.value)} /></Field>
        </div>
        <div className="flex flex-wrap gap-2">
          {[["1 day", 1], ["3 days", 3], ["1 week", 7], ["2 weeks", 14], ["1 month", 30]].map(([l, d]) => (
            <button key={l} onClick={() => duration(d)} className="px-3 py-1.5 rounded-full bg-gray-100 hover:bg-gray-200 text-xs font-semibold">{l}</button>
          ))}
        </div>
      </Section>

      <Section title="Where to show">
        <div className="grid grid-cols-3 gap-2 bg-gray-100 p-1 rounded-xl mb-2">
          {PLATFORMS.map(([id, l, Icon]) => (
            <button key={id} onClick={() => set("platform", id)} className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-semibold transition ${f.platform === id ? "bg-emerald-600 text-white shadow" : "text-gray-700"}`}>
              <Icon size={15} />{l}
            </button>
          ))}
        </div>
        <Toggle label="Campaign is on" sub="Turn off to pause without deleting" value={f.enabled} onChange={(v) => set("enabled", v)} />
        <Toggle label="Show poster popup" sub="Once a day when the app or website opens" value={f.showPopup} onChange={(v) => set("showPopup", v)} />
        <Toggle label="One entry per mobile number" value={f.oneEntryPerMobile} onChange={(v) => set("oneEntryPerMobile", v)} />
      </Section>

      <Section title="Entry form" sub="Choose the fields people fill in and which are required.">
        <div className="space-y-2">
          {fields.map((x, i) => (
            <div key={x._id} className="rounded-xl border border-gray-200 p-3 bg-gray-50/60">
              <div className="flex gap-2 items-start">
                <span className="w-6 pt-2.5 text-center text-xs font-bold text-gray-400">{i + 1}</span>
                <input className={`${inputCls} flex-1`} value={x.label} onChange={(e) => upd(x._id, { label: e.target.value })} placeholder="Field label" />
                <select value={x.type} onChange={(e) => upd(x._id, { type: e.target.value })} className={`${inputCls} w-32`}>
                  {FIELD_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div className="flex items-center justify-between mt-2 pl-8">
                <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                  <input type="checkbox" checked={!!x.required} onChange={(e) => upd(x._id, { required: e.target.checked })} className="w-4 h-4 accent-emerald-600" />
                  {x.required ? "Required" : "Optional"}
                </label>
                <div className="flex gap-1">
                  <IconBtn onClick={() => move(i, -1)} disabled={i === 0} title="Move up"><ChevronUp size={15} /></IconBtn>
                  <IconBtn onClick={() => move(i, 1)} disabled={i === fields.length - 1} title="Move down"><ChevronDown size={15} /></IconBtn>
                  <IconBtn onClick={() => setFields((l) => l.filter((y) => y._id !== x._id))} title="Remove" danger><Trash2 size={15} /></IconBtn>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          <button onClick={() => setFields((l) => [...l, ...withIds([{ label: "", type: "text", required: false }])])} className="px-3 py-2 rounded-lg border border-gray-200 text-sm font-semibold flex items-center gap-1.5"><Plus size={15} />Add field</button>
          <button onClick={() => setFields(withIds(STANDARD_FIELDS))} className="px-3 py-2 rounded-lg border border-gray-200 text-sm font-semibold flex items-center gap-1.5"><Sparkles size={15} />Reset to standard</button>
        </div>
      </Section>

      <Section title="Look & messages">
        <Field label="Accent colour">
          <div className="flex flex-wrap items-center gap-2">
            {ACCENTS.map((c) => (
              <button key={c} onClick={() => set("accentColor", c)} className={`w-8 h-8 rounded-full ${f.accentColor === c ? "ring-4 ring-offset-2 ring-gray-900/80" : ""}`} style={{ background: c }} aria-label={c} />
            ))}
            <input type="color" value={/^#[0-9a-f]{6}$/i.test(f.accentColor) ? f.accentColor : DEFAULT_ACCENT} onChange={(e) => set("accentColor", e.target.value.toUpperCase())} className="w-10 h-8 rounded cursor-pointer" />
          </div>
        </Field>
        <Field label="Success title"><input className={inputCls} maxLength={120} value={f.successTitle} onChange={(e) => set("successTitle", e.target.value)} /></Field>
        <Field label="Success message"><textarea className={inputCls} rows={3} maxLength={600} value={f.successMessage} onChange={(e) => set("successMessage", e.target.value)} /></Field>
      </Section>
    </Drawer>
  );
}

const RANGES = [["week", "This week"], ["last7", "Last 7 days"], ["today", "Today"], ["all", "All time"]];
function rangeFor(id, c) {
  const now = new Date();
  const to = new Date(now.getTime() + 60000);
  const sod = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (id === "today") return [sod, to];
  if (id === "last7") return [new Date(now.getTime() - 7 * 86400000), to];
  if (id === "week") { const m = new Date(sod); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return [m, to]; }
  const s = fromServer(c.startAt) || new Date(2020, 0, 1);
  return [new Date(s.getTime() - 86400000), to];
}

function Entries({ campaign, onClose }) {
  const [range, setRange] = useState("week");
  const [winnersOnly, setWinnersOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [data, setData] = useState({ content: [], totalElements: 0, last: true });
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [drawOpen, setDrawOpen] = useState(false);
  const [count, setCount] = useState(3);
  const [drawing, setDrawing] = useState(false);
  const [result, setResult] = useState(null);
  const [open, setOpen] = useState(null);
  const labels = useMemo(() => Object.fromEntries((campaign.formFields || []).map((f) => [f.key, f.label])), [campaign]);

  useEffect(() => { const t = setTimeout(() => setQ(query.trim()), 350); return () => clearTimeout(t); }, [query]);

  const params = useCallback((p) => {
    const [from, to] = rangeFor(range, campaign);
    return { from: toServer(from), to: toServer(to), winnersOnly, q: q || undefined, page: p, size: 50 };
  }, [range, winnersOnly, q, campaign]);

  const load = useCallback(async (p = 0) => {
    setLoading(true);
    try {
      const d = await adminApi.entries(campaign.id, params(p));
      setData((old) => (p === 0 ? d : { ...d, content: [...old.content, ...d.content] }));
      setPage(p);
    } catch (e) { toast.error(errMsg(e, "Could not load entries")); } finally { setLoading(false); }
  }, [campaign, params]);
  useEffect(() => { load(0); }, [load]);

  const exportCsv = async () => {
    try {
      const [from, to] = rangeFor(range, campaign);
      const blob = await adminApi.exportCsv(campaign.id, { from: toServer(from), to: toServer(to), winnersOnly });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `${campaign.slug}-${range}${winnersOnly ? "-winners" : ""}.csv`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) { toast.error(errMsg(e, "Export failed")); }
  };
  const runDraw = async () => {
    const [from, to] = rangeFor(range, campaign);
    setDrawing(true);
    try {
      setResult(await adminApi.draw(campaign.id, { from: toServer(from), to: toServer(to), winners: count, excludePreviousWinners: true }));
      load(0);
    } catch (e) { toast.error(errMsg(e, "Draw failed")); } finally { setDrawing(false); }
  };
  const del = async (e) => {
    if (!window.confirm(`Delete the entry ${e.entryCode} from ${e.name}?`)) return;
    try { await adminApi.deleteEntry(campaign.id, e.id); load(0); } catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <Drawer wide onClose={onClose}
      title={<div><h2 className="font-bold text-lg truncate">{campaign.title}</h2><p className="text-xs text-gray-500">{fmtDay(campaign.startAt)} – {fmtDay(campaign.endAt)}</p></div>}>
      <div className="flex flex-wrap gap-2 mb-3">
        {RANGES.map(([id, l]) => (
          <button key={id} onClick={() => setRange(id)} className={`px-3 py-1.5 rounded-full text-sm font-semibold border ${range === id ? "bg-emerald-600 border-emerald-600 text-white" : "bg-white border-gray-200"}`}>{l}</button>
        ))}
        <button onClick={() => setWinnersOnly(!winnersOnly)} className={`px-3 py-1.5 rounded-full text-sm font-semibold border flex items-center gap-1 ${winnersOnly ? "bg-amber-500 border-amber-500 text-white" : "bg-white border-gray-200"}`}><Trophy size={14} />Winners</button>
      </div>
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <div className="flex-1 flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3">
          <Search size={16} className="text-gray-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, mobile, email or JU- number" className="flex-1 py-2.5 text-sm outline-none bg-transparent" />
          {query && <button onClick={() => setQuery("")}><X size={16} className="text-gray-400" /></button>}
        </div>
        <button onClick={exportCsv} className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white font-semibold text-sm flex items-center justify-center gap-2"><Download size={16} />CSV</button>
        <button onClick={() => { setResult(null); setDrawOpen(true); }} className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center justify-center gap-2"><Shuffle size={16} />Pick winners</button>
      </div>
      <div className="flex items-center justify-between mb-2 text-sm text-gray-500">
        <span><b className="text-gray-900 text-lg">{data.totalElements}</b> {winnersOnly ? "winners" : "entries"}</span>
        <button onClick={() => load(0)} className="flex items-center gap-1 hover:text-gray-900"><RefreshCw size={14} />Refresh</button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {data.content.length === 0 && !loading && <p className="text-center text-gray-500 py-14">No {winnersOnly ? "winners" : "entries"} in this period</p>}
        {data.content.map((e) => {
          const extra = Object.entries(e.answers || {}).filter(([k, v]) => !["name", "full_name", "mobile", "email"].includes(k) && labels[k] && typeof v !== "boolean");
          return (
            <div key={e.id} className={`border-b last:border-b-0 ${e.winner ? "bg-amber-50/70" : ""}`}>
              <button onClick={() => setOpen(open === e.id ? null : e.id)} className="w-full text-left flex items-center gap-3 px-4 py-3 hover:bg-gray-50/80">
                <span className={`w-9 h-9 shrink-0 rounded-full grid place-items-center text-white font-bold ${e.winner ? "bg-amber-500" : "bg-emerald-600"}`}>
                  {e.winner ? <Trophy size={16} /> : (e.name || "?").trim().charAt(0).toUpperCase()}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="flex items-center gap-2"><b className="truncate">{e.name}</b>{e.winner && <span className="text-[10px] font-bold bg-amber-500 text-white px-1.5 py-0.5 rounded">WINNER</span>}</span>
                  <span className="block text-sm text-gray-700 truncate">+91 {e.mobile}{e.email ? ` · ${e.email}` : ""}</span>
                </span>
                <span className="text-right shrink-0">
                  <span className="block font-mono font-bold text-emerald-700 text-sm">{e.entryCode}</span>
                  <span className="block text-xs text-gray-500">{fmtDateTime(e.createdAt)} · {e.platform}</span>
                </span>
              </button>
              {open === e.id && (
                <div className="px-4 pb-4 pl-16 text-sm">
                  {extra.length ? extra.map(([k, v]) => (<div key={k} className="mb-2"><p className="text-xs font-semibold text-gray-500">{labels[k]}</p><p className="text-gray-800 whitespace-pre-line">{String(v)}</p></div>)) : <p className="text-xs text-gray-500 mb-2">No other answers</p>}
                  <div className="flex gap-2">
                    <a href={`tel:+91${e.mobile}`} className="px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1"><Phone size={12} />Call</a>
                    <a href={`https://wa.me/91${e.mobile}`} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1"><MessageCircle size={12} />WhatsApp</a>
                    <button onClick={() => del(e)} className="px-3 py-1.5 rounded-full border border-red-200 text-red-600 text-xs font-semibold flex items-center gap-1"><Trash2 size={12} />Delete</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {loading && <div className="grid place-items-center py-8"><Loader2 className="animate-spin text-emerald-600" /></div>}
      </div>
      {!data.last && !loading && <button onClick={() => load(page + 1)} className="mt-3 w-full py-2.5 rounded-xl border bg-white font-semibold text-sm">Load more</button>}

      <AnimatePresence>
        {drawOpen && (
          <motion.div className="fixed inset-0 z-[60] grid place-items-center bg-black/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={() => !drawing && setDrawOpen(false)}>
            <motion.div onMouseDown={(e) => e.stopPropagation()} initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }} className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl">
              {!result ? (
                <>
                  <h3 className="text-xl font-bold">Lucky draw</h3>
                  <p className="text-sm text-gray-500 mt-1">Picks winners at random from <b>{RANGES.find((r) => r[0] === range)[1].toLowerCase()}</b>'s entries. Each mobile number gets one chance and earlier winners are left out.</p>
                  <p className="text-sm font-semibold mt-5 mb-2">Number of winners</p>
                  <div className="grid grid-cols-4 gap-2">
                    {[1, 3, 5, 10].map((n) => (
                      <button key={n} onClick={() => setCount(n)} className={`py-3 rounded-xl border-2 text-lg font-bold ${count === n ? "bg-amber-600 border-amber-600 text-white" : "border-gray-200"}`}>{n}</button>
                    ))}
                  </div>
                  <button onClick={runDraw} disabled={drawing} className="mt-6 w-full py-3.5 rounded-full bg-amber-600 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-70">
                    {drawing ? <Loader2 className="animate-spin" size={18} /> : <><Sparkles size={18} />Draw {count} winner{count > 1 ? "s" : ""}</>}
                  </button>
                </>
              ) : (
                <>
                  <motion.div initial={{ scale: 0.5, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", damping: 8 }} className="mx-auto w-16 h-16 rounded-full bg-amber-500 grid place-items-center text-white"><Trophy size={30} /></motion.div>
                  <h3 className="text-xl font-bold text-center mt-3">{result.winners.length} winner{result.winners.length > 1 ? "s" : ""} picked</h3>
                  <p className="text-sm text-gray-500 text-center">from {result.draw?.eligibleEntries ?? 0} eligible entries</p>
                  <div className="mt-4 max-h-80 overflow-y-auto divide-y">
                    {result.winners.map((w, i) => (
                      <motion.div key={w.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.1 }} className="flex items-center gap-3 py-2.5">
                        <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-700 grid place-items-center text-sm font-bold">{i + 1}</span>
                        <span className="flex-1 min-w-0"><b className="block truncate">{w.name}</b><span className="text-sm text-gray-600">+91 {w.mobile}</span></span>
                        <span className="font-mono text-sm font-bold text-emerald-700">{w.entryCode}</span>
                      </motion.div>
                    ))}
                  </div>
                  <button onClick={() => setDrawOpen(false)} className="mt-5 w-full py-3 rounded-full bg-amber-600 text-white font-bold">Done</button>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Drawer>
  );
}
