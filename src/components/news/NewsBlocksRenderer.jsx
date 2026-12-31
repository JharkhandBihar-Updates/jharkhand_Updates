import React from "react";
import NewsEmbed from "./NewsEmbed";
import { fontFor } from "./newsContent";

// Turns plain URLs inside a paragraph into links (text is rendered as text, never as HTML).
const URL_RE = /(https?:\/\/[^\s<]+[^\s<.,:;"')\]!?])/g;
const Linkified = ({ text }) =>
  text.split(URL_RE).map((part, i) =>
    i % 2 === 1 ? (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow" className="text-green-700 underline break-all">
        {part}
      </a>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );

/**
 * Renders a rich news article. `renderAfterParagraph(n)` lets the page slot content in after the
 * n-th paragraph; `onImageClick(url)` opens an image full screen.
 */
export default function NewsBlocksRenderer({ blocks, fontStyle, onImageClick, renderAfterParagraph }) {
  const font = fontFor(fontStyle);
  let paragraphs = 0;

  return (
    <div className="space-y-5" style={{ fontFamily: font.family }}>
      {blocks.map((b, i) => {
        let node = null;
        if (b.type === "paragraph") {
          paragraphs += 1;
          node = (
            <p className="text-gray-800 text-[17px] md:text-lg leading-8 whitespace-pre-line break-words">
              <Linkified text={b.text} />
            </p>
          );
        } else if (b.type === "heading") {
          node = b.level === 3 ? (
            <h3 className="text-lg md:text-xl font-bold text-gray-900 leading-snug pt-1">{b.text}</h3>
          ) : (
            <h2 className="text-xl md:text-2xl font-bold text-gray-900 leading-snug pt-2">{b.text}</h2>
          );
        } else if (b.type === "quote") {
          node = (
            <blockquote className="border-l-4 border-green-600 bg-green-50 rounded-xl px-5 py-4">
              <p className="text-gray-800 text-lg leading-8 italic">“{b.text}”</p>
              {b.cite && <footer className="mt-2 text-sm font-semibold text-gray-500">— {b.cite}</footer>}
            </blockquote>
          );
        } else if (b.type === "image") {
          node = (
            <figure>
              <img
                src={b.url}
                alt={b.caption || "News image"}
                loading="lazy"
                width={b.width || undefined}
                height={b.height || undefined}
                onClick={() => onImageClick && onImageClick(b.url)}
                className="w-full h-auto max-h-[80vh] object-contain rounded-2xl bg-gray-100 cursor-zoom-in"
              />
              {b.caption && <figcaption className="mt-2 text-center text-sm text-gray-500">{b.caption}</figcaption>}
            </figure>
          );
        } else if (b.type === "embed") {
          node = <NewsEmbed block={b} />;
        }
        if (!node) return null;
        const extra = b.type === "paragraph" && renderAfterParagraph ? renderAfterParagraph(paragraphs) : null;
        return (
          <React.Fragment key={i}>
            {node}
            {extra}
          </React.Fragment>
        );
      })}
    </div>
  );
}
