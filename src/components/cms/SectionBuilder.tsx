import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react';
import type { PageSection, PageSectionType } from '../../types/cms';

const SECTION_TYPES: Array<{ value: PageSectionType; label: string }> = [
  { value: 'hero', label: 'Hero Banner' },
  { value: 'text_image', label: 'Text + Image Split' },
  { value: 'destination_cards', label: 'Destination Cards Grid' },
  { value: 'feature_grid', label: 'Feature Grid' },
  { value: 'gallery', label: 'Photo Gallery' },
  { value: 'cta', label: 'Call-to-Action Banner' },
  { value: 'editorial_highlight', label: 'Editorial Highlight Box' },
  { value: 'related_articles', label: 'Related Articles Grid' },
];

interface SectionBuilderProps {
  sections: PageSection[];
  onChange: (next: PageSection[]) => void;
}

export function SectionBuilder({ sections, onChange }: SectionBuilderProps) {
  const addSection = (type: PageSectionType) => {
    const next: PageSection = {
      id: `sec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      heading: 'New Section Heading',
      subheading: '',
      body: '',
      layout: 'left',
      items: ['destination_cards', 'feature_grid', 'gallery', 'related_articles'].includes(type)
        ? [{ title: 'Featured Item', description: 'Short summary...', imageUrl: '/official-media/ss00281-large.jpg', href: '/places-to-go' }]
        : [],
    };
    onChange([...sections, next]);
  };

  const updateSection = (idx: number, patch: Partial<PageSection>) => {
    const copy = [...sections];
    copy[idx] = { ...copy[idx], ...patch };
    onChange(copy);
  };

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    onChange(copy);
  };

  const duplicate = (idx: number) => {
    const copy = [...sections];
    const clone: PageSection = {
      ...copy[idx],
      id: `sec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      heading: `${copy[idx].heading} (Copy)`,
    };
    copy.splice(idx + 1, 0, clone);
    onChange(copy);
  };

  const remove = (idx: number) => {
    onChange(sections.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#003457] dark:text-[#41B6E6]">
          Modular Page Sections ({sections.length})
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {SECTION_TYPES.map((st) => (
            <button
              key={st.value}
              type="button"
              onClick={() => addSection(st.value)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold hover:bg-slate-50 dark:border-[#273E54] dark:bg-[#132232] dark:text-slate-200"
            >
              <Plus className="h-3 w-3" />
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {sections.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 dark:border-[#273E54]">
          No modular sections added yet. Use the buttons above to build rich layouts below the article body.
        </p>
      ) : (
        <div className="space-y-3">
          {sections.map((sec, idx) => {
            const hasItems = ['destination_cards', 'feature_grid', 'gallery', 'related_articles'].includes(sec.type);
            return (
              <div
                key={sec.id}
                className="rounded-xl border border-slate-200 bg-[#F8F9FA] p-4 space-y-3 dark:border-[#273E54] dark:bg-[#132232]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-[#00558C]/10 px-2 py-0.5 text-xs font-bold uppercase text-[#00558C] dark:bg-[#41B6E6]/20 dark:text-[#41B6E6]">
                    #{idx + 1} • {sec.type.replace(/_/g, ' ')}
                  </span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => move(idx, -1)} className="rounded p-1 hover:bg-slate-200 dark:hover:bg-[#1A2D40]" title="Move up">
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => move(idx, 1)} className="rounded p-1 hover:bg-slate-200 dark:hover:bg-[#1A2D40]" title="Move down">
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => duplicate(idx)} className="rounded p-1 hover:bg-slate-200 dark:hover:bg-[#1A2D40]" title="Duplicate">
                      <Copy className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => remove(idx)} className="rounded p-1 text-red-600 hover:bg-red-100 dark:hover:bg-red-950/40" title="Remove">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={sec.heading}
                    onChange={(e) => updateSection(idx, { heading: e.target.value })}
                    placeholder="Section heading"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
                  />
                  <input
                    type="text"
                    value={sec.subheading || ''}
                    onChange={(e) => updateSection(idx, { subheading: e.target.value })}
                    placeholder="Subheading / eyebrow"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
                  />
                </div>

                {['hero', 'text_image', 'editorial_highlight'].includes(sec.type) && (
                  <textarea
                    rows={2}
                    value={sec.body || ''}
                    onChange={(e) => updateSection(idx, { body: e.target.value })}
                    placeholder="Section body text or HTML..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
                  />
                )}

                {['hero', 'text_image'].includes(sec.type) && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={sec.imageUrl || ''}
                      onChange={(e) => updateSection(idx, { imageUrl: e.target.value })}
                      placeholder="Image URL (/official-media/...)"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
                    />
                    <input
                      type="text"
                      value={sec.ctaLabel || ''}
                      onChange={(e) => updateSection(idx, { ctaLabel: e.target.value })}
                      placeholder="CTA Label"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
                    />
                  </div>
                )}

                {sec.type === 'cta' && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={sec.ctaLabel || ''}
                      onChange={(e) => updateSection(idx, { ctaLabel: e.target.value })}
                      placeholder="Primary CTA Label"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
                    />
                    <input
                      type="text"
                      value={sec.ctaHref || ''}
                      onChange={(e) => updateSection(idx, { ctaHref: e.target.value })}
                      placeholder="Primary CTA Link (/trip-planning)"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
                    />
                  </div>
                )}

                {hasItems && (
                  <div className="space-y-2 border-t border-slate-200 pt-2 dark:border-[#273E54]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        Cards ({(sec.items || []).length})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSection(idx, {
                            items: [
                              ...(sec.items || []),
                              { title: 'New Card', description: '', imageUrl: '/official-media/ss00281-large.jpg', href: '/' },
                            ],
                          })
                        }
                        className="text-xs font-bold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                      >
                        + Add Card
                      </button>
                    </div>
                    {(sec.items || []).map((card, cIdx) => (
                      <div key={cIdx} className="grid grid-cols-1 gap-2 rounded-lg bg-white p-2 sm:grid-cols-4 dark:bg-[#0D1824]">
                        <input
                          type="text"
                          value={card.title}
                          onChange={(e) => {
                            const items = [...(sec.items || [])];
                            items[cIdx] = { ...items[cIdx], title: e.target.value };
                            updateSection(idx, { items });
                          }}
                          placeholder="Card title"
                          className="rounded border border-slate-300 px-2 py-1 text-xs dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                        />
                        <input
                          type="text"
                          value={card.imageUrl || ''}
                          onChange={(e) => {
                            const items = [...(sec.items || [])];
                            items[cIdx] = { ...items[cIdx], imageUrl: e.target.value };
                            updateSection(idx, { items });
                          }}
                          placeholder="Image URL"
                          className="rounded border border-slate-300 px-2 py-1 text-xs dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                        />
                        <input
                          type="text"
                          value={card.href || ''}
                          onChange={(e) => {
                            const items = [...(sec.items || [])];
                            items[cIdx] = { ...items[cIdx], href: e.target.value };
                            updateSection(idx, { items });
                          }}
                          placeholder="Link (/...)"
                          className="rounded border border-slate-300 px-2 py-1 text-xs dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateSection(idx, {
                              items: (sec.items || []).filter((_, i) => i !== cIdx),
                            })
                          }
                          className="rounded border border-red-200 px-2 py-1 text-xs font-bold text-red-600 hover:bg-red-50 dark:border-red-900"
                        >
                          Remove Card
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
