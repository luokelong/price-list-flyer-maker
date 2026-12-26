import React from 'react';
import type {
  HostTier,
  PaperConfig,
  ServiceSection,
  ThemeId,
  ThemeOption,
} from '../types/print';

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'ink-saver',
    name: 'Ink Saver',
    description: 'Minimalist black & white scalloped bow frame',
    isPro: false,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#111111]', 'bg-[#666666]'],
  },
  {
    id: 'ribbon-cream',
    name: 'Ribbon Cream',
    description: 'Warm ivory paper with bold ink ribbon frame',
    isPro: true,
    swatchClasses: ['bg-[#FAF7F2]', 'bg-[#111111]', 'bg-[#5A554E]'],
  },
  {
    id: 'blush-ribbon',
    name: 'Blush Ribbon',
    description: 'Soft rose blush paper with berry ribbon frame',
    isPro: true,
    swatchClasses: ['bg-[#FDF5F6]', 'bg-[#5B2C3A]', 'bg-[#B87D8B]'],
  },
  {
    id: 'classic-gold',
    name: 'Classic Gold Serif',
    description: 'Champagne gold double border with serif type',
    isPro: true,
    swatchClasses: ['bg-[#FFFEFC]', 'bg-[#1E2430]', 'bg-[#A6864B]'],
  },
];

type FrameStyle = 'ribbon-outline' | 'ribbon-bold' | 'gold-double';

interface ThemeVectorPalette {
  pageFill: string;
  frameStyle: FrameStyle;
  frameStroke: string;
  frameStrokeWidth: number;
  accentStroke: string;
  studioFill: string;
  headingFill: string;
  sectionFill: string;
  itemFill: string;
  priceFill: string;
  noteFill: string;
  footerFill: string;
  studioFont: string;
  headingFont: string;
  bodyFont: string;
}

const THEME_PALETTES: Record<ThemeId, ThemeVectorPalette> = {
  'ink-saver': {
    pageFill: '#FFFFFF',
    frameStyle: 'ribbon-outline',
    frameStroke: '#111111',
    frameStrokeWidth: 2.1,
    accentStroke: '#444444',
    studioFill: '#111111',
    headingFill: '#111111',
    sectionFill: '#3D3D3D',
    itemFill: '#141414',
    priceFill: '#141414',
    noteFill: '#5C5C5C',
    footerFill: '#454545',
    studioFont: '"Times", Georgia, serif',
    headingFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
  },
  'ribbon-cream': {
    pageFill: '#FAF7F2',
    frameStyle: 'ribbon-bold',
    frameStroke: '#111111',
    frameStrokeWidth: 5.0,
    accentStroke: '#3D3934',
    studioFill: '#111111',
    headingFill: '#111111',
    sectionFill: '#4A4640',
    itemFill: '#171614',
    priceFill: '#171614',
    noteFill: '#6D675F',
    footerFill: '#3B3732',
    studioFont: '"Times", Georgia, serif',
    headingFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
  },
  'blush-ribbon': {
    pageFill: '#FDF5F6',
    frameStyle: 'ribbon-bold',
    frameStroke: '#5B2C3A',
    frameStrokeWidth: 4.8,
    accentStroke: '#B87D8B',
    studioFill: '#4A202D',
    headingFill: '#5B2C3A',
    sectionFill: '#8B4F60',
    itemFill: '#3A1D26',
    priceFill: '#5B2C3A',
    noteFill: '#8E6470',
    footerFill: '#7A4C59',
    studioFont: '"Times", Georgia, serif',
    headingFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
  },
  'classic-gold': {
    pageFill: '#FFFEFC',
    frameStyle: 'gold-double',
    frameStroke: '#A6864B',
    frameStrokeWidth: 1.35,
    accentStroke: '#A6864B',
    studioFill: '#1E2430',
    headingFill: '#1E2430',
    sectionFill: '#8C6E36',
    itemFill: '#1E2430',
    priceFill: '#1E2430',
    noteFill: '#646A75',
    footerFill: '#5B616C',
    studioFont: '"Times", Georgia, serif',
    headingFont: '"Times", Georgia, serif',
    bodyFont: '"Times", Georgia, serif',
  },
};

function fmt(n: number): string {
  return n.toFixed(2);
}

