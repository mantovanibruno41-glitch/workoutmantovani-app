// Identidade Mantovani Team (mesmos tokens do app, styles.css).
// Fontes embutidas em public/fonts (Oswald e Barlow, SIL Open Font License): renderiza sem internet.
import { continueRender, delayRender, staticFile } from 'remotion';
import fonts from './fonts.json';

export const oswald = 'Oswald';
export const barlow = 'Barlow';

if (typeof document !== 'undefined') {
  const h = delayRender('fontes');
  Promise.all(
    (fonts as { family: string; weight: string; file: string; range: string }[]).map((f) => {
      const ff = new FontFace(f.family, `url(${staticFile('fonts/' + f.file)}) format('woff2')`, { weight: f.weight, unicodeRange: f.range });
      document.fonts.add(ff);
      return ff.load();
    }),
  ).then(() => continueRender(h)).catch(() => continueRender(h));
}

export const C = {
  deep: '#0f0f10', bg: '#141415', s1: '#19191b', s2: '#212123', s3: '#2b2b2e',
  ink: '#ededed', sec: '#adadb2', mut: '#939399',
  acc: '#ffde00', accSoft: 'rgba(255,222,0,.10)',
  line: 'rgba(237,237,237,.08)',
};
