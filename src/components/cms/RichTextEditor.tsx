import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  RemoveFormatting,
  Table,
  Underline,
  Undo2,
} from 'lucide-react';
import { isSafeHref } from '../../config/site';
import { sanitizeClientHtml } from '../../lib/sanitizeClientHtml';
import { MediaPickerModal } from './MediaPickerModal';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  disabled?: boolean;
  minHeight?: string;
}

function countPlainWords(html: string): { words: number; chars: number } {
  const plain = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!plain) return { words: 0, chars: 0 };
  return {
    words: plain.split(' ').filter(Boolean).length,
    chars: plain.length,
  };
}

export function RichTextEditor({
  value,
  onChange,
  disabled = false,
  minHeight = 'min-h-[280px]',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [sourceMode, setSourceMode] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkText, setLinkText] = useState('');
  const [linkHref, setLinkHref] = useState('https://');
  const [linkError, setLinkError] = useState<string | null>(null);

  useEffect(() => {
    const safeHtml = sanitizeClientHtml(value) || '<p></p>';
    if (!sourceMode && editorRef.current && editorRef.current.innerHTML !== safeHtml) {
      editorRef.current.innerHTML = safeHtml;
    }
  }, [value, sourceMode]);

  const stats = useMemo(() => countPlainWords(value || ''), [value]);

  const emitChange = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const exec = (command: string, arg?: string) => {
    if (disabled || sourceMode) return;
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    emitChange();
  };

  const insertHtmlAtEndOrCursor = (html: string) => {
    if (disabled) return;
    if (sourceMode) {
      onChange(`${value}\n${html}`);
      return;
    }
    editorRef.current?.focus();
    document.execCommand('insertHTML', false, html);
    emitChange();
  };

  const handleInsertLink = (e: React.FormEvent) => {
    e.preventDefault();
    setLinkError(null);
    if (!isSafeHref(linkHref)) {
      setLinkError('Enter a valid relative path (/places-to-go) or https:// URL.');
      return;
    }
    const safeLabel = (linkText || linkHref).replace(/[<>]/g, '');
    const safeUrl = linkHref.replace(/"/g, '&quot;');
    insertHtmlAtEndOrCursor(`<a href="${safeUrl}">${safeLabel}</a>`);
    setLinkDialogOpen(false);
    setLinkText('');
    setLinkHref('https://');
  };

  const insertTable = () => {
    insertHtmlAtEndOrCursor(
      `<table><thead><tr><th>Location</th><th>Season</th><th>Highlights</th></tr></thead><tbody><tr><td>Destination Name</td><td>Summer – Autumn</td><td>Describe key visitor details</td></tr></tbody></table><p></p>`
    );
  };

  const insertCallout = () => {
    insertHtmlAtEndOrCursor(
      `<blockquote><strong>Travel Tip:</strong> Add helpful seasonal or booking guidance for visitors exploring Saskatchewan.</blockquote><p></p>`
    );
  };

  const toolbarBtnClass =
    'inline-flex h-8 px-2 items-center justify-center gap-1 rounded-md text-xs font-medium text-slate-700 hover:bg-[#ECF8FD] hover:text-[#00558C] disabled:opacity-40 dark:text-slate-200 dark:hover:bg-[#192A3A] dark:hover:text-[#41B6E6] transition-colors';

  return (
    <div className="overflow-hidden rounded-xl border border-slate-300 bg-white dark:border-[#273E54] dark:bg-[#0B1117]">
      {/* Accessible WYSIWYG Formatting Toolbar */}
      <div
        role="toolbar"
        aria-label="WYSIWYG rich text formatting"
        className="flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-slate-50 px-2.5 py-2 dark:border-[#1E3246] dark:bg-[#101C28]"
      >
        <button
          type="button"
          disabled={disabled || sourceMode}
          onClick={() => exec('undo')}
          className={toolbarBtnClass}
          title="Undo"
          aria-label="Undo"
        >
          <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={disabled || sourceMode}
          onClick={() => exec('redo')}
          className={toolbarBtnClass}
          title="Redo"
          aria-label="Redo"
        >
          <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-[#273E54]" aria-hidden="true" />

        <button
          type="button"
          disabled={disabled || sourceMode}
          onClick={() => exec('formatBlock', '<h2>')}
          className={toolbarBtnClass}
          title="Heading 2"
          aria-label="Heading 2"
        >
          <Heading2 className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={disabled || sourceMode}
          onClick={() => exec('formatBlock', '<h3>')}
          className={toolbarBtnClass}
          title="Heading 3"
          aria-label="Heading 3"
        >
          <Heading3 className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={disabled || sourceMode}
          onClick={() => exec('formatBlock', '<p>')}
          className={toolbarBtnClass}
          title="Paragraph"
        >
          P
        </button>

        <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-[#273E54]" aria-hidden="true" />

        <button
          type="button"
          disabled={disabled || sourceMode}
          onClick={() => exec('bold')}
          className={toolbarBtnClass}
          title="Bold"
          aria-label="Bold"
        >
          <Bold className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={disabled || sourceMode}
          onClick={() => exec('italic')}
          className={toolbarBtnClass}
          title="Italic"
          aria-label="Italic"
        >
          <Italic className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={disabled || sourceMode}
          onClick={() => exec('underline')}
          className={toolbarBtnClass}
          title="Underline"
          aria-label="Underline"
        >
          <Underline className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={disabled || sourceMode}
          onClick={() => exec('removeFormat')}
          className={toolbarBtnClass}
          title="Clear formatting"
          aria-label="Clear formatting"
        >
          <RemoveFormatting className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-[#273E54]" aria-hidden="true" />

        <button
          type="button"
          disabled={disabled || sourceMode}
          onClick={() => exec('justifyLeft')}
          className={toolbarBtnClass}
          title="Align left"
          aria-label="Align left"
        >
          <AlignLeft className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={disabled || sourceMode}
          onClick={() => exec('justifyCenter')}
          className={toolbarBtnClass}
          title="Align center"
          aria-label="Align center"
        >
          <AlignCenter className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={disabled || sourceMode}
          onClick={() => exec('justifyRight')}
          className={toolbarBtnClass}
          title="Align right"
          aria-label="Align right"
        >
          <AlignRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-[#273E54]" aria-hidden="true" />

        <button
          type="button"
          disabled={disabled || sourceMode}
          onClick={() => exec('insertUnorderedList')}
          className={toolbarBtnClass}
          title="Bulleted list"
          aria-label="Bulleted list"
        >
          <List className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={disabled || sourceMode}
          onClick={() => exec('insertOrderedList')}
          className={toolbarBtnClass}
          title="Numbered list"
          aria-label="Numbered list"
        >
          <ListOrdered className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={disabled || sourceMode}
          onClick={insertCallout}
          className={toolbarBtnClass}
          title="Insert callout blockquote"
          aria-label="Blockquote"
        >
          <Quote className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={disabled || sourceMode}
          onClick={() => exec('insertHorizontalRule')}
          className={toolbarBtnClass}
          title="Horizontal divider"
          aria-label="Horizontal divider"
        >
          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-[#273E54]" aria-hidden="true" />

        <button
          type="button"
          disabled={disabled}
          onClick={() => setLinkDialogOpen((v) => !v)}
          className={toolbarBtnClass}
          title="Insert link"
          aria-label="Insert link"
        >
          <Link2 className="w-4 h-4" aria-hidden="true" />
          Link
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setMediaOpen(true)}
          className={toolbarBtnClass}
          title="Insert image from Media Library"
          aria-label="Insert image from Media Library"
        >
          <ImageIcon className="w-4 h-4" aria-hidden="true" />
          Image
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={insertTable}
          className={toolbarBtnClass}
          title="Insert table"
          aria-label="Insert table"
        >
          <Table className="w-4 h-4" aria-hidden="true" />
          Table
        </button>

        <div className="ml-auto">
          <button
            type="button"
            onClick={() => setSourceMode((s) => !s)}
            className={`${toolbarBtnClass} ${
              sourceMode
                ? 'bg-[#00558C] text-white hover:bg-[#004878] hover:text-white dark:bg-[#41B6E6] dark:text-slate-950'
                : ''
            }`}
            title="Toggle Visual WYSIWYG vs HTML source"
          >
            <Code className="w-3.5 h-3.5" aria-hidden="true" />
            {sourceMode ? 'Visual WYSIWYG' : 'HTML'}
          </button>
        </div>
      </div>

      {/* Inline Link Insertion Panel (avoids window.prompt) */}
      {linkDialogOpen && !disabled && (
        <form
          onSubmit={handleInsertLink}
          className="flex flex-wrap items-end gap-2.5 border-b border-slate-200 bg-[#F7FAFC] px-3 py-3 dark:border-[#1E3246] dark:bg-[#132232]"
        >
          <div className="flex-1 min-w-[160px]">
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300">
              Link text
            </label>
            <input
              type="text"
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
              placeholder="Explore Grasslands National Park"
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-slate-100"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300">
              Destination URL
            </label>
            <input
              type="text"
              value={linkHref}
              onChange={(e) => setLinkHref(e.target.value)}
              placeholder="/places-to-go or https://..."
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-[#273E54] dark:bg-[#0B1117] dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="rounded-md bg-[#00558C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#004878] dark:bg-[#41B6E6] dark:text-slate-950"
          >
            Insert Link
          </button>
          <button
            type="button"
            onClick={() => setLinkDialogOpen(false)}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-[#273E54] dark:text-slate-300"
          >
            Cancel
          </button>
          {linkError && (
            <p className="w-full text-xs text-red-700 dark:text-red-400">{linkError}</p>
          )}
        </form>
      )}

      {sourceMode ? (
        <textarea
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          rows={14}
          aria-label="Sanitized HTML source editor"
          className="w-full bg-transparent p-4 font-mono text-xs text-slate-800 dark:text-slate-200 focus:outline-none"
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable={!disabled}
          role="textbox"
          aria-multiline="true"
          aria-label="WYSIWYG rich text editor"
          onInput={emitChange}
          className={`ts-prose ${minHeight} max-h-[520px] overflow-y-auto p-5 text-sm text-slate-800 dark:text-slate-100 focus:outline-none`}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-500 dark:border-[#1E3246] dark:bg-[#101C28] dark:text-slate-400">
        <span>WYSIWYG Editor &middot; HTML sanitized on save</span>
        <span className="tabular-nums">
          {stats.words.toLocaleString()} {stats.words === 1 ? 'word' : 'words'} &middot;{' '}
          {stats.chars.toLocaleString()} chars
        </span>
      </div>

      <MediaPickerModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(asset) => {
          const safeAlt = asset.altText.replace(/"/g, '&quot;');
          const safeCaption = (asset.caption || asset.altText).replace(/[<>]/g, '');
          insertHtmlAtEndOrCursor(
            `<figure><img src="${asset.url}" alt="${safeAlt}" /><figcaption>${safeCaption}</figcaption></figure><p></p>`
          );
        }}
      />
    </div>
  );
}
