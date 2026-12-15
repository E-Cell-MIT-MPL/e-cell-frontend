"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronDown,
  Eye,
  FileText,
  Globe,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import {
  DECK_MAX_BYTES,
  formatBytes,
  getPsAttachmentUrl,
  type ProblemStatement,
} from "@/data/businessMandateCases";
import { createClient } from "@/lib/supabase/client";
import {
  deleteProblemStatement,
  saveProblemStatement,
  toggleProblemStatementPublish,
} from "@/app/business-mandate/admin/actions";
import ProblemStatementsShowcase from "./ProblemStatementsShowcase";
import styles from "./mandate.module.css";

const inputClass =
  "w-full rounded-xl border border-white/20 bg-black/45 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus-visible:border-white/70 focus-visible:outline-none";

const secondaryButton =
  "rounded-lg border border-white/25 px-3 py-2 text-xs sm:text-sm font-medium transition hover:bg-white/10";

const primaryButton =
  "rounded-lg bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-black transition hover:bg-white/85 disabled:opacity-45";

function nextCodeAndNumber(statements: ProblemStatement[]) {
  const used = new Set(statements.map((s) => s.code));
  let counter = statements.length + 1;
  let candidate = `ps-${String(counter).padStart(2, "0")}`;
  while (used.has(candidate)) {
    counter += 1;
    candidate = `ps-${String(counter).padStart(2, "0")}`;
  }
  return {
    code: candidate,
    number: String(counter).padStart(2, "0"),
    sortOrder: counter,
  };
}

function formatStatementLabel(ps: ProblemStatement) {
  const meta = [ps.companyName?.trim(), ps.track?.trim()].filter(Boolean);
  return meta.length > 0
    ? `Case ${ps.number} · ${meta.join(" · ")} — ${ps.title}`
    : `Case ${ps.number} — ${ps.title}`;
}

