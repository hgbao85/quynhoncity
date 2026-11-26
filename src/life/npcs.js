// Nhân vật có tên trong chế độ "Ở Lại Quy Nhơn": dựng người, đồ đi kèm (tạp dề, máy ảnh, đàn),
// bảng tên nổi trên đầu, đi tới chỗ theo lịch sinh hoạt, quay mặt về phía người chơi, đi theo người chơi
// trong buổi hẹn (ngồi sau xe máy nếu người chơi đang chạy xe).
import * as THREE from 'three';
import { createPerson } from '../character.js';
import { groundHeight, blocked } from '../world/site.js';

const SHOW = 220, TAG = 38;

function tagTexture(text, color) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 112;
  const g = c.getContext('2d');
  g.font = 'bold 44px "Be Vietnam Pro", Arial, sans-serif';
  const w = Math.min(500, g.measureText(text).width + 56);
  g.fillStyle = 'rgba(20,28,48,.82)';
  g.beginPath(); g.roundRect((512 - w) / 2, 16, w, 76, 38); g.fill();
  g.fillStyle = color; g.beginPath(); g.arc((512 - w) / 2 + 30, 54, 9, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256 + 10, 56, 440);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function addProps(person, props) {
  const out = {};
  const hips = person.parts.hips;
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
  if (props.includes('apron')) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.56, 0.03), M('#7a5236'));
    a.position.set(0, 0.2, 0.2); hips.add(a);
  }
  if (props.includes('camera')) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.06), M('#26262b', { metalness: 0.3 })));
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 12).rotateX(Math.PI / 2), M('#111'));
    lens.position.z = 0.05; g.add(lens);
    g.position.set(0, 0.36, 0.22); hips.add(g);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.008, 4, 20, Math.PI), M('#5a3d2b'));
    strap.position.set(0, 0.42, 0.06); strap.rotation.set(0.3, 0, Math.PI); hips.add(strap);
  }
  if (props.includes('guitar')) {
    const g = new THREE.Group();
    const wood = M('#b5743b'), dark = M('#3b2616');
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.09, 16).rotateX(Math.PI / 2), wood); g.add(body);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.09, 16).rotateX(Math.PI / 2), wood); upper.position.y = 0.22; g.add(upper);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.05, 14), dark); hole.position.set(0, 0.1, 0.047); g.add(hole);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.46, 0.03), dark); neck.position.y = 0.55; g.add(neck);
    g.position.set(0.02, 0.28, 0.24); g.rotation.set(0, 0, 1.0);
    g.visible = false; hips.add(g);
    out.guitar = g;
  }
  return out;
}

