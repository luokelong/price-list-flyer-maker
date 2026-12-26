import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Loader2, Lock } from 'lucide-react';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { PriceListCanvas, THEME_OPTIONS } from './components/PriceListCanvas';
import { ServiceSectionEditor } from './components/ServiceSectionEditor';
import {
  INDUSTRY_PRESETS,
  LIMITS,
  MAX_ITEMS_PER_SECTION,
  MAX_SECTIONS,
  MAX_TOTAL_ITEMS,
  cloneSections,
  createDefaultFormState,
} from './data/presets';
import type {
  HostContext,
  HostTier,
  IndustryPreset,
  PaperSize,
  PriceListFormState,
  ServiceItem,
  ServiceSection,
  ThemeId,
  ToastNotice,
} from './types/print';
import {
  DEFAULT_HOST_CONTEXT,
  EXPORT_FALLBACK_TIMEOUT_MS,
  PAPER_CONFIGS,
  createExportRequestId,
  exportSvgStream,
  formatBytes,
  hasReceivedHostInit,
  isStandaloneWindow,
  subscribeExportComplete,
  subscribeHostInit,
} from './utils/printBridge';
import { buildStorageKey, usePersistedFormState } from './utils/formStorage';

const TOOL_SLUG = 'price-list-flyer-maker';
const FORM_STORAGE_KEY = buildStorageKey(TOOL_SLUG, 1);
const SHEET_PAGE_COUNT = 1;

const DEFAULT_FORM_STATE: PriceListFormState = createDefaultFormState();
const VALID_THEME_IDS = new Set<ThemeId>(THEME_OPTIONS.map((option) => option.id));

let idCounter = 1;
function createLocalId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now()}-${idCounter}`;
}

function sanitizeSections(
  rawSections: unknown,
  fallback: ServiceSection[]
): ServiceSection[] {
  if (!Array.isArray(rawSections) || rawSections.length === 0) {
    return cloneSections(fallback);
  }

  const sanitized: ServiceSection[] = [];
  let runningItems = 0;

  for (let sIdx = 0; sIdx < rawSections.length && sanitized.length < MAX_SECTIONS; sIdx += 1) {
    const rawSec = rawSections[sIdx];
    if (!rawSec || typeof rawSec !== 'object') {
      continue;
    }
    const secRecord = rawSec as Record<string, unknown>;
    const id =
      typeof secRecord.id === 'string' && secRecord.id.trim().length > 0
        ? secRecord.id.slice(0, 48)
        : `sec-${sIdx + 1}`;
    const title =
      typeof secRecord.title === 'string'
        ? secRecord.title.slice(0, LIMITS.sectionTitle)
        : '';

    const items: ServiceItem[] = [];
    if (Array.isArray(secRecord.items)) {
      for (
        let iIdx = 0;
        iIdx < secRecord.items.length &&
        items.length < MAX_ITEMS_PER_SECTION &&
        runningItems < MAX_TOTAL_ITEMS;
        iIdx += 1
      ) {
        const rawItem = secRecord.items[iIdx];
        if (!rawItem || typeof rawItem !== 'object') {
          continue;
        }
        const itemRecord = rawItem as Record<string, unknown>;
        items.push({
          id:
            typeof itemRecord.id === 'string' && itemRecord.id.trim().length > 0
              ? itemRecord.id.slice(0, 48)
              : `item-${sIdx + 1}-${iIdx + 1}`,
          name:
            typeof itemRecord.name === 'string'
              ? itemRecord.name.slice(0, LIMITS.itemName)
              : '',
          price:
            typeof itemRecord.price === 'string'
              ? itemRecord.price.slice(0, LIMITS.itemPrice)
              : '',
          note:
            typeof itemRecord.note === 'string'
              ? itemRecord.note.slice(0, LIMITS.itemNote)
              : '',
        });
        runningItems += 1;
      }
    }

    if (items.length === 0 && runningItems < MAX_TOTAL_ITEMS) {
      items.push({
        id: `item-${sIdx + 1}-1`,
        name: '',
        price: '',
        note: '',
      });
      runningItems += 1;
    }

    sanitized.push({ id, title, items });
  }

  return sanitized.length > 0 ? sanitized : cloneSections(fallback);
}

function sanitizeFormState(
  raw: Record<string, unknown>,
  defaults: PriceListFormState
): PriceListFormState {
  const studioName =
    typeof raw.studioName === 'string'
      ? raw.studioName.slice(0, LIMITS.studioName)
      : defaults.studioName;
  const heading =
    typeof raw.heading === 'string'
      ? raw.heading.slice(0, LIMITS.heading)
      : defaults.heading;
  const footerText =
    typeof raw.footerText === 'string'
      ? raw.footerText.slice(0, LIMITS.footerText)
      : defaults.footerText;
  const sections = sanitizeSections(raw.sections, defaults.sections);
  const paperSize: PaperSize =
    raw.paperSize === 'letter' || raw.paperSize === 'a4'
      ? raw.paperSize
      : defaults.paperSize;
  const themeId: ThemeId =
    typeof raw.themeId === 'string' && VALID_THEME_IDS.has(raw.themeId as ThemeId)
      ? (raw.themeId as ThemeId)
      : defaults.themeId;

  return {
    studioName,
    heading,
    footerText,
    sections,
    paperSize,
    themeId,
  };
}

function toSafeFilename(studioName: string, heading: string): string {
  const combined = `${studioName.trim()} ${heading.trim()}`.trim();
  const slug = combined
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${slug || TOOL_SLUG}.pdf`;
}

