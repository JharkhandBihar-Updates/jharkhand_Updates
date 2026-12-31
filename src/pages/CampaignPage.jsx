import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronUp, FileText, Gift, Loader2, Lock, PenLine, AlertCircle } from "lucide-react";
import {
  fetchCampaignBySlug, submitEntry, markEntered, getEntered, errMsg, fmtDay, timeLeft, normaliseMobile, validateEntry, DEFAULT_ACCENT,
} from "../lib/campaigns";

export default function CampaignPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [c, setC] = useState(null);
  const [state, setState] = useState("loading"); // loading | ready | missing
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [done, setDone] = useState(null);
  const [rulesOpen, setRulesOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchCampaignBySlug(slug)
      .then((data) => {
        if (!alive) return;
        if (!data || data.platform === "APP" || !data.live) return setState("missing");
        setC(data);
        setDone(getEntered(data.id));
        setState("ready");
      })
      .catch(() => alive && setState("missing"));
    return () => { alive = false; };
  }, [slug]);

  const accent = c?.accentColor || DEFAULT_ACCENT;
  const fields = c?.formFields || [];
  const rules = useMemo(
    () => (c?.rules || "").split("\n").map((r) => r.replace(/^\s*[-•*\d.)]+\s*/, "").trim()).filter(Boolean),
    [c]
  );

  const set = (k, v) => {
    setValues((o) => ({ ...o, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
    setServerError("");
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = validateEntry(fields, values);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    try {
      const answers = {};
      fields.forEach((f) => {
        const v = values[f.key];
        if (f.type === "checkbox") answers[f.key] = !!v;
        else if (v != null && String(v).trim()) answers[f.key] = f.type === "phone" ? normaliseMobile(v) : String(v).trim();
      });
      const res = await submitEntry(c.id, answers);
      markEntered(c.id, res?.entryCode);
      setDone(res?.entryCode || "done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      if (err?.response?.status === 409) {
        markEntered(c.id, "already");
        setDone("already");
      } else setServerError(errMsg(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (state === "loading")
    return <div className="min-h-[70vh] grid place-items-center"><Loader2 className="animate-spin text-emerald-600" size={36} /></div>;

  if (state === "missing")
    return (
      <div className="min-h-[70vh] grid place-items-center px-6 text-center">
        <div>
          <Gift size={56} className="mx-auto text-gray-300" />
          <h1 className="mt-4 text-2xl font-bold text-gray-900">This campaign has ended</h1>
          <p className="mt-2 text-gray-500">New offers and lucky draws are coming soon.</p>
          <button onClick={() => navigate("/")} className="mt-6 px-5 py-2.5 rounded-full bg-emerald-600 text-white font-semibold">Back to news</button>
        </div>
      </div>
    );

  const input = "w-full rounded-xl border-2 border-gray-200 bg-gray-50 px-3.5 py-3 text-[15px] outline-none transition focus:bg-white";

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet>
        <title>{c.title} | Jharkhand Updates</title>
        {c.tagline && <meta name="description" content={c.tagline} />}
        {c.posterUrl && <meta property="og:image" content={c.posterUrl} />}
      </Helmet>
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-gray-100">
        <div className="max-w-5xl mx-auto flex items-center gap-3 px-4 h-14">
          <button onClick={() => navigate(-1)} className="p-1.5 rounded-full hover:bg-gray-100" aria-label="Back"><ArrowLeft size={22} /></button>
          <span className="font-bold text-gray-900">{c.badgeLabel || "Campaign"}</span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 grid md:grid-cols-[minmax(0,420px)_1fr] gap-6 md:gap-10 items-start">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="md:sticky md:top-20">
          {c.posterUrl && <img src={c.posterUrl} alt={c.title} className="w-full aspect-[4/5] object-cover rounded-3xl shadow-xl bg-gray-200" />}
        </motion.div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold" style={{ color: accent, background: accent + "1A" }}>
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: accent }} /> {timeLeft(c.endAt)}
            </span>
            <span className="text-xs text-gray-500 font-medium">{fmtDay(c.startAt)} – {fmtDay(c.endAt)}</span>
          </div>
          <h1 className="mt-3 text-3xl font-bold text-gray-900 leading-tight">{c.title}</h1>
          {c.tagline && <p className="mt-1 text-lg text-gray-500">{c.tagline}</p>}
          {c.description && <p className="mt-3 text-gray-700 leading-relaxed whitespace-pre-line">{c.description}</p>}

          {rules.length > 0 && (
            <section className="mt-5 rounded-2xl bg-white border border-gray-100 p-5">
              <button onClick={() => setRulesOpen(!rulesOpen)} className="w-full flex items-center gap-3">
                <span className="w-8 h-8 rounded-lg grid place-items-center" style={{ background: accent + "1A", color: accent }}><FileText size={17} /></span>
                <span className="flex-1 text-left font-bold text-gray-900">Rules & Terms</span>
                {rulesOpen ? <ChevronUp size={20} className="text-gray-400" /> : <ChevronDown size={20} className="text-gray-400" />}
              </button>
              <ol className="mt-3 space-y-2.5">
                {(rulesOpen ? rules : rules.slice(0, 3)).map((r, i) => (
                  <li key={i} className="flex gap-3 text-sm text-gray-700 leading-relaxed">
                    <span className="shrink-0 w-5 h-5 mt-0.5 rounded-full border-2 grid place-items-center text-[10px] font-bold" style={{ borderColor: accent, color: accent }}>{i + 1}</span>
                    {r}
                  </li>
                ))}
              </ol>
              {!rulesOpen && rules.length > 3 && (
                <button onClick={() => setRulesOpen(true)} className="mt-2 text-sm font-semibold" style={{ color: accent }}>Show all {rules.length} rules</button>
              )}
            </section>
          )}

          {done ? (
            <motion.section initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="mt-5 rounded-2xl bg-white border border-gray-100 p-8 text-center">
              <div className="relative mx-auto w-24 h-24 grid place-items-center">
                <motion.span className="absolute inset-0 rounded-full" style={{ background: accent }} initial={{ scale: 0.6, opacity: 0.6 }} animate={{ scale: 1.5, opacity: 0 }} transition={{ duration: 1.4, repeat: Infinity }} />
                <motion.span className="relative w-20 h-20 rounded-full grid place-items-center text-white" style={{ background: accent }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 9, delay: 0.15 }}>
                  <Check size={42} strokeWidth={3} />
                </motion.span>
              </div>
              <h2 className="mt-4 text-2xl font-bold text-gray-900">{done === "already" ? "You're already in!" : c.successTitle || "You're in!"}</h2>
              <p className="mt-2 text-gray-500">
                {done === "already" ? "This mobile number is already registered for this campaign. Winners will be contacted on it." : c.successMessage || "Your entry has been received. Good luck!"}
              </p>
              {/^JU-\d+$/.test(done) && (
                <div className="mt-5 inline-block rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 px-6 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Your entry number</p>
                  <p className="text-3xl font-bold tracking-widest" style={{ color: accent }}>{done}</p>
                  <p className="text-xs text-gray-500 mt-1">Take a screenshot — winners are verified with this number.</p>
                </div>
              )}
              <div><button onClick={() => navigate("/")} className="mt-6 px-6 py-2.5 rounded-full border-2 font-bold" style={{ borderColor: accent, color: accent }}>Back to news</button></div>
            </motion.section>
          ) : (
            <form onSubmit={onSubmit} noValidate className="mt-5 rounded-2xl bg-white border border-gray-100 p-5 space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-lg grid place-items-center" style={{ background: accent + "1A", color: accent }}><PenLine size={17} /></span>
                <h2 className="font-bold text-gray-900">Fill in your details</h2>
              </div>
              {fields.map((f) =>
                f.type === "checkbox" ? (
                  <label key={f.key} className="flex items-start gap-3 cursor-pointer select-none">
                    <input type="checkbox" checked={!!values[f.key]} onChange={(e) => set(f.key, e.target.checked)} className="mt-0.5 w-5 h-5 shrink-0" style={{ accentColor: accent }} />
                    <span className="text-sm text-gray-700 leading-relaxed">{f.label}{f.required && " *"}
                      {errors[f.key] && <span className="block text-xs font-medium text-red-600 mt-1">{errors[f.key]}</span>}
                    </span>
                  </label>
                ) : (
                  <div key={f.key}>
                    <label className="block text-sm font-semibold text-gray-800 mb-1.5" htmlFor={`f_${f.key}`}>
                      {f.label}{f.required ? <span className="text-red-500"> *</span> : <span className="text-xs font-normal text-gray-400"> (optional)</span>}
                    </label>
                    <div className="relative">
                      {f.type === "phone" && <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-gray-500">+91</span>}
                      {f.type === "textarea" ? (
                        <textarea id={`f_${f.key}`} rows={4} maxLength={2000} value={values[f.key] || ""} onChange={(e) => set(f.key, e.target.value)} placeholder={f.placeholder || ""}
                          className={`${input} resize-y ${errors[f.key] ? "border-red-400" : ""}`} style={{ "--tw-ring-color": accent }} />
                      ) : (
                        <input id={`f_${f.key}`} value={values[f.key] || ""} onChange={(e) => set(f.key, e.target.value)}
                          type={f.type === "email" ? "email" : f.type === "phone" ? "tel" : f.type === "number" ? "number" : "text"}
                          inputMode={f.type === "phone" ? "tel" : undefined}
                          autoComplete={f.type === "email" ? "email" : f.type === "phone" ? "tel-national" : /name/.test(f.key) ? "name" : "off"}
                          maxLength={f.type === "phone" ? 14 : 200}
                          placeholder={f.placeholder || (f.type === "phone" ? "10-digit mobile number" : f.type === "email" ? "you@example.com" : "")}
                          className={`${input} ${f.type === "phone" ? "pl-12" : ""} ${errors[f.key] ? "border-red-400" : ""}`} />
                      )}
                    </div>
                    {errors[f.key] && <p className="text-xs font-medium text-red-600 mt-1">{errors[f.key]}</p>}
                  </div>
                )
              )}
              {serverError && (
                <div className="flex items-center gap-2 rounded-xl bg-red-50 text-red-700 text-sm font-medium p-3"><AlertCircle size={18} />{serverError}</div>
              )}
              <button type="submit" disabled={submitting} className="w-full py-3.5 rounded-full text-white font-bold flex items-center justify-center gap-2 shadow-md hover:brightness-110 disabled:opacity-70 transition" style={{ background: accent }}>
                {submitting ? <Loader2 className="animate-spin" size={20} /> : <>{c.ctaLabel || "Submit"} <ArrowRight size={18} /></>}
              </button>
              <p className="text-center text-xs text-gray-400 flex items-center justify-center gap-1"><Lock size={11} /> Your details are used only for this campaign and to contact winners.</p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