export function createNPCs({ scene, grid, people, places, player, models = {} }) {
  // bắt toạ độ vào ô đi được gần nhất
  // ô va chạm 2 m nên mép nhà vẽ ra có thể lấn qua ô "trống" cạnh nó: chỗ đứng phải trống cả vòng 1,6 m xung quanh
  const CLEAR = [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6], [1.1, 1.1], [-1.1, 1.1], [1.1, -1.1], [-1.1, -1.1]];
  const snap = ([x, z]) => {
    const ok = (a, b) => CLEAR.every(([dx, dz]) => grid.walkable(a + dx, b + dz)) && !blocked(a, b);
    if (ok(x, z)) return [x, z];
    for (let r = 1; r < 90; r += 1) {
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + r; const nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r; if (ok(nx, nz)) return [nx, nz]; }
    }
    return [x, z];
  };
  for (const p of Object.values(places)) p.pos = snap(p.pos);

  const list = Object.entries(people).map(([id, def]) => {
    // mô hình Mixamo nếu có (people3d.js), không thì người dựng bằng khối có đồ đi kèm
    const person = models[id] || createPerson({ ...def.look });
    const props = person.model ? {} : addProps(person, def.props || []);
    const tagMat = new THREE.SpriteMaterial({ map: tagTexture(def.name, def.color), depthTest: true, transparent: true });
    const tag = new THREE.Sprite(tagMat);
    tag.scale.set(1.9, 0.42, 1);
    tag.position.y = (def.look.height || 1.7) + 0.42;
    person.root.add(tag);
    person.root.visible = false;
    scene.add(person.root);
    return {
      id, def, person, props, tag, tagText: def.name,
      pos: person.root.position, spot: null, override: null, follow: false, onBike: false,
      phase: Math.random() * 6, stuck: 0, activity: null, faceYaw: 0, talkTo: false,
    };
  });
  const byId = Object.fromEntries(list.map((n) => [n.id, n]));

  // chỗ đã bắt từ trước có thể bị nhà mới dựng chiếm (ô bản đồ tải sau): bắt lại
  const valid = (pos) => { if (!CLEAR.every(([dx, dz]) => grid.walkable(pos[0] + dx, pos[1] + dz))) { const [a, b] = snap(pos); pos[0] = a; pos[1] = b; } return pos; };
  const spotFor = (n, min) => {
    if (n.override) return { pos: valid(n.override.pos), activity: n.override.activity || null };
    for (const [a, b, place, activity] of n.def.schedule) {
      if (min >= a && min < b) {
        const base = places[place].pos, off = places[place].exact ? [0, 0] : n.def.offset || [0, 0];
        if (!n.spotCache || n.spotCache.place !== place) n.spotCache = { place, pos: snap([base[0] + off[0], base[1] + off[1]]) };
        return { pos: valid(n.spotCache.pos), activity: activity || null };
      }
    }
    return null;
  };

  const place = (n, x, z) => { n.pos.set(x, groundHeight(x, z), z); n.stuck = 0; };
  const V = new THREE.Vector3();

  function setTag(id, text) {
    const n = byId[id];
    if (!n || n.tagText === text) return;
    n.tagText = text;
    n.tag.material.map.dispose();
    n.tag.material.map = tagTexture(text, n.def.color);
    n.tag.material.needsUpdate = true;
  }

  function mountBike(n, on) {
    if (on === n.onBike) return;
    n.onBike = on;
    const pr = n.person.parts;
    if (on) {
      player.bike.add(n.person.root);
      n.person.root.position.set(0, n.person.model ? 0.75 : 0.32, -0.62); n.person.root.rotation.set(0, 0, 0);
      if (n.person.model) n.person.setPose('sit');
      n.person.animate(0, 0);
      pr.legL.rotation.x = pr.legR.rotation.x = -1.35;
      n.tag.visible = false;
    } else {
      scene.add(n.person.root);
      n.pos = n.person.root.position;
      const s = player.state;
      place(n, s.pos.x - Math.sin(s.facing) * 1.4 + Math.cos(s.facing) * 0.8, s.pos.z - Math.cos(s.facing) * 1.4 - Math.sin(s.facing) * 0.8);
      pr.legL.rotation.x = pr.legR.rotation.x = 0;
    }
  }

  function update(dt, ppos, min) {
    for (const n of list) {
      if (n.follow) { stepFollow(n, dt, ppos); continue; }
      if (n.onBike) mountBike(n, false);
      const sp = spotFor(n, min);
      const root = n.person.root;
      if (!sp) { root.visible = false; n.wasHidden = true; continue; }
      const far = n.pos.distanceTo(ppos) > SHOW;
      const [tx, tz] = sp.pos;
      const d = Math.hypot(tx - n.pos.x, tz - n.pos.z);
      // ở xa người chơi, mới hiện ra, hoặc kẹt lâu: đặt thẳng vào chỗ
      if (n.wasHidden || far || n.stuck > 3 || d > 160) { if (d > 0.3) place(n, tx, tz); n.wasHidden = false; }
      root.visible = !far;
      if (far) continue;
      n.activity = sp.activity;
      if (n.props.guitar) n.props.guitar.visible = sp.activity === 'guitar';
      let moving = false;
      if (d > 0.6) {
        // đi bộ tới chỗ theo lịch
        const sp1 = 1.5 * dt;
        V.set(tx - n.pos.x, 0, tz - n.pos.z).normalize().multiplyScalar(Math.min(sp1, d));
        const nx = n.pos.x + V.x, nz = n.pos.z + V.z;
        if (grid.walkable(nx, nz)) { n.pos.x = nx; n.pos.z = nz; n.pos.y = groundHeight(nx, nz); n.faceYaw = Math.atan2(V.x, V.z); moving = true; }
        else n.stuck += dt;
      }
      animate(n, dt, moving ? 1.5 : 0, ppos);
    }
  }

  function animate(n, dt, speed, ppos) {
    const root = n.person.root;
    const dp = Math.hypot(ppos.x - n.pos.x, ppos.z - n.pos.z);
    if (speed < 0.1 && (dp < 7 || n.talkTo)) n.faceYaw = Math.atan2(ppos.x - n.pos.x, ppos.z - n.pos.z); // quay về phía người chơi
    let dy = n.faceYaw - root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    root.rotation.y += dy * Math.min(1, dt * 6);
    if (n.person.model) {
      // mô hình: nói chuyện / đàn / đứng / đi theo tốc độ
      const pose = speed > 0.1 ? null : n.talkTo && n.person.has('talk') ? 'talk' : n.activity === 'guitar' && n.person.has('guitar') ? 'guitar' : null;
      n.person.setPose(pose);
      n.person.animate(0, speed > 0.1 ? Math.min(1, speed / 6.2) * 0.8 + 0.25 : 0);
    } else if (speed > 0.1) { n.phase += speed * dt * 2.6; n.person.animate(n.phase, Math.min(1, speed / 6.2) * 0.8 + 0.25); }
    else {
      n.person.animate(0, 0);
      const pr = n.person.parts, t = performance.now() / 1000 + n.phase;
      if (n.activity === 'guitar') {
        pr.armL.rotation.set(-1.0, 0, 0.5); pr.armR.rotation.set(-0.7 + Math.sin(t * 9) * 0.08, 0, -0.35);
      } else {
        // đứng thở nhẹ, tay đung đưa
        pr.armL.rotation.x = Math.sin(t * 1.3) * 0.05; pr.armR.rotation.x = -Math.sin(t * 1.3) * 0.05;
        pr.hips.position.y = 0.92 + Math.sin(t * 2) * 0.006;
      }
    }
    n.tag.visible = dp < TAG && !n.onBike;
  }

  // đi theo người chơi (buổi hẹn): đứng chếch phía sau bên phải; người chơi lên xe thì ngồi sau
  function stepFollow(n, dt, ppos) {
    const s = player.state;
    if (player.riding()) { mountBike(n, true); if (n.person.model) n.person.animate(0, 0); return; }
    if (n.onBike) mountBike(n, false);
    const root = n.person.root;
    root.visible = true;
    if (n.props.guitar) n.props.guitar.visible = false;
    n.activity = null;
    const tx = ppos.x - Math.sin(s.facing) * 1.3 + Math.cos(s.facing) * 0.9;
    const tz = ppos.z - Math.cos(s.facing) * 1.3 - Math.sin(s.facing) * 0.9;
    const d = Math.hypot(tx - n.pos.x, tz - n.pos.z);
    if (d > 22) { const [x, z] = snap([tx, tz]); place(n, x, z); }
    let speed = 0;
    if (d > 0.5) {
      speed = Math.min(6.6, Math.max(1.2, d * 2.2));
      V.set(tx - n.pos.x, 0, tz - n.pos.z).normalize().multiplyScalar(Math.min(speed * dt, d));
      const nx = n.pos.x + V.x, nz = n.pos.z + V.z;
      if (grid.walkable(nx, nz)) { n.pos.x = nx; n.pos.z = nz; }
      else { n.stuck += dt; if (n.stuck > 1.5) { const [x, z] = snap([tx, tz]); place(n, x, z); } }
      n.pos.y = groundHeight(n.pos.x, n.pos.z);
      n.faceYaw = Math.atan2(V.x, V.z);
    }
    animate(n, dt, speed > 0.4 ? speed : 0, ppos);
  }

  // người gần nhất đang hiện trong bán kính r
  function nearest(ppos, r = 3.2) {
    let best = null, bd = r;
    for (const n of list) {
      if (!n.person.root.visible || n.onBike) continue;
      const d = Math.hypot(ppos.x - n.pos.x, ppos.z - n.pos.z);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  return {
    list, byId, update, nearest, setTag, snap,
    setOverride(id, placeKeyOrPos, activity) {
      const n = byId[id];
      if (!placeKeyOrPos) { n.override = null; return; }
      const key = typeof placeKeyOrPos === 'string' ? placeKeyOrPos : null;
      const pos = key ? places[key].pos : placeKeyOrPos;
      // vị trí tự do (ví dụ chỗ người chơi đang đứng) hoặc chỗ cố định: không lệch
      const off = key && !places[key].exact ? n.def.offset || [0, 0] : [0, 0];
      n.override = { pos: snap([pos[0] + off[0] * 0.5, pos[1] + off[1] * 0.5]), activity };
    },
    setFollow(id, on) { const n = byId[id]; n.follow = on; if (!on) mountBike(n, false); },
    teleport(id, x, z) { const n = byId[id]; const [a, b] = snap([x, z]); place(n, a, b); n.wasHidden = false; },
    where(id, min) { const n = byId[id]; const sp = spotFor(n, min); return sp ? sp.pos : null; },
  };
}
