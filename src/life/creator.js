// Tạo nhân vật (và thay đồ): đặt tên, chọn người, kiểu tóc, màu tóc, màu da, áo, quần/váy, giày, lý do tới Quy Nhơn.
// Có ô xem trước 3D xoay tròn (renderer riêng, huỷ khi đóng).
//  - Người khối (character.js): đổi kiểu tóc, váy/quần và màu từng phần (look).
//  - Người giống thật (Mixamo, people3d.js): mượn kiểu tóc của nhân vật khác, đổi màu trên ảnh gốc (style).
import * as THREE from 'three';
import { createPerson, HAIR_STYLES, SHIRTS, SKINS, HAIRS } from '../character.js';
import { REASONS } from './content.js';
import { esc } from './ui.js';

const BOTTOMS = ['#2c3e50', '#34495e', '#7f8c8d', '#1b2631', '#c8b99a', '#5d6d7e', '#e8e2d2', '#c0392b', '#f5b7b1', '#2a8fa8'];
const NAMES = ['Minh', 'Linh', 'Huy', 'Thảo', 'Nam', 'Vy', 'Phúc', 'Ngân', 'Khang', 'Trâm'];

// người giống thật: kiểu tóc lấy từ nhân vật nào (tóc của Tuấn dính cả lông mi nên không dùng)
const REAL_HAIRS = [
  ['player-1', 'Búi thấp'], ['player-3', 'Búi cao'], ['maian', 'Ngang vai'], ['dibay', 'Ngắn mái bằng'],
  ['khoi', 'Rối mái dài'], ['player-2', 'Xù bồng'], ['loc', 'Vuốt ngược'], ['player-4', 'Cắt ngắn'],
];
// '' = màu gốc của mô hình
const REAL = {
  hair: ['', '#1d1a18', '#3b2a20', '#6b4a2f', '#a0784f', '#c9a46a', '#8a8a8a', '#7a2f2f'],
  skin: ['', '#f0d2bb', '#e0b394', '#c99a74', '#a87652', '#8d5a3b', '#5e3b26'],
  top: ['', ...SHIRTS],
  bottom: ['', ...BOTTOMS],
  shoes: ['', '#ffffff', '#1d1a18', '#c0392b', '#2c3e50', '#c8b99a', '#f1c40f', '#2a8fa8'],
};
const STYLE0 = { hairFrom: '', hair: '', skin: '', top: '', bottom: '', shoes: '', beard: true };

