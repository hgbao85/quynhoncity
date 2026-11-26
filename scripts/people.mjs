// Quét public/models/people/ và public/models/people/raw/ rồi ghi people.json (danh sách mô hình người
// và hoạt ảnh đang có) cho game đọc. Chạy lại mỗi khi thêm, bớt hoặc đổi tên file:  npm run people
//   <tên>.glb ưu tiên hơn raw/<tên>.fbx
//   anim-<động tác>.fbx/.glb → hoạt ảnh <động tác> (idle, walk, run, talk, wave, sit, guitar)
//   các file khác → nhân vật (player-1…player-6, dibay, loc, maian, khoi, tuan)
import { readdirSync, existsSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'public/models/people';
const list = (d) => (existsSync(d) ? readdirSync(d).filter((f) => /\.(glb|gltf|fbx)$/i.test(f)) : []);
const found = new Map(); // tên → đường dẫn tương đối
for (const f of list(join(DIR, 'raw'))) found.set(f.replace(/\.\w+$/, '').toLowerCase(), `raw/${f}`);
for (const f of list(DIR)) found.set(f.replace(/\.\w+$/, '').toLowerCase(), f); // .glb đè lên .fbx

const characters = {}, clips = {};
let bytes = 0;
for (const [name, file] of [...found].sort()) {
  bytes += statSync(join(DIR, file)).size;
  if (name.startsWith('anim-')) clips[name.slice(5)] = file;
  else characters[name] = file;
}
writeFileSync(join(DIR, 'people.json'), JSON.stringify({ characters, clips }, null, 2) + '\n');
console.log(`Nhân vật (${Object.keys(characters).length}): ${Object.keys(characters).join(', ') || '(chưa có)'}`);
console.log(`Hoạt ảnh (${Object.keys(clips).length}): ${Object.keys(clips).join(', ') || '(chưa có)'}`);
console.log(`Tổng dung lượng: ${(bytes / 1048576).toFixed(1)} MB → ${join(DIR, 'people.json')}`);
const need = ['idle', 'walk'].filter((c) => !clips[c]);
if (Object.keys(characters).length && need.length) console.warn(`⚠ Thiếu hoạt ảnh bắt buộc: ${need.map((c) => `anim-${c}.fbx`).join(', ')}`);
