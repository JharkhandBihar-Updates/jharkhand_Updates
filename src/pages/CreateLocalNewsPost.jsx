import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Upload,
  XCircle,
  ImagePlus,
  Newspaper,
  FileText,
  Loader2,
  MapPin,
  Eye,
} from "lucide-react";
import axios from "axios";
import { toast } from "react-toastify";
import NewsBlockEditor, { newBlockId } from "../components/news/NewsBlockEditor";
import NewsBlocksRenderer from "../components/news/NewsBlocksRenderer";
import { cleanBlocks, blocksToPlainText, fontFor, omit, API_BASE } from "../components/news/newsContent";

const DRAFT_KEY = "state_news_draft_web_v1";

export default function CreateLocalNewsPost() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: "",
    stateName: "", // Only "Jharkhand" or "Bihar"
    media: [],
    mediaPreviews: [],
  });
  const [blocks, setBlocks] = useState([{ id: newBlockId(), type: "paragraph", text: "" }]);
  const [fontStyle, setFontStyle] = useState("default");
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const draftReady = useRef(false);

  // Token check with redirect
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      toast.error("Please login first!");
      navigate("/login");
    }
  }, [navigate]);

  const token = localStorage.getItem("accessToken");

  // Draft: offer to restore once, then autosave (uploaded inline images and embeds are kept; cover media is not)
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      const hasText = d && (d.title || (d.blocks || []).some((b) => (b.text || "").trim() || b.url));
      if (hasText && window.confirm(`Continue your unfinished article${d.title ? `: "${d.title}"` : ""}?`)) {
        setFormData((prev) => ({ ...prev, title: d.title || "", stateName: d.stateName || "" }));
        setFontStyle(d.fontStyle || "default");
        if (d.blocks?.length) setBlocks(d.blocks);
      } else if (hasText) {
        localStorage.removeItem(DRAFT_KEY);
      }
    } catch {
      /* ignore a broken draft */
    }
    draftReady.current = true;
  }, []);

  useEffect(() => {
    if (!draftReady.current) return undefined;
    const t = setTimeout(() => {
      const keep = blocks.filter((b) => !b.uploading).map((b) => omit(b, ["localUrl", "uploading"]));
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ title: formData.title, stateName: formData.stateName, fontStyle, blocks: keep }));
    }, 800);
    return () => clearTimeout(t);
  }, [formData.title, formData.stateName, fontStyle, blocks]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleMediaUpload = (e) => {
    const files = Array.from(e.target.files);
    const previews = files.map((file) => ({
      url: URL.createObjectURL(file),
      type: file.type
    }));
    setFormData((prev) => ({
      ...prev,
      media: [...prev.media, ...files],
      mediaPreviews: [...prev.mediaPreviews, ...previews],
    }));
  };

  const removeMedia = (index) => {
    const newMedia = [...formData.media];
    const newPreviews = [...formData.mediaPreviews];
    newMedia.splice(index, 1);
    newPreviews.splice(index, 1);
    setFormData({ ...formData, media: newMedia, mediaPreviews: newPreviews });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.stateName) return toast.error("Please select a state!");
    if (formData.media.length === 0) return toast.error("Please upload at least one image or video!");
    if (blocks.some((b) => b.uploading)) return toast.info("An image is still uploading, please wait a moment.");
    const cleaned = cleanBlocks(blocks);
    if (!cleaned.some((b) => b.type === "paragraph")) return toast.error("Please write at least one paragraph!");

    setLoading(true);
    try {
      // Prepare data for backend
      const newsData = {
        title: formData.title.trim(),
        content: blocksToPlainText(cleaned),
        stateName: formData.stateName, // "Jharkhand" or "Bihar"
        fontStyle,
        contentBlocks: JSON.stringify(cleaned),
        inlineImagePublicIds: blocks.filter((b) => b.type === "image" && b.publicId).map((b) => b.publicId),
      };

      const form = new FormData();
      form.append("news", JSON.stringify(newsData));
      formData.media.forEach((file) => form.append("images", file));

      // Call correct API endpoint
      const res = await axios.post(
        `${API_BASE}/state-news`,
        form,
        { 
          headers: { 
            "Content-Type": "multipart/form-data", 
            Authorization: `Bearer ${token}` 
          } 
        }
      );

      if (res.data.success) {
        localStorage.removeItem(DRAFT_KEY);
        toast.success("News posted successfully!");
        // ✅ FIXED - Navigate to correct route
        navigate(`/statenews/${encodeURIComponent(formData.stateName)}`);
      }
    } catch (err) {
      console.error("Error posting news:", err);
      const errorMsg = err.response?.data?.message || "Failed to post news. Please check your credentials.";
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      className="min-h-screen bg-gradient-to-br from-green-50 via-white to-green-100 flex flex-col items-center py-10 px-4 sm:px-8" 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }}
    >
      <button 
        onClick={() => navigate(-1)} 
        className="self-start flex items-center gap-2 text-green-600 font-semibold mb-6 hover:text-green-800"
      >
        <ArrowLeft size={20} /> Back
      </button>

      <motion.div 
        className="w-full max-w-3xl bg-white/90 backdrop-blur-md p-8 rounded-3xl shadow-xl border border-green-100" 
        initial={{ y: 40, opacity: 0 }} 
        animate={{ y: 0, opacity: 1 }} 
        transition={{ type: "spring", stiffness: 100 }}
      >
        <h1 className="text-3xl sm:text-4xl font-extrabold text-green-600 text-center mb-8 flex items-center justify-center gap-2">
          <Newspaper size={35} /> Create State News
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title Input */}
          <div>
            <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-2">
              <FileText size={18} /> Main Headline
            </label>
            <textarea
              name="title"
              rows={2}
              value={formData.title}
              onChange={handleChange}
              placeholder="Write a compelling headline..."
              style={{ fontFamily: fontFor(fontStyle).family }}
              className="w-full border px-4 py-3 rounded-lg text-xl font-bold resize-none focus:outline-none focus:ring-2 focus:ring-green-400"
              required
            />
          </div>

          {/* Rich article body */}
          <div>
            <NewsBlockEditor
              blocks={blocks}
              setBlocks={setBlocks}
              fontStyle={fontStyle}
              setFontStyle={setFontStyle}
              token={token}
            />
          </div>

          {/* STATE SELECTION - Only Jharkhand and Bihar */}
          <div>
            <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-2">
              <MapPin size={18} /> Select State
            </label>
            <select
              name="stateName"
              value={formData.stateName}
              onChange={handleChange}
              className="w-full border px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400"
              required
            >
              <option value="">-- Choose a State --</option>
              <option value="Bihar">Bihar</option>
              <option value="Jharkhand">Jharkhand</option>
            </select>
          </div>

          {/* Media Upload */}
          <div>
            <label className="block font-semibold text-gray-700 mb-2 flex items-center gap-2">
              <ImagePlus size={20} /> Upload Images or Videos
            </label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-green-300 p-6 rounded-2xl cursor-pointer hover:border-green-500 transition text-center">
              <Upload className="text-green-500 mb-2" size={30} />
              <span className="text-gray-500 text-sm sm:text-base">
                Click or drag to upload images or videos
              </span>
              <input 
                type="file" 
                name="media" 
                multiple 
                accept="image/*,video/*" 
                onChange={handleMediaUpload} 
                className="hidden" 
              />
            </label>

            {/* Media Previews */}
            <AnimatePresence>
              {formData.mediaPreviews.length > 0 && (
                <motion.div 
                  className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-4" 
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }}
                >
                  {formData.mediaPreviews.map((preview, index) => (
                    <motion.div 
                      key={index} 
                      className="relative group overflow-hidden rounded-xl shadow-md cursor-pointer" 
                      whileHover={{ scale: 1.05 }}
                    >
                      {preview.type.startsWith("image") ? (
                        <img 
                          src={preview.url} 
                          alt="Preview" 
                          className="w-full h-40 object-cover rounded-xl" 
                        />
                      ) : preview.type.startsWith("video") ? (
                        <video 
                          src={preview.url} 
                          controls 
                          className="w-full h-40 object-cover rounded-xl" 
                        />
                      ) : null}
                      <button 
                        type="button" 
                        onClick={() => removeMedia(index)} 
                        className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition"
                      >
                        <XCircle size={20} />
                      </button>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Preview */}
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="w-full flex justify-center items-center gap-2 py-3 rounded-full border-2 border-green-300 bg-green-50 text-green-800 font-semibold hover:bg-green-100 transition"
          >
            <Eye size={18} /> Preview article
          </button>

          {/* Submit Button */}
          <motion.button 
            whileHover={{ scale: 1.05 }} 
            whileTap={{ scale: 0.97 }} 
            type="submit" 
            disabled={loading} 
            className="w-full flex justify-center items-center gap-2 bg-gradient-to-r from-green-400 to-green-500 text-white py-3 rounded-full font-semibold shadow-md hover:shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={20} /> Posting...
              </>
            ) : (
              "Post State News"
            )}
          </motion.button>
        </form>
      </motion.div>
      {/* Preview modal */}
      {showPreview && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-center overflow-y-auto p-4" onClick={() => setShowPreview(false)}>
          <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl my-6 h-fit" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <span className="font-bold text-gray-800 flex items-center gap-2"><Eye size={18} /> Preview</span>
              <button type="button" onClick={() => setShowPreview(false)} className="text-gray-500 hover:text-gray-800"><XCircle size={22} /></button>
            </div>
            <div className="p-6 space-y-5">
              {formData.mediaPreviews[0]?.type?.startsWith("image") && (
                <img src={formData.mediaPreviews[0].url} alt="" className="w-full max-h-[420px] object-cover rounded-2xl" />
              )}
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900" style={{ fontFamily: fontFor(fontStyle).family }}>
                {formData.title || "Your headline"}
              </h1>
              <NewsBlocksRenderer
                blocks={cleanBlocks(blocks).length ? cleanBlocks(blocks) : [{ type: "paragraph", text: "Your article will appear here." }]}
                fontStyle={fontStyle}
              />
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
