# Vídeo tutorial do aluno · Mantovani Team

Vídeo de onboarding (1920×1080, 30 fps, MP4) feito em [Remotion](https://remotion.dev) com telas reais do app.
Storyboard, roteiro e tempos: [ROTEIRO.md](ROTEIRO.md).

## Como funciona

| Pasta / arquivo | O que é |
|---|---|
| `capture/mock-supabase.js` | Supabase falso com a aluna fictícia "Ana Demo". O app real roda com ele via `window.SUPA_LIB`, sem rede e sem dados de alunos. |
| `capture/capture.js`, `capture2.js`, `marks.js` | Playwright percorre o app (iPhone 390×844, 3x) e salva cada tela em `public/shots`, com a posição de cada toque e dos elementos destacados (`manifest.json`). |
| `src/storyboard.ts` | **O roteiro.** Cada beat: tela, fala da narração, texto curto, zoom, destaques e toque. Edite aqui. |
| `src/timeline.ts` | Converte o storyboard em quadros usando a duração real de cada fala (`src/voice.json`). |
| `src/Phone.tsx`, `src/Tutorial.tsx` | Celular, câmera, dedo, toques, destaques, painel de capítulos, legendas, abertura e encerramento. |
| `public/voice/` | Narração (voz Roberta, vidIQ), uma faixa por beat. `capture/voz.js` baixa e mede. |
| `music/trilha.py` | Trilha instrumental original gerada por código (sem licença de terceiros). |
| `public/fonts/` | Oswald e Barlow (SIL Open Font License), embutidas para renderizar sem internet. |

## Dependências

- Node.js 20+ e `npm i` nesta pasta
- `ffmpeg`/`ffprobe` (medir a narração): `sudo apt install ffmpeg` ou `brew install ffmpeg`
- Python 3 + numpy (só para regerar a trilha): `pip install numpy`
- Playwright (só para recapturar telas): `npm i -D playwright && npx playwright install chromium`

## Comandos

```bash
npm i
npx remotion studio                         # editar e pré-visualizar
npx remotion render TutorialAluno out/tutorial-aluno-mantovani.mp4 --crf=18

# recapturar as telas (na raiz do app: python3 -m http.server 8765)
node capture/capture.js
# depois de mudar falas: gerar nova narração, então
node capture/voz.js resultado-vidiq.json
npx tsx capture/roteiro.ts                  # atualiza ROTEIRO.md
```

Sem acesso a `remotion.media` (download do Chrome), passe `--browser-executable=/caminho/do/chrome-headless-shell`.
