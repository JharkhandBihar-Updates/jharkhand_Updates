// Campaigns (lucky draws, contests, surveys) — all content comes from the backend.
import axios from "axios";

export const API_BASE = import.meta.env.VITE_CAMPAIGN_API || "https://api.jharkhandbiharupdates.com/api/v1";

const auth = () => {
  const t = localStorage.getItem("accessToken");
  return t ? { Authorization: `Bearer ${t}` } : {};
};

let cache = null;
export async function fetchLiveCampaigns(force = false) {
  if (!force && cache && Date.now() - cache.at < 60_000) return cache.data;
  if (!force && cache?.promise) return cache.promise;
  const promise = axios
    .get(`${API_BASE}/campaigns/live`, { params: { platform: "WEB" }, timeout: 15000 })
    .then((r) => {
      cache = { at: Date.now(), data: r.data?.data || [] };
      return cache.data;
    })
    .catch(() => {
      cache = null;
      return [];
    });
  cache = { ...(cache || {}), promise };
  return promise;
}

export const fetchCampaignBySlug = async (slug) => (await axios.get(`${API_BASE}/campaigns/slug/${encodeURIComponent(slug)}`)).data?.data;

export const submitEntry = async (id, answers) =>
  (await axios.post(`${API_BASE}/campaigns/${id}/entries`, { answers, platform: "WEB" }, { headers: auth(), timeout: 20000 })).data?.data;

const today = () => new Date().toISOString().slice(0, 10);
export const shouldShowPopup = (c) =>
  c?.showPopup && !localStorage.getItem(`campaign_entered_${c.id}`) && localStorage.getItem(`campaign_popup_${c.id}`) !== today();
export const markPopupShown = (id) => localStorage.setItem(`campaign_popup_${id}`, today());
export const markEntered = (id, code) => localStorage.setItem(`campaign_entered_${id}`, code || "done");
export const getEntered = (id) => localStorage.getItem(`campaign_entered_${id}`);

const req = async (method, url, data, opts = {}) => {
  const r = await axios({ method, url: `${API_BASE}${url}`, data, params: opts.params, headers: { ...auth(), ...(opts.headers || {}) }, responseType: opts.responseType, timeout: 30000 });
  return opts.raw ? r.data : r.data?.data;
};

export const adminApi = {
  list: () => req("get", "/campaigns"),
  get: (id) => req("get", `/campaigns/${id}`),
  create: (b) => req("post", "/campaigns", b),
  update: (id, b) => req("put", `/campaigns/${id}`, b),
  remove: (id) => req("delete", `/campaigns/${id}`),
  setEnabled: (id, value) => req("patch", `/campaigns/${id}/enabled`, null, { params: { value } }),
  entries: (id, params) => req("get", `/campaigns/${id}/entries`, null, { params }),
  deleteEntry: (id, entryId) => req("delete", `/campaigns/${id}/entries/${entryId}`),
  draw: (id, b) => req("post", `/campaigns/${id}/draws`, b),
  draws: (id) => req("get", `/campaigns/${id}/draws`),
  exportCsv: (id, params) => req("get", `/campaigns/${id}/entries/export`, null, { params, raw: true, responseType: "blob" }),
  uploadPoster: (file) => {
    const f = new FormData();
    f.append("image", file);
    return req("post", "/campaigns/upload-poster", f);
  },
};

export const errMsg = (e, fallback = "Something went wrong. Please try again.") =>
  e?.response?.data?.message || (e?.message === "Network Error" ? "No internet connection" : fallback);

// Server uses IST local date-times without a zone: "2027-01-01T00:00:00"
const pad = (n) => String(n).padStart(2, "0");
export const toServer = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
export const fromServer = (s) => {
  if (!s) return null;
  const [date, time = "00:00"] = String(s).split("T");
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return new Date(y, m - 1, d, hh || 0, mm || 0);
};
/** value for <input type="datetime-local"> */
export const toInput = (s) => (s ? String(s).slice(0, 16) : "");
export const fmtDay = (s) => fromServer(s)?.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) || "";
export const fmtDateTime = (s) => fromServer(s)?.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) || "";
export const timeLeft = (endAt) => {
  const ms = fromServer(endAt) - new Date();
  if (!(ms > 0)) return "Ended";
  const days = Math.floor(ms / 86400000);
  if (days >= 1) return `${days} day${days > 1 ? "s" : ""} left`;
  const h = Math.floor(ms / 3600000);
  return h >= 1 ? `${h} hour${h > 1 ? "s" : ""} left` : "Ends soon";
};
export const DEFAULT_ACCENT = "#0F766E";

export const normaliseMobile = (s) => {
  let d = String(s || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d;
};
export function validateEntry(fields, values) {
  const errors = {};
  for (const f of fields) {
    const v = values[f.key];
    if (f.type === "checkbox") {
      if (f.required && !v) errors[f.key] = "Please accept to continue";
      continue;
    }
    const s = String(v ?? "").trim();
    if (!s) {
      if (f.required) errors[f.key] = `${f.label} is required`;
      continue;
    }
    if (f.type === "phone" && !/^[6-9]\d{9}$/.test(normaliseMobile(s))) errors[f.key] = "Enter a valid 10-digit mobile number";
    if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) errors[f.key] = "Enter a valid email address";
    if (f.type === "number" && !/^-?\d+(\.\d+)?$/.test(s)) errors[f.key] = `${f.label} must be a number`;
  }
  return errors;
}