function clampText(text: string, maxChars: number): string {
  const cleaned = text.trim();
  if (cleaned.length <= maxChars) {
    return cleaned;
  }
  return `${cleaned.slice(0, maxChars - 1).trimEnd()}…`;
}

/**
 * Generates an organic, hand-drawn scalloped wavy oval border using smooth
 * closed Catmull-Rom -> Cubic Bezier spline segments around a rounded superellipse.
 * Pure SVG path math — 100% vector and svg2pdf.js compliant.
 */
function buildOrganicScallopPath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  waveCount = 18,
  baseAmp = 10.2
): string {
  const count = waveCount * 2;
  const pExp = 2.65;

  const basePts: Array<{ x: number; y: number; theta: number }> = [];
  for (let i = 0; i < count; i += 1) {
    const theta = -Math.PI / 2 + (i / count) * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const sx = Math.sign(cosT) * Math.pow(Math.abs(cosT), 2 / pExp);
    const sy = Math.sign(sinT) * Math.pow(Math.abs(sinT), 2 / pExp);
    basePts.push({
      x: cx + sx * rx,
      y: cy + sy * ry,
      theta,
    });
  }

  const wavePts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < count; i += 1) {
    const prev = basePts[(i - 1 + count) % count];
    const curr = basePts[i];
    const next = basePts[(i + 1) % count];

    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    // Clockwise traversal in SVG coords (Y downward) => outward normal is (ty, -tx)
    const nx = ty / len;
    const ny = -tx / len;

    const organicMod =
      1 +
      0.16 * Math.sin(3 * curr.theta + 0.65) +
      0.1 * Math.cos(5 * curr.theta - 0.45);

    let waveSign = i % 2 === 1 ? 1 : -1;
    // Soften wave right where the top bow knot anchors to the frame
    if (i === 0) {
      waveSign = -0.3;
    } else if (i === 1 || i === count - 1) {
      waveSign = 0.72;
    }

    const offset = waveSign * baseAmp * organicMod;
    wavePts.push({
      x: curr.x + nx * offset,
      y: curr.y + ny * offset,
    });
  }

  // Convert closed point ring to smooth cubic Bezier curves
  const tension = 0.205;
  let d = `M ${fmt(wavePts[0].x)} ${fmt(wavePts[0].y)}`;
  for (let i = 0; i < count; i += 1) {
    const p0 = wavePts[(i - 1 + count) % count];
    const p1 = wavePts[i];
    const p2 = wavePts[(i + 1) % count];
    const p3 = wavePts[(i + 2) % count];

    const c1x = p1.x + (p2.x - p0.x) * tension;
    const c1y = p1.y + (p2.y - p0.y) * tension;
    const c2x = p2.x - (p3.x - p1.x) * tension;
    const c2y = p2.y - (p3.y - p1.y) * tension;

    d += ` C ${fmt(c1x)} ${fmt(c1y)}, ${fmt(c2x)} ${fmt(c2y)}, ${fmt(p2.x)} ${fmt(p2.y)}`;
  }
  d += ' Z';
  return d;
}

interface RibbonBowProps {
  cx: number;
  cy: number;
  stroke: string;
  pageFill: string;
  isOutline: boolean;
}