export default function AdminProblemStatementsPanel({
  statements,
}: {
  statements: ProblemStatement[];
}) {
  const router = useRouter();
  const defaults = nextCodeAndNumber(statements);
  const [editingCode, setEditingCode] = useState<string | null>(null);

  const [code, setCode] = useState(defaults.code);
  const [number, setNumber] = useState(defaults.number);
  const [track, setTrack] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [metric, setMetric] = useState("");
  const [title, setTitle] = useState("");
  const [brief, setBrief] = useState("");
  const [deliverable, setDeliverable] = useState("");
  const [sortOrder, setSortOrder] = useState(defaults.sortOrder);
  const [attachmentPath, setAttachmentPath] = useState("");
  const [publishOnSave, setPublishOnSave] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState("");

  const [showPreview, setShowPreview] = useState(false);
  const [previewScope, setPreviewScope] = useState<"drafts" | "live">("drafts");
  const [previewSurface, setPreviewSurface] = useState<"landing" | "dropdown">(
    "landing",
  );
  const [previewDropdownCode, setPreviewDropdownCode] = useState("");

  const pdfInputRef = useRef<HTMLInputElement>(null);
  const previewSectionRef = useRef<HTMLElement>(null);
  const formHeadingRef = useRef<HTMLHeadingElement>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    const next = nextCodeAndNumber(statements);
    setEditingCode(null);
    setCode(next.code);
    setNumber(next.number);
    setTrack("");
    setCompanyName("");
    setMetric("");
    setTitle("");
    setBrief("");
    setDeliverable("");
    setSortOrder(next.sortOrder);
    setAttachmentPath("");
    setPublishOnSave(false);
    setPdfError("");
    if (pdfInputRef.current) pdfInputRef.current.value = "";
  }, [statements]);

  const publishedStatements = statements.filter((item) => item.isPublished);
  const previewStatements =
    previewScope === "live" ? publishedStatements : statements;
  const previewSelected = previewStatements.find(
    (s) => s.code === previewDropdownCode,
  );

  function loadForEdit(item: ProblemStatement) {
    setEditingCode(item.code);
    setCode(item.code);
    setNumber(item.number);
    setTrack(item.track);
    setCompanyName(item.companyName ?? "");
    setMetric(item.metric);
    setTitle(item.title);
    setBrief(item.brief);
    setDeliverable(item.deliverable);
    setSortOrder(item.sortOrder ?? 1);
    setAttachmentPath(item.attachmentPath ?? "");
    setPublishOnSave(Boolean(item.isPublished));
    setPdfError("");
    setSaveError("");
    setSaveSuccess("");
    formHeadingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetToNew() {
    const next = nextCodeAndNumber(statements);
    setEditingCode(null);
    setCode(next.code);
    setNumber(next.number);
    setTrack("");
    setCompanyName("");
    setMetric("");
    setTitle("");
    setBrief("");
    setDeliverable("");
    setSortOrder(next.sortOrder);
    setAttachmentPath("");
    setPublishOnSave(false);
    setPdfError("");
    setSaveError("");
    if (pdfInputRef.current) pdfInputRef.current.value = "";
  }

  async function handlePdfUpload(file: File | undefined) {
    setPdfError("");
    if (!file) return;
    if (file.size > DECK_MAX_BYTES) {
      setPdfError(`Case PDF must be ${formatBytes(DECK_MAX_BYTES)} or smaller.`);
      return;
    }
    const header = await file
      .slice(0, 5)
      .text()
      .catch(() => "");
    if (!/\.pdf$/i.test(file.name) || header !== "%PDF-") {
      setPdfError("Choose a valid PDF file.");
      return;
    }

    const safeFolder =
      (code || "ps")
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-|-$/g, "") || "ps";
    const safeName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/^-+/, "");
    const targetPath = `${safeFolder}/${crypto.randomUUID()}-${safeName || "brief.pdf"}`;

    setUploadingPdf(true);
    try {
      const { error } = await createClient()
        .storage.from("business-mandate-ps-files")
        .upload(targetPath, file, {
          contentType: "application/pdf",
          upsert: false,
        });
      if (error) {
        setPdfError("Could not upload case PDF. Check permissions and try again.");
        return;
      }
      setAttachmentPath(targetPath);
    } catch {
      setPdfError("Could not reach Supabase Storage to upload the PDF.");
    } finally {
      setUploadingPdf(false);
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || uploadingPdf) return;
    setSaving(true);
    setSaveError("");
    setSaveSuccess("");

    try {
      const formData = new FormData(event.currentTarget);
      const result = await saveProblemStatement(formData);
      if (result.error) {
        setSaveError(result.error);
        return;
      }
      setSaveSuccess(
        `Saved "${title.trim()}" (${result.savedCode}). Review it in the list or Frontend Preview below.`,
      );
      router.refresh();
    } catch {
      setSaveError("Could not save the problem statement. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function openPreview() {
    setShowPreview((prev) => {
      const next = !prev;
      if (next) {
        window.setTimeout(() => {
          previewSectionRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }, 50);
      }
      return next;
    });
  }

  return (
    <div className="mt-6 space-y-6">
      {/* Status & Publish Action Bar */}
      <section
        data-mandate-box
        className={`${styles.sectionBox} flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6`}
      >
        <div>
          <h2 className="text-lg font-semibold text-white">
            Problem statements publishing
          </h2>
          <p className="mt-1 text-sm text-white/65">
            {statements.length} configured · {publishedStatements.length} posted
            to main site · {statements.length - publishedStatements.length}{" "}
            drafts
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openPreview}
            className={`${secondaryButton} inline-flex items-center gap-1.5`}
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            {showPreview ? "Hide frontend preview" : "Frontend preview"}
          </button>

          {statements.length > 0 && (
            <form action={toggleProblemStatementPublish}>
              <input type="hidden" name="mode" value="publish_all" />
              <button type="submit" className={primaryButton}>
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-4 w-4" aria-hidden="true" />
                  Post all to main site
                </span>
              </button>
            </form>
          )}

          {publishedStatements.length > 0 && (
            <form action={toggleProblemStatementPublish}>
              <input type="hidden" name="mode" value="unpublish_all" />
              <button type="submit" className={secondaryButton}>
                Unpost (show uploading shortly)
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Upload / Add / Edit Problem Statement Form */}
      <section data-mandate-box className={`${styles.sectionBox} p-5 sm:p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
          <div>
            <h3
              ref={formHeadingRef}
              className="text-lg font-semibold text-white"
            >
              {editingCode
                ? `Edit problem statement (${editingCode})`
                : "Upload / add a problem statement"}
            </h3>
            <p className="mt-1 text-xs text-white/60">
              Only Headline title is required—all other fields and the PDF brief
              are optional. Add as many statements as needed.
            </p>
          </div>
          {editingCode && (
            <button
              type="button"
              onClick={resetToNew}
              className={`${secondaryButton} inline-flex items-center gap-1.5`}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New problem statement
            </button>
          )}
        </div>

        <form onSubmit={handleSave} className="mt-5 grid gap-4">
          <input type="hidden" name="originalCode" value={editingCode ?? ""} />
          <input type="hidden" name="attachmentPath" value={attachmentPath} />
          <input
            type="hidden"
            name="isPublished"
            value={publishOnSave ? "yes" : "no"}
          />

          <label className="grid gap-1.5 text-xs font-medium text-white/85">
            Headline title *
            <input
              required
              name="title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setSaveError("");
              }}
              placeholder="e.g. Fix dark-store economics in Tier-2 towns"
              className={inputClass}
            />
          </label>

          <label className="grid gap-1.5 text-xs font-medium text-white/70">
            Problem brief (optional)
            <textarea
              rows={3}
              name="brief"
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="Optional: describe the company context and core business problem…"
              className={inputClass}
            />
          </label>

          <label className="grid gap-1.5 text-xs font-medium text-white/70">
            In your deck / Deliverable (optional)
            <textarea
              rows={2}
              name="deliverable"
              value={deliverable}
              onChange={(e) => setDeliverable(e.target.value)}
              placeholder="Optional: what teams should include in their pitch deck…"
              className={inputClass}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="grid gap-1.5 text-xs font-medium text-white/70">
              Track / Industry (optional)
              <input
                name="track"
                value={track}
                onChange={(e) => setTrack(e.target.value)}
                placeholder="e.g. Consumer FinTech"
                className={inputClass}
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-white/70">
              Company / Partner (optional)
              <input
                name="companyName"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Optional partner name"
                className={inputClass}
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-white/70">
              Evaluation focus (optional)
              <input
                name="metric"
                value={metric}
                onChange={(e) => setMetric(e.target.value)}
                placeholder="e.g. Focus: Unit economics"
                className={inputClass}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="grid gap-1.5 text-xs font-medium text-white/70">
              Code (auto-generated if blank)
              <input
                name="code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="ps-04"
                className={inputClass}
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-white/70">
              Case # (auto-filled if blank)
              <input
                name="number"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                placeholder="04"
                className={inputClass}
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-white/70">
              Sort order (optional)
              <input
                type="number"
                min={0}
                max={999}
                name="sortOrder"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                className={inputClass}
              />
            </label>
          </div>

          {/* Optional PS PDF Upload */}
          <div className="rounded-xl border border-dashed border-white/20 bg-black/25 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-white">
                  Case Brief PDF (optional)
                </p>
                <p className="mt-0.5 text-xs text-white/55">
                  Attach a PDF brief (max 20 MB) if companies provided a
                  document.
                </p>
              </div>
              <label
                className={`${secondaryButton} inline-flex cursor-pointer items-center gap-1.5`}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {uploadingPdf
                  ? "Uploading PDF…"
                  : attachmentPath
                    ? "Replace PDF"
                    : "Upload PDF"}
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  disabled={uploadingPdf}
                  className="sr-only"
                  onChange={(event) =>
                    handlePdfUpload(event.currentTarget.files?.[0])
                  }
                />
              </label>
            </div>

            {attachmentPath && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/15 bg-white/[.04] px-3 py-2 text-xs">
                <a
                  href={getPsAttachmentUrl(attachmentPath) ?? "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-white underline underline-offset-4"
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  {attachmentPath}
                </a>
                <button
                  type="button"
                  onClick={() => setAttachmentPath("")}
                  className="text-white/65 hover:text-white"
                >
                  Remove attachment
                </button>
              </div>
            )}

            {pdfError && (
              <p role="alert" className="mt-2 text-xs text-red-300">
                {pdfError}
              </p>
            )}
          </div>

          {saveError && (
            <p
              role="alert"
              className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200"
            >
              {saveError}
            </p>
          )}

          {saveSuccess && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100"
            >
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                {saveSuccess}
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowPreview(true);
                  window.setTimeout(() => {
                    previewSectionRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }, 50);
                }}
                className="rounded-lg border border-emerald-300/40 px-3 py-1 text-xs font-semibold text-emerald-50 hover:bg-emerald-400/15"
              >
                Open frontend preview
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <label className="flex items-center gap-2 text-sm text-white/80">
              <input
                type="checkbox"
                checked={publishOnSave}
                onChange={(e) => setPublishOnSave(e.target.checked)}
              />
              Post this statement live on the main site immediately
            </label>

            <button
              type="submit"
              disabled={uploadingPdf || saving}
              className={primaryButton}
            >
              {saving
                ? "Saving…"
                : editingCode
                  ? "Update problem statement"
                  : "Save problem statement"}
            </button>
          </div>
        </form>
      </section>

      {/* Configured Statements List */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold text-white">
            Configured problem statements ({statements.length})
          </h3>
          {!showPreview && statements.length > 0 && (
            <button
              type="button"
              onClick={openPreview}
              className={`${secondaryButton} inline-flex items-center gap-1.5`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Preview how these look on site
            </button>
          )}
        </div>
        {statements.length === 0 ? (
          <p className="text-sm text-white/60">
            No problem statements saved yet. Use the form above to add them.
          </p>
        ) : (
          <ul className="space-y-3">
            {statements.map((item) => (
              <li
                key={item.code}
                data-mandate-box
                className={`${styles.sectionBox} flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs uppercase text-white/60">
                      {item.code} · #{item.number}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        item.isPublished
                          ? "border-emerald-400/35 bg-emerald-400/15 text-emerald-100"
                          : "border-white/20 bg-white/10 text-white/75"
                      }`}
                    >
                      {item.isPublished ? "Live on site" : "Draft"}
                    </span>
                    {item.companyName?.trim() && (
                      <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-white/85">
                        {item.companyName}
                      </span>
                    )}
                    {item.track?.trim() && (
                      <span className="text-xs text-white/55">
                        {item.track}
                      </span>
                    )}
                    {item.attachmentUrl && (
                      <a
                        href={item.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-white/80 underline underline-offset-4 hover:text-white"
                      >
                        <FileText className="h-3 w-3" aria-hidden="true" />
                        PDF
                      </a>
                    )}
                  </div>
                  <p className="mt-1.5 text-base font-semibold text-white">
                    {item.title}
                  </p>
                  {item.brief?.trim() && (
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-white/60">
                      {item.brief}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => loadForEdit(item)}
                    className={`${secondaryButton} inline-flex items-center gap-1.5`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>

                  <form action={toggleProblemStatementPublish}>
                    <input
                      type="hidden"
                      name="mode"
                      value={item.isPublished ? "unpublish_one" : "publish_one"}
                    />
                    <input type="hidden" name="code" value={item.code} />
                    <button type="submit" className={secondaryButton}>
                      {item.isPublished ? "Move to draft" : "Post live"}
                    </button>
                  </form>

                  <form action={deleteProblemStatement}>
                    <input type="hidden" name="code" value={item.code} />
                    <button
                      type="submit"
                      aria-label={`Delete ${item.title}`}
                      className="rounded-lg border border-red-400/30 px-2.5 py-2 text-xs text-red-200 transition hover:bg-red-400/15"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Frontend Preview Panel */}
      {showPreview && (
        <section
          ref={previewSectionRef}
          data-mandate-box
          className={`${styles.sectionBox} p-5 sm:p-6`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[.22em] text-white/50">
                Live frontend preview
              </p>
              <h3 className="mt-1 text-base font-semibold text-white">
                Preview how teams see problem statements before posting
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPreviewScope("drafts")}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${previewScope === "drafts" ? "border-white bg-white text-black" : "border-white/20 text-white/75 hover:bg-white/10"}`}
              >
                Preview all ({statements.length})
              </button>
              <button
                type="button"
                onClick={() => setPreviewScope("live")}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${previewScope === "live" ? "border-white bg-white text-black" : "border-white/20 text-white/75 hover:bg-white/10"}`}
              >
                Currently live ({publishedStatements.length})
              </button>
              <button
                type="button"
                onClick={() =>
                  setPreviewSurface((prev) =>
                    prev === "landing" ? "dropdown" : "landing",
                  )
                }
                className="rounded-lg border border-white/25 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
              >
                {previewSurface === "landing"
                  ? "Switch to submission dropdown view"
                  : "Switch to main site cards view"}
              </button>
            </div>
          </div>

          {previewSurface === "landing" ? (
            <div className="mt-2">
              <ProblemStatementsShowcase
                officialStatements={previewStatements}
              />
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-white/15 bg-black/30 p-4 sm:p-5">
              <label className="block text-sm font-semibold text-white">
                Submission dropdown preview
                <div className="relative mt-2">
                  <select
                    value={previewDropdownCode}
                    onChange={(event) =>
                      setPreviewDropdownCode(event.target.value)
                    }
                    className={`${styles.mandateSelect} pr-10`}
                  >
                    <option value="">
                      {previewStatements.length > 0
                        ? "Choose a problem statement…"
                        : "Locked until problem statements are posted…"}
                    </option>
                    {previewStatements.map((ps) => (
                      <option key={ps.code} value={ps.code}>
                        {formatStatementLabel(ps)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/55"
                  />
                </div>
              </label>
              {previewSelected && (
                <div className="mt-4 rounded-xl border border-white/15 bg-white/[.04] p-4 text-sm">
                  <p className="font-semibold text-white">
                    {previewSelected.title}
                  </p>
                  {previewSelected.brief?.trim() && (
                    <p className="mt-1 text-white/70">
                      {previewSelected.brief}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
