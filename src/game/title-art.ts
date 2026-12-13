// Handcrafted ornate title crest, filigree cartouche, and pastoral farmstead diorama
// for the GLADE opening screen. Pure data + semantic cell classification using strictly
// the 16-color Base16 Isotope Dark palette codes (00..0F).

import { FARM_SYMBOLS } from './farm-symbols';

export type TitleArtKind =
  | 'barn_roof'
  | 'barn_wall'
  | 'cottage_roof'
  | 'cottage_wall'
  | 'window'
  | 'door'
  | 'tree_pine'
  | 'tree_fir'
  | 'tree_leaf'
  | 'water'
  | 'mist'
  | 'wheat'
  | 'flower_rose'
  | 'flower_gold'
  | 'fence';

export type TitleCrestKind = 'frame' | 'clasp' | 'crown' | 'filigree' | 'sub';

export interface TitleArtCell {
  ch: string;
  /** Strict Base16 Isotope Dark palette code (00..0F). */
  col: string;
  kind: TitleArtKind;
  bold?: boolean;
}

export interface TitleCrestPlacement {
  x: number;
  y: number;
  ch: string;
  /** Strict Base16 Isotope Dark palette code (00..0F). */
  col: string;
  kind: TitleCrestKind;
  bold: boolean;
}

/** Core ornate double-pillar cartouche width (fits 50-col mobile with margin). */
export const TITLE_CREST_WIDTH = 47;

/** Classify a crest/cartouche glyph into its strict Base16 Isotope Dark code and semantic kind. */
function classifyCrestGlyph(ch: string, isSubtitleRow: boolean): { col: string; kind: TitleCrestKind; bold: boolean } {
  if (ch === '♕') return { col: '09', kind: 'crown', bold: true };
  if (ch === '◈' || ch === '╪') return { col: '0C', kind: 'clasp', bold: true };
  if (ch === '═' || ch === '║' || ch === '╭' || ch === '╮' || ch === '╰' || ch === '╯' || ch === '─') {
    return { col: '0F', kind: 'frame', bold: false };
  }
  if (ch === '❦' || ch === '❧' || ch === '✿') return { col: '0A', kind: isSubtitleRow ? 'sub' : 'filigree', bold: true };
  if (ch === '❖') return { col: '0E', kind: 'filigree', bold: true };
  if (ch === '☘') return { col: '0B', kind: 'filigree', bold: true };
  if (ch === '✦') return { col: '09', kind: 'filigree', bold: true };
  if (ch === '✧') return { col: '07', kind: 'filigree', bold: true };
  return { col: '06', kind: 'sub', bold: false };
}

/**
 * Build the ornate heraldic crest, double-line cartouche pillars, optional desktop filigree
 * scroll wings (W >= 65), botanical clover frieze, and stepped hanging subtitle banner (rows 0..7).
 */
export function buildTitleCrest(W: number, logoWidth = 43): TitleCrestPlacement[] {
  const out: TitleCrestPlacement[] = [];
  const pushLine = (x0: number, y: number, text: string, isSub = false) => {
    const chars = Array.from(text);
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const x = x0 + i;
      if (ch === ' ' || x < 0 || x >= W) continue;
      const style = classifyCrestGlyph(ch, isSub);
      out.push({ x, y, ch, col: style.col, kind: style.kind, bold: style.bold });
    }
  };

  const logoX = Math.max(0, Math.floor((W - logoWidth) / 2));

  if (W >= TITLE_CREST_WIDTH) {
    const fx = Math.max(0, Math.floor((W - TITLE_CREST_WIDTH) / 2));
    // Row 0: Royal crown & botanical filigree arch (47 cols)
    pushLine(fx, 0, '◈═══════════╪ ❦ ✦ ❖ ✧  ♕  ✧ ❖ ✦ ❧ ╪═══════════◈');
    // Rows 1..5: Double-line cartouche pillars with jewelled mid-clasp
    for (let dy = 0; dy < 5; dy++) {
      const y = 1 + dy;
      const pillar = dy === 2 ? '╪' : '║';
      pushLine(fx, y, pillar);
      pushLine(fx + TITLE_CREST_WIDTH - 1, y, pillar);
    }
    // Flanking filigree scroll wings on desktop/tablet viewports
    if (W >= TITLE_CREST_WIDTH + 18) {
      const lx = fx - 8;
      const rx = fx + TITLE_CREST_WIDTH;
      pushLine(lx, 2, '  ╭──✧  ');
      pushLine(lx, 3, '──❧❖─◈══');
      pushLine(lx, 4, '  ╰──✧  ');
      pushLine(rx, 2, '  ✧──╮  ');
      pushLine(rx, 3, '══◈─❖❦──');
      pushLine(rx, 4, '  ✧──╯  ');
    }
    // Row 6: Lower botanical clover & diamond frieze (47 cols)
    pushLine(fx, 6, '◈════════╪ ✧ ── ☘ ── ❖ ◈ ❖ ── ☘ ── ✧ ╪════════◈');
    // Row 7: Stepped hanging subtitle banner (43 cols, aligned to LOGO)
    pushLine(logoX, 7, '✦════╪ ✿  a farming tale in ASCII  ✿ ╪════✦', true);
  } else {
    const crown = '✦ ❖ ✧ ♕ ✧ ❖ ✦';
    pushLine(Math.max(0, Math.floor((W - crown.length) / 2)), 0, crown);
    const sub = W >= 29 ? '✿ a farming tale in ASCII ✿' : '~ a farming tale ~';
    pushLine(Math.max(0, Math.floor((W - sub.length) / 2)), 7, sub, true);
  }

  return out;
}