function VectorRibbonBow({ cx, cy, stroke, pageFill, isOutline }: RibbonBowProps) {
  const tailFill = isOutline ? pageFill : stroke;
  const tailStroke = stroke;
  const tailStrokeWidth = isOutline ? 2.0 : 1.0;
  const loopStrokeWidth = isOutline ? 2.4 : 7.4;

  // Flowing forked-tip ribbon tails + airy organic bow loops + center knot
  const leftTailPath =
    'M -3 3 C -26 20, -64 24, -88 55 L -76 49 L -72 61 C -54 35, -24 32, -1 10 Z';
  const rightTailPath =
    'M 3 3 C 26 20, 62 25, 86 57 L 75 50 L 70 62 C 53 36, 23 32, 1 10 Z';
  const leftLoopPath =
    'M -3 0 C -20 -21, -70 -24, -76 -6 C -80 10, -49 16, -3 3 Z';
  const rightLoopPath =
    'M 3 0 C 20 -21, 70 -23, 77 -5 C 81 11, 49 16, 3 3 Z';

  return (
    <g transform={`translate(${fmt(cx)}, ${fmt(cy)})`}>
      {/* Flowing Ribbon Tails */}
      <path
        d={leftTailPath}
        fill={tailFill}
        stroke={tailStroke}
        strokeWidth={tailStrokeWidth}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d={rightTailPath}
        fill={tailFill}
        stroke={tailStroke}
        strokeWidth={tailStrokeWidth}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Bow Loops (filled with pageFill to mask wavy border behind bow) */}
      <path
        d={leftLoopPath}
        fill={pageFill}
        stroke={stroke}
        strokeWidth={loopStrokeWidth}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d={rightLoopPath}
        fill={pageFill}
        stroke={stroke}
        strokeWidth={loopStrokeWidth}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Subtle inner ribbon creases for outline ink-saver mode */}
      {isOutline ? (
        <>
          <path
            d="M -14 -1 C -30 -5, -48 -6, -58 -3"
            fill="none"
            stroke={stroke}
            strokeWidth={1.2}
            strokeLinecap="round"
          />
          <path
            d="M 14 -1 C 30 -5, 48 -6, 58 -3"
            fill="none"
            stroke={stroke}
            strokeWidth={1.2}
            strokeLinecap="round"
          />
        </>
      ) : null}

      {/* Center Knot */}
      <ellipse
        cx={0}
        cy={1.5}
        rx={isOutline ? 8.5 : 9.5}
        ry={isOutline ? 6.8 : 7.8}
        fill={isOutline ? pageFill : stroke}
        stroke={stroke}
        strokeWidth={isOutline ? 2.2 : 1}
      />
    </g>
  );
}

interface GoldClassicFrameProps {
  x: number;
  y: number;
  width: number;
  height: number;
  stroke: string;
}

function GoldClassicFrame({ x, y, width, height, stroke }: GoldClassicFrameProps) {
  const outerX = x + 10;
  const outerY = y + 10;
  const outerW = width - 20;
  const outerH = height - 20;
  const inset = 6.5;

  const corners: Array<[number, number]> = [
    [outerX + inset, outerY + inset],
    [outerX + outerW - inset, outerY + inset],
    [outerX + outerW - inset, outerY + outerH - inset],
    [outerX + inset, outerY + outerH - inset],
  ];

  return (
    <g>
      <rect
        x={outerX}
        y={outerY}
        width={outerW}
        height={outerH}
        fill="none"
        stroke={stroke}
        strokeWidth={1.3}
      />
      <rect
        x={outerX + inset}
        y={outerY + inset}
        width={outerW - inset * 2}
        height={outerH - inset * 2}
        fill="none"
        stroke={stroke}
        strokeWidth={0.65}
      />
      {corners.map(([cx, cy], idx) => (
        <polygon
          key={idx}
          points={`${fmt(cx)},${fmt(cy - 3.2)} ${fmt(cx + 3.2)},${fmt(cy)} ${fmt(cx)},${fmt(cy + 3.2)} ${fmt(cx - 3.2)},${fmt(cy)}`}
          fill={stroke}
        />
      ))}
    </g>
  );
}

export interface PriceListCanvasProps {
  studioName: string;
  heading: string;
  footerText: string;
  sections: ServiceSection[];
  paper: PaperConfig;
  themeId: ThemeId;
  hostTier?: HostTier;
  sheetWidthClass?: string;
  onRegisterSvg: (pageIndex: number, el: SVGSVGElement | null) => void;
}

interface PositionedSection {
  id: string;
  title: string;
  titleY: number;
  items: Array<{
    id: string;
    name: string;
    price: string;
    note: string;
    y: number;
    noteY: number;
  }>;
}

