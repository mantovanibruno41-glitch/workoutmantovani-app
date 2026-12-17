// Vídeo tutorial do aluno · 1920×1080 · 30 fps
import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Audio } from '@remotion/media';
import { CHAPTERS } from './storyboard';
import { C, barlow, oswald } from './theme';
import { PhoneStage } from './Phone';
import { captionChunks, hasVoice, TIMELINE } from './timeline';

const ease = Easing.bezier(0.22, 1, 0.36, 1);
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const LEFT = 120, COL_W = 700;

const Background: React.FC = () => (
  <AbsoluteFill style={{ background: `radial-gradient(1200px 900px at 72% 50%, #1d1d1f 0%, ${C.deep} 62%)` }}>
    {/* fita: linha amarela fina, assinatura do app */}
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 4, background: C.acc, opacity: 0.9 }} />
  </AbsoluteFill>
);

// Capítulo atual, barra de progresso, passo e legenda
const Panel: React.FC<{ frame: number; show: number }> = ({ frame, show }) => {
  const { beats } = TIMELINE;
  const i = Math.max(0, beats.findIndex((b) => frame >= b.from && frame < b.from + b.dur));
  const b = beats[i], f = frame - b.from;
  const chFirst = beats.find((x) => x.chapter === b.chapter)!;
  const chLast = [...beats].reverse().find((x) => x.chapter === b.chapter)!;
  const chF = frame - chFirst.from, chProg = (frame - chFirst.from) / (chLast.from + chLast.dur - chFirst.from);
  const chIn = interpolate(chF, [0, 18], [0, 1], { ...clamp, easing: ease });
  const stIn = interpolate(f, [2, 16], [0, 1], { ...clamp, easing: ease });
  // legenda sincronizada: trechos curtos repartidos pela duração da fala
  const chunks = captionChunks(b.say); const tot = chunks.reduce((a, c) => a + c.length, 0);
  let acc = 0, cap = '', capStart = 0;
  const sf = f - b.speechFrom;
  for (const c of chunks) { const s = (acc / tot) * b.speechDur; if (sf >= s) { cap = c; capStart = s; } acc += c.length; }
  const capO = sf < 0 || sf > b.speechDur + 12 ? 0 : interpolate(sf - capStart, [0, 5], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ opacity: show }}>
      <Img src={staticFile('brand/logo.png')} style={{ position: 'absolute', left: LEFT, top: 74, height: 74 }} />
      {/* progresso por capítulos */}
      <div style={{ position: 'absolute', left: LEFT, top: 214, width: COL_W, display: 'flex', gap: 8 }}>
        {CHAPTERS.map((_, k) => (
          <div key={k} style={{ flex: 1, height: 5, borderRadius: 3, background: 'rgba(237,237,237,.12)', overflow: 'hidden' }}>
            <div style={{ width: `${k < b.chapter ? 100 : k === b.chapter ? Math.min(100, chProg * 100) : 0}%`, height: '100%', background: C.acc }} />
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: LEFT, top: 246, opacity: chIn, translate: `0px ${(1 - chIn) * 24}px` }}>
        <div style={{ fontFamily: oswald, fontWeight: 500, fontSize: 30, letterSpacing: 6, color: C.acc }}>CAPÍTULO {String(b.chapter + 1).padStart(2, '0')} / {String(CHAPTERS.length).padStart(2, '0')}</div>
        <div style={{ fontFamily: oswald, fontWeight: 600, fontSize: 104, lineHeight: 1.02, color: C.ink, textTransform: 'uppercase', marginTop: 10, width: COL_W }}>{CHAPTERS[b.chapter]}</div>
      </div>
      {/* passo: o que fazer agora */}
      {b.step && (
        <div style={{ position: 'absolute', left: LEFT, top: 560, width: COL_W, opacity: stIn, translate: `${(1 - stIn) * -18}px 0px`, display: 'flex', alignItems: 'stretch', gap: 26 }}>
          <div style={{ width: 6, borderRadius: 3, background: C.acc }} />
          <div style={{ fontFamily: barlow, fontWeight: 600, fontSize: 58, lineHeight: 1.12, color: C.ink }}>{b.step}</div>
        </div>
      )}
      {/* legenda */}
      <div style={{ position: 'absolute', left: LEFT, top: 800, width: COL_W, height: 190, display: 'flex', alignItems: 'flex-start' }}>
        <div style={{ fontFamily: barlow, fontWeight: 500, fontSize: 40, lineHeight: 1.3, color: C.ink, background: 'rgba(25,25,27,.92)', border: `1px solid ${C.line}`, borderRadius: 18, padding: '18px 26px', opacity: capO }}>{cap}</div>
      </div>
    </AbsoluteFill>
  );
};

