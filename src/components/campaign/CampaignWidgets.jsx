import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Gift, X } from "lucide-react";
import { fetchLiveCampaigns, shouldShowPopup, markPopupShown, DEFAULT_ACCENT } from "../../lib/campaigns";

// Pages where campaign promos must not interrupt (admin, auth, forms, the campaign page itself)
const QUIET = [/^\/dashboard/, /^\/admin/, /^\/add/, /^\/login/, /^\/auth/, /^\/create/, /^\/campaign\//, /^\/vendor/, /^\/user-dashboard/];

/**
 * Website campaign promos (only for campaigns set to "Website" or "App + Website"):
 * a poster popup once a day, and a floating "Win" pill while the campaign is live.
 */
export default function CampaignWidgets() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [campaign, setCampaign] = useState(null);
  const [popup, setPopup] = useState(false);
  const quiet = QUIET.some((r) => r.test(pathname));

  useEffect(() => {
    let alive = true;
    fetchLiveCampaigns().then((list) => {
      if (!alive || !list.length) return;
      setCampaign(list[0]);
      const c = list.find(shouldShowPopup);
      if (c) {
        setTimeout(() => {
          if (!alive) return;
          setCampaign(c);
          setPopup(true);
          markPopupShown(c.id);
        }, 1500);
      }
    });
    return () => { alive = false; };
  }, []);

  if (!campaign || quiet) return null;
  const accent = campaign.accentColor || DEFAULT_ACCENT;
  const open = () => {
    setPopup(false);
    navigate(`/campaign/${campaign.slug}`);
  };

  return (
    <>
      {/* Floating pill */}
      <motion.button
        onClick={open}
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", damping: 16, delay: 0.8 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        aria-label={`${campaign.badgeLabel || "Win"}: ${campaign.title}`}
        className="fixed left-4 bottom-20 md:bottom-6 z-[60] flex items-center gap-2 rounded-full pl-1.5 pr-4 py-1.5 text-white shadow-lg overflow-hidden border-2 border-amber-300"
        style={{ background: "linear-gradient(135deg,#7C3AED,#9333EA)", boxShadow: "0 8px 24px rgba(124,58,237,.45)" }}
      >
        <motion.span
          animate={{ rotate: [-12, 12, -12] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
          className="grid place-items-center w-9 h-9 rounded-full bg-white/20"
        >
          <Gift size={20} />
        </motion.span>
        <span className="text-left leading-tight">
          <span className="block text-[10px] font-bold tracking-widest text-amber-200">WIN 🎁</span>
          <span className="block text-sm font-bold max-w-[9rem] truncate">{campaign.badgeLabel || "Lucky Draw"}</span>
        </span>
        <motion.span
          className="pointer-events-none absolute inset-y-0 w-6 bg-white/30 -skew-x-12"
          initial={{ x: -60 }}
          animate={{ x: 220 }}
          transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 1.2 }}
        />
      </motion.button>

      {/* Poster popup */}
      <AnimatePresence>
        {popup && (
          <motion.div
            className="fixed inset-0 z-[70] flex items-center justify-center p-6 bg-black/70 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPopup(false)}
          >
            <motion.div
              className="relative w-full max-w-sm"
              initial={{ scale: 0.85, y: 30, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", damping: 18, stiffness: 180 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={campaign.title}
            >
              <button onClick={open} aria-label={`Open ${campaign.title}`} className="block w-full transition-transform hover:scale-[1.02] active:scale-[0.98]">
                {campaign.posterUrl ? (
                  <img src={campaign.posterUrl} alt={campaign.title} className="w-full aspect-[4/5] object-cover rounded-3xl shadow-2xl" />
                ) : (
                  <div className="w-full aspect-[4/5] rounded-3xl grid place-items-center text-center p-8 text-white" style={{ background: accent }}>
                    <div>
                      <Gift size={64} className="mx-auto text-amber-200" />
                      <p className="mt-4 text-2xl font-bold">{campaign.title}</p>
                      {campaign.tagline && <p className="mt-2 text-white/85">{campaign.tagline}</p>}
                    </div>
                  </div>
                )}
              </button>
              <button
                onClick={() => setPopup(false)}
                aria-label="Close"
                className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-white text-gray-900 grid place-items-center shadow-lg hover:scale-105 transition"
              >
                <X size={18} />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
