// Đồ dựng thêm cho chế độ "Ở Lại Quy Nhơn": quầy Cà phê Sóng (bàn ghế, dù), cổng nhà trọ Dì Bảy,
// sạp quà ở chợ Lớn, cột sáng chỉ chỗ cần tới.
import * as THREE from 'three';
import { groundHeight } from '../world/site.js';

function signTexture(text, bg = '#fff6e0', fg = '#b3282d', sub = '') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 512, 128);
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = 'bold 54px "Be Vietnam Pro", Arial, sans-serif'; x.fillText(text, 256, sub ? 52 : 66, 490);
  if (sub) { x.font = '600 26px "Be Vietnam Pro", Arial, sans-serif'; x.fillText(sub, 256, 100, 490); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
const put = (scene, g, [x, z], yaw = 0) => {
  g.position.set(x, groundHeight(x, z), z); g.rotation.y = yaw;
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(g); return g;
};

// quầy cà phê nhỏ ven biển: quầy gỗ, mái bạt sọc xanh, biển tên, 3 bộ bàn ghế có dù
export function buildCafe(scene, pos, yaw) {
  const g = new THREE.Group();
  const wood = M('#9c6b43'), white = M('#f4efe4'), blue = M('#2a8fa8'), red = M('#d0392b');
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 0.9).translate(0, 0.52, 0), wood); g.add(counter);
  const top = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 1.05).translate(0, 1.08, 0), white); g.add(top);
  const back = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 0.12).translate(0, 1.3, -1.3), white); g.add(back);
  for (const sx of [-1.55, 1.55]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.7, 0.1).translate(sx, 1.35, 0.5), wood); g.add(post); }
  // mái bạt sọc
  const stripes = document.createElement('canvas'); stripes.width = 64; stripes.height = 8;
  const sg = stripes.getContext('2d'); for (let i = 0; i < 8; i++) { sg.fillStyle = i % 2 ? '#f4efe4' : '#2a8fa8'; sg.fillRect(i * 8, 0, 8, 8); }
  const st = new THREE.CanvasTexture(stripes); st.colorSpace = THREE.SRGBColorSpace;
  const awning = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.2), new THREE.MeshStandardMaterial({ map: st, side: THREE.DoubleSide, roughness: 0.8 }));
  awning.position.set(0, 2.65, -0.25); awning.rotation.x = -Math.PI / 2 + 0.22; g.add(awning);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.7), new THREE.MeshStandardMaterial({ map: signTexture('CÀ PHÊ SÓNG', '#1f5f73', '#fff6e0', 'cà phê muối · dừa tươi'), roughness: 0.6 }));
  sign.position.set(0, 2.05, -1.23); g.add(sign);
  // ly, máy pha trên quầy
  const machine = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.35).translate(-0.9, 1.34, -0.15), M('#c9ccd1', { metalness: 0.6, roughness: 0.3 })); g.add(machine);
  for (let i = 0; i < 4; i++) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.12, 10).translate(0.2 + i * 0.18, 1.18, 0.2), M('#ffffff')); g.add(cup); }
  // bàn ghế có dù phía trước quầy
  const umb = [blue, red, M('#f1c40f')];
  [[-2.6, 3.2], [0.4, 4.2], [3.2, 3.0]].forEach(([x, z], i) => {
    const t = new THREE.Group();
    t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 16).translate(0, 0.72, 0), white));
    t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 6).translate(0, 1.25, 0), M('#d0d0d0', { metalness: 0.5 })));
    t.add(new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.55, 8, 1, true).translate(0, 2.55, 0), new THREE.MeshStandardMaterial({ color: umb[i].color, side: THREE.DoubleSide, roughness: 0.8 })));
    for (const a of [0, 2.1, 4.2]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.42, 8).translate(0, 0.21, 0), red); s.position.set(Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85); t.add(s); }
    t.position.set(x, 0, z); g.add(t);
  });
  // đèn dây buổi tối
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff2c4', emissive: '#ffcf6b', emissiveIntensity: 0.2 });
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), bulbMat); b.position.set(-1.7 + i * 0.57, 2.35 - Math.sin((i / 6) * Math.PI) * 0.18, 0.75); g.add(b); }
  put(scene, g, pos, yaw);
  return { group: g, setNight(n) { bulbMat.emissiveIntensity = 0.2 + n * 3; } };
}