export function PriceListCanvas({
  studioName,
  heading,
  footerText,
  sections,
  paper,
  themeId,
  hostTier = 'free',
  sheetWidthClass = 'sheet-fit-letter',
  onRegisterSvg,
}: PriceListCanvasProps) {
  const palette = THEME_PALETTES[themeId];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const showFreeWatermark = hostTier !== 'pro' && !activeTheme.isPro;

  const { widthPt, heightPt, marginPt } = paper;
  const innerX = marginPt;
  const innerY = marginPt;
  const innerW = widthPt - marginPt * 2;
  const innerH = heightPt - marginPt * 2;
  const centerX = widthPt / 2;

  const isRibbonTheme = palette.frameStyle !== 'gold-double';

  // Scalloped frame geometry (stays strictly inside 36pt safe margins, with clean room for bow & watermark)
  const waveAmp = 10.2;
  const frameTopY = innerY + 34;
  const frameBottomLimitY = innerY + innerH - 22;
  const frameRy = (frameBottomLimitY - frameTopY - waveAmp) / 2;
  const frameCy = frameTopY + frameRy;
  const frameRx = innerW / 2 - waveAmp - 10;

  const scallopPath = isRibbonTheme
    ? buildOrganicScallopPath(centerX, frameCy, frameRx, frameRy, 18, waveAmp)
    : '';

  // Clean display strings
  const displayStudio = clampText(studioName, 36);
  const displayHeading = clampText(heading || 'PRICE LIST', 26).toUpperCase();
  const displayFooter = clampText(footerText, 56).toUpperCase();

  // Filter sections to those with either a title or at least one populated item
  const visibleSections = sections
    .map((sec) => ({
      id: sec.id,
      title: clampText(sec.title, 34).toUpperCase(),
      items: sec.items
        .filter((it) => it.name.trim().length > 0 || it.price.trim().length > 0)
        .map((it) => ({
          id: it.id,
          name: clampText(it.name || 'SERVICE', 38).toUpperCase(),
          price: clampText(it.price, 14),
          note: clampText(it.note, 54),
        })),
    }))
    .filter((sec) => sec.title.length > 0 || sec.items.length > 0);

  const totalItems = visibleSections.reduce((acc, s) => acc + s.items.length, 0);
  const totalNotes = visibleSections.reduce(
    (acc, s) => acc + s.items.filter((i) => i.note.length > 0).length,
    0
  );
  const isDense = totalItems >= 9 || visibleSections.length >= 3 || totalItems + totalNotes * 0.45 > 11;

  // Vertical layout regions
  const contentTopY = isRibbonTheme ? innerY + 128 : innerY + 74;
  const footerLineY = innerY + innerH - (isRibbonTheme ? 64 : 52);
  const watermarkY = innerY + innerH - 5;

  // Header typography sizing
  const studioLength = displayStudio.length;
  const baseStudioSize = isDense ? 29 : 34;
  const studioFontSize =
    studioLength > 26
      ? Math.max(20, baseStudioSize - 9)
      : studioLength > 18
        ? Math.max(24, baseStudioSize - 5)
        : baseStudioSize;

  const headingFontSize = isDense ? 25 : 30;
  const studioBaselineY = displayStudio ? contentTopY + studioFontSize * 0.78 : contentTopY;
  const headingBaselineY = displayStudio
    ? studioBaselineY + headingFontSize + (isDense ? 12 : 16)
    : contentTopY + headingFontSize;

  // Optional subtle gold flourish divider for Classic Gold Serif
  const dividerY = headingBaselineY + (isDense ? 16 : 20);
  const menuTopBoundY = isRibbonTheme
    ? headingBaselineY + (isDense ? 24 : 36)
    : dividerY + (isDense ? 20 : 28);
  const menuBottomBoundY = displayFooter ? footerLineY - 30 : innerY + innerH - 52;
  const availableMenuH = Math.max(120, menuBottomBoundY - menuTopBoundY);

  // Ideal uncompressed metrics (echoing the airy spaciousness of the reference poster)
  const idealSectionTitleH = 22;
  const idealAfterSectionTitleGap = 20;
  const idealBetweenSectionsGap = 26;
  const idealItemRowH = 38;
  const idealItemNoteExtraH = 12;

  let naturalMenuH = 0;
  visibleSections.forEach((sec, secIdx) => {
    if (secIdx > 0) {
      naturalMenuH += idealBetweenSectionsGap;
    }
    if (sec.title) {
      naturalMenuH += idealSectionTitleH + (sec.items.length > 0 ? idealAfterSectionTitleGap : 0);
    }
    sec.items.forEach((it, itemIdx) => {
      const isLastInSection = itemIdx === sec.items.length - 1;
      const rowH = idealItemRowH + (it.note ? idealItemNoteExtraH : 0);
      naturalMenuH += isLastInSection ? rowH * 0.72 : rowH;
    });
  });

  const scale =
    naturalMenuH > 0 && naturalMenuH > availableMenuH
      ? Math.max(0.56, availableMenuH / naturalMenuH)
      : 1;

  const sectionFontSize = Number((13.5 * Math.min(1, Math.max(0.84, scale + 0.1))).toFixed(1));
  const itemFontSize = Number((12.5 * Math.min(1, Math.max(0.82, scale + 0.12))).toFixed(1));
  const noteFontSize = Number((9.2 * Math.min(1, Math.max(0.86, scale + 0.08))).toFixed(1));

  const sectionTitleH = idealSectionTitleH * scale;
  const afterSectionTitleGap = idealAfterSectionTitleGap * scale;
  const betweenSectionsGap = idealBetweenSectionsGap * scale;
  const itemRowH = idealItemRowH * scale;
  const itemNoteExtraH = idealItemNoteExtraH * scale;
  const noteOffset = itemFontSize * 0.98 + 2.5;

  const renderedMenuH = naturalMenuH * scale;
  const verticalSlack = Math.max(0, availableMenuH - renderedMenuH);
  // Gentle optical centering (slightly higher than exact geometric middle, matching editorial flyers)
  let cursorY = menuTopBoundY + Math.min(34, verticalSlack * 0.28);

  const positionedSections: PositionedSection[] = visibleSections.map((sec, secIdx) => {
    if (secIdx > 0) {
      cursorY += betweenSectionsGap;
    }

    const titleY = cursorY + sectionFontSize;
    if (sec.title) {
      cursorY += sectionTitleH + (sec.items.length > 0 ? afterSectionTitleGap : 0);
    }

    const items = sec.items.map((it, itemIdx) => {
      const y = cursorY + itemFontSize;
      const noteY = y + noteOffset;
      const isLastInSection = itemIdx === sec.items.length - 1;
      const step = itemRowH + (it.note ? itemNoteExtraH : 0);
      cursorY += isLastInSection ? step * 0.72 : step;
      return {
        ...it,
        y,
        noteY,
      };
    });

    return {
      id: sec.id,
      title: sec.title,
      titleY,
      items,
    };
  });

  // Horizontal content column width comfortably inside the scalloped/double frame
  const colHalfW = Math.min(182, innerW * 0.345);
  const colLeftX = centerX - colHalfW;
  const colRightX = centerX + colHalfW;

  const aspectClass =
    paper.id === 'a4' ? 'aspect-[595.28/841.89]' : 'aspect-[612/792]';

  return (
    <div
      className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
    >
      <svg
        ref={(el) => onRegisterSvg(0, el)}
        xmlns="http://www.w3.org/2000/svg"
        width={widthPt}
        height={heightPt}
        viewBox={`0 0 ${widthPt} ${heightPt}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto block"
        role="img"
        aria-label={`${displayStudio || 'Custom'} ${displayHeading} Printable Flyer`}
      >
        {/* Full-bleed flat sheet background */}
        <rect x={0} y={0} width={widthPt} height={heightPt} fill={palette.pageFill} />

        {/* Theme Frame & Decorative Vector Artwork */}
        {isRibbonTheme ? (
          <g>
            <path
              d={scallopPath}
              fill="none"
              stroke={palette.frameStroke}
              strokeWidth={palette.frameStrokeWidth}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <VectorRibbonBow
              cx={centerX}
              cy={frameTopY}
              stroke={palette.frameStroke}
              pageFill={palette.pageFill}
              isOutline={palette.frameStyle === 'ribbon-outline'}
            />
          </g>
        ) : (
          <GoldClassicFrame
            x={innerX}
            y={innerY}
            width={innerW}
            height={innerH}
            stroke={palette.frameStroke}
          />
        )}

        {/* Header: Studio Name + Main Flyer Heading */}
        <g>
          {displayStudio ? (
            <text
              x={centerX}
              y={studioBaselineY}
              fill={palette.studioFill}
              fontFamily={palette.studioFont}
              fontSize={studioFontSize}
              fontStyle="italic"
              fontWeight={400}
              letterSpacing={0.6}
              textAnchor="middle"
              dominantBaseline="alphabetic"
            >
              {displayStudio}
            </text>
          ) : null}

          <text
            x={centerX}
            y={headingBaselineY}
            fill={palette.headingFill}
            fontFamily={palette.headingFont}
            fontSize={headingFontSize}
            fontWeight={400}
            letterSpacing={4.2}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            {displayHeading}
          </text>

          {/* Subtle champagne-gold hairline flourish for Classic Gold Serif theme only */}
          {palette.frameStyle === 'gold-double' ? (
            <g>
              <line
                x1={centerX - 72}
                y1={dividerY}
                x2={centerX - 10}
                y2={dividerY}
                stroke={palette.accentStroke}
                strokeWidth={0.8}
              />
              <polygon
                points={`${fmt(centerX)},${fmt(dividerY - 3)} ${fmt(centerX + 3.5)},${fmt(dividerY)} ${fmt(centerX)},${fmt(dividerY + 3)} ${fmt(centerX - 3.5)},${fmt(dividerY)}`}
                fill={palette.accentStroke}
              />
              <line
                x1={centerX + 10}
                y1={dividerY}
                x2={centerX + 72}
                y2={dividerY}
                stroke={palette.accentStroke}
                strokeWidth={0.8}
              />
            </g>
          ) : null}
        </g>

        {/* Service Sections & Price Rows */}
        {positionedSections.length > 0 ? (
          <g>
            {positionedSections.map((section) => (
              <g key={section.id}>
                {section.title ? (
                  <text
                    x={centerX}
                    y={section.titleY}
                    fill={palette.sectionFill}
                    fontFamily={palette.bodyFont}
                    fontSize={sectionFontSize}
                    fontWeight={400}
                    letterSpacing={2.2}
                    textAnchor="middle"
                    dominantBaseline="alphabetic"
                  >
                    {section.title}
                  </text>
                ) : null}

                {section.items.map((item) => (
                  <g key={item.id}>
                    <text
                      x={colLeftX}
                      y={item.y}
                      fill={palette.itemFill}
                      fontFamily={palette.bodyFont}
                      fontSize={itemFontSize}
                      fontWeight={400}
                      letterSpacing={0.9}
                      textAnchor="start"
                      dominantBaseline="alphabetic"
                    >
                      {item.name}
                    </text>

                    {item.price ? (
                      <text
                        x={colRightX}
                        y={item.y}
                        fill={palette.priceFill}
                        fontFamily={palette.bodyFont}
                        fontSize={itemFontSize}
                        fontWeight={400}
                        letterSpacing={0.4}
                        textAnchor="end"
                        dominantBaseline="alphabetic"
                      >
                        {item.price}
                      </text>
                    ) : null}

                    {item.note ? (
                      <text
                        x={colLeftX}
                        y={item.noteY}
                        fill={palette.noteFill}
                        fontFamily={palette.bodyFont}
                        fontSize={noteFontSize}
                        fontWeight={400}
                        letterSpacing={0.25}
                        textAnchor="start"
                        dominantBaseline="alphabetic"
                      >
                        {item.note}
                      </text>
                    ) : null}
                  </g>
                ))}
              </g>
            ))}
          </g>
        ) : (
          <text
            x={centerX}
            y={frameCy}
            fill={palette.noteFill}
            fontFamily={palette.bodyFont}
            fontSize={12}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            Add services in the left panel to populate your price list
          </text>
        )}

        {/* Studio Website / Contact Footer (inside lower frame) */}
        {displayFooter ? (
          <text
            x={centerX}
            y={footerLineY}
            fill={palette.footerFill}
            fontFamily={palette.bodyFont}
            fontSize={9}
            fontWeight={400}
            letterSpacing={2.1}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            {displayFooter}
          </text>
        ) : null}

        {/* Conditional Free-Tier Footer Watermark (ONLY Free tier + Free theme; NEVER on Pro themes) */}
        {showFreeWatermark ? (
          <text
            x={centerX}
            y={watermarkY}
            fill="#8E8E8E"
            fontFamily={palette.bodyFont}
            fontSize={7.5}
            fontWeight={400}
            letterSpacing={0.5}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            PrintReadyTool.com
          </text>
        ) : null}
      </svg>
    </div>
  );
}
