import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { ServiceItem, ServiceSection } from '../types/print';
import {
  LIMITS,
  MAX_ITEMS_PER_SECTION,
  MAX_SECTIONS,
  MAX_TOTAL_ITEMS,
} from '../data/presets';

interface ServiceSectionEditorProps {
  sections: ServiceSection[];
  totalItems: number;
  onUpdateSectionTitle: (sectionId: string, title: string) => void;
  onAddSection: () => void;
  onRemoveSection: (sectionId: string) => void;
  onAddItem: (sectionId: string) => void;
  onUpdateItem: (
    sectionId: string,
    itemId: string,
    field: keyof Omit<ServiceItem, 'id'>,
    value: string
  ) => void;
  onRemoveItem: (sectionId: string, itemId: string) => void;
  onMoveItem: (sectionId: string, itemIndex: number, direction: -1 | 1) => void;
}

export function ServiceSectionEditor({
  sections,
  totalItems,
  onUpdateSectionTitle,
  onAddSection,
  onRemoveSection,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
  onMoveItem,
}: ServiceSectionEditorProps) {
  const canAddSection = sections.length < MAX_SECTIONS && totalItems < MAX_TOTAL_ITEMS;

  return (
    <section aria-labelledby="section-services" className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <h2 id="section-services" className="text-xs font-semibold text-slate-900">
          2. Service Sections
        </h2>
        <span className="text-[11px] text-slate-500 font-tabular whitespace-nowrap">
          {sections.length}/{MAX_SECTIONS} sections · {totalItems}/{MAX_TOTAL_ITEMS} items
        </span>
      </div>

      <div className="space-y-3">
        {sections.map((section, sectionIdx) => {
          const canAddItem =
            totalItems < MAX_TOTAL_ITEMS && section.items.length < MAX_ITEMS_PER_SECTION;

          return (
            <div
              key={section.id}
              className="rounded-xl border border-slate-200 bg-slate-50/55 p-3 space-y-3"
            >
              {/* Section Heading Row */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`section-title-${section.id}`}
                    className="text-xs font-medium text-slate-700"
                  >
                    Category {sectionIdx + 1}
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400 font-mono font-tabular">
                      {section.title.length}/{LIMITS.sectionTitle}
                    </span>
                    {sections.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => onRemoveSection(section.id)}
                        aria-label={`Remove category ${sectionIdx + 1}`}
                        className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </div>

                <input
                  id={`section-title-${section.id}`}
                  type="text"
                  value={section.title}
                  maxLength={LIMITS.sectionTitle}
                  onChange={(e) => onUpdateSectionTitle(section.id, e.target.value)}
                  placeholder="e.g. NAIL SERVICES"
                  className="w-full min-h-[38px] px-3 py-1.5 text-base lg:text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 hover:border-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
                />
              </div>

              {/* Service Rows */}
              <div className="space-y-2">
                {section.items.map((item, itemIdx) => {
                  const isFirst = itemIdx === 0;
                  const isLast = itemIdx === section.items.length - 1;
                  const canDeleteItem = section.items.length > 1 || sections.length > 1;

                  return (
                    <div
                      key={item.id}
                      className="pt-2 border-t border-slate-200/80 first:pt-0 first:border-t-0 space-y-1.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={item.name}
                          maxLength={LIMITS.itemName}
                          aria-label={`Service ${itemIdx + 1} name`}
                          onChange={(e) =>
                            onUpdateItem(section.id, item.id, 'name', e.target.value)
                          }
                          placeholder="Service name"
                          className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1.5 text-base lg:text-sm text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 hover:border-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
                        />

                        <input
                          type="text"
                          value={item.price}
                          maxLength={LIMITS.itemPrice}
                          aria-label={`Service ${itemIdx + 1} price`}
                          onChange={(e) =>
                            onUpdateItem(section.id, item.id, 'price', e.target.value)
                          }
                          placeholder="$65"
                          className="w-[78px] shrink-0 min-h-[38px] px-2.5 py-1.5 text-base lg:text-sm text-right font-tabular text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 hover:border-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
                        />

                        <div className="inline-flex items-center shrink-0">
                          <button
                            type="button"
                            disabled={isFirst}
                            onClick={() => onMoveItem(section.id, itemIdx, -1)}
                            aria-label={`Move ${item.name || 'service'} up`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-200/70 disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
                          >
                            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={isLast}
                            onClick={() => onMoveItem(section.id, itemIdx, 1)}
                            aria-label={`Move ${item.name || 'service'} down`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-200/70 disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
                          >
                            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={!canDeleteItem}
                            onClick={() => onRemoveItem(section.id, item.id)}
                            aria-label={`Remove ${item.name || 'service'}`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={item.note}
                        maxLength={LIMITS.itemNote}
                        aria-label={`Service ${itemIdx + 1} optional note or duration`}
                        onChange={(e) =>
                          onUpdateItem(section.id, item.id, 'note', e.target.value)
                        }
                        placeholder="Optional duration or note (e.g. 45 min)"
                        className="w-full min-h-[34px] px-2.5 py-1 text-base lg:text-sm text-slate-600 bg-white/80 border border-slate-200 rounded-lg placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
                      />
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={!canAddItem}
                onClick={() => onAddItem(section.id)}
                className="w-full min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:text-slate-900 hover:border-slate-400 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Service</span>
              </button>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        disabled={!canAddSection}
        onClick={onAddSection}
        className="w-full min-h-[38px] px-3 py-2 rounded-xl border border-dashed border-slate-300 bg-white text-xs font-medium text-slate-700 hover:text-slate-900 hover:border-slate-400 hover:bg-slate-50/70 disabled:opacity-45 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
      >
        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
        <span>
          {sections.length >= MAX_SECTIONS
            ? 'Maximum 3 Categories Reached'
            : 'Add Service Category'}
        </span>
      </button>
    </section>
  );
}
