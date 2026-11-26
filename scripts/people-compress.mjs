// Nén các GLB do tools/people.html xuất ra (.cache/people-glb/) rồi đặt vào public/models/people/:
//   - hình học nén meshopt, texture đổi sang WebP tối đa 1024 px (không giảm lưới, không gộp mesh để giữ khung xương)
//   - chép các hoạt ảnh anim-*.fbx (nhẹ, dưới 1,5 MB) từ raw/ ra ngoài để bản đăng lên mạng cũng có
//   - ghi lại people.json
// Chạy: npm run people-compress
import { readdirSync, statSync, copyFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const SRC = '.cache/people-glb', DST = 'public/models/people', RAW = join(DST, 'raw');
const bin = join('node_modules', '.bin', process.platform === 'win32' ? 'gltf-transform.cmd' : 'gltf-transform');
const mb = (f) => (statSync(f).size / 1048576).toFixed(1);

for (const f of existsSync(SRC) ? readdirSync(SRC).filter((x) => x.endsWith('.glb')) : []) {
  const src = join(SRC, f), dst = join(DST, f);
  execFileSync(bin, ['optimize', src, dst,
    '--compress', 'meshopt', '--texture-compress', 'webp', '--texture-size', '1024',
    '--simplify', 'false', '--join', 'false', '--flatten', 'false', '--instance', 'false', '--palette', 'false'],
  { stdio: 'pipe', shell: process.platform === 'win32' });
  console.log(`${f}: ${mb(src)} MB → ${mb(dst)} MB`);
}
for (const f of existsSync(RAW) ? readdirSync(RAW).filter((x) => /^anim-.*\.fbx$/i.test(x)) : []) {
  copyFileSync(join(RAW, f), join(DST, f));
  console.log(`hoạt ảnh ${f}: ${mb(join(DST, f))} MB`);
}
execFileSync(process.execPath, ['scripts/people.mjs'], { stdio: 'inherit' });