// Abertura e encerramento
const TitleCard: React.FC<{ f: number; dur: number; kind: 'intro' | 'fim'; captionText: string; speechFrom: number; speechDur: number }> = ({ f, dur, kind, captionText, speechFrom, speechDur }) => {
  const a = interpolate(f, [0, 22], [0, 1], { ...clamp, easing: ease });
  const out = kind === 'intro' ? interpolate(f, [dur - 14, dur], [1, 0], clamp) : 1;
  const tape = interpolate(f, [10, 34], [0, 1], { ...clamp, easing: ease });
  const sub = interpolate(f, [18, 36], [0, 1], { ...clamp, easing: ease });
  const capO = f < speechFrom || f > speechFrom + speechDur + 12 ? 0 : 1;
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: out }}>
      <Img src={staticFile('brand/logo.png')} style={{ width: 620, opacity: a, scale: String(0.94 + 0.06 * a) }} />
      <div style={{ width: 620 * tape, height: 5, background: C.acc, marginTop: 46, borderRadius: 3 }} />
      <div style={{ fontFamily: oswald, fontWeight: 600, fontSize: 92, letterSpacing: 4, color: C.ink, marginTop: 38, opacity: sub, translate: `0px ${(1 - sub) * 20}px` }}>{kind === 'intro' ? 'GUIA DO ALUNO' : 'BONS TREINOS!'}</div>
      <div style={{ fontFamily: barlow, fontWeight: 500, fontSize: 40, color: C.sec, marginTop: 14, opacity: sub }}>{kind === 'intro' ? 'Como usar o app de treino, passo a passo' : 'Dúvidas? Fale com seu treinador pela aba Dúvidas.'}</div>
      <div style={{ position: 'absolute', bottom: 86, fontFamily: barlow, fontWeight: 500, fontSize: 38, color: C.ink, background: 'rgba(25,25,27,.92)', border: `1px solid ${C.line}`, borderRadius: 18, padding: '16px 26px', maxWidth: 1400, textAlign: 'center', opacity: capO }}>{captionText}</div>
    </AbsoluteFill>
  );
};

export const Tutorial: React.FC = () => {
  const frame = useCurrentFrame();
  const { beats, total } = TIMELINE;
  const intro = beats[0], fim = beats[beats.length - 1];
  const inStart = intro.from + intro.dur, outStart = fim.from;
  const show = interpolate(frame, [inStart - 6, inStart + 20, outStart, outStart + 18], [0, 1, 1, 0], { ...clamp, easing: ease });
  // trilha: abaixa enquanto a narração fala
  const talking = (fr: number) => beats.some((b) => fr >= b.from + b.speechFrom - 8 && fr <= b.from + b.speechFrom + b.speechDur + 8);
  return (
    <AbsoluteFill style={{ background: C.deep }}>
      <Background />
      {frame < inStart + 2 && <TitleCard f={frame - intro.from} dur={intro.dur} kind="intro" captionText={intro.say} speechFrom={intro.speechFrom} speechDur={intro.speechDur} />}
      {frame >= outStart && <TitleCard f={frame - fim.from} dur={fim.dur} kind="fim" captionText={fim.say} speechFrom={fim.speechFrom} speechDur={fim.speechDur} />}
      {show > 0 && <PhoneStage frame={frame} show={show} />}
      {show > 0 && <Panel frame={frame} show={show} />}
      {beats.filter(hasVoice).map((b) => (
        <Sequence key={b.id} from={b.from + b.speechFrom} durationInFrames={b.speechDur + 15} name={'voz ' + b.id}>
          <Audio src={staticFile(`voice/${b.id}.mp3`)} />
        </Sequence>
      ))}
      <Audio src={staticFile('music/trilha.mp3')} volume={(f) => interpolate(f, [0, 45, total - 90, total], [0, 1, 1, 0], clamp) * (talking(f) ? 0.11 : 0.26)} />
    </AbsoluteFill>
  );
};
