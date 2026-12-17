// Celular com a tela real do app, câmera (zoom), destaques, dedo e toques.
import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile } from 'remotion';
import { C, oswald } from './theme';
import { FPS, Rect, SCREEN_H, SCREEN_W, SHOTS, TBeat, TIMELINE } from './timeline';

export const K = 1.04; // px da tela do app (CSS) → px do vídeo
const STATUS = 46, HOME = 22, BEZEL = 13;
const PH_W = SCREEN_W * K + BEZEL * 2;
const PH_H = (STATUS + SCREEN_H + HOME) * K + BEZEL * 2;
export const PHONE_CENTER = { x: 1352, y: 540 };
// canto da tela do app em coordenadas locais do celular (origem no centro do celular)
const APP_X = -SCREEN_W * K / 2;
const APP_Y = -((STATUS + SCREEN_H + HOME) * K) / 2 + STATUS * K;

const ease = Easing.bezier(0.22, 1, 0.36, 1);
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const center = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

type Cam = { z: number; fx: number; fy: number };
function camOf(b: TBeat | undefined): Cam {
  if (!b || !b.focusRect || !b.zoom) return { z: 1, fx: 0, fy: 0 };
  const c = center(b.focusRect);
  return { z: b.zoom, fx: APP_X + c.x * K, fy: APP_Y + c.y * K };
}
const ENTER: Record<string, number> = { fade: 9, scroll: 20, cut: 1 };

const Shot: React.FC<{ id: string; style?: React.CSSProperties }> = ({ id, style }) => (
  <Img src={staticFile('shots/' + SHOTS[id].file)} style={{ position: 'absolute', left: 0, top: 0, width: SCREEN_W, height: SCREEN_H, ...style }} />
);

// Troca de tela: rolagem real (desloca pelo scroll medido) ou fusão curta
const Screen: React.FC<{ b: TBeat; prev?: TBeat; f: number }> = ({ b, prev, f }) => {
  const cur = SHOTS[b.shot];
  if (!prev || prev.shot === b.shot) return <Shot id={b.shot} />;
  const kind = b.enter ?? 'fade', n = ENTER[kind];
  const p = interpolate(f, [0, n], [0, 1], { ...clamp, easing: Easing.bezier(0.45, 0, 0.2, 1) });
  if (p >= 1) return <Shot id={b.shot} />;
  const old = SHOTS[prev.shot];
  if (kind === 'scroll') {
    const d = cur.scrollY - old.scrollY, off = old.scrollY + d * p;
    const top = cur.scrollY - off; // onde a nova captura começa na tela
    return (
      <>
        <Shot id={prev.shot} style={{ translate: `0px ${old.scrollY - off}px`, clipPath: `inset(${old.top}px 0 ${old.bottom}px 0)` }} />
        <Shot id={b.shot} style={{ translate: `0px ${top}px`, clipPath: `inset(${cur.top}px 0 ${cur.bottom}px 0)` }} />
        {/* partes fixas (barra de abas) ficam paradas */}
        {cur.bottom > 0 && <Shot id={b.shot} style={{ clipPath: `inset(${SCREEN_H - cur.bottom}px 0 0 0)` }} />}
        {old.top > 0 && <Shot id={prev.shot} style={{ clipPath: `inset(0 0 ${SCREEN_H - old.top}px 0)`, opacity: 1 - p }} />}
      </>
    );
  }
  return (
    <>
      <Shot id={prev.shot} />
      <Shot id={b.shot} style={{ opacity: p }} />
    </>
  );
};

// Destaque: escurece o resto da tela e contorna com a fita amarela
const Highlights: React.FC<{ rects: Rect[]; o: number; z: number }> = ({ rects, o, z }) => {
  if (!rects.length || o <= 0) return null;
  const pad = 5, rr = 12;
  return (
    <svg width={SCREEN_W} height={SCREEN_H} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
      <defs>
        <mask id="spot">
          <rect x={-50} y={-50} width={SCREEN_W + 100} height={SCREEN_H + 100} fill="white" />
          {rects.map((r, i) => <rect key={i} x={r.x - pad} y={r.y - pad} width={r.w + pad * 2} height={r.h + pad * 2} rx={rr} fill="black" />)}
        </mask>
      </defs>
      <rect x={0} y={0} width={SCREEN_W} height={SCREEN_H} fill="#000" opacity={0.55 * o} mask="url(#spot)" />
      {rects.map((r, i) => (
        <rect key={i} x={r.x - pad} y={r.y - pad} width={r.w + pad * 2} height={r.h + pad * 2} rx={rr} fill="none" stroke={C.acc} strokeWidth={3 / z / K * 1.6} opacity={o} />
      ))}
    </svg>
  );
};

