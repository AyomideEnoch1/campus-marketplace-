"use client";

import { useState } from "react";
import Link from "next/link";
import {
  FileText,
  Plus,
  Edit3,
  Trash2,
  ExternalLink,
  ArrowLeftRight,
  Eye,
  Code2,
  Globe,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import {
  SYSTEM_CMS_PAGES,
  SYSTEM_CMS_SLUGS,
  type SystemPageTemplate,
} from "@/lib/cms";
import { CmsMarkdownRenderer } from "@/components/cms/CmsMarkdownRenderer";

interface PageItem {
  id: string;
  title: string;
  slug: string;
  content: string;
  isPublished: boolean;
  metaTitle?: string | null;
  metaDescription?: string | null;
  updatedAt: string;
}

export function PagesCmsEditor({ initialPages }: { initialPages: PageItem[] }) {
  const [pages, setPages] = useState<PageItem[]>(initialPages);
  const [editingPage, setEditingPage] = useState<PageItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [editorMode, setEditorMode] = useState<"write" | "preview">("write");

  // Form State
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [content, setContent] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const pagesBySlug = new Map(pages.map((p) => [p.slug, p]));
  const customPages = pages.filter((p) => !SYSTEM_CMS_SLUGS.has(p.slug));

  const startCreate = () => {
    setEditingPage(null);
    setTitle("");
    setSlug("");
    setContent("");
    setMetaTitle("");
    setMetaDescription("");
    setIsPublished(true);
    setEditorMode("write");
    setMsg("");
    setIsCreating(true);
  };

  const startEdit = (p: PageItem) => {
    setEditingPage(p);
    setTitle(p.title);
    setSlug(p.slug);
    setContent(p.content);
    setMetaTitle(p.metaTitle || "");
    setMetaDescription(p.metaDescription || "");
    setIsPublished(p.isPublished);
    setEditorMode("write");
    setMsg("");
    setIsCreating(true);
  };

  const startCustomizeSystemPage = (tpl: SystemPageTemplate) => {
    const existing = pagesBySlug.get(tpl.slug);
    if (existing) {
      startEdit(existing);
      return;
    }
    setEditingPage(null);
    setTitle(tpl.title);
    setSlug(tpl.slug);
    setContent(tpl.defaultMarkdown);
    setMetaTitle(tpl.metaTitle);
    setMetaDescription(tpl.metaDescription);
    setIsPublished(true);
    setEditorMode("write");
    setMsg("");
    setIsCreating(true);
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!editingPage && !slug) {
      setSlug(
        val
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
      );
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg("");

    try {
      const url = editingPage
        ? `/api/admin/cms/pages/${editingPage.id}`
        : "/api/admin/cms/pages";
      const method = editingPage ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug,
          content,
          isPublished,
          metaTitle: metaTitle.trim() || null,
          metaDescription: metaDescription.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");

      const refreshed = await fetch("/api/admin/cms/pages");
      const list = await refreshed.json();
      setPages(list);

      setIsCreating(false);
      setEditingPage(null);
    } catch (err: any) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, pageTitle: string, isSystem: boolean) => {
    const promptText = isSystem
      ? `Reset "${pageTitle}" back to its built-in default content? (The CMS override record will be deleted.)`
      : `Delete custom page "${pageTitle}" permanently?`;
    if (!confirm(promptText)) return;
    try {
      const res = await fetch(`/api/admin/cms/pages/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setPages((prev) => prev.filter((p) => p.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-neutral-400">
          Every published page below renders live on the public site. Custom pages also appear automatically in the Footer under <strong>Trust &amp; Community</strong>.
        </p>
        <Button
          onClick={startCreate}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs gap-1.5 self-start sm:self-auto shrink-0 shadow-sm"
        >
          <Plus className="w-4 h-4" /> Create Custom Page
        </Button>
      </div>

      {/* Editor Modal / Panel */}
      {isCreating && (
        <div className="bg-neutral-900 border border-emerald-500/40 rounded-2xl p-6 shadow-xl space-y-5">
          <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-400" />
              {editingPage
                ? `Edit Page: ${editingPage.title}`
                : SYSTEM_CMS_SLUGS.has(slug)
                ? `Customize System Page: /${slug}`
                : "Create New Custom Page"}
            </h3>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="text-xs text-neutral-400 hover:text-white"
            >
              Cancel
            </button>
          </div>

          {msg && (
            <div className="p-3 bg-red-950/60 border border-red-800 rounded-xl text-xs text-red-300">
              {msg}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-neutral-300 block mb-1">
                  Page Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Campus FAQ & Delivery Guide"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-300 block mb-1">
                  URL Route Path / Slug
                </label>
                <div className="flex items-center">
                  <span className="text-xs text-neutral-500 px-3 py-2.5 bg-neutral-950 border border-r-0 border-neutral-800 rounded-l-xl">
                    /
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="faq"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-r-xl text-xs text-white font-mono placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            {/* SEO Meta Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-neutral-950/60 border border-neutral-800">
              <div>
                <label className="text-xs font-semibold text-neutral-300 block mb-1 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-emerald-400" />
                  SEO Meta Title (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Custom browser tab & Google title"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-neutral-300 block mb-1">
                  SEO Meta Description (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Short summary for search engines (max ~155 chars)"
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Write / Preview Tabs */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-neutral-300">
                  Markdown Content Body
                </label>
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-neutral-950 border border-neutral-800 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setEditorMode("write")}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-colors ${
                      editorMode === "write"
                        ? "bg-emerald-600 text-white"
                        : "text-neutral-400 hover:text-white"
                    }`}
                  >
                    <Code2 className="w-3 h-3" />
                    <span>Write</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorMode("preview")}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-colors ${
                      editorMode === "preview"
                        ? "bg-emerald-600 text-white"
                        : "text-neutral-400 hover:text-white"
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    <span>Live Preview</span>
                  </button>
                </div>
              </div>

              {editorMode === "write" ? (
                <>
                  <textarea
                    rows={12}
                    required
                    placeholder="Use ## Headings, **bold**, *italic*, - bullet lists, > callouts, and [links](/shop)..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white font-mono placeholder-neutral-500 focus:outline-none focus:border-emerald-500 leading-relaxed"
                  />
                  <p className="text-[10px] text-neutral-500">
                    Supports Markdown: <code>## Heading</code>, <code>**bold**</code>, <code>- list item</code>, <code>1. numbered</code>, <code>&gt; callout</code>, and <code>[Link Text](/shop)</code>.
                  </p>
                </>
              ) : (
                <div className="p-6 rounded-2xl bg-white border border-neutral-200 text-neutral-800 min-h-[240px]">
                  <h2 className="text-xl font-extrabold text-neutral-950 mb-4 pb-3 border-b border-neutral-100">
                    {title || "Untitled Page"}
                  </h2>
                  {content.trim() ? (
                    <CmsMarkdownRenderer content={content} />
                  ) : (
                    <p className="text-xs text-neutral-400 italic">
                      Nothing written yet. Switch back to Write to add content.
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isPublished"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 bg-neutral-950 border-neutral-700"
              />
              <label
                htmlFor="isPublished"
                className="text-xs font-semibold text-neutral-300 cursor-pointer"
              >
                Publish publicly (live immediately on save)
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-neutral-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreating(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
              >
                {saving ? "Saving..." : "Save & Publish Page"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. BUILT-IN SYSTEM PAGES (Direct Site Connections)        */}
      {/* ========================================================= */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              Core Platform Pages (Connected Live)
            </h2>
            <p className="text-[11px] text-neutral-400 mt-0.5">
              Customize the live content and SEO tags of built-in routes. Deleting a customized override cleanly reverts that route to its built-in layout.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SYSTEM_CMS_PAGES.map((tpl) => {
            const saved = pagesBySlug.get(tpl.slug);
            return (
              <div
                key={tpl.slug}
                className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800 flex flex-col justify-between gap-4 hover:border-neutral-700 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2 py-0.5 rounded-md">
                      {tpl.route}
                    </span>
                    {saved ? (
                      saved.isPublished ? (
                        <Badge className="bg-emerald-950/80 text-emerald-400 border border-emerald-800 text-[10px] gap-1">
                          <CheckCircle2 className="w-3 h-3" /> CMS Active
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-amber-400 border-amber-800">
                          Draft Override
                        </Badge>
                      )
                    ) : (
                      <Badge variant="outline" className="text-[10px] text-neutral-400 border-neutral-700">
                        Built-in Default
                      </Badge>
                    )}
                  </div>

                  <div>
                    <h3 className="font-bold text-sm text-white">
                      {saved?.title || tpl.title}
                    </h3>
                    <p className="text-[11px] text-neutral-400 mt-1 leading-relaxed">
                      {tpl.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-neutral-800">
                  <Link
                    href={tpl.route}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-400 hover:text-white transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View Live</span>
                  </Link>

                  <div className="flex items-center gap-1.5">
                    {saved && (
                      <button
                        type="button"
                        onClick={() => handleDelete(saved.id, saved.title, true)}
                        className="p-1.5 rounded-lg bg-neutral-800 hover:bg-red-950/80 text-neutral-400 hover:text-red-400 border border-neutral-700/60 transition-colors"
                        title="Revert to built-in default"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startCustomizeSystemPage(tpl)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition-colors"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>{saved ? "Edit CMS" : "Customize"}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. CUSTOM PAGES LIST (Dynamic `/[slug]` + Footer Links)   */}
      {/* ========================================================= */}
      <div className="space-y-3">
        <div>
          <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-400" />
            Custom Pages ({customPages.length})
          </h2>
          <p className="text-[11px] text-neutral-400 mt-0.5">
            Create standalone pages like <code>/faq</code>, <code>/delivery-points</code>, or <code>/escrow-guide</code>. Published custom pages automatically show up in the site Footer.
          </p>
        </div>

        {/* Mobile Scroll Hint */}
        <div className="flex sm:hidden items-center gap-1.5 px-1 text-[11px] text-neutral-400">
          <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>Swipe horizontally to view all page details &amp; actions</span>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-neutral-700 scrollbar-track-neutral-900/50">
            <div className="min-w-[620px] divide-y divide-neutral-800">
              {customPages.length === 0 ? (
                <div className="p-8 text-center text-xs text-neutral-500 space-y-2">
                  <p>No custom pages created yet.</p>
                  <p className="text-[11px] text-neutral-400">
                    Click <strong>Create Custom Page</strong> above to publish an FAQ, delivery guide, or campus policy page.
                  </p>
                </div>
              ) : (
                customPages.map((p) => (
                  <div
                    key={p.id}
                    className="p-4 sm:p-5 flex items-center justify-between hover:bg-neutral-800/40 transition-colors gap-6"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-neutral-800/80 border border-neutral-700/60 text-emerald-400 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-sm text-white whitespace-nowrap">
                            {p.title}
                          </span>
                          <span className="text-[11px] font-mono text-neutral-400 bg-neutral-950/80 border border-neutral-800 px-2 py-0.5 rounded-md whitespace-nowrap">
                            /{p.slug}
                          </span>
                          {p.isPublished ? (
                            <Badge className="bg-emerald-950/80 text-emerald-400 border border-emerald-800 text-[10px] whitespace-nowrap">
                              Published &amp; In Footer
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="text-[10px] text-neutral-400 whitespace-nowrap"
                            >
                              Draft
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-neutral-400 whitespace-nowrap">
                          Updated {formatDate(p.updatedAt)} ·{" "}
                          {p.content.length.toLocaleString()} characters
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href={`/${p.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 border border-neutral-700/60 text-xs font-medium text-neutral-200 transition-colors"
                        title="View live page"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-neutral-400" />
                        <span>View</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 border border-neutral-700/60 text-xs font-medium text-neutral-200 transition-colors"
                        title="Edit page"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-neutral-400" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id, p.title, false)}
                        className="p-2 rounded-xl bg-neutral-800/80 hover:bg-red-950/80 hover:text-red-400 border border-neutral-700/60 text-neutral-400 transition-colors"
                        title="Delete page"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