// cổng nhà trọ: hai trụ gạch, biển tên, chậu cây, ghế đá
export function buildHome(scene, pos, yaw) {
  const g = new THREE.Group();
  const brick = M('#c8775a'), cream = M('#efe3c8'), green = M('#3f8a4a'), pot = M('#a8553a');
  for (const x of [-1.4, 1.4]) { g.add(new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.45).translate(x, 1.1, 0), brick)); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.55).translate(x, 2.26, 0), cream)); }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.18, 0.3).translate(0, 2.5, 0), cream); g.add(beam);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshStandardMaterial({ map: signTexture('NHÀ TRỌ DÌ BẢY', '#fff6e0', '#7a3b2e', 'có phòng · gần biển'), roughness: 0.6 }));
  sign.position.set(0, 2.95, 0.02); g.add(sign);
  const signB = sign.clone(); signB.rotation.y = Math.PI; signB.position.z = -0.02; g.add(signB);
  const gateMat = M('#2f5d4a', { metalness: 0.4, roughness: 0.5 });
  for (let i = 0; i < 9; i++) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.6, 0.04).translate(-1.05 + i * 0.26, 0.9, -0.05), gateMat));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.06).translate(0, 1.6, -0.05), gateMat));
  for (const [x, z] of [[-2.1, 0.6], [2.1, 0.6]]) {
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.5, 10).translate(x, 0.25, z), pot));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8).translate(x, 0.85, z), green));
  }
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.45).translate(2.6, 0.45, 1.6), M('#9aa0a6', { roughness: 0.9 })); g.add(bench);
  for (const x of [2.05, 3.15]) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.4).translate(x, 0.2, 1.6), M('#9aa0a6')));
  const lamp = new THREE.MeshStandardMaterial({ color: '#fff2c4', emissive: '#ffcf6b', emissiveIntensity: 0.2 });
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8).translate(0, 2.25, 0.25), lamp));
  put(scene, g, pos, yaw);
  return { group: g, setNight(n) { lamp.emissiveIntensity = 0.2 + n * 3; } };
}

// sạp quà ở chợ: bàn bày hàng, mái bạt đỏ, biển tên
export function buildShop(scene, pos, yaw) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 1.0).translate(0, 0.42, 0), M('#7f5a3a')));
  const goods = ['#f5b7b1', '#f9e79f', '#a9dfbf', '#aed6f1', '#d7bde2', '#f8c471'];
  goods.forEach((c, i) => g.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2 + (i % 3) * 0.08, 0.3).translate(-0.9 + i * 0.36, 0.95, 0), M(c))));
  for (const [x, z] of [[-1.15, -0.45], [1.15, -0.45], [-1.15, 0.45], [1.15, 0.45]]) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.3, 0.06).translate(x, 1.15, z), M('#cfcfcf')));
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.06, 1.4).translate(0, 2.32, 0), M('#c0392b')); roof.rotation.x = 0.1; g.add(roof);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshStandardMaterial({ map: signTexture('SẠP QUÀ CÔ HẠNH', '#fff6e0', '#c0392b', 'quà quê Bình Định'), roughness: 0.6 }));
  sign.position.set(0, 1.85, 0.62); g.add(sign);
  put(scene, g, pos, yaw);
  return { group: g };
}

// cột sáng chỉ chỗ cần tới (màu tuỳ việc)
export function buildBeacon(scene) {
  const mat = new THREE.MeshBasicMaterial({ color: '#ff7eb6', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 24, 20, 1, true).translate(0, 12, 0), mat));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.25, 32).rotateX(-Math.PI / 2), mat); ring.position.y = 0.06; g.add(ring);
  g.visible = false; scene.add(g);
  return {
    show(pos, color) {
      if (!pos) { g.visible = false; return; }
      g.visible = true; mat.color.set(color || '#ff7eb6');
      g.position.set(pos[0], groundHeight(pos[0], pos[1]) + 0.02, pos[1]);
    },
    update(t) { if (g.visible) { mat.opacity = 0.28 + Math.sin(t * 2.4) * 0.08; ring.scale.setScalar(1 + (t % 1.4) * 0.35); } },
  };
}