// Dedo: ponto de toque que desliza até o alvo, aperta e solta uma onda amarela
const Finger: React.FC<{ b: TBeat; prev?: TBeat; f: number; z: number }> = ({ b, prev, f, z }) => {
  if (b.tapAt === null || !b.tapRect) return null;
  const to = center(b.tapRect);
  const from = prev && prev.tapRect && prev.shot !== 'x' ? center(prev.tapRect) : { x: SCREEN_W * 0.72, y: SCREEN_H + 60 };
  const t0 = b.tapAt - 28;
  const mv = interpolate(f, [t0, b.tapAt - 3], [0, 1], { ...clamp, easing: Easing.bezier(0.45, 0, 0.15, 1) });
  const x = from.x + (to.x - from.x) * mv, y = from.y + (to.y - from.y) * mv;
  const vis = interpolate(f, [t0 - 8, t0, b.tapAt + 10, b.tapAt + 16], [0, 1, 1, 0], clamp);
  const press = interpolate(f, [b.tapAt - 4, b.tapAt, b.tapAt + 5], [1, 0.78, 1], clamp);
  const rip = interpolate(f, [b.tapAt, b.tapAt + 16], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const s = 1 / z; // o dedo mantém o mesmo tamanho visível com zoom
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: 0, height: 0 }}>
      {f >= b.tapAt && (
        <div style={{ position: 'absolute', left: -30 * s * (0.4 + rip), top: -30 * s * (0.4 + rip), width: 60 * s * (0.4 + rip), height: 60 * s * (0.4 + rip), borderRadius: '50%', border: `${3 * s}px solid ${C.acc}`, opacity: 1 - rip }} />
      )}
      <div style={{ position: 'absolute', left: -17 * s, top: -17 * s, width: 34 * s, height: 34 * s, borderRadius: '50%', background: 'rgba(255,255,255,.92)', border: `${2.5 * s}px solid rgba(20,20,21,.55)`, boxShadow: `0 ${6 * s}px ${18 * s}px rgba(0,0,0,.55)`, opacity: vis, scale: String(press) }} />
    </div>
  );
};

const StatusBar: React.FC = () => (
  <div style={{ height: STATUS, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 30px 0 34px', color: C.ink, fontFamily: '-apple-system, Helvetica, sans-serif', fontWeight: 600, fontSize: 15 }}>
    <span>9:12</span>
    <div style={{ position: 'absolute', left: SCREEN_W / 2 - 58, top: 11, width: 116, height: 30, borderRadius: 20, background: '#000' }} />
    <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
      <svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" fill={C.ink} /><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill={C.ink} /><rect x="10" y="3" width="3" height="9" rx="1" fill={C.ink} /><rect x="15" y="0" width="3" height="12" rx="1" fill={C.ink} /></svg>
      <svg width="26" height="13" viewBox="0 0 26 13"><rect x="0.5" y="0.5" width="22" height="12" rx="3.5" fill="none" stroke={C.ink} opacity=".5" /><rect x="2.5" y="2.5" width="15" height="8" rx="2" fill={C.ink} /><rect x="23.5" y="4" width="2" height="5" rx="1" fill={C.ink} opacity=".5" /></svg>
    </span>
  </div>
);

export const PhoneStage: React.FC<{ frame: number; show: number }> = ({ frame, show }) => {
  const { beats } = TIMELINE;
  let i = beats.findIndex((b) => frame >= b.from && frame < b.from + b.dur); if (i < 0) i = beats.length - 1;
  const b = beats[i], prev = beats[i - 1], f = frame - b.from;
  // câmera: sai da câmera do beat anterior e chega na deste
  const c0 = camOf(prev?.id === 'intro' ? undefined : prev), c1 = camOf(b);
  const cp = interpolate(f, [0, 24], [0, 1], { ...clamp, easing: ease });
  const z = c0.z + (c1.z - c0.z) * cp;
  const w = (zz: number) => Math.min(1, Math.max(0, (zz - 1) / 0.3));
  const fx = c0.fx * w(c0.z) + (c1.fx * w(c1.z) - c0.fx * w(c0.z)) * cp;
  const fy = c0.fy * w(c0.z) + (c1.fy * w(c1.z) - c0.fy * w(c0.z)) * cp;
  // destaques: entram com a fala, saem logo depois do toque
  const end = b.tapAt !== null ? b.tapAt + 6 : b.dur;
  const hlO = interpolate(f, [b.speechFrom + 4, b.speechFrom + 14, end - 8, end], [0, 1, 1, 0], clamp);
  const slide = interpolate(show, [0, 1], [900, 0]);
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: PHONE_CENTER.x, top: PHONE_CENTER.y, translate: `${slide}px 0px` }}>
        <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${-fx * z}px, ${-fy * z}px) scale(${z})` }}>
          {/* corpo do celular */}
          <div style={{ position: 'absolute', left: -PH_W / 2, top: -PH_H / 2, width: PH_W, height: PH_H, borderRadius: 66, background: 'linear-gradient(145deg,#3a3a3d,#151516 45%,#2a2a2c)', boxShadow: '0 60px 120px -30px rgba(0,0,0,.9), 0 0 0 1.5px rgba(255,255,255,.08) inset, 0 0 0 1px #000' }} />
          <div style={{ position: 'absolute', left: -PH_W / 2 + BEZEL, top: -PH_H / 2 + BEZEL, width: PH_W - BEZEL * 2, height: PH_H - BEZEL * 2, borderRadius: 54, background: C.bg, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', left: 0, top: 0, width: SCREEN_W, height: STATUS + SCREEN_H + HOME, transformOrigin: '0 0', scale: String(K) }}>
              <StatusBar />
              <div style={{ position: 'absolute', left: 0, top: STATUS, width: SCREEN_W, height: SCREEN_H, overflow: 'hidden' }}>
                <Screen b={b} prev={prev} f={f} />
                <Highlights rects={b.hlRects} o={hlO} z={z} />
                <Finger b={b} prev={prev} f={f} z={z} />
              </div>
              <div style={{ position: 'absolute', left: SCREEN_W / 2 - 67, top: STATUS + SCREEN_H + 9, width: 134, height: 5, borderRadius: 3, background: 'rgba(237,237,237,.55)' }} />
            </div>
          </div>
        </div>
      </div>
      {/* etiqueta discreta: conta demonstrativa */}
      <div style={{ position: 'absolute', right: 40, bottom: 34, fontFamily: oswald, fontSize: 20, letterSpacing: 3, color: C.mut, opacity: show }}>CONTA DEMONSTRATIVA</div>
    </AbsoluteFill>
  );
};
export { FPS };
