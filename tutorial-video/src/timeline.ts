// Linha do tempo: transforma o storyboard em quadros, usando a duração real de cada fala
// (src/voice.json, gerado junto com a narração) ou uma estimativa pelo tamanho do texto.
import manifest from '../public/shots/manifest.json';
import voice from './voice.json';
import { BEATS, Beat, TAP_ALIASES } from './storyboard';

export const FPS = 30;
export const SCREEN_W = 390;
export const SCREEN_H = 844;

export type Rect = { x: number; y: number; w: number; h: number };
type Shot = { id: string; file: string; bottom: number; top: number; sheet: boolean; scrollY: number; marks: Record<string, Rect>; taps?: (Rect & { sel: string })[] };
export const SHOTS: Record<string, Shot> = Object.fromEntries((manifest as unknown as { shots: Shot[] }).shots.map((s) => [s.id, s]));

const VOICE = voice as Record<string, number>;
const CHARS_PER_SEC = 14.5; // ritmo calmo de narração em português
export const speechSeconds = (b: Beat) => VOICE[b.id] ?? b.say.length / CHARS_PER_SEC;
export const hasVoice = (b: Beat) => VOICE[b.id] !== undefined;

// "marca", "tela:marca" ou apelido de toque
export function resolveRect(shotId: string, name: string | undefined, tapName?: string): Rect | null {
  if (!name) return null;
  const alias = TAP_ALIASES[name];
  if (alias) {
    const [sid, sel] = [alias.slice(0, alias.indexOf(':')), alias.slice(alias.indexOf(':') + 1)];
    const t = SHOTS[sid]?.taps?.find((x) => x.sel === sel);
    if (t) return t;
  }
  if (name.includes(':')) { const [sid, m] = name.split(':'); return SHOTS[sid]?.marks[m] ?? null; }
  const s = SHOTS[shotId];
  if (!s) return null;
  if (s.marks[name]) return s.marks[name];
  if (name === tapName && s.taps && s.taps.length) return s.taps[0];
  return null;
}

export type TBeat = Beat & {
  index: number; from: number; dur: number; speechFrom: number; speechDur: number; tapAt: number | null;
  tapRect: Rect | null; focusRect: Rect | null; hlRects: Rect[]; chapterStart: boolean;
};

const LEAD = 0.35, CHAPTER_GAP = 0.7, AFTER_SPEECH = 0.7, TAP_TIME = 1.35;

function build(): { beats: TBeat[]; total: number } {
  let t = 0; const out: TBeat[] = [];
  BEATS.forEach((b, i) => {
    const chapterStart = i > 0 && BEATS[i - 1].chapter !== b.chapter;
    const extraIn = b.id === 'intro' ? 1.4 : chapterStart ? CHAPTER_GAP : 0;
    const extraOut = b.id === 'intro' ? 0.6 : b.id === 'fim' ? 3.2 : 0;
    const sp = speechSeconds(b);
    const speechFrom = Math.round((LEAD + extraIn) * FPS);
    const speechDur = Math.ceil(sp * FPS);
    const durS = LEAD + extraIn + sp + AFTER_SPEECH + (b.tap ? TAP_TIME : 0.4) + extraOut;
    const dur = Math.ceil(durS * FPS);
    const tapAt = b.tap ? dur - Math.round(0.45 * FPS) : null;
    out.push({
      ...b, index: i, from: Math.round(t * FPS), dur, speechFrom, speechDur, tapAt,
      tapRect: b.tap ? resolveRect(b.shot, b.tap, b.tap) : null,
      focusRect: resolveRect(b.shot, b.focus),
      hlRects: (b.hl || []).map((h) => resolveRect(b.shot, h, b.tap)).filter((r): r is Rect => !!r),
      chapterStart,
    });
    t += dur / FPS;
  });
  // corrige arredondamento: "from" acumulado em quadros
  let f = 0; out.forEach((b) => { b.from = f; f += b.dur; });
  return { beats: out, total: f };
}

export const TIMELINE = build();

// Legendas: frases curtas distribuídas pela duração da fala, proporcional ao número de letras.
export function captionChunks(say: string): string[] {
  const parts = say.match(/[^.!?]+[.!?]?/g)?.map((s) => s.trim()).filter(Boolean) ?? [say];
  const out: string[] = [];
  parts.forEach((p) => {
    if (p.length <= 82) { out.push(p); return; }
    const bits = p.split(/(?<=,)\s+|(?<=:)\s+/); let cur = '';
    bits.forEach((x) => { if ((cur + ' ' + x).trim().length > 82 && cur) { out.push(cur.trim()); cur = x; } else cur = (cur + ' ' + x).trim(); });
    if (cur) out.push(cur.trim());
  });
  return out;
}
