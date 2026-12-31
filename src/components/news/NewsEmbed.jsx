import React, { useEffect, useRef, useState } from "react";
import { ExternalLink, Play } from "lucide-react";
import { FaYoutube, FaXTwitter, FaFacebook, FaInstagram } from "react-icons/fa6";
import { youtubeId, instagramId, isFacebookVideo } from "./newsContent";

const LABELS = {
  youtube: { text: "Watch on YouTube", Icon: FaYoutube, color: "#ef4444" },
  twitter: { text: "View on X", Icon: FaXTwitter, color: "#111827" },
  facebook: { text: "View on Facebook", Icon: FaFacebook, color: "#1877f2" },
  instagram: { text: "View on Instagram", Icon: FaInstagram, color: "#d62976" },
};

// X's widgets.js is loaded once for the whole page.
let twitterScript;
const loadTwitter = () => {
  if (window.twttr?.widgets) return Promise.resolve(window.twttr);
  if (!twitterScript) {
    twitterScript = new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = "https://platform.twitter.com/widgets.js";
      s.async = true;
      s.onload = () => resolve(window.twttr);
      s.onerror = () => resolve(null);
      document.body.appendChild(s);
    });
  }
  return twitterScript;
};

function TwitterEmbed({ url }) {
  const ref = useRef(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    const id = (/status(?:es)?\/(\d+)/.exec(url) || [])[1];
    if (!id) return setFailed(true);
    loadTwitter().then((twttr) => {
      if (!alive || !ref.current) return;
      if (!twttr?.widgets) return setFailed(true);
      ref.current.innerHTML = "";
      twttr.widgets
        .createTweet(id, ref.current, { dnt: true, align: "center" })
        .then((el) => alive && !el && setFailed(true));
    });
    return () => { alive = false; };
  }, [url]);
  if (failed) return <LinkCard url={url} preview={{ siteName: "X (Twitter)", title: "View this post on X" }} />;
  return <div ref={ref} className="min-h-[120px] flex justify-center" />;
}

/** Rich card for a normal link: featured image (with play badge for videos), title, description. */
export function LinkCard({ url, preview = {} }) {
  let host = "";
  try { host = new URL(url).hostname.replace(/^www\./, ""); } catch { /* ignore */ }
  const hasVideo = !!(preview.video || preview.videoId);
  return (
    <a href={url} target="_blank" rel="noopener noreferrer nofollow"
      className="block rounded-2xl border border-gray-200 bg-white overflow-hidden hover:shadow-lg transition-shadow no-underline">
      {preview.image && (
        <div className="relative bg-gray-100">
          <img src={preview.image} alt={preview.title || host} loading="lazy" className="w-full aspect-[1.91/1] object-cover" />
          {hasVideo && (
            <span className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-black/60 flex items-center justify-center">
              <Play className="text-white ml-1" size={26} fill="white" />
            </span>
          )}
        </div>
      )}
      <div className="p-4">
        <p className="text-[11px] font-semibold tracking-wider text-gray-500 uppercase truncate">{preview.siteName || host || "Link"}</p>
        {preview.title && <p className="mt-1 text-base md:text-lg font-bold text-gray-900 line-clamp-3">{preview.title}</p>}
        {preview.description && <p className="mt-1 text-sm text-gray-600 line-clamp-3">{preview.description}</p>}
        <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-green-700 truncate">
          <ExternalLink size={13} /> {host || url}
        </p>
      </div>
    </a>
  );
}

function SourceRow({ provider, url, title }) {
  const meta = LABELS[provider];
  if (!meta) return null;
  const { Icon } = meta;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer nofollow"
      className="mt-2 flex items-center gap-2 text-xs text-gray-500 hover:text-gray-800">
      <Icon size={14} style={{ color: meta.color }} />
      <span className="flex-1 truncate">{(provider === "youtube" && title) || meta.text}</span>
      <ExternalLink size={12} />
    </a>
  );
}

export default function NewsEmbed({ block }) {
  const { url, provider, preview = {} } = block;
  let body = null;

  if (provider === "youtube") {
    const id = preview.videoId || youtubeId(url);
    if (id) {
      body = (
        <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black">
          <iframe
            className="absolute inset-0 w-full h-full"
            src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`}
            title={preview.title || "YouTube video"}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
      );
    }
  } else if (provider === "twitter") {
    body = <TwitterEmbed url={url} />;
  } else if (provider === "facebook") {
    const kind = isFacebookVideo(url) ? "video" : "post";
    body = (
      <div className={`w-full rounded-2xl overflow-hidden bg-white ${kind === "video" ? "aspect-video" : "h-[560px]"}`}>
        <iframe
          className="w-full h-full"
          src={`https://www.facebook.com/plugins/${kind}.php?href=${encodeURIComponent(url)}&show_text=true&width=560`}
          title="Facebook post"
          loading="lazy"
          allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share; fullscreen"
          allowFullScreen
        />
      </div>
    );
  } else if (provider === "instagram") {
    const id = instagramId(url);
    if (id) {
      body = (
        <div className="w-full max-w-[540px] mx-auto h-[640px] rounded-2xl overflow-hidden bg-white border border-gray-100">
          <iframe className="w-full h-full" src={`https://www.instagram.com/p/${id}/embed/captioned/`} title="Instagram post" loading="lazy" />
        </div>
      );
    }
  }

  if (!body) return <LinkCard url={url} preview={preview} />;
  return (
    <div>
      {body}
      <SourceRow provider={provider} url={url} title={preview.title} />
    </div>
  );
}
