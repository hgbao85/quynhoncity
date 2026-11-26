// Công cụ (chỉ chạy khi npm run dev, mở /tools/people.html): đọc từng nhân vật FBX tải từ Mixamo trong
// public/models/people/raw/, đổi vật liệu sang chuẩn PBR, thu nhỏ texture còn 1024 px, xuất GLB và gửi về
// máy chủ dev (vite.config.js: /__people/save) để ghi vào .cache/people-glb/<tên>.glb.
// Bước tiếp theo: npm run people-compress (nén meshopt + webp, chép vào public/models/people/).
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

const logEl = document.getElementById('log');
const lines = [];
const log = (s) => { lines.push(s); logEl.textContent = lines.join('\n'); console.log(s); };

// xem trước nhân vật vừa chuyển
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(320, 420, false);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#e9dcc3');
scene.add(new THREE.HemisphereLight('#fff', '#776', 2.5));
const sun = new THREE.DirectionalLight('#fff', 2); sun.position.set(1, 2, 2); scene.add(sun);
const cam = new THREE.PerspectiveCamera(30, 320 / 420, 0.1, 100);

// FBXLoader gán ảnh texture (blob) sau khi đọc xong file: chờ mọi ảnh tải đủ (tối đa 20 giây)
const waitTextures = async (root) => {
  const imgs = new Set();
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) for (const k of ['map', 'normalMap', 'alphaMap']) if (m?.[k]) imgs.add(m[k]);
  });
  const ok = (t) => t.image && (t.image.complete === undefined || (t.image.complete && t.image.naturalWidth > 0));
  for (let i = 0; i < 200 && ![...imgs].every(ok); i++) await new Promise((r) => setTimeout(r, 100));
};

// GLB không có alphaMap riêng: gộp độ trong của alphaMap vào kênh alpha của ảnh màu (tóc, lông mi).
// alphaMap có kênh alpha thật thì lấy kênh đó, ảnh xám thì lấy kênh xanh lá (như three.js đọc alphaMap).
// (Mixamo thường gắn cùng một ảnh PNG có alpha cho cả màu lẫn độ trong: trường hợp đó giữ nguyên ảnh màu.)
const bakeAlpha = (map, alphaMap) => {
  const w = map.image.naturalWidth || map.image.width, h = map.image.naturalHeight || map.image.height;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(alphaMap.image, 0, 0, w, h);
  const a = g.getImageData(0, 0, w, h).data;
  let hasAlpha = false;
  for (let i = 3; i < a.length && !hasAlpha; i += 4) hasAlpha = a[i] < 250;
  const ch = hasAlpha ? 3 : 1;
  g.clearRect(0, 0, w, h); g.drawImage(map.image, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h);
  for (let i = 0; i < px.data.length; i += 4) px.data[i + 3] = a[i + ch];
  g.putImageData(px, 0, 0);
  const t = new THREE.Texture(c);
  t.flipY = map.flipY; t.wrapS = map.wrapS; t.wrapT = map.wrapT; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  t.userData.mimeType = 'image/png';
  return t;
};

const valid = (t) => t && t.image && (t.image.naturalWidth || t.image.width) > 0;
const convMat = (m) => {
  const cut = !!(m.transparent || m.alphaMap || /hair|lash|brow/i.test(m.name));
  let map = valid(m.map) ? m.map : null;
  if (map && valid(m.alphaMap) && m.alphaMap.image !== map.image) map = bakeAlpha(map, m.alphaMap);
  else if (map) map.userData.mimeType = cut ? 'image/png' : 'image/jpeg';
  const normalMap = valid(m.normalMap) ? m.normalMap : null;
  if (normalMap) normalMap.userData.mimeType = 'image/png';
  return new THREE.MeshStandardMaterial({
    name: m.name, map, normalMap, color: map ? '#ffffff' : m.color,
    roughness: 0.78, metalness: 0, alphaTest: cut ? 0.45 : 0, side: cut ? THREE.DoubleSide : THREE.FrontSide,
  });
};

async function run() {
  const man = await fetch('/models/people/people.json', { cache: 'no-store' }).then((r) => r.json());
  const ids = Object.keys(man.characters || {});
  const only = new URLSearchParams(location.search).get('only');
  const todo = only ? ids.filter((id) => only.split(',').includes(id)) : ids;
  log(`Có ${todo.length} nhân vật cần chuyển: ${todo.join(', ')}`);
  const loader = new FBXLoader();
  const exporter = new GLTFExporter();
  let shown = null;
  for (const id of todo) {
    const t0 = performance.now();
    try {
      const obj = await loader.loadAsync(`/models/people/raw/${id}.fbx`);
      await waitTextures(obj);
      let tris = 0, meshes = 0;
      obj.traverse((o) => {
        if (!o.isMesh) return;
        meshes++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
        o.material = Array.isArray(o.material) ? o.material.map(convMat) : convMat(o.material);
      });
      obj.animations = [];
      const glb = await exporter.parseAsync(obj, { binary: true, maxTextureSize: 1024, onlyVisible: true });
      const r = await fetch(`/__people/save?name=${id}`, { method: 'POST', body: glb });
      if (!r.ok) throw new Error(`lưu thất bại (${r.status})`);
      log(`✓ ${id}: ${meshes} mesh, ${Math.round(tris / 1000)}k tam giác → ${(glb.byteLength / 1048576).toFixed(1)} MB (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
      // xem trước
      if (shown) scene.remove(shown);
      shown = obj;
      const box = new THREE.Box3().setFromObject(obj);
      const h = box.max.y - box.min.y;
      cam.position.set(0, box.min.y + h * 0.55, h * 2.3); cam.lookAt(0, box.min.y + h * 0.5, 0);
      scene.add(obj); renderer.render(scene, cam);
    } catch (e) {
      log(`✗ ${id}: ${e.message}`);
      console.error(e);
    }
  }
  log('XONG. Chạy tiếp: npm run people-compress');
  document.title = 'XONG · chuyển người';
}
run();