export function openCreator({ initial, outfitOnly = false, people = null }) {
  const look = { shirt: '#2f7f86', pants: '#2c3e50', skin: '#d9a77f', hair: '#1d1a18', hairStyle: 'short', skirt: false, ...(initial?.look || {}) };
  const style = { ...STYLE0, ...(initial?.style || {}) };
  let name = initial?.name || NAMES[Math.floor(Math.random() * NAMES.length)];
  let reason = initial?.reason || REASONS[0].id;
  // mô hình người giống thật (Mixamo) nếu đã tải: chọn một trong các player-*; "" là người dựng bằng khối
  const ids = people?.playerIds?.() || [];
  let model = initial ? initial.model || '' : ids[0] || '';
  const hairs = REAL_HAIRS.filter(([id]) => people?.has?.(id));

  const root = document.createElement('div');
  root.className = 'creator';
  const sw = (key, colors, attr = 'data-k') => `<div class="cr-sw" ${attr}="${key}">${colors.map((c) => (c
    ? `<button style="background:${c}" data-v="${c}" aria-label="${c}"></button>`
    : '<button class="orig" data-v="" title="Màu gốc" aria-label="Màu gốc"></button>')).join('')}</div>`;
  const realRow = (slot, label, inner) => `<div class="cr-row" data-slot="${slot}"><span>${label}</span>${inner}</div>`;
  root.innerHTML = `
    <div class="cr-panel">
      <div class="cr-view"><canvas></canvas><small>Kéo để xoay</small></div>
      <div class="cr-form">
        <h2>${outfitOnly ? 'Thay đồ' : 'Bạn là ai?'}</h2>
        ${outfitOnly ? '' : `<label class="cr-row"><span>Tên</span><input maxlength="16" value="${esc(name)}" /></label>`}
        ${ids.length ? `<div class="cr-row"><span>Nhân vật</span><div class="cr-opts" data-k="model">${ids.map((id, i) => `<button data-v="${id}">Người ${i + 1}</button>`).join('')}<button data-v="">Người khối</button></div></div>` : ''}
        <div class="cr-block">
        <div class="cr-row"><span>Kiểu tóc</span><div class="cr-opts" data-k="hairStyle">${Object.entries(HAIR_STYLES).map(([k, v]) => `<button data-v="${k}">${v}</button>`).join('')}</div></div>
        <div class="cr-row"><span>Màu tóc</span>${sw('hair', [...HAIRS, '#7a4a2a', '#b08a5a'])}</div>
        <div class="cr-row"><span>Màu da</span>${sw('skin', SKINS)}</div>
        <div class="cr-row"><span>Áo</span>${sw('shirt', SHIRTS)}</div>
        <div class="cr-row"><span>Mặc</span><div class="cr-opts" data-k="skirt"><button data-v="0">Quần</button><button data-v="1">Váy</button></div></div>
        <div class="cr-row"><span>Màu quần/váy</span>${sw('pants', BOTTOMS)}</div>
        </div>
        <div class="cr-real">
        ${hairs.length ? realRow('hair', 'Kiểu tóc', `<div class="cr-opts" data-s="hairFrom">${hairs.map(([id, label]) => `<button data-v="${id}">${label}</button>`).join('')}</div>`) : ''}
        ${realRow('hair', 'Màu tóc', sw('hair', REAL.hair, 'data-s'))}
        ${realRow('beard', 'Râu', '<div class="cr-opts" data-s="beard"><button data-v="1">Để râu</button><button data-v="0">Cạo</button></div>')}
        ${realRow('skin', 'Màu da', sw('skin', REAL.skin, 'data-s'))}
        ${realRow('top', 'Áo', sw('top', REAL.top, 'data-s'))}
        ${realRow('bottom', 'Quần/váy', sw('bottom', REAL.bottom, 'data-s'))}
        ${realRow('shoes', 'Giày', sw('shoes', REAL.shoes, 'data-s'))}
        <p class="cr-note">Ô kẻ sọc là màu gốc. Muốn đổi kiểu áo quần thì chọn người khác ở hàng Nhân vật.</p>
        </div>
        ${outfitOnly ? '' : `<div class="cr-row col"><span>Bạn tới Quy Nhơn vì…</span><div class="cr-opts" data-k="reason">${REASONS.map((r) => `<button data-v="${r.id}">${esc(r.text)}</button>`).join('')}</div></div>`}
        <div class="cr-actions"><button class="cr-rand">🎲 Ngẫu nhiên</button><button class="primary cr-ok">${outfitOnly ? 'Xong' : 'Lên tàu ra Quy Nhơn ▸'}</button></div>
      </div>
    </div>`;
  document.body.appendChild(root);
  const q = (s) => root.querySelector(s);

  // ---- xem trước 3D ----
  const canvas = q('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#fff6e8', '#6b5a44', 2.2));
  const sun = new THREE.DirectionalLight('#ffffff', 2.2); sun.position.set(2, 4, 3); scene.add(sun);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.75, 0.08, 40), new THREE.MeshStandardMaterial({ color: '#e9dcc3', roughness: 0.9 }));
  disc.position.y = -0.04; scene.add(disc);
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  cam.position.set(0, 1.2, 4.6); cam.lookAt(0, 0.88, 0);
  let person = null, yaw = 0.5, drag = null, raf = 0, ver = 0;
  const previews = new Map(); // mô hình đã nạp cho ô xem trước
  const setPerson = (p) => { if (person === p) return; if (person) scene.remove(person.root); person = p; person.root.rotation.y = yaw; scene.add(person.root); };
  const rebuild = async () => {
    const v = ++ver;
    q('.cr-block').hidden = !!model;
    q('.cr-real').hidden = !model;
    if (!model) { setPerson(createPerson({ ...look, backpack: '#6b5a44', shadow: false })); return; }
    if (!previews.has(model)) previews.set(model, people.create(model, { height: 1.7 }).catch(() => null));
    const p = await previews.get(model);
    if (v !== ver) return; // đã chọn cái khác trong lúc chờ
    if (!p) { model = ''; mark(); rebuild(); return; }
    // chỉ hiện những phần mô hình này có (vd. không có râu, không có giày riêng)
    const slots = p.slots?.() || [];
    root.querySelectorAll('.cr-real [data-slot]').forEach((row) => { row.hidden = !slots.includes(row.dataset.slot); });
    await p.restyle?.(realStyle());
    if (v !== ver) return;
    setPerson(p);
  };
  // kiểu tóc của chính mô hình đang chọn = tóc gốc
  const realStyle = () => ({ ...style, hairFrom: style.hairFrom === model ? '' : style.hairFrom });
  const resize = () => { const r = q('.cr-view').getBoundingClientRect(); renderer.setSize(r.width, r.height, false); cam.aspect = r.width / Math.max(1, r.height); cam.updateProjectionMatrix(); };
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (!drag) yaw += 0.006;
    if (person) { person.root.rotation.y = yaw; if (person.model) person.animate(0, 0); }
    renderer.render(scene, cam);
  };
  canvas.addEventListener('pointerdown', (e) => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (drag != null) { yaw += (e.clientX - drag) * 0.012; drag = e.clientX; } });
  canvas.addEventListener('pointerup', () => { drag = null; });
  addEventListener('resize', resize);

  // ---- chọn ----
  const mark = () => {
    root.querySelectorAll('.cr-sw[data-k]').forEach((box) => box.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === look[box.dataset.k])));
    root.querySelectorAll('.cr-sw[data-s]').forEach((box) => box.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === (style[box.dataset.s] || ''))));
    root.querySelectorAll('.cr-opts[data-k]').forEach((box) => box.querySelectorAll('button').forEach((b) => {
      const k = box.dataset.k, v = b.dataset.v;
      b.classList.toggle('on', k === 'skirt' ? (v === '1') === !!look.skirt : k === 'reason' ? v === reason : k === 'model' ? v === model : v === look[k]);
    }));
    root.querySelectorAll('.cr-opts[data-s]').forEach((box) => box.querySelectorAll('button').forEach((b) => {
      const k = box.dataset.s, v = b.dataset.v;
      b.classList.toggle('on', k === 'beard' ? (v === '1') === (style.beard !== false) : v === (style.hairFrom || model));
    }));
  };
  root.querySelectorAll('.cr-sw[data-k] button').forEach((b) => { b.onclick = () => { look[b.parentElement.dataset.k] = b.dataset.v; mark(); rebuild(); }; });
  root.querySelectorAll('.cr-sw[data-s] button').forEach((b) => { b.onclick = () => { style[b.parentElement.dataset.s] = b.dataset.v; mark(); rebuild(); }; });
  root.querySelectorAll('.cr-opts[data-s] button').forEach((b) => {
    b.onclick = () => {
      if (b.parentElement.dataset.s === 'beard') style.beard = b.dataset.v === '1';
      else style.hairFrom = b.dataset.v;
      mark(); rebuild();
    };
  });
  root.querySelectorAll('.cr-opts[data-k] button').forEach((b) => {
    b.onclick = () => {
      const k = b.parentElement.dataset.k;
      if (k === 'reason') reason = b.dataset.v;
      else if (k === 'model') model = b.dataset.v;
      else if (k === 'skirt') look.skirt = b.dataset.v === '1';
      else look[k] = b.dataset.v;
      mark(); rebuild();
    };
  });
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  q('.cr-rand').onclick = () => {
    if (model) {
      // giữ màu gốc khá thường xuyên cho tự nhiên
      const maybe = (a) => (Math.random() < 0.35 ? '' : pick(a.slice(1)));
      Object.assign(style, {
        hairFrom: Math.random() < 0.4 ? '' : pick(hairs)?.[0] || '', hair: maybe(REAL.hair), skin: Math.random() < 0.6 ? '' : pick(REAL.skin.slice(1)),
        top: maybe(REAL.top), bottom: maybe(REAL.bottom), shoes: maybe(REAL.shoes),
      });
    } else {
      Object.assign(look, { shirt: pick(SHIRTS), pants: pick(BOTTOMS), skin: pick(SKINS), hair: pick(HAIRS), hairStyle: pick(Object.keys(HAIR_STYLES)), skirt: Math.random() < 0.3 });
    }
    mark(); rebuild();
  };
  mark(); rebuild();
  requestAnimationFrame(() => { resize(); loop(); });

  return new Promise((resolve) => {
    q('.cr-ok').onclick = () => {
      if (!outfitOnly) name = (q('input').value || '').trim().slice(0, 16) || pick(NAMES);
      cancelAnimationFrame(raf);
      removeEventListener('resize', resize);
      renderer.dispose();
      root.remove();
      resolve({ name, look: { ...look }, style: realStyle(), reason, model });
    };
  });
}