export default function App() {
  const [formState, setFormState] = usePersistedFormState(
    FORM_STORAGE_KEY,
    DEFAULT_FORM_STATE,
    sanitizeFormState
  );
  const { studioName, heading, footerText, sections, paperSize, themeId } = formState;
  const pageCount = SHEET_PAGE_COUNT;

  const totalItems = useMemo(
    () => sections.reduce((sum, sec) => sum + sec.items.length, 0),
    [sections]
  );

  const updateFormField = useCallback(
    <K extends keyof PriceListFormState>(field: K, value: PriceListFormState[K]) => {
      setFormState((prev) =>
        prev[field] === value ? prev : { ...prev, [field]: value }
      );
    },
    [setFormState]
  );

  const [hostContext, setHostContext] = useState<HostContext>(DEFAULT_HOST_CONTEXT);
  const showDevTierToggle = useMemo(
    () => import.meta.env.DEV && isStandaloneWindow(),
    []
  );
  const [devTierOverride, setDevTierOverride] = useState<HostTier | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const isExportingRef = useRef(false);
  const activeExportRef = useRef<{
    requestId: string;
    filename: string;
    pageCount: number;
    paperLabel: string;
  } | null>(null);
  const exportTimerRef = useRef<number | null>(null);
  const exportRafRef = useRef<number | null>(null);
  const afterPrintCleanupRef = useRef<(() => void) | null>(null);

  const clearExportPending = useCallback(() => {
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    if (exportRafRef.current !== null) {
      window.cancelAnimationFrame(exportRafRef.current);
      exportRafRef.current = null;
    }
    if (afterPrintCleanupRef.current) {
      afterPrintCleanupRef.current();
      afterPrintCleanupRef.current = null;
    }
  }, []);

  useEffect(() => {
    return subscribeHostInit((incoming) => {
      setHostContext(incoming);
    });
  }, []);

  useEffect(() => {
    svgRefs.current.length = pageCount;
  }, [pageCount]);

  useEffect(() => {
    return () => {
      clearExportPending();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearExportPending]);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), ...notice });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const finishExport = useCallback(
    (notice?: Omit<ToastNotice, 'id'>) => {
      clearExportPending();
      activeExportRef.current = null;
      isExportingRef.current = false;
      setIsExporting(false);
      if (notice) {
        showToast(notice);
      }
    },
    [clearExportPending, showToast]
  );

  useEffect(() => {
    return subscribeExportComplete((event) => {
      if (!isExportingRef.current) {
        return;
      }
      const active = activeExportRef.current;
      if (event.requestId && active?.requestId && event.requestId !== active.requestId) {
        return;
      }

      if (event.status === 'error') {
        finishExport({
          tone: 'error',
          title: 'PDF export failed',
          detail:
            event.message ?? 'Unable to generate your vector PDF. Please try again.',
        });
        return;
      }

      if (event.status === 'cancelled') {
        finishExport(
          event.message
            ? {
                tone: 'info',
                title: 'Export cancelled',
                detail: event.message,
              }
            : undefined
        );
        return;
      }

      const pageWord = active?.pageCount === 1 ? 'page' : 'pages';
      finishExport({
        tone: 'success',
        title: 'Vector PDF downloaded',
        detail:
          event.message ??
          (active
            ? `${active.filename} · ${active.pageCount} ${pageWord} · ${active.paperLabel}`
            : 'Your vector PDF is ready.'),
      });
    });
  }, [finishExport]);

  const handleRegisterSvg = useCallback((pageIndex: number, el: SVGSVGElement | null) => {
    svgRefs.current[pageIndex] = el;
  }, []);

  const handleApplyPreset = useCallback(
    (preset: IndustryPreset) => {
      setFormState((prev) => ({
        ...prev,
        studioName: preset.studioName,
        heading: preset.heading,
        footerText: preset.footerText,
        sections: cloneSections(preset.sections),
      }));
      showToast({
        tone: 'info',
        title: `${preset.label} preset loaded`,
        detail: 'Updated studio copy and service items while keeping your paper size and theme.',
      });
    },
    [setFormState, showToast]
  );

  const handleReset = useCallback(() => {
    setFormState(createDefaultFormState());
    showToast({
      tone: 'info',
      title: 'Workspace reset',
      detail: 'Restored default Beauty Studio services, US Letter paper size, and Ink Saver theme.',
    });
  }, [setFormState, showToast]);

  const handleUpdateSectionTitle = useCallback(
    (sectionId: string, title: string) => {
      setFormState((prev) => ({
        ...prev,
        sections: prev.sections.map((sec) =>
          sec.id === sectionId
            ? { ...sec, title: title.slice(0, LIMITS.sectionTitle) }
            : sec
        ),
      }));
    },
    [setFormState]
  );

  const handleAddSection = useCallback(() => {
    setFormState((prev) => {
      const currentTotal = prev.sections.reduce((sum, s) => sum + s.items.length, 0);
      if (prev.sections.length >= MAX_SECTIONS || currentTotal >= MAX_TOTAL_ITEMS) {
        return prev;
      }
      const nextIndex = prev.sections.length + 1;
      const newSection: ServiceSection = {
        id: createLocalId('sec'),
        title: nextIndex === 2 ? 'ADD-ON SERVICES' : 'SPECIALTY PACKAGES',
        items: [
          {
            id: createLocalId('item'),
            name: 'NEW SERVICE',
            price: '$45',
            note: '',
          },
        ],
      };
      return {
        ...prev,
        sections: [...prev.sections, newSection],
      };
    });
  }, [setFormState]);

  const handleRemoveSection = useCallback(
    (sectionId: string) => {
      setFormState((prev) => {
        if (prev.sections.length <= 1) {
          return prev;
        }
        return {
          ...prev,
          sections: prev.sections.filter((sec) => sec.id !== sectionId),
        };
      });
    },
    [setFormState]
  );

  const handleAddItem = useCallback(
    (sectionId: string) => {
      setFormState((prev) => {
        const currentTotal = prev.sections.reduce((sum, s) => sum + s.items.length, 0);
        if (currentTotal >= MAX_TOTAL_ITEMS) {
          return prev;
        }
        return {
          ...prev,
          sections: prev.sections.map((sec) => {
            if (sec.id !== sectionId || sec.items.length >= MAX_ITEMS_PER_SECTION) {
              return sec;
            }
            return {
              ...sec,
              items: [
                ...sec.items,
                {
                  id: createLocalId('item'),
                  name: '',
                  price: '',
                  note: '',
                },
              ],
            };
          }),
        };
      });
    },
    [setFormState]
  );

  const handleUpdateItem = useCallback(
    (
      sectionId: string,
      itemId: string,
      field: keyof Omit<ServiceItem, 'id'>,
      value: string
    ) => {
      const maxLen =
        field === 'name'
          ? LIMITS.itemName
          : field === 'price'
            ? LIMITS.itemPrice
            : LIMITS.itemNote;

      setFormState((prev) => ({
        ...prev,
        sections: prev.sections.map((sec) =>
          sec.id === sectionId
            ? {
                ...sec,
                items: sec.items.map((it) =>
                  it.id === itemId ? { ...it, [field]: value.slice(0, maxLen) } : it
                ),
              }
            : sec
        ),
      }));
    },
    [setFormState]
  );

  const handleRemoveItem = useCallback(
    (sectionId: string, itemId: string) => {
      setFormState((prev) => ({
        ...prev,
        sections: prev.sections
          .map((sec) => {
            if (sec.id !== sectionId) {
              return sec;
            }
            if (sec.items.length <= 1 && prev.sections.length === 1) {
              return sec;
            }
            return {
              ...sec,
              items: sec.items.filter((it) => it.id !== itemId),
            };
          })
          .filter((sec) => sec.items.length > 0),
      }));
    },
    [setFormState]
  );

  const handleMoveItem = useCallback(
    (sectionId: string, itemIndex: number, direction: -1 | 1) => {
      setFormState((prev) => ({
        ...prev,
        sections: prev.sections.map((sec) => {
          if (sec.id !== sectionId) {
            return sec;
          }
          const targetIndex = itemIndex + direction;
          if (targetIndex < 0 || targetIndex >= sec.items.length) {
            return sec;
          }
          const nextItems = [...sec.items];
          const [moved] = nextItems.splice(itemIndex, 1);
          nextItems.splice(targetIndex, 0, moved);
          return { ...sec, items: nextItems };
        }),
      }));
    },
    [setFormState]
  );

  const paper = PAPER_CONFIGS[paperSize];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const effectiveTier: HostTier =
    showDevTierToggle && devTierOverride !== null ? devTierOverride : hostContext.tier;
  const showProLock = activeTheme.isPro && effectiveTier === 'free';

  const handleExport = () => {
    if (isExportingRef.current) {
      return;
    }

    const requestId = createExportRequestId();
    const filename = toSafeFilename(studioName, heading);
    const activePaper = paper;
    const isProTheme = activeTheme.isPro;

    isExportingRef.current = true;
    setIsExporting(true);
    activeExportRef.current = {
      requestId,
      filename,
      pageCount,
      paperLabel: activePaper.shortLabel,
    };

    exportRafRef.current = window.requestAnimationFrame(() => {
      exportRafRef.current = window.requestAnimationFrame(() => {
        exportRafRef.current = null;
        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        let result;
        try {
          const activeRefs = svgRefs.current.slice(0, pageCount);
          result = exportSvgStream(activeRefs, {
            pageSize: activePaper.id,
            widthPt: activePaper.widthPt,
            heightPt: activePaper.heightPt,
            filename,
            isProTheme,
            requestId,
          });
        } catch {
          finishExport({
            tone: 'error',
            title: 'PDF export failed',
            detail: 'Unable to serialize vector sheets for export. Please try again.',
          });
          return;
        }

        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        if (result.pageCount === 0) {
          finishExport({
            tone: 'error',
            title: 'No printable vector sheets found',
            detail: 'Unable to serialize SVG stream from the preview stage.',
          });
          return;
        }

        const sizeLabel = formatBytes(result.totalBytes);
        const proFlag = isProTheme ? 'Pro theme' : 'Free theme';
        const pageWord = result.pageCount === 1 ? 'page' : 'pages';

        const shouldUseDevPdfDownload =
          import.meta.env.DEV &&
          (result.mode === 'standalone' ||
            (result.mode === 'iframe' && !hasReceivedHostInit()));

        if (import.meta.env.DEV && shouldUseDevPdfDownload) {
          void (async () => {
            try {
              const { exportDevVectorPdf } = await import('./utils/devPdfExport');
              const pdfResult = await exportDevVectorPdf(result.payload);
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'success',
                title: 'Vector PDF downloaded',
                detail: `${pdfResult.filename} · ${pdfResult.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${formatBytes(pdfResult.pdfBytes)}`,
              });
            } catch {
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'error',
                title: 'PDF export failed',
                detail: 'Unable to compile your vector PDF in dev mode. Please try again.',
              });
            }
          })();
          return;
        }

        if (result.mode === 'standalone') {
          const completeStandalone = () => {
            finishExport({
              tone: 'success',
              title: 'Vector SVG stream generated',
              detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${proFlag} · ${sizeLabel}`,
            });
          };

          const handleAfterPrint = () => {
            completeStandalone();
          };
          window.addEventListener('afterprint', handleAfterPrint, { once: true });
          afterPrintCleanupRef.current = () => {
            window.removeEventListener('afterprint', handleAfterPrint);
          };

          if (typeof window.print === 'function') {
            window.print();
          }

          exportTimerRef.current = window.setTimeout(() => {
            completeStandalone();
          }, 500);
          return;
        }

        const bridgeTitle =
          result.mode === 'iframe'
            ? 'Sent to PrintReady host'
            : result.mode === 'android'
              ? 'Sent to Android print bridge'
              : 'Sent to iOS print bridge';

        exportTimerRef.current = window.setTimeout(() => {
          finishExport({
            tone: 'info',
            title: bridgeTitle,
            detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${sizeLabel}`,
          });
        }, EXPORT_FALLBACK_TIMEOUT_MS);
      });
    });
  };

  const headerActions = (
    <>
      <span className="text-xs font-medium text-slate-500 sm:hidden">Paper Size</span>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {showDevTierToggle ? (
          <div
            role="group"
            aria-label="Simulate host tier"
            className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
          >
            {(['free', 'pro'] as const).map((tierValue) => {
              const active = effectiveTier === tierValue;
              return (
                <button
                  key={tierValue}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDevTierOverride(tierValue)}
                  className={`min-h-[28px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tierValue}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Paper Size Selector */}
        <div
          role="group"
          aria-label="Paper size"
          className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
        >
          {(['letter', 'a4'] as PaperSize[]).map((sizeKey) => {
            const cfg = PAPER_CONFIGS[sizeKey];
            const isSelected = paperSize === sizeKey;
            return (
              <button
                key={sizeKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFormField('paperSize', sizeKey)}
                className={`min-h-[28px] sm:min-h-[30px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  const primaryAction = (
    <button
      type="button"
      onClick={handleExport}
      disabled={isExporting}
      aria-busy={isExporting}
      className="w-full lg:w-auto lg:min-w-[204px] min-h-[42px] lg:min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:bg-slate-950 disabled:bg-slate-900/75 disabled:text-white/90 disabled:hover:bg-slate-900/75 disabled:cursor-not-allowed shadow-xs transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
    >
      {isExporting ? (
        <Loader2 className="w-4 h-4 text-slate-200 shrink-0 animate-spin" aria-hidden="true" />
      ) : showProLock ? (
        <Lock className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4 text-slate-200 shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">
        {isExporting ? 'Generating PDF...' : 'Download Vector PDF'}
      </span>
    </button>
  );

  const controls = (
    <>
      {/* 1. Studio & Header */}
      <section aria-labelledby="section-header" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-header" className="text-xs font-semibold text-slate-900">
            1. Studio &amp; Header
          </h2>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
          >
            Reset
          </button>
        </div>

        {/* Industry Quick Presets */}
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-slate-700">
            Quick Presets
          </span>
          <div
            role="group"
            aria-label="Industry quick presets"
            className="flex flex-wrap gap-1.5"
          >
            {INDUSTRY_PRESETS.map((preset) => {
              const isCurrent =
                studioName === preset.studioName && heading === preset.heading;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isCurrent
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="studio-name" className="text-xs font-medium text-slate-700">
              Studio / Business Name
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {studioName.length}/{LIMITS.studioName}
            </span>
          </div>
          <input
            id="studio-name"
            type="text"
            value={studioName}
            maxLength={LIMITS.studioName}
            onChange={(e) => updateFormField('studioName', e.target.value)}
            placeholder="Beauty Studio"
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="flyer-heading" className="text-xs font-medium text-slate-700">
              Flyer Heading
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {heading.length}/{LIMITS.heading}
            </span>
          </div>
          <input
            id="flyer-heading"
            type="text"
            value={heading}
            maxLength={LIMITS.heading}
            onChange={(e) => updateFormField('heading', e.target.value)}
            placeholder="PRICE LIST"
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="footer-contact" className="text-xs font-medium text-slate-700">
              Website or Contact Line
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {footerText.length}/{LIMITS.footerText}
            </span>
          </div>
          <input
            id="footer-contact"
            type="text"
            value={footerText}
            maxLength={LIMITS.footerText}
            onChange={(e) => updateFormField('footerText', e.target.value)}
            placeholder="WWW.YOURSTUDIO.COM"
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 2. Service Sections */}
      <ServiceSectionEditor
        sections={sections}
        totalItems={totalItems}
        onUpdateSectionTitle={handleUpdateSectionTitle}
        onAddSection={handleAddSection}
        onRemoveSection={handleRemoveSection}
        onAddItem={handleAddItem}
        onUpdateItem={handleUpdateItem}
        onRemoveItem={handleRemoveItem}
        onMoveItem={handleMoveItem}
      />

      <div className="border-t border-slate-100" />

      {/* 3. Print Themes */}
      <section aria-labelledby="section-theme" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-theme" className="text-xs font-semibold text-slate-900">
            3. Print Themes
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Live preview
          </span>
        </div>

        <div role="radiogroup" aria-label="Print theme" className="space-y-2.5">
          {THEME_OPTIONS.map((option) => {
            const isSelected = themeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateFormField('themeId', option.id)}
                className={`w-full p-3 rounded-xl border-2 text-left transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                {/* Left Swatch Preview Tile */}
                <div
                  className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-1">
                    {option.swatchClasses.map((bgClass, idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-5 rounded-xs border border-slate-900/10 block ${bgClass}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      {option.name}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        option.isPro ? 'text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      {option.isPro ? 'Pro' : 'Free'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );

  const proNotice = showProLock ? (
    <div className="bg-amber-50/90 border-b border-amber-200/90 px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-950">
      <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
      <p className="leading-snug min-w-0">
        <span className="font-semibold">Pro Theme</span>
        <span aria-hidden="true" className="mx-1.5 text-amber-400">
          ·
        </span>
        <span>Free to preview, Pro required to download.</span>
      </p>
    </div>
  ) : undefined;

  const printGuide = (
    <section
      aria-labelledby="print-guide-heading"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-xs text-slate-600"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <h2 id="print-guide-heading" className="text-sm font-semibold text-slate-900">
          Print &amp; Paper Guide
        </h2>
        <span className="text-[11px] text-slate-500 font-tabular">
          Recommended · 65–100 lb (176–270 gsm) matte cardstock
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 leading-relaxed">
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            1. Print at 100% / Actual Size
          </strong>
          Disable &ldquo;Fit to Page&rdquo; or &ldquo;Shrink to Fit&rdquo; in your PDF viewer so
          the ribbon frame, margins, and alignment stay exact.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            2. Counter &amp; Frame Ready
          </strong>
          Heavy matte cardstock or laminated sheets slip cleanly into 8.5 × 11 in or A4 acrylic
          reception stands and salon frames.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            3. Crisp Vector Artwork
          </strong>
          Every scalloped curve, ribbon bow, and price line exports as scalable vector paths for
          sharp home inkjet or commercial print-shop output.
        </div>
      </div>
    </section>
  );

  return (
    <WorkspaceLayout
      toolTitle="Price List Flyer Maker"
      toolSubtitle="Customize studio info, service sections, prices & styles"
      paper={paper}
      pageCount={pageCount}
      controls={controls}
      headerActions={headerActions}
      primaryAction={primaryAction}
      proNotice={proNotice}
      printGuide={printGuide}
      toast={toast}
      onDismissToast={dismissToast}
      renderPreview={(sheetWidthClass) => (
        <PriceListCanvas
          studioName={studioName}
          heading={heading}
          footerText={footerText}
          sections={sections}
          paper={paper}
          themeId={themeId}
          hostTier={effectiveTier}
          sheetWidthClass={sheetWidthClass}
          onRegisterSvg={handleRegisterSvg}
        />
      )}
    />
  );
}