/**
 * 3-row x 42-col pastoral valley panorama (barn, moonlit hot spring, cottage,
 * evergreen grove, wheat & blossoms, and pasture fences).
 * Drawn on rows y = 9..11, leaving row 12 as clean breathing space above Menu (y = 13).
 */
export const TITLE_DIORAMA_WIDTH = 42;

const ROWS: readonly string[] = [
  '   P  /RRR\\  F     m  m         /CCCC\\  P ',
  ' FBP  W*W*W BF    ~~~~~~  rBF   W*WW*W BFP',
  '====  WWdWW rww  ~~~~~~~~ wwg   WWdWWW ====',
];

const GLYPH_MAP: Record<string, TitleArtCell> = {
  '/': { ch: '◢', col: '08', kind: 'barn_roof', bold: true },
  '\\': { ch: '◣', col: '08', kind: 'barn_roof', bold: true },
  R: { ch: '█', col: '08', kind: 'barn_roof', bold: true },
  C: { ch: '█', col: '0D', kind: 'cottage_roof', bold: true },
  W: { ch: '█', col: '09', kind: 'barn_wall', bold: false },
  '*': { ch: '▪', col: '07', kind: 'window', bold: true },
  d: { ch: '▄', col: '01', kind: 'door', bold: false },
  P: { ch: FARM_SYMBOLS.pine, col: '0B', kind: 'tree_pine', bold: true },
  F: { ch: FARM_SYMBOLS.fir, col: '0B', kind: 'tree_fir', bold: true },
  B: { ch: FARM_SYMBOLS.broadleaf, col: '0B', kind: 'tree_leaf', bold: true },
  '~': { ch: '≈', col: '0D', kind: 'water', bold: false },
  m: { ch: '·', col: '0C', kind: 'mist', bold: false },
  w: { ch: FARM_SYMBOLS.corn, col: '09', kind: 'wheat', bold: true },
  r: { ch: '✿', col: '0A', kind: 'flower_rose', bold: true },
  g: { ch: '❀', col: '09', kind: 'flower_gold', bold: true },
  '=': { ch: '═', col: '03', kind: 'fence', bold: false },
};

/** Resolve the 3x42 title diorama into typed cells using strict Isotope palette codes. */
export function buildTitleDiorama(): (TitleArtCell | null)[][] {
  return ROWS.map((raw, r) => {
    const padded = raw.padEnd(TITLE_DIORAMA_WIDTH, ' ').slice(0, TITLE_DIORAMA_WIDTH);
    return Array.from(padded, (sym, c) => {
      if (sym === ' ') return null;
      if (sym === '=' && (c === 0 || c === 3 || c === 38 || c === 41)) {
        return { ch: '╪', col: '09', kind: 'fence', bold: false };
      }
      if ((sym === '/' || sym === '\\') && c >= 25) {
        return { ch: sym === '/' ? '◢' : '◣', col: '0D', kind: 'cottage_roof', bold: true };
      }
      if (sym === 'W' && c >= 25) {
        return { ch: '█', col: '05', kind: 'cottage_wall', bold: false };
      }
      if (r === 1 && sym === '~' && (c === 20 || c === 21)) {
        return { ch: '~', col: '0C', kind: 'water', bold: true };
      }
      if (r === 2 && sym === '~' && (c === 19 || c === 20)) {
        return { ch: '~', col: '0C', kind: 'water', bold: true };
      }
      return GLYPH_MAP[sym] ?? null;
    });
  });
}

/** Coordinates (relative to diorama x0) for animated chimney smoke and hot-spring steam. */
export const TITLE_CHIMNEY_DX = 35;
export const TITLE_SPRING_DX = [19, 21] as const;
