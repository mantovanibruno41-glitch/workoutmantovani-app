// Gera ROTEIRO.md (storyboard + narração com tempos) a partir do storyboard e da linha do tempo.
import fs from 'fs';
import { CHAPTERS } from '../src/storyboard';
import { TIMELINE, FPS } from '../src/timeline';
const tc = (f: number) => { const s = Math.floor(f / FPS); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
let md = `# Vídeo tutorial do aluno · storyboard e roteiro\n\nDuração: **${tc(TIMELINE.total)}** · 1920×1080 · 30 fps · narração: voz Roberta (vidIQ) · trilha original (music/trilha.py)\n\nTodas as telas são capturas reais do app com a conta demonstrativa "Ana Demo" (dados fictícios).\n`;
CHAPTERS.forEach((ch, ci) => {
  const bs = TIMELINE.beats.filter((b) => b.chapter === ci);
  md += `\n## ${String(ci + 1).padStart(2, '0')} · ${ch}  (${tc(bs[0].from)})\n\n| Tempo | Tela | Texto na tela | Ação / destaque | Narração |\n|---|---|---|---|---|\n`;
  bs.forEach((b) => {
    const acao = [b.hl?.length ? 'destaque: ' + b.hl.join(', ') : '', b.zoom ? `zoom ${b.zoom}× em ${b.focus}` : '', b.tap ? `toque: ${b.tap}` : ''].filter(Boolean).join(' · ');
    md += `| ${tc(b.from)} | ![](public/shots/${b.shot}.jpg) \`${b.shot}\` | ${b.step ?? '—'} | ${acao || '—'} | ${b.say} |\n`;
  });
});
fs.writeFileSync('ROTEIRO.md', md.replace(/!\[\]\([^)]*\) /g, ''));
console.log('ok');
