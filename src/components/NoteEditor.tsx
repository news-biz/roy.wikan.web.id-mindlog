import {
  Bold,
  ClipboardPaste,
  Code2,
  Eye,
  Heading2,
  ImagePlus,
  Italic,
  Lock,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Table,
  Wand2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { encryptSecretText } from '../lib/crypto';
import { isEnglishLang } from '../lib/i18n';
import { compressImageToWebP } from '../lib/imageCompressor';
import {
  RESERVED_SEO_SLUGS,
  buildLockedBlockMarkup,
  calculateReadingTime,
  countLockedBlocks,
  extractPublicExcerpt,
  extractPublicImages,
  isValidSeoSlug,
  isWorthyFeaturedDimension,
  pickBestFeaturedImage,
  renderSafeMarkdownHtml,
  sanitizeSlug,
  slugifyTitle,
  splitContentSegments,
  suggestSmartTagsFromContent,
  type MeasuredImageCandidate,
} from '../lib/markdown';
import {
  cleanAndFormatText,
  detectPasteSource,
  type FormatMode,
  type PasteSourceHint,
} from '../lib/smartPaste';
import type { StorageAdapter } from '../lib/storage/adapter';
import type { Note, NoteStatus, SiteLanguage } from '../types/note';
import { LockedBlockCard } from './LockedBlockCard';

interface NoteEditorProps {
  initialNote?: Note | null;
  defaultAuthor: string;
  language?: SiteLanguage;
  storage: StorageAdapter;
  existingTags?: string[];
  onSaveSuccess: (saved: Note) => void;
  onCancel: () => void;
  onStateChange?: (state: { saving: boolean; status: NoteStatus }) => void;
  onRegisterSubmit?: (submitFn: (() => void) | null) => void;
}

const EDITOR_MODE_STORAGE_KEY = 'devlog_editor_experience_mode';

function probeImageDimensions(url: string, timeoutMs = 1500): Promise<MeasuredImageCandidate | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    let settled = false;
    const finish = (res: MeasuredImageCandidate | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(res);
    };
    const timer = window.setTimeout(() => finish(null), timeoutMs);
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      finish({
        url,
        width: img.naturalWidth || 0,
        height: img.naturalHeight || 0,
      });
    };
    img.onerror = () => finish(null);
    img.src = url;
  });
}

