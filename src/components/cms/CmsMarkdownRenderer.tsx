import * as React from "react";
import Link from "next/link";

/**
 * Clean, safe Markdown renderer for CMS pages (Terms, Privacy, Safety,
 * Vendor Guidelines, About editorial section, and custom `/[slug]` pages).
 * Avoids dangerouslySetInnerHTML so arbitrary admin input can never break or XSS.
 */

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Matches: [label](url), **bold**, *italic*, `code`
  const tokenRegex =
    /(\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+|mailto:[^\s)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    if (match[2] && match[3]) {
      const href = match[3];
      const isInternal = href.startsWith("/");
      if (isInternal) {
        nodes.push(
          <Link
            key={key++}
            href={href}
            className="text-emerald-600 hover:text-emerald-700 font-semibold underline underline-offset-2"
          >
            {match[2]}
          </Link>
        );
      } else {
        nodes.push(
          <a
            key={key++}
            href={href}
            target={href.startsWith("mailto:") ? undefined : "_blank"}
            rel={href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
            className="text-emerald-600 hover:text-emerald-700 font-semibold underline underline-offset-2"
          >
            {match[2]}
          </a>
        );
      }
    } else if (match[4]) {
      nodes.push(
        <strong key={key++} className="font-bold text-neutral-900">
          {match[4]}
        </strong>
      );
    } else if (match[5]) {
      nodes.push(
        <em key={key++} className="italic">
          {match[5]}
        </em>
      );
    } else if (match[6]) {
      nodes.push(
        <code
          key={key++}
          className="px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-800 font-mono text-[11px]"
        >
          {match[6]}
        </code>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function normalizeHtmlToMarkdown(raw: string): string {
  if (!raw || !/<[a-z][\s\S]*>/i.test(raw)) {
    return raw;
  }

  return raw
    .replace(/\r\n/g, "\n")
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, "\n# $1\n")
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, "\n## $1\n")
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "\n### $1\n")
    .replace(/<hr\s*\/?>/gi, "\n---\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "\n- $1")
    .replace(/<\/?(?:ul|ol|div|section|article)[^>]*>/gi, "\n")
    .replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, "\n$1\n")
    .replace(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, "**$1**")
    .replace(/<(?:em|i)[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, "*$1*")
    .replace(
      /<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
      "[$2]($1)"
    )
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&rsquo;/gi, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function CmsMarkdownRenderer({
  content,
  className = "",
}: {
  content: string;
  className?: string;
}) {
  const normalized = normalizeHtmlToMarkdown(content);
  const lines = normalized.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^[-*_]{3,}$/.test(trimmed)) {
      blocks.push(
        <hr key={blockKey++} className="border-neutral-200 my-4" />
      );
      i++;
      continue;
    }

    // Headings
    if (trimmed.startsWith("### ")) {
      blocks.push(
        <h3
          key={blockKey++}
          className="font-bold text-sm sm:text-base text-neutral-900 pt-2"
        >
          {renderInline(trimmed.slice(4))}
        </h3>
      );
      i++;
      continue;
    }

    if (trimmed.startsWith("## ")) {
      blocks.push(
        <h2
          key={blockKey++}
          className="font-extrabold text-base sm:text-lg text-neutral-950 pt-3"
        >
          {renderInline(trimmed.slice(3))}
        </h2>
      );
      i++;
      continue;
    }

    if (trimmed.startsWith("# ")) {
      blocks.push(
        <h2
          key={blockKey++}
          className="font-black text-lg sm:text-xl text-neutral-950 pt-3"
        >
          {renderInline(trimmed.slice(2))}
        </h2>
      );
      i++;
      continue;
    }

    // Blockquote / Callout
    if (trimmed.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <blockquote
          key={blockKey++}
          className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/70 text-emerald-950 text-xs sm:text-sm leading-relaxed space-y-1"
        >
          {quoteLines.map((q, idx) => (
            <p key={idx}>{renderInline(q)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (/^[-•*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-•*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-•*]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul
          key={blockKey++}
          className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-neutral-600 leading-relaxed"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol
          key={blockKey++}
          className="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm text-neutral-600 leading-relaxed"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (combine consecutive plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,3}\s+|>\s+|[-•*]\s+|\d+\.\s+|[-*_]{3,}$)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p
        key={blockKey++}
        className="text-xs sm:text-sm text-neutral-600 leading-relaxed"
      >
        {renderInline(paraLines.join(" "))}
      </p>
    );
  }

  return <div className={`space-y-3.5 ${className}`}>{blocks}</div>;
}
