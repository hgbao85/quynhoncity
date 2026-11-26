import { defineConfig } from 'vite';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';

// Ghi mã phiên bản build vào dist/sw.js (thay chuỗi __BUILD__) để service worker mới xoá bộ nhớ đệm cũ
// mỗi khi đăng bản mới. Bỏ thư mục FBX gốc của Mixamo (hàng trăm MB, chỉ dùng để chuyển sang GLB) khỏi bản build.
const swVersion = () => ({
  name: 'sw-version',
  apply: 'build',
  closeBundle() {
    const f = 'dist/sw.js';
    const id = Date.now().toString(36);
    writeFileSync(f, readFileSync(f, 'utf8').replace(/__BUILD__/g, id));
    rmSync('dist/models/people/raw', { recursive: true, force: true });
  },
});

// Chỉ khi chạy npm run dev: trang tools/people.html chuyển FBX (Mixamo) sang GLB rồi gửi về đây để ghi file
// vào .cache/people-glb/ (sau đó scripts/people-compress.mjs nén và chép vào public/models/people/).
const peopleSave = () => ({
  name: 'people-save',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__people/save', (req, res) => {
      const name = new URL(req.url, 'http://x').searchParams.get('name') || '';
      if (req.method !== 'POST' || !/^[a-z0-9-]{1,32}$/.test(name)) { res.statusCode = 400; res.end('bad request'); return; }
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        mkdirSync('.cache/people-glb', { recursive: true });
        writeFileSync(`.cache/people-glb/${name}.glb`, Buffer.concat(chunks));
        res.end('ok');
      });
    });
  },
});

export default defineConfig({ plugins: [swVersion(), peopleSave()] });
