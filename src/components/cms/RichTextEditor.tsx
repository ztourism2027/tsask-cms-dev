import { useEffect, useRef, useState } from 'react';
import { Bold, Code, Heading2, Heading3, Italic, Link2, List, ListOrdered, Quote } from 'lucide-react';
import { sanitizeClientHtml } from '../../lib/sanitizeClientHtml';

interface RichTextEditorProps {
  value: string;
  onChange: (nextHtml: string) => void;
  label?: string;
}

export function RichTextEditor({ value, onChange, label }: RichTextEditorProps) {
  const [sourceMode, setSourceMode] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sourceMode && editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = sanitizeClientHtml(value || '');
    }
  }, [value, sourceMode]);

  const exec = (cmd: string, arg?: string) => {
    if (sourceMode) return;
    editorRef.current?.focus();
    document.execCommand(cmd, false, arg);
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const handleAddLink = () => {
    if (sourceMode) return;
    const url = window.prompt('Enter destination URL (https://... or /path):', 'https://');
    if (url) exec('createLink', url);
  };

  const plainText = (value || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const wordCount = plainText ? plainText.split(' ').length : 0;

  return (
    <div className="rounded-xl border border-slate-300 bg-white overflow-hidden dark:border-[#273E54] dark:bg-[#0D1824]">
      {label && (
        <div className="border-b border-slate-200 bg-[#F8F9FA] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 dark:border-[#273E54] dark:bg-[#132232] dark:text-slate-300">
          {label}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-[#273E54] dark:bg-[#132232]">
        <div className="flex flex-wrap items-center gap-1">
          <button type="button" onClick={() => exec('formatBlock', '<h2>')} className="rounded p-1.5 hover:bg-slate-200 dark:hover:bg-[#1A2D40]" title="Heading 2">
            <Heading2 className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => exec('formatBlock', '<h3>')} className="rounded p-1.5 hover:bg-slate-200 dark:hover:bg-[#1A2D40]" title="Heading 3">
            <Heading3 className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => exec('bold')} className="rounded p-1.5 hover:bg-slate-200 dark:hover:bg-[#1A2D40]" title="Bold">
            <Bold className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => exec('italic')} className="rounded p-1.5 hover:bg-slate-200 dark:hover:bg-[#1A2D40]" title="Italic">
            <Italic className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => exec('insertUnorderedList')} className="rounded p-1.5 hover:bg-slate-200 dark:hover:bg-[#1A2D40]" title="Bulleted List">
            <List className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => exec('insertOrderedList')} className="rounded p-1.5 hover:bg-slate-200 dark:hover:bg-[#1A2D40]" title="Numbered List">
            <ListOrdered className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => exec('formatBlock', '<blockquote>')} className="rounded p-1.5 hover:bg-slate-200 dark:hover:bg-[#1A2D40]" title="Blockquote">
            <Quote className="h-4 w-4" />
          </button>
          <button type="button" onClick={handleAddLink} className="rounded p-1.5 hover:bg-slate-200 dark:hover:bg-[#1A2D40]" title="Insert Link">
            <Link2 className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setSourceMode((p) => !p)}
          className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold ${
            sourceMode
              ? 'bg-[#00558C] text-white'
              : 'border border-slate-300 text-slate-700 hover:bg-slate-200 dark:border-[#273E54] dark:text-slate-200'
          }`}
        >
          <Code className="h-3.5 w-3.5" />
          {sourceMode ? 'Visual Mode' : 'HTML Source'}
        </button>
      </div>

      {sourceMode ? (
        <textarea
          rows={10}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-slate-950 p-3 font-mono text-xs text-emerald-300 focus:outline-none"
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={(e) => onChange(e.currentTarget.innerHTML)}
          className="ts-prose min-h-[200px] max-h-[420px] overflow-y-auto p-4 text-sm text-slate-800 focus:outline-none dark:text-slate-100"
        />
      )}

      <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-3 py-1 text-[11px] text-slate-500 dark:border-[#273E54] dark:bg-[#132232] dark:text-slate-400">
        <span>{wordCount} words</span>
        <span>{plainText.length} characters</span>
      </div>
    </div>
  );
}