export function NoteEditor({
  initialNote,
  defaultAuthor,
  language = 'id-ID',
  storage,
  existingTags = [],
  onSaveSuccess,
  onCancel,
  onStateChange,
  onRegisterSubmit,
}: NoteEditorProps) {
  const en = isEnglishLang(language);
  const isEditing = Boolean(initialNote);
  const [editorExperienceMode, setEditorExperienceMode] = useState<'newbie' | 'advanced'>(() => {
    if (typeof window === 'undefined') return 'newbie';
    try {
      const savedEditor = window.localStorage.getItem(EDITOR_MODE_STORAGE_KEY);
      if (savedEditor === 'advanced' || savedEditor === 'newbie') return savedEditor;
      return window.localStorage.getItem('devlog_settings_experience_mode') === 'advanced'
        ? 'advanced'
        : 'newbie';
    } catch {
      return 'newbie';
    }
  });

  const [title, setTitle] = useState(initialNote?.title || '');
  const [slug, setSlug] = useState(initialNote?.slug || '');
  const [manualSlug, setManualSlug] = useState(Boolean(initialNote));
  const [status, setStatus] = useState<NoteStatus>(initialNote?.status || 'published');
  const [tags, setTags] = useState<string[]>(initialNote?.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [summary, setSummary] = useState(initialNote?.summary || '');
  const [coverImage, setCoverImage] = useState(initialNote?.coverImage || '');
  const [contentMd, setContentMd] = useState(initialNote?.contentMd || '');

  const [editorTab, setEditorTab] = useState<'write' | 'preview'>('write');
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'info' | 'error'; text: string } | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<string | null>(null);

  // Banner deteksi otomatis saat user Ctrl+V teks mentah ke editor
  const [pasteHint, setPasteHint] = useState<{
    source: Exclude<PasteSourceHint, 'plain'>;
    rawClip: string;
  } | null>(null);

  // Modal Rapikan Teks (bisa rapikan teks pilihan, seluruh editor, atau teks tempel baru)
  const [formatModalOpen, setFormatModalOpen] = useState(false);
  const [formatScope, setFormatScope] = useState<'selection' | 'all' | 'insert' | 'replace-clip'>('all');
  const [formatSelectionRange, setFormatSelectionRange] = useState<{ start: number; end: number } | null>(
    null
  );
  const [formatMode, setFormatMode] = useState<FormatMode>('auto');
  const [formatRawText, setFormatRawText] = useState('');
  const [stripWaHeaders, setStripWaHeaders] = useState(true);
  const [unwrapLines, setUnwrapLines] = useState(false);
  const [clipboardNotice, setClipboardNotice] = useState<string | null>(null);

  // Lock Block Modal State
  const [lockModalOpen, setLockModalOpen] = useState(false);
  const [lockHintLabel, setLockHintLabel] = useState(() =>
    isEnglishLang(language) ? 'Locked Section' : 'Bagian Terkunci'
  );
  const [lockPlainText, setLockPlainText] = useState('');
  const [lockPassword, setLockPassword] = useState('');
  const [lockSelectionRange, setLockSelectionRange] = useState<{ start: number; end: number } | null>(
    null
  );
  const [encrypting, setEncrypting] = useState(false);

  const formRef = useRef<HTMLFormElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadedDimensionsRef = useRef<Map<string, { width: number; height: number }>>(new Map());

  useEffect(() => {
    onStateChange?.({ saving, status });
  }, [saving, status, onStateChange]);

  useEffect(() => {
    if (!onRegisterSubmit) return;
    onRegisterSubmit(() => {
      formRef.current?.requestSubmit();
    });
    return () => {
      onRegisterSubmit(null);
    };
  }, [onRegisterSubmit]);

  const handleSetEditorExperienceMode = (nextMode: 'newbie' | 'advanced') => {
    setEditorExperienceMode(nextMode);
    try {
      window.localStorage.setItem(EDITOR_MODE_STORAGE_KEY, nextMode);
    } catch {
      // ignore
    }
    if (nextMode === 'advanced') {
      if (!slug.trim() && title.trim()) {
        setSlug(slugifyTitle(title));
      }
      if (tags.length === 0 && (title.trim() || contentMd.trim())) {
        setTags(suggestSmartTagsFromContent(title, contentMd, 3, existingTags));
      }
    }
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!manualSlug) {
      setSlug(slugifyTitle(val));
    }
  };

  const addTag = (raw: string) => {
    const clean = raw
      .split(',')
      .map((t) => t.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-'))
      .filter(Boolean);
    if (clean.length === 0) return;
    setTags((prev) => Array.from(new Set([...prev, ...clean])));
    setTagInput('');
  };

  const insertAtCursor = (snippet: string, replaceRange?: { start: number; end: number }) => {
    const el = textareaRef.current;
    if (!el) {
      setContentMd((prev) => (prev ? `${prev}\n${snippet}` : snippet));
      return;
    }
    const start = replaceRange ? replaceRange.start : el.selectionStart;
    const end = replaceRange ? replaceRange.end : el.selectionEnd;
    const next = contentMd.slice(0, start) + snippet + contentMd.slice(end);
    setContentMd(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const wrapSelection = (before: string, after: string, fallbackText: string) => {
    const el = textareaRef.current;
    if (!el) {
      insertAtCursor(`${before}${fallbackText}${after}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = contentMd.slice(start, end) || fallbackText;
    insertAtCursor(`${before}${selected}${after}`, { start, end });
  };

  const handleOpenLockModal = () => {
    const el = textareaRef.current;
    if (el) {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const selected = contentMd.slice(start, end);
      setLockSelectionRange({ start, end });
      setLockPlainText(selected);
    } else {
      setLockSelectionRange(null);
      setLockPlainText('');
    }
    setLockHintLabel(en ? 'Locked Section' : 'Bagian Terkunci');
    setLockPassword('');
    setLockModalOpen(true);
  };

  const handleInsertEncryptedBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lockPlainText.trim()) {
      setFeedback({
        type: 'error',
        text: en
          ? 'Secret text content to lock cannot be empty.'
          : 'Isi teks rahasia yang ingin dikunci tidak boleh kosong.',
      });
      return;
    }
    if (lockPassword.length < 4) {
      setFeedback({
        type: 'error',
        text: en
          ? 'Lock password must be at least 4 characters.'
          : 'Password gembok minimal 4 karakter.',
      });
      return;
    }

    setEncrypting(true);
    try {
      const encrypted = await encryptSecretText(lockPlainText, lockPassword);
      const id = `sec-${Date.now().toString(36)}`;
      const markup = `\n${buildLockedBlockMarkup(id, lockHintLabel, encrypted)}\n`;
      insertAtCursor(markup, lockSelectionRange || undefined);
      setLockModalOpen(false);
      setLockPlainText('');
      setLockPassword('');
      setFeedback({
        type: 'info',
        text: en
          ? 'Block encrypted with AES-GCM 256-bit and inserted into your note.'
          : 'Blok berhasil dienkripsi dengan AES-GCM 256-bit dan disisipkan ke catatan.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : en ? 'Failed to encrypt text.' : 'Gagal mengenkripsi teks.',
      });
    } finally {
      setEncrypting(false);
    }
  };

  const liveFormatResult = useMemo(
    () =>
      cleanAndFormatText(formatRawText, formatMode, {
        stripWaHeaders,
        unwrapLines,
      }),
    [formatRawText, formatMode, stripWaHeaders, unwrapLines]
  );

  const handleOpenFormatModal = (prefillClip?: string) => {
    setClipboardNotice(null);
    const el = textareaRef.current;

    if (typeof prefillClip === 'string') {
      setFormatScope('replace-clip');
      setFormatSelectionRange(null);
      setFormatRawText(prefillClip);
      const detected = detectPasteSource(prefillClip);
      setFormatMode(detected === 'whatsapp' ? 'whatsapp' : detected === 'ai' ? 'ai' : 'auto');
      setFormatModalOpen(true);
      return;
    }

    if (el && el.selectionStart !== el.selectionEnd) {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const selected = contentMd.slice(start, end);
      setFormatScope('selection');
      setFormatSelectionRange({ start, end });
      setFormatRawText(selected);
      const detected = detectPasteSource(selected);
      setFormatMode(detected === 'whatsapp' ? 'whatsapp' : detected === 'ai' ? 'ai' : 'auto');
    } else if (contentMd.trim()) {
      setFormatScope('all');
      setFormatSelectionRange(null);
      setFormatRawText(contentMd);
      const detected = detectPasteSource(contentMd);
      setFormatMode(detected === 'whatsapp' ? 'whatsapp' : detected === 'ai' ? 'ai' : 'auto');
    } else {
      setFormatScope('insert');
      setFormatSelectionRange(null);
      setFormatRawText('');
      setFormatMode('auto');
    }

    setFormatModalOpen(true);
  };

  const handlePasteFromClipboardIntoModal = async () => {
    setClipboardNotice(null);
    try {
      const clipText = await navigator.clipboard.readText();
      if (!clipText || !clipText.trim()) {
        setClipboardNotice(
          en
            ? 'Clipboard is empty. Copy text first or press Ctrl+V in the left box.'
            : 'Clipboard kosong. Salin teks terlebih dahulu atau tekan Ctrl+V di kotak kiri.'
        );
        return;
      }
      setFormatRawText(clipText);
      if (formatScope === 'all' && contentMd.trim() && clipText.trim() !== contentMd.trim()) {
        setFormatScope('insert');
      }
      const detected = detectPasteSource(clipText);
      if (detected === 'whatsapp') setFormatMode('whatsapp');
      else if (detected === 'ai') setFormatMode('ai');
    } catch {
      setClipboardNotice(
        en
          ? 'Browser blocked automatic clipboard access — click the left box and press Ctrl+V.'
          : 'Browser memblokir akses otomatis clipboard — silakan klik kotak kiri lalu tekan Ctrl+V.'
      );
    }
  };

  const handleApplyFormattedText = () => {
    const formatted = liveFormatResult.output;
    if (!formatted.trim()) return;

    setUndoSnapshot(contentMd);

    if (formatScope === 'selection' && formatSelectionRange) {
      insertAtCursor(formatted, formatSelectionRange);
    } else if (formatScope === 'all') {
      setContentMd(formatted);
    } else if (pasteHint && contentMd.includes(pasteHint.rawClip)) {
      setContentMd(contentMd.replace(pasteHint.rawClip, formatted));
      setPasteHint(null);
    } else {
      insertAtCursor(formatted);
    }

    setFormatModalOpen(false);
    setFeedback({
      type: 'info',
      text:
        liveFormatResult.changes.length > 0
          ? en
            ? `Text formatted (${liveFormatResult.changes.join(', ')}).`
            : `Teks berhasil dirapikan (${liveFormatResult.changes.join(', ')}).`
          : en
          ? 'Text applied to editor.'
          : 'Teks berhasil diterapkan ke editor.',
    });
  };

  const handleUndoFormat = () => {
    if (undoSnapshot === null) return;
    setContentMd(undoSnapshot);
    setUndoSnapshot(null);
    setFeedback({
      type: 'info',
      text: en
        ? 'Formatting changes reverted to previous version.'
        : 'Perubahan pemformatan dikembalikan ke versi sebelumnya.',
    });
  };

  const handleImageFiles = async (files: FileList | File[]) => {
    const fileArr = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (fileArr.length === 0) return;

    const existingImageCount = extractPublicImages(contentMd).length;
    let addedCount = 0;
    let assignedCover = Boolean(coverImage.trim());

    setUploadingImage(true);
    setFeedback(null);
    try {
      for (const file of fileArr) {
        const compressed = await compressImageToWebP(file);
        const uploadedUrl = await storage.uploadImage(compressed);
        uploadedDimensionsRef.current.set(uploadedUrl, {
          width: compressed.width,
          height: compressed.height,
        });
        const altText = file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ');
        insertAtCursor(`\n![${altText}](${uploadedUrl})\n`);
        addedCount += 1;

        if (
          !assignedCover &&
          existingImageCount + addedCount > 1 &&
          isWorthyFeaturedDimension(compressed.width, compressed.height)
        ) {
          setCoverImage(uploadedUrl);
          assignedCover = true;
        }
        const origKb = Math.round(compressed.originalSizeBytes / 1024);
        const nextKb = Math.round(compressed.sizeBytes / 1024);
        setFeedback({
          type: 'info',
          text: en
            ? `Image compressed to WebP (${origKb} KB → ${nextKb} KB) and inserted.`
            : `Gambar dikompresi ke WebP (${origKb} KB → ${nextKb} KB) dan disisipkan.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : en
            ? 'Failed to compress or upload image.'
            : 'Gagal mengompres atau mengunggah gambar.',
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleTextareaPaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    // 1. Cek jika clipboard berisi gambar (Screenshot / Ctrl+V)
    const items = Array.from(e.clipboardData.items);
    const imageFiles: File[] = [];
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) imageFiles.push(f);
      }
    }
    if (imageFiles.length > 0) {
      e.preventDefault();
      await handleImageFiles(imageFiles);
      return;
    }

    // 2. Deteksi teks WA / AI / baris berantakan agar user bisa rapikan 1-klik
    const pastedText = e.clipboardData.getData('text/plain');
    if (pastedText) {
      const detected = detectPasteSource(pastedText);
      if (detected === 'whatsapp' || detected === 'ai' || detected === 'messy') {
        setPasteHint({ source: detected, rawClip: pastedText });
      }
    }
  };

  const handleConvertLastPaste = () => {
    if (!pasteHint) return;
    const result = cleanAndFormatText(
      pasteHint.rawClip,
      pasteHint.source === 'whatsapp' ? 'whatsapp' : pasteHint.source === 'ai' ? 'ai' : 'cleanup',
      { stripWaHeaders: true }
    );

    setUndoSnapshot(contentMd);

    // Ganti teks mentah terakhir jika masih ada persis di dalam editor
    if (contentMd.includes(pasteHint.rawClip)) {
      setContentMd(contentMd.replace(pasteHint.rawClip, result.output));
    } else {
      insertAtCursor(result.output);
    }
    setPasteHint(null);
    setFeedback({
      type: 'info',
      text:
        result.changes.length > 0
          ? en
            ? `Pasted text formatted (${result.changes.join(', ')}).`
            : `Teks hasil tempel dirapikan (${result.changes.join(', ')}).`
          : en
          ? 'Pasted text is already clean.'
          : 'Teks hasil tempel sudah bersih dan rapi.',
    });
  };

  const resolveAutoFeaturedImage = async (
    markdownBody: string,
    preferredCover?: string
  ): Promise<string | undefined> => {
    const publicUrls = extractPublicImages(markdownBody);
    if (publicUrls.length < 2) return undefined;

    const candidates: MeasuredImageCandidate[] = [];
    for (const url of publicUrls.slice(0, 6)) {
      const known = uploadedDimensionsRef.current.get(url);
      if (known) {
        candidates.push({ url, width: known.width, height: known.height });
        continue;
      }
      const probed = await probeImageDimensions(url);
      if (probed) {
        uploadedDimensionsRef.current.set(url, { width: probed.width, height: probed.height });
        candidates.push(probed);
      }
    }

    const best = pickBestFeaturedImage(candidates, preferredCover);
    return best || undefined;
  };

  const handleSubmitNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFeedback({
        type: 'error',
        text: en ? 'Note title is required.' : 'Judul catatan wajib diisi.',
      });
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (!contentMd.trim()) {
      setFeedback({
        type: 'error',
        text: en ? 'Note content cannot be empty.' : 'Isi catatan masih kosong.',
      });
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    const isNewbie = editorExperienceMode === 'newbie';
    let finalSlug = '';

    if (isNewbie) {
      if (isEditing && initialNote?.slug && isValidSeoSlug(initialNote.slug)) {
        finalSlug = initialNote.slug;
      } else {
        const prefix = en ? 'note' : 'catatan';
        let autoSlug = slugifyTitle(title) || `${prefix}-${Date.now().toString(36)}`;
        if (RESERVED_SEO_SLUGS.has(autoSlug)) {
          autoSlug = `${autoSlug}-blog`;
        }
        if (!isValidSeoSlug(autoSlug)) {
          autoSlug = `${prefix}-${Date.now().toString(36)}`;
        }
        finalSlug = autoSlug;
      }
    } else {
      const rawSlug = slug.trim() ? sanitizeSlug(slug) : slugifyTitle(title);
      if (!rawSlug || !isValidSeoSlug(rawSlug)) {
        setFeedback({
          type: 'error',
          text: en
            ? 'Invalid URL slug or reserved system route name. Use lowercase letters, numbers, and hyphens (-).'
            : 'Slug URL tidak valid atau menggunakan nama rute sistem yang dicadangkan. Gunakan huruf kecil, angka, dan tanda hubung (-).',
        });
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      finalSlug = rawSlug;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const now = new Date().toISOString();
      const lockedCount = countLockedBlocks(contentMd);

      const pendingTags = tagInput.trim()
        ? tagInput
            .split(',')
            .map((t) => t.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-'))
            .filter(Boolean)
        : [];
      const finalTags = isNewbie
        ? suggestSmartTagsFromContent(title, contentMd, 3, existingTags)
        : Array.from(new Set([...tags, ...pendingTags]));

      const finalSummary = isNewbie
        ? extractPublicExcerpt(contentMd, 158)
        : summary.trim() || extractPublicExcerpt(contentMd, 158);

      const finalCoverImage = isNewbie
        ? await resolveAutoFeaturedImage(contentMd)
        : coverImage.trim() || (await resolveAutoFeaturedImage(contentMd));

      const notePayload: Note = {
        id: initialNote?.id || finalSlug,
        slug: finalSlug,
        title: title.trim(),
        summary: finalSummary,
        contentMd: contentMd.trim(),
        tags: finalTags,
        status,
        hasLockedBlocks: lockedCount > 0,
        lockedCount,
        coverImage: finalCoverImage,
        author: initialNote?.author || defaultAuthor || 'Developer Owner',
        readingTimeMin: calculateReadingTime(contentMd),
        createdAt: initialNote?.createdAt || now,
        updatedAt: now,
        sha: initialNote?.sha,
      };

      const saved = await storage.saveNote(notePayload);
      onSaveSuccess(saved);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : en ? 'Failed to save note.' : 'Gagal menyimpan catatan.',
      });
    } finally {
      setSaving(false);
    }
  };

  const previewSegments = useMemo(() => splitContentSegments(contentMd), [contentMd]);

  return (
    <form ref={formRef} onSubmit={handleSubmitNote} className="space-y-6 scroll-mt-20">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            {isEditing
              ? en
                ? 'Edit Note'
                : 'Edit Catatan'
              : en
              ? 'Write New Note'
              : 'Tulis Catatan Baru'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {editorExperienceMode === 'newbie'
              ? en
                ? 'Write your title and story comfortably — URL slug, up to 3 topic tags, cover image, and SEO summary are handled automatically.'
                : 'Tulis judul dan ceritamu dengan nyaman — link URL, maksimal 3 tag topik, gambar sampul, dan ringkasan SEO diatur otomatis.'
              : en
              ? 'Supports Markdown, smart text formatter (WhatsApp/ChatGPT/paragraphs), automatic WebP images, and AES-GCM encryption.'
              : 'Mendukung Markdown, perapi format teks (WhatsApp/ChatGPT/paragraf), gambar WebP otomatis, dan enkripsi AES-GCM.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Switcher Mode Pemula vs Advanced Mode */}
          <div className="inline-flex items-center gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => handleSetEditorExperienceMode('newbie')}
              aria-pressed={editorExperienceMode === 'newbie'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all whitespace-nowrap ${
                editorExperienceMode === 'newbie'
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm ring-2 ring-emerald-300 dark:ring-emerald-400/80'
                  : 'bg-emerald-700/80 hover:bg-emerald-600 text-white/90 opacity-75 hover:opacity-100'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>{en ? 'Beginner Mode' : 'Mode Pemula'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetEditorExperienceMode('advanced')}
              aria-pressed={editorExperienceMode === 'advanced'}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all whitespace-nowrap border ${
                editorExperienceMode === 'advanced'
                  ? 'bg-[#102a4c] hover:bg-[#153663] text-white shadow-sm ring-2 ring-blue-400/80 border-blue-400/40'
                  : 'bg-[#102a4c]/80 hover:bg-[#102a4c] text-white/90 opacity-75 hover:opacity-100 border-[#1d4273]/60'
              }`}
            >
              Advanced Mode
            </button>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-red-950/60 bg-red-800 hover:bg-red-900 text-white shadow-xs transition-colors min-h-[40px]"
          >
            {en ? 'Cancel' : 'Batal'}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-blue-600 hover:opacity-90 disabled:opacity-60 min-h-[40px]"
          >
            <Save className="w-4 h-4" />
            <span>
              {saving
                ? en
                  ? 'Saving...'
                  : 'Menyimpan...'
                : status === 'published'
                ? en
                  ? 'Save & Publish'
                  : 'Simpan & Terbitkan'
                : en
                ? 'Save Draft'
                : 'Simpan Draft'}
            </span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`px-4 py-3 rounded-xl border text-xs font-medium flex flex-wrap items-center justify-between gap-2 ${
            feedback.type === 'error'
              ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-300'
              : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
          }`}
        >
          <span>{feedback.text}</span>
          <div className="flex items-center gap-2">
            {feedback.type === 'info' && undoSnapshot !== null && (
              <button
                type="button"
                onClick={handleUndoFormat}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-emerald-400/60 dark:border-emerald-700 bg-white/80 dark:bg-slate-900/80 text-emerald-800 dark:text-emerald-200 hover:opacity-90 font-semibold"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{en ? 'Undo' : 'Urungkan'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                setUndoSnapshot(null);
              }}
              aria-label={en ? 'Close message' : 'Tutup pesan'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Metadata Fields: Mode Pemula (Judul + Status saja) vs Advanced Mode (Lengkap) */}
      {editorExperienceMode === 'newbie' ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-9">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {en ? 'Note Title' : 'Judul Catatan'}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder={
                en
                  ? 'e.g. Weekend Trip Notes or Today’s Study Log'
                  : 'Misal: Cerita Liburan Akhir Pekan atau Catatan Belajar Hari Ini'
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[42px]"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {en ? 'Post Status' : 'Status Tulisan'}
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 min-h-[42px]">
              <button
                type="button"
                onClick={() => setStatus('published')}
                className={`text-xs font-semibold rounded-md transition-colors ${
                  status === 'published'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {en ? 'Publish' : 'Terbitkan'}
              </button>
              <button
                type="button"
                onClick={() => setStatus('draft')}
                className={`text-xs font-semibold rounded-md transition-colors ${
                  status === 'draft'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Draft
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {en ? 'Note Title' : 'Judul Catatan'}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder={
                  en
                    ? 'e.g. Nginx Reverse Proxy & SSL Configuration'
                    : 'Misal: Konfigurasi Nginx Reverse Proxy & SSL'
                }
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[42px]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {en ? 'Clean URL Slug' : 'Slug URL Bersih'}
                </label>
                {manualSlug && (
                  <button
                    type="button"
                    onClick={() => {
                      setManualSlug(false);
                      setSlug(slugifyTitle(title));
                    }}
                    className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    {en ? 'Auto from title' : 'Otomatis dari judul'}
                  </button>
                )}
              </div>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setManualSlug(true);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-'));
                }}
                onBlur={() => {
                  const cleaned = sanitizeSlug(slug || title);
                  if (cleaned) setSlug(cleaned);
                }}
                placeholder={en ? 'nginx-reverse-proxy-ssl' : 'konfigurasi-nginx-ssl'}
                className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[42px]"
              />
              <p className="mt-1 text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                SEO URL: /note/{sanitizeSlug(slug || title) || (en ? 'your-article-slug' : 'slug-artikel-anda')}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {en ? 'Tags / Topics (press Enter or comma)' : 'Tag / Topik (tekan Enter atau koma)'}
              </label>
              <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 min-h-[42px]">
                {tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                  >
                    <span>#{t}</span>
                    <button
                      type="button"
                      onClick={() => setTags((prev) => prev.filter((item) => item !== t))}
                      aria-label={en ? `Remove tag ${t}` : `Hapus tag ${t}`}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      addTag(tagInput);
                    }
                  }}
                  onBlur={() => addTag(tagInput)}
                  placeholder={tags.length === 0 ? 'devops, linux, react' : en ? 'Add tag...' : 'Tambah tag...'}
                  className="flex-1 min-w-[120px] bg-transparent text-sm text-slate-900 dark:text-slate-100 focus:outline-none px-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {en ? 'Publish Status' : 'Status Publikasi'}
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 min-h-[42px]">
                  <button
                    type="button"
                    onClick={() => setStatus('published')}
                    className={`text-xs font-semibold rounded-md transition-colors ${
                      status === 'published'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Published
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus('draft')}
                    className={`text-xs font-semibold rounded-md transition-colors ${
                      status === 'draft'
                        ? 'bg-amber-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Draft
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {en
                    ? 'Featured Image URL (Optional — shown if > 1 worthy image)'
                    : 'URL Featured Image (Opsional — tampil jika > 1 gambar layak)'}
                </label>
                <input
                  type="text"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder={en ? 'Auto if > 1 images...' : 'Otomatis jika > 1 gambar...'}
                  className="w-full px-3 py-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[42px]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {en
                ? 'Public SEO Summary (Optional — auto-generated from public paragraphs if blank)'
                : 'Ringkasan SEO Publik (Opsional — otomatis dibuat dari paragraf publik jika kosong)'}
            </label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={
                en
                  ? 'Brief 1–2 sentence summary for Google meta description...'
                  : 'Ringkasan singkat 1–2 kalimat untuk meta description Google...'
              }
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[40px]"
            />
          </div>
        </>
      )}

      {/* Editorial Toolbar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-3 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => wrapSelection('## ', '', en ? 'Subtitle' : 'Subjudul')}
              title="Heading 2"
              className="p-2 rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              <Heading2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => wrapSelection('**', '**', en ? 'bold text' : 'teks tebal')}
              title="Bold"
              className="p-2 rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              <Bold className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => wrapSelection('*', '*', en ? 'italic text' : 'teks miring')}
              title="Italic"
              className="p-2 rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              <Italic className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => wrapSelection('\n```bash\n', '\n```\n', 'echo "Hello DevLog"')}
              title={en ? 'Code Block' : 'Blok Kode'}
              className="p-2 rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              <Code2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                insertAtCursor(
                  en
                    ? '\n| Column 1 | Column 2 |\n| :--- | :--- |\n| Data A | Data B |\n'
                    : '\n| Kolom 1 | Kolom 2 |\n| :--- | :--- |\n| Data A | Data B |\n'
                )
              }
              title={en ? 'Insert Table' : 'Sisipkan Tabel'}
              className="p-2 rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              <Table className="w-4 h-4" />
            </button>

            <span className="h-5 w-px bg-slate-300 dark:bg-slate-700 mx-1" aria-hidden="true" />

            {/* Perapi Format Teks (WhatsApp, Salinan AI, Paragraf) */}
            <button
              type="button"
              onClick={() => handleOpenFormatModal()}
              title={
                en
                  ? 'Format text in the editor or paste messy text from WhatsApp / ChatGPT with live preview'
                  : 'Rapikan teks yang ada di editor atau tempel teks dari WhatsApp / ChatGPT dengan pratinjau hasil'
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Wand2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>{en ? 'Format Text' : 'Rapikan Teks'}</span>
            </button>

            {/* Upload Image WebP */}
            <button
              type="button"
              disabled={uploadingImage}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap disabled:opacity-50"
            >
              <ImagePlus className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
              <span>
                {uploadingImage
                  ? en
                    ? 'Compressing WebP...'
                    : 'Mengompres WebP...'
                  : en
                  ? 'WebP Image'
                  : 'Gambar WebP'}
              </span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) handleImageFiles(e.target.files);
                e.target.value = '';
              }}
            />

            {/* Tombol Gembok (Enkripsi Parsial) */}
            <button
              type="button"
              onClick={handleOpenLockModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-amber-600 text-white hover:bg-amber-500 transition-colors whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{en ? 'Lock Section (Padlock)' : 'Kunci Bagian (Gembok)'}</span>
            </button>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-1">
            <button
              type="button"
              onClick={() => setEditorTab('write')}
              aria-pressed={editorTab === 'write'}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                editorTab === 'write'
                  ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm ring-2 ring-blue-300 dark:ring-blue-400/80'
                  : 'bg-blue-600/80 hover:bg-blue-600 text-white/90 opacity-75 hover:opacity-100'
              }`}
            >
              Editor
            </button>
            <button
              type="button"
              onClick={() => setEditorTab('preview')}
              aria-pressed={editorTab === 'preview'}
              className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                editorTab === 'preview'
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm ring-2 ring-emerald-300 dark:ring-emerald-400/80'
                  : 'bg-emerald-700/80 hover:bg-emerald-600 text-white/90 opacity-75 hover:opacity-100'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{en ? 'Preview' : 'Pratinjau'}</span>
            </button>
          </div>
        </div>

        {/* Auto-detected Smart Paste suggestion bar */}
        {pasteHint && (
          <div className="px-4 py-2.5 bg-blue-50 dark:bg-blue-950/40 border-b border-blue-200 dark:border-blue-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-blue-900 dark:text-blue-200">
              {pasteHint.source === 'whatsapp'
                ? en
                  ? 'The pasted text looks like WhatsApp chat formatting (*bold*, timestamps/senders).'
                  : 'Teks yang baru ditempel terlihat seperti format chat WhatsApp (*tebal*, jam/pengirim).'
                : pasteHint.source === 'ai'
                  ? en
                    ? 'The pasted text came from an AI assistant / Markdown that can be cleaned up.'
                    : 'Teks yang baru ditempel berasal dari asisten AI / Markdown yang bisa dirapikan.'
                  : en
                  ? 'The pasted text contains messy bullet symbols or extra blank lines.'
                  : 'Teks yang baru ditempel memiliki simbol poin atau baris kosong berlebih.'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleConvertLastPaste}
                className="px-2.5 py-1 rounded bg-blue-600 text-white font-semibold hover:bg-blue-500"
              >
                {en ? 'Clean Now' : 'Rapikan Langsung'}
              </button>
              <button
                type="button"
                onClick={() => handleOpenFormatModal(pasteHint.rawClip)}
                className="px-2.5 py-1 rounded border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-200 font-medium hover:bg-blue-50"
              >
                {en ? 'Review Changes' : 'Lihat Perubahan'}
              </button>
              <button
                type="button"
                onClick={() => setPasteHint(null)}
                className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                {en ? 'Dismiss' : 'Abaikan'}
              </button>
            </div>
          </div>
        )}

        {editorTab === 'write' ? (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files?.length) {
                handleImageFiles(e.dataTransfer.files);
              }
            }}
          >
            <textarea
              ref={textareaRef}
              value={contentMd}
              onChange={(e) => setContentMd(e.target.value)}
              onPaste={handleTextareaPaste}
              rows={18}
              placeholder={
                en
                  ? "Write Markdown notes here... You can paste images directly with Ctrl+V (auto-compressed to WebP), paste from WhatsApp/AI, or select secret text and click 'Lock Section (Padlock)'."
                  : "Tulis catatan Markdown di sini... Anda dapat langsung Ctrl+V gambar (otomatis dikompres ke WebP), paste dari WhatsApp/AI, atau blok teks rahasia lalu klik tombol 'Kunci Bagian (Gembok)'."
              }
              className="w-full p-4 sm:p-5 text-sm font-mono leading-relaxed bg-white dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 focus:outline-none resize-y min-h-[380px]"
            />
            <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              <span>
                {en
                  ? 'Tip: Drag & drop images or press Ctrl+V for automatic WebP compression'
                  : 'Tip: Tarik & lepas gambar atau tekan Ctrl+V untuk kompresi WebP otomatis'}
              </span>
              <span>
                {en
                  ? `${countLockedBlocks(contentMd)} locked blocks · Est. ${calculateReadingTime(contentMd)} min read`
                  : `${countLockedBlocks(contentMd)} blok terkunci · Estimasi ${calculateReadingTime(contentMd)} menit baca`}
              </span>
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-8 bg-white dark:bg-[#0B1120] min-h-[380px]">
            {!contentMd.trim() ? (
              <p className="text-sm text-slate-400">
                {en ? 'No content to preview yet.' : 'Belum ada konten untuk dipratinjau.'}
              </p>
            ) : (
              <div className="space-y-2 max-w-3xl">
                {previewSegments.map((seg, idx) =>
                  seg.type === 'locked' && seg.lockedBlock ? (
                    <LockedBlockCard
                      key={`${seg.lockedBlock.id}-${idx}`}
                      block={seg.lockedBlock}
                      language={language}
                    />
                  ) : (
                    <div
                      key={`prev-${idx}`}
                      className="devlog-prose"
                      dangerouslySetInnerHTML={{ __html: renderSafeMarkdownHtml(seg.content) }}
                    />
                  )
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal Sisipkan Blok Gembok (AES-GCM) */}
      {lockModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-amber-600" />
                <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                  {en
                    ? 'Encrypt Secret Section (AES-GCM 256-bit)'
                    : 'Enkripsi Bagian Rahasia (AES-GCM 256-bit)'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLockModalOpen(false)}
                aria-label={en ? 'Close' : 'Tutup'}
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {en
                  ? 'Padlock Card Label / Hint (Shown Publicly)'
                  : 'Label / Petunjuk Kartu Gembok (Tampil Publik)'}
              </label>
              <input
                type="text"
                value={lockHintLabel}
                onChange={(e) => setLockHintLabel(e.target.value)}
                placeholder={en ? 'e.g. Private Notes' : 'Misal: Catatan Pribadi'}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {en
                  ? 'Secret Content to Encrypt (Supports Markdown)'
                  : 'Konten Rahasia yang Akan Dienkripsi (Mendukung Markdown)'}
              </label>
              <textarea
                rows={5}
                value={lockPlainText}
                onChange={(e) => setLockPlainText(e.target.value)}
                placeholder={
                  en
                    ? 'Paste API keys, SSH credentials, or private notes here...'
                    : 'Tempel API key, kredensial SSH, atau catatan privat di sini...'
                }
                className="w-full p-3 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {en
                  ? 'Padlock Password (Min. 4 characters — known only to you)'
                  : 'Password Pembuka Gembok (Minimal 4 karakter — hanya Anda yang tahu)'}
              </label>
              <input
                type="password"
                value={lockPassword}
                onChange={(e) => setLockPassword(e.target.value)}
                placeholder={en ? 'Enter padlock password...' : 'Masukkan password gembok...'}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLockModalOpen(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700"
              >
                {en ? 'Cancel' : 'Batal'}
              </button>
              <button
                type="button"
                disabled={encrypting}
                onClick={handleInsertEncryptedBlock}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-amber-600 text-white hover:bg-amber-500 disabled:opacity-60"
              >
                {encrypting
                  ? en
                    ? 'Encrypting...'
                    : 'Mengenkripsi...'
                  : en
                  ? 'Encrypt & Insert'
                  : 'Enkripsi & Sisipkan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Rapikan Teks (Dengan Pratinjau Sebelum -> Sesudah) */}
      {formatModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div className="w-full max-w-4xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xl space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Wand2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <span>
                    {formatScope === 'selection'
                      ? en
                        ? 'Format Selected Text'
                        : 'Rapikan Teks yang Dipilih'
                      : formatScope === 'all'
                        ? en
                          ? 'Format Note Content'
                          : 'Rapikan Isi Catatan'
                        : en
                        ? 'Paste & Format Text'
                        : 'Tempel & Rapikan Teks'}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {en
                    ? 'Clean messy text from WhatsApp chats, ChatGPT/Gemini outputs, or documents into neat article Markdown.'
                    : 'Bersihkan teks berantakan dari chat WhatsApp, salinan ChatGPT/Gemini, atau dokumen agar menjadi format artikel yang rapi.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormatModalOpen(false)}
                aria-label={en ? 'Close' : 'Tutup'}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Pemilih Jenis Pembersihan */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                {(
                  [
                    { id: 'auto', label: en ? 'Auto' : 'Otomatis' },
                    { id: 'whatsapp', label: en ? 'WhatsApp Chat' : 'Chat WhatsApp' },
                    { id: 'ai', label: en ? 'ChatGPT / Gemini Copy' : 'Salinan ChatGPT / Gemini' },
                    { id: 'cleanup', label: en ? 'Paragraphs & Bullets Only' : 'Paragraf & Poin Saja' },
                  ] as const
                ).map((tabItem) => (
                  <button
                    key={tabItem.id}
                    type="button"
                    onClick={() => setFormatMode(tabItem.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      formatMode === tabItem.id
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tabItem.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePasteFromClipboardIntoModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>{en ? 'Paste from Clipboard' : 'Tempel dari Clipboard'}</span>
                </button>
                {formatRawText && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormatRawText('');
                      if (formatScope === 'all') setFormatScope('insert');
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    {en ? 'Clear' : 'Kosongkan'}
                  </button>
                )}
              </div>
            </div>

            {/* Opsi Praktis */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
              {(formatMode === 'auto' || formatMode === 'whatsapp') && (
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={stripWaHeaders}
                    onChange={(e) => setStripWaHeaders(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>
                    {en
                      ? 'Strip WhatsApp timestamps & sender names (e.g. [14:20] Alex:)'
                      : 'Hapus jam & nama pengirim WhatsApp (contoh: [14:20] Budi:)'}
                  </span>
                </label>
              )}
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={unwrapLines}
                  onChange={(e) => setUnwrapLines(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>
                  {en
                    ? 'Join broken line wraps (from PDF/email copies)'
                    : 'Gabungkan baris kalimat yang terpotong (salinan PDF/email)'}
                </span>
              </label>
            </div>

            {clipboardNotice && (
              <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
                {clipboardNotice}
              </p>
            )}

            {/* Perbandingan Sebelum & Sesudah */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {en
                    ? 'Original Text (edit or paste directly here)'
                    : 'Teks Asli (bisa edit atau tempel langsung di sini)'}
                </label>
                <textarea
                  rows={10}
                  value={formatRawText}
                  onChange={(e) => setFormatRawText(e.target.value)}
                  placeholder={
                    en
                      ? 'Paste WhatsApp chat (*bold*, _italic_), ChatGPT/Gemini replies, or messy text here...'
                      : 'Tempel chat WhatsApp (*tebal*, _miring_), jawaban ChatGPT/Gemini, atau teks berantakan di sini...'
                  }
                  className="w-full p-3 text-xs sm:text-sm font-mono leading-relaxed rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {en
                    ? 'Formatted Result (Live Preview)'
                    : 'Hasil Setelah Dirapikan (Pratinjau Langsung)'}
                </label>
                <textarea
                  rows={10}
                  readOnly
                  value={liveFormatResult.output}
                  placeholder={
                    en
                      ? 'Cleaned and formatted text will appear automatically here...'
                      : 'Hasil teks yang sudah rapi akan muncul otomatis di sini...'
                  }
                  className="w-full p-3 text-xs sm:text-sm font-mono leading-relaxed rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 focus:outline-none"
                />
              </div>
            </div>

            {/* Ringkasan Perubahan Nyata */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {!formatRawText.trim()
                  ? en
                    ? 'Paste or enter text in the left box to preview the cleanup.'
                    : 'Tempel atau isi teks di kotak sebelah kiri untuk melihat hasil perapiannya.'
                  : liveFormatResult.changed
                    ? en
                      ? `Cleaned: ${
                          liveFormatResult.changes.length > 0
                            ? liveFormatResult.changes.join(' · ')
                            : 'Spacing and text formatting'
                        }.`
                      : `Yang dirapikan: ${
                          liveFormatResult.changes.length > 0
                            ? liveFormatResult.changes.join(' · ')
                            : 'Spasi dan format teks'
                        }.`
                    : en
                    ? 'Text already looks neat — no messy formatting needs changing.'
                    : 'Teks sudah terlihat rapi — tidak ada format berantakan yang perlu diubah.'}
              </p>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setFormatModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {en ? 'Cancel' : 'Batal'}
                </button>
                <button
                  type="button"
                  disabled={!liveFormatResult.output.trim()}
                  onClick={handleApplyFormattedText}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-blue-600 hover:opacity-90 disabled:opacity-40"
                >
                  {formatScope === 'selection'
                    ? en
                      ? 'Apply to Selection'
                      : 'Terapkan ke Teks Pilihan'
                    : formatScope === 'all'
                      ? en
                        ? 'Apply to Entire Editor'
                        : 'Terapkan ke Seluruh Editor'
                      : en
                      ? 'Insert into Editor'
                      : 'Sisipkan ke Editor'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
