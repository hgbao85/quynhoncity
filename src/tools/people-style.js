// Công cụ (chỉ khi npm run dev, mở /tools/people-style.html): vẽ lưới ảnh để kiểm tra
//   ?mode=hair  mỗi hàng một nhân vật người chơi, mỗi cột tóc mượn từ một nhân vật (cột đầu là tóc gốc)
//   ?mode=color mỗi nhân vật với vài bộ màu áo / quần / giày / tóc / da
//   ?rows=player-1,khoi  chỉ vẽ vài nhân vật · ?cols=maian,loc  chỉ vài kiểu tóc · ?yaw=2.5  xoay ra sau gáy
import * as THREE from 'three';
import { loadPeople } from '../people3d.js';

const qs = new URLSearchParams(location.search);
const mode = qs.get('mode') || 'hair';
const logEl = document.getElementById('log');
const log = (s) => { logEl.textContent = s; console.log(s); };

const people = await loadPeople();
if (!people) { log('Không có people.json'); throw new Error('no people'); }
const rows = (qs.get('rows') || people.playerIds().join(',')).split(',');
const SETS = [
  {},
  { top: '#c0392b', bottom: '#e8e2d2', shoes: '#ffffff', hair: '#b08a5a' },
  { top: '#f4d03f', bottom: '#1b2631', shoes: '#c0392b', hair: '#7a4a2a', skin: '#c99a74' },
  { top: '#2a8fa8', bottom: '#f5b7b1', shoes: '#1d1a18', hair: '#1d1a18', skin: '#8d5a3b' },
];
const cols = mode === 'hair' ? ['', ...(qs.get('cols') || people.ids().join(',')).split(',')] : SETS.map((_, i) => i);
const CW = mode === 'hair' ? 150 : 200, CH = mode === 'hair' ? 170 : 330;

const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(1);
renderer.setSize(CW * cols.length, CH * rows.length, false);
canvas.style.width = `${CW * cols.length}px`;
renderer.setScissorTest(true);
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight('#fff6e8', '#6b5a44', 2.2));
const sun = new THREE.DirectionalLight('#ffffff', 2.2); sun.position.set(2, 4, 3); scene.add(sun);
const cam = new THREE.PerspectiveCamera(mode === 'hair' ? 24 : 30, CW / CH, 0.05, 50);

renderer.setClearColor('#e9dcc3');
renderer.clear();
for (let r = 0; r < rows.length; r++) {
  for (let c = 0; c < cols.length; c++) {
    log(`Đang vẽ ${rows[r]} · ${cols[c] === '' ? 'tóc gốc' : cols[c]}`);
    const p = await people.create(rows[r], { height: 1.7 });
    await p.restyle(mode === 'hair' ? { hairFrom: cols[c] } : SETS[cols[c]]);
    p.animate(0, 0); p.animate(0, 0);
    p.root.rotation.y = Number(qs.get('yaw')) || (mode === 'hair' ? 0.5 : 0.35);
    scene.add(p.root);
    p.root.updateMatrixWorld(true);
    let head = null; p.root.traverse((o) => { if (!head && o.isBone && o.name === 'Head') head = o; });
    const hp = head ? new THREE.Vector3().setFromMatrixPosition(head.matrixWorld) : new THREE.Vector3(0, 1.55, 0);
    if (mode === 'hair') { cam.position.set(hp.x + 0.05, hp.y + 0.12, hp.z + 0.95); cam.lookAt(hp.x, hp.y + 0.07, hp.z); }
    else { cam.position.set(0, 1.05, 4.2); cam.lookAt(0, 0.86, 0); }
    const x = c * CW, y = (rows.length - 1 - r) * CH;
    renderer.setViewport(x, y, CW, CH); renderer.setScissor(x, y, CW, CH);
    renderer.render(scene, cam);
    scene.remove(p.root);
  }
}
log(`XONG · ${rows.length} × ${cols.length} (cột: ${cols.map((c) => (c === '' ? 'gốc' : c)).join(', ')})`);
document.title = 'XONG · xem thử';

