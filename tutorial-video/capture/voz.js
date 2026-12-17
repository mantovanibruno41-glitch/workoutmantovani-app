// Baixa a narração (uma faixa por fala, na ordem do storyboard), mede cada duração e grava
// public/voice/<id>.mp3 + src/voice.json. Uso: node capture/voz.js resultado.json
// (resultado.json = o "result" do vidIQ, com lines[].audioUrl)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const res = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const ids = JSON.parse(execFileSync('npx', ['--yes', 'tsx', '-e', "import {BEATS} from './src/storyboard'; console.log(JSON.stringify(BEATS.map(b=>b.id)))"], { cwd: ROOT }).toString());
const lines = res.lines || res.result?.lines;
if (!lines || lines.length !== ids.length) throw new Error(`falas: ${lines && lines.length} × beats: ${ids.length}`);
fs.mkdirSync(path.join(ROOT, 'public/voice'), { recursive: true });
const dur = {};
lines.forEach((l, i) => {
  const f = path.join(ROOT, 'public/voice', ids[i] + '.mp3');
  execFileSync('curl', ['-sSfL', '-o', f, l.audioUrl]);
  const s = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());
  dur[ids[i]] = Math.round(s * 100) / 100; console.log(ids[i], dur[ids[i]]);
});
fs.writeFileSync(path.join(ROOT, 'src/voice.json'), JSON.stringify(dur, null, 1));
console.log('total', Object.values(dur).reduce((a, b) => a + b, 0).toFixed(1), 's');
