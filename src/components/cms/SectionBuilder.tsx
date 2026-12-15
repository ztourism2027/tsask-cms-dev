import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Image as ImageIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import type { PageSection, SectionType } from '../../types/cms';
import { MediaPickerModal } from './MediaPickerModal';

const SECTION_CATALOG: Array<{ type: SectionType; label: string; desc: string }> = [
  { type: 'hero', label: 'Hero Banner', desc: 'Full-width photography banner with headline and CTA' },
  { type: 'text_image', label: 'Text & Image Split', desc: 'Two-column editorial prose paired with captioned photography' },
  { type: 'destination_cards', label: 'Destination Cards', desc: 'Grid of linked destination or regional cards' },
  { type: 'feature_grid', label: 'Feature Grid', desc: 'Numbered 3-column visitor highlights' },
  { type: 'gallery', label: 'Image Gallery', desc: 'Multi-photo gallery with accessible alt text and captions' },
  { type: 'editorial_highlight', label: 'Editorial Highlight', desc: 'Callout statement or attributed editorial spotlight' },
  { type: 'cta', label: 'Call to Action', desc: 'High-contrast planning banner with action button' },
  { type: 'related_articles', label: 'Related Articles', desc: 'Automatically displays recent published Sask Stories' },
];

function createDefaultSection(type: SectionType): PageSection {
  const id = `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case 'hero':
      return {
        id,
        type,
        heading: 'Discover Saskatchewan',
        subheading: 'Introduce your featured landscape or campaign highlight here.',
        ctaLabel: 'Explore Places to Go',
        ctaUrl: '/places-to-go',
        imageUrl: '',
        imageAlt: '',
      };
    case 'text_image':
      return {
        id,
        type,
        heading: 'Section Heading',
        subheading: 'Supporting regional subtitle',
        bodyHtml: '<p>Write helpful editorial prose describing this experience or destination.</p>',
        alignment: 'right',
        imageUrl: '',
        imageAlt: '',
        imageCaption: '',
      };
    case 'destination_cards':
      return {
        id,
        type,
        heading: 'Featured Destinations',
        subheading: 'Explore nearby highlights in this travel zone.',
        items: [
          {
            id: `card-${Date.now()}`,
            title: 'Destination Title',
            subtitle: 'Region',
            description: 'Short visitor overview of what makes this stop memorable.',
            imageUrl: '',
            imageAlt: '',
            linkUrl: '/places-to-go',
            linkLabel: 'Explore',
          },
        ],
      };
    case 'feature_grid':
      return {
        id,
        type,
        heading: 'Trip Planning Highlights',
        items: [
          {
            id: `feat-${Date.now()}-1`,
            title: 'Seasonal Access',
            description: 'Share opening dates, trails, or road conditions to check ahead.',
          },
          {
            id: `feat-${Date.now()}-2`,
            title: 'Local Experiences',
            description: 'Highlight nearby guided tours, museums, or prairie dining.',
          },
          {
            id: `feat-${Date.now()}-3`,
            title: 'Accessible Facilities',
            description: 'Note barrier-free trails, viewing decks, and visitor centres.',
          },
        ],
      };
    case 'gallery':
      return {
        id,
        type,
        heading: 'Photo Gallery',
        gallery: [],
      };
    case 'editorial_highlight':
      return {
        id,
        type,
        heading: 'Editorial Spotlight',
        bodyHtml: '<p>Share a memorable quote, visitor tip, or regional insight.</p>',
        quoteAttribution: 'Tourism Saskatchewan Editorial',
      };
    case 'cta':
      return {
        id,
        type,
        heading: 'Start Planning Your Visit',
        subheading: 'Review maps, seasonal guidance, and visitor services.',
        ctaLabel: 'Plan Your Trip',
        ctaUrl: '/plan-your-trip',
      };
    case 'related_articles':
      return {
        id,
        type,
        heading: 'Related Sask Stories',
      };
  }
}

interface SectionBuilderProps {
  sections: PageSection[];
  onChange: (next: PageSection[]) => void;
  disabled?: boolean;
}

export function SectionBuilder({ sections, onChange, disabled = false }: SectionBuilderProps) {
  const [newType, setNewType] = useState<SectionType>('text_image');
  const [pickerTarget, setPickerTarget] = useState<{
    sectionIdx: number;
    kind: 'section' | 'card' | 'gallery_add';
    itemIdx?: number;
  } | null>(null);

  const addSection = () => {
    onChange([...sections, createDefaultSection(newType)]);
  };

  const updateSection = (idx: number, patch: Partial<PageSection>) => {
    const next = sections.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChange(next);
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    onChange(copy);
  };

  const duplicateSection = (idx: number) => {
    const src = sections[idx];
    const clone: PageSection = {
      ...JSON.parse(JSON.stringify(src)),
      id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    const copy = [...sections];
    copy.splice(idx + 1, 0, clone);
    onChange(copy);
  };

  const removeSection = (idx: number) => {
    onChange(sections.filter((_, i) => i !== idx));
  };

  const inputClass =
    'mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 dark:border-[#2B3C4B] dark:bg-[#0B1117] dark:text-stone-100';

  return (
    <div className="space-y-5">
      {/* Add Section Bar */}
      {!disabled && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4 dark:border-[#22303C] dark:bg-[#111A22]">
          <div className="flex-1 min-w-[220px]">
            <label htmlFor="add-section-select" className="block text-xs font-semibold text-stone-700 dark:text-stone-200">
              Add Reusable Page Section
            </label>
            <select
              id="add-section-select"
              value={newType}
              onChange={(e) => setNewType(e.target.value as SectionType)}
              className={inputClass}
            >
              {SECTION_CATALOG.map((opt) => (
                <option key={opt.type} value={opt.type}>
                  {opt.label} — {opt.desc}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={addSection}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F3F23] dark:bg-emerald-500 dark:text-[#052E16] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Section
          </button>
        </div>
      )}

      {sections.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500 dark:border-[#2B3C4B] dark:text-stone-400">
          No modular sections added yet. Use the selector above to assemble heroes, galleries,
          feature grids, or destination cards.
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((section, idx) => {
            const meta = SECTION_CATALOG.find((c) => c.type === section.type);
            return (
              <div
                key={section.id}
                className="rounded-xl border border-stone-200 bg-white p-5 space-y-4 dark:border-[#22303C] dark:bg-[#111A22]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3 dark:border-[#1E2C38]">
                  <div>
                    <span className="font-mono text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                      0{idx + 1}.
                    </span>{' '}
                    <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                      {meta?.label || section.type}
                    </span>
                  </div>
                  {!disabled && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveSection(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move section up"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-stone-200 text-stone-600 hover:bg-stone-100 disabled:opacity-40 dark:border-[#2B3C4B] dark:text-stone-300 dark:hover:bg-[#192632]"
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(idx, 1)}
                        disabled={idx === sections.length - 1}
                        aria-label="Move section down"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-stone-200 text-stone-600 hover:bg-stone-100 disabled:opacity-40 dark:border-[#2B3C4B] dark:text-stone-300 dark:hover:bg-[#192632]"
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateSection(idx)}
                        aria-label="Duplicate section"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-stone-200 text-stone-600 hover:bg-stone-100 dark:border-[#2B3C4B] dark:text-stone-300 dark:hover:bg-[#192632]"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSection(idx)}
                        aria-label="Remove section"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-stone-200 text-red-600 hover:bg-red-50 dark:border-[#2B3C4B] dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Common Heading & Subheading */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                      Section Heading
                    </label>
                    <input
                      type="text"
                      disabled={disabled}
                      value={section.heading || ''}
                      onChange={(e) => updateSection(idx, { heading: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  {section.type !== 'related_articles' && section.type !== 'gallery' && (
                    <div>
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                        Subheading / Kicker
                      </label>
                      <input
                        type="text"
                        disabled={disabled}
                        value={section.subheading || ''}
                        onChange={(e) => updateSection(idx, { subheading: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  )}
                </div>

                {/* Body prose for text_image & editorial_highlight */}
                {(section.type === 'text_image' || section.type === 'editorial_highlight') && (
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                      Section Copy (HTML sanitized on server)
                    </label>
                    <textarea
                      rows={3}
                      disabled={disabled}
                      value={section.bodyHtml || ''}
                      onChange={(e) => updateSection(idx, { bodyHtml: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                )}

                {section.type === 'editorial_highlight' && (
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                      Attribution / Source Label
                    </label>
                    <input
                      type="text"
                      disabled={disabled}
                      value={section.quoteAttribution || ''}
                      onChange={(e) => updateSection(idx, { quoteAttribution: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                )}

                {/* Image selector for hero & text_image */}
                {(section.type === 'hero' || section.type === 'text_image') && (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-5">
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                        Image URL
                      </label>
                      <input
                        type="text"
                        disabled={disabled}
                        value={section.imageUrl || ''}
                        onChange={(e) => updateSection(idx, { imageUrl: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                        Descriptive Alt Text
                      </label>
                      <input
                        type="text"
                        disabled={disabled}
                        value={section.imageAlt || ''}
                        onChange={(e) => updateSection(idx, { imageAlt: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => setPickerTarget({ sectionIdx: idx, kind: 'section' })}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 dark:border-[#2B3C4B] dark:text-stone-200 dark:hover:bg-[#192632]"
                      >
                        <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        Choose Media
                      </button>
                    </div>
                  </div>
                )}

                {section.type === 'text_image' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                        Image Caption
                      </label>
                      <input
                        type="text"
                        disabled={disabled}
                        value={section.imageCaption || ''}
                        onChange={(e) => updateSection(idx, { imageCaption: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                        Image Alignment
                      </label>
                      <select
                        disabled={disabled}
                        value={section.alignment || 'right'}
                        onChange={(e) =>
                          updateSection(idx, { alignment: e.target.value as 'left' | 'right' })
                        }
                        className={inputClass}
                      >
                        <option value="right">Image on Right</option>
                        <option value="left">Image on Left</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* CTA Controls */}
                {(section.type === 'hero' || section.type === 'cta' || section.type === 'text_image') && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                        Button Label (optional)
                      </label>
                      <input
                        type="text"
                        disabled={disabled}
                        value={section.ctaLabel || ''}
                        onChange={(e) => updateSection(idx, { ctaLabel: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                        Button Link (e.g. /plan-your-trip)
                      </label>
                      <input
                        type="text"
                        disabled={disabled}
                        value={section.ctaUrl || ''}
                        onChange={(e) => updateSection(idx, { ctaUrl: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}

                {/* Cards / Features items editor */}
                {(section.type === 'destination_cards' || section.type === 'feature_grid') && (
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-stone-700 dark:text-stone-200">
                        Items ({(section.items || []).length})
                      </p>
                      {!disabled && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextItems = [
                              ...(section.items || []),
                              {
                                id: `item-${Date.now()}`,
                                title: 'New Item',
                                subtitle: '',
                                description: 'Describe this highlight.',
                                imageUrl: '',
                                imageAlt: '',
                                linkUrl: '/places-to-go',
                                linkLabel: 'Explore',
                              },
                            ];
                            updateSection(idx, { items: nextItems });
                          }}
                          className="text-xs font-semibold text-[#14532D] dark:text-emerald-400 hover:underline"
                        >
                          + Add Item
                        </button>
                      )}
                    </div>
                    <div className="space-y-3">
                      {(section.items || []).map((item, itemIdx) => (
                        <div
                          key={item.id}
                          className="rounded-lg border border-stone-200 bg-stone-50/70 p-3 space-y-2 dark:border-[#1E2C38] dark:bg-[#0B1117]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                              Item {itemIdx + 1}
                            </span>
                            {!disabled && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateSection(idx, {
                                    items: (section.items || []).filter((_, i) => i !== itemIdx),
                                  })
                                }
                                className="text-xs text-red-600 dark:text-red-400 hover:underline"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              disabled={disabled}
                              placeholder="Title"
                              value={item.title}
                              onChange={(e) => {
                                const next = [...(section.items || [])];
                                next[itemIdx] = { ...item, title: e.target.value };
                                updateSection(idx, { items: next });
                              }}
                              className={inputClass}
                            />
                            {section.type === 'destination_cards' && (
                              <input
                                type="text"
                                disabled={disabled}
                                placeholder="Region / Subtitle"
                                value={item.subtitle || ''}
                                onChange={(e) => {
                                  const next = [...(section.items || [])];
                                  next[itemIdx] = { ...item, subtitle: e.target.value };
                                  updateSection(idx, { items: next });
                                }}
                                className={inputClass}
                              />
                            )}
                          </div>
                          <textarea
                            rows={2}
                            disabled={disabled}
                            placeholder="Description"
                            value={item.description}
                            onChange={(e) => {
                              const next = [...(section.items || [])];
                              next[itemIdx] = { ...item, description: e.target.value };
                              updateSection(idx, { items: next });
                            }}
                            className={inputClass}
                          />
                          {section.type === 'destination_cards' && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                              <input
                                type="text"
                                disabled={disabled}
                                placeholder="Link URL (/places-to-go/...)"
                                value={item.linkUrl || ''}
                                onChange={(e) => {
                                  const next = [...(section.items || [])];
                                  next[itemIdx] = { ...item, linkUrl: e.target.value };
                                  updateSection(idx, { items: next });
                                }}
                                className={inputClass}
                              />
                              <input
                                type="text"
                                disabled={disabled}
                                placeholder="Image URL"
                                value={item.imageUrl || ''}
                                onChange={(e) => {
                                  const next = [...(section.items || [])];
                                  next[itemIdx] = { ...item, imageUrl: e.target.value };
                                  updateSection(idx, { items: next });
                                }}
                                className={inputClass}
                              />
                              <button
                                type="button"
                                disabled={disabled}
                                onClick={() =>
                                  setPickerTarget({ sectionIdx: idx, kind: 'card', itemIdx })
                                }
                                className="mt-1 rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-800 dark:border-[#2B3C4B] dark:text-stone-200"
                              >
                                Pick Card Image
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Gallery Items */}
                {section.type === 'gallery' && (
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-stone-700 dark:text-stone-200">
                        Gallery Photos ({(section.gallery || []).length})
                      </p>
                      {!disabled && (
                        <button
                          type="button"
                          onClick={() => setPickerTarget({ sectionIdx: idx, kind: 'gallery_add' })}
                          className="text-xs font-semibold text-[#14532D] dark:text-emerald-400 hover:underline"
                        >
                          + Add Photo from Media Library
                        </button>
                      )}
                    </div>
                    <div className="space-y-2">
                      {(section.gallery || []).map((g, gIdx) => (
                        <div
                          key={g.id}
                          className="flex flex-wrap items-center gap-3 rounded-lg border border-stone-200 bg-stone-50/70 p-2.5 text-xs dark:border-[#1E2C38] dark:bg-[#0B1117]"
                        >
                          <span className="font-mono truncate max-w-[200px] text-stone-600 dark:text-stone-300">
                            {g.imageUrl}
                          </span>
                          <input
                            type="text"
                            disabled={disabled}
                            value={g.caption || ''}
                            placeholder="Caption"
                            onChange={(e) => {
                              const next = [...(section.gallery || [])];
                              next[gIdx] = { ...g, caption: e.target.value };
                              updateSection(idx, { gallery: next });
                            }}
                            className="flex-1 min-w-[160px] rounded border border-stone-300 bg-white px-2.5 py-1 text-xs dark:border-[#2B3C4B] dark:bg-[#111A22]"
                          />
                          {!disabled && (
                            <button
                              type="button"
                              onClick={() =>
                                updateSection(idx, {
                                  gallery: (section.gallery || []).filter((_, i) => i !== gIdx),
                                })
                              }
                              className="text-red-600 dark:text-red-400 hover:underline"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <MediaPickerModal
        open={pickerTarget !== null}
        onClose={() => setPickerTarget(null)}
        onSelect={(asset) => {
          if (!pickerTarget) return;
          const sec = sections[pickerTarget.sectionIdx];
          if (!sec) return;

          if (pickerTarget.kind === 'section') {
            updateSection(pickerTarget.sectionIdx, {
              imageUrl: asset.url,
              imageAlt: asset.altText,
              imageCaption: asset.caption || sec.imageCaption,
            });
          } else if (pickerTarget.kind === 'card' && pickerTarget.itemIdx !== undefined) {
            const items = [...(sec.items || [])];
            if (items[pickerTarget.itemIdx]) {
              items[pickerTarget.itemIdx] = {
                ...items[pickerTarget.itemIdx],
                imageUrl: asset.url,
                imageAlt: asset.altText,
              };
              updateSection(pickerTarget.sectionIdx, { items });
            }
          } else if (pickerTarget.kind === 'gallery_add') {
            updateSection(pickerTarget.sectionIdx, {
              gallery: [
                ...(sec.gallery || []),
                {
                  id: `gal-${Date.now()}`,
                  imageUrl: asset.url,
                  altText: asset.altText,
                  caption: asset.caption,
                },
              ],
            });
          }
        }}
      />
    </div>
  );
}
