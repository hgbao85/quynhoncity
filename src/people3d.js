// Người 3D giống thật (mô hình Mixamo có khung xương + hoạt ảnh) cho người chơi và nhân vật có tên.
//
// File đặt trong public/models/people/ (xem README.md trong thư mục đó):
//   raw/<tên>.fbx        file FBX tải thẳng từ Mixamo (không đưa lên git, chỉ dùng khi chạy trên máy)
//   <tên>.glb            bản đã nén (nếu có thì được ưu tiên)
//   people.json          danh sách file đang có (tạo bằng: npm run people)
// Nhân vật: player-1…player-6 (để người chơi chọn), dibay, loc, maian, khoi, tuan
// Hoạt ảnh (Mixamo, "Without Skin"): anim-idle, anim-walk, anim-run, anim-talk, anim-wave, anim-sit, anim-guitar
//
// Không có file nào thì trả về null: game dùng người dựng bằng khối như cũ.
// Người tạo ra có cùng giao diện với createPerson() (root, animate(phase, amp), parts) để thay thế trực tiếp.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

const BASE = '/models/people/';
// "mixamorig:Hips", "mixamorig1:Hips", "mixamorigHips" → "Hips"
const boneName = (n) => n.replace(/^mixamorig\d*:?/, '');
const trackName = (n) => { const i = n.lastIndexOf('.'); return boneName(n.slice(0, i)) + n.slice(i); };

let gltf, fbx;
async function loadAny(url) {
  if (url.endsWith('.glb') || url.endsWith('.gltf')) {
    gltf ||= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const g = await gltf.loadAsync(url);
    g.scene.animations = g.animations;
    return g.scene;
  }
  fbx ||= new FBXLoader();
  return fbx.loadAsync(url);
}

// đổi vật liệu Phong của FBX sang vật liệu chuẩn (ánh sáng ngày/đêm, sương mù giống phần còn lại của game)
function standardize(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = false;
    o.frustumCulled = false; // khung bao của mesh có xương không theo động tác, dễ bị ẩn nhầm
    const conv = (m) => {
      if (m.isMeshStandardMaterial) { if (m.map) m.map.colorSpace = THREE.SRGBColorSpace; return m; }
      if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
      const cut = m.transparent || m.alphaMap || /hair|lash|brow/i.test(m.name);
      return new THREE.MeshStandardMaterial({
        name: m.name, map: m.map || null, normalMap: m.normalMap || null, color: m.map ? '#ffffff' : m.color,
        roughness: 0.78, metalness: 0, alphaTest: cut ? 0.45 : 0, transparent: false, side: cut ? THREE.DoubleSide : THREE.FrontSide,
      });
    };
    o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
  });
}

function hipsOf(root) { let h = null; root.traverse((o) => { if (!h && o.isBone && boneName(o.name) === 'Hips') h = o; }); return h; }
// FBXLoader nhân đôi xương dùng chung cho nhiều mesh thành chuỗi lồng nhau (Head, Head_1, Head_2…, cùng vị trí):
// so tên xương sau khi bỏ hậu tố _số; bonesOf lấy xương ngoài cùng (xương mà hoạt ảnh điều khiển)
const canon = (n) => n.replace(/_\d+$/, '');
const bonesOf = (root) => { const b = {}; root.traverse((o) => { if (o.isBone && !b[canon(o.name)]) b[canon(o.name)] = o; }); return b; };

// Khung bao phần đầu (đỉnh da gắn gần như hoàn toàn vào xương Head), tính trong hệ toạ độ của xương Head.
// Dùng để ướm tóc của nhân vật này sang đầu nhân vật khác.
const headBoxCache = new WeakMap();
function headBox(root) {
  if (headBoxCache.has(root)) return headBoxCache.get(root);
  let box = null;
  root.traverse((o) => {
    if (box || !o.isSkinnedMesh || o.userData.slot !== 'skin') return;
    const hi = o.skeleton.bones.findIndex((b) => canon(b.name) === 'Head');
    const pos = o.geometry.getAttribute('position'), si = o.geometry.getAttribute('skinIndex'), sw = o.geometry.getAttribute('skinWeight');
    if (hi < 0 || !pos || !si || !sw) return;
    const inv = o.skeleton.boneInverses[hi], v = new THREE.Vector3(), b = new THREE.Box3();
    for (let i = 0; i < pos.count; i++) {
      let w = 0;
      for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === hi) w += sw.getComponent(i, k);
      if (w > 0.9) b.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(inv));
    }
    if (!b.isEmpty()) box = b;
  });
  headBoxCache.set(root, box);
  return box;
}

// ---- phân loại từng mesh của nhân vật Mixamo theo tên: tóc, áo, quần/váy, giày, da ----
const SLOTS = [
  ['lash', /lash|lass/i],
  ['beard', /beard|mustache/i],
  ['hair', /hair/i],
  ['shoes', /shoe|sneaker|heel|boot|sock|sandal/i],
  ['bottom', /pant|short|bottom|skirt|jean|trouser|legging/i],
  ['top', /shirt|top|sweater|hoodie|suit|cloth|collar|jacket|coat|dress|vest/i],
  ['skin', /body/i],
];
function slotOf(mesh) {
  for (const [k, re] of SLOTS) if (re.test(mesh.name)) return k;
  // mesh gộp nhiều phần (vd. Lewis): chỉ nhận ra phần tóc qua tên vật liệu
  return /hair/i.test(mesh.material?.name || '') ? 'hair' : null;
}

// ---- đổi màu trên ảnh texture gốc (giữ nếp vải, sợi tóc) ----
// Mỗi mesh đo màu trung bình (tuyến tính) của vùng ảnh nó dùng; shader thay màu đó bằng màu đã chọn:
//  - quần áo, tóc: lấy độ sáng từng điểm so với độ sáng trung bình, nhân với màu mới
//  - da: nhân từng kênh theo tỉ lệ màu mới / màu cũ, giữ nguyên lòng trắng mắt, răng (điểm sáng, nhạt màu)
const RECOLOR = /* glsl */`
#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D( map, vMapUv );
  if ( uRcAmt > 0.0 ) {
    const vec3 W = vec3( 0.2126, 0.7152, 0.0722 );
    float l = dot( sampledDiffuseColor.rgb, W ), lr = max( dot( uRcRef, W ), 0.015 );
    vec3 rc;
    if ( uRcMode > 0.5 ) {
      rc = sampledDiffuseColor.rgb * uRcTint / max( uRcRef, vec3( 0.015 ) );
      float sat = max( max( sampledDiffuseColor.r, sampledDiffuseColor.g ), sampledDiffuseColor.b ) - min( min( sampledDiffuseColor.r, sampledDiffuseColor.g ), sampledDiffuseColor.b );
      rc = mix( rc, sampledDiffuseColor.rgb, smoothstep( lr * 1.7, lr * 2.6, l ) * ( 1.0 - smoothstep( 0.08, 0.25, sat ) ) );
    } else {
      rc = uRcTint * mix( 1.0, clamp( l / lr, 0.0, 1.9 ), uRcDetail );
    }
    sampledDiffuseColor.rgb = mix( sampledDiffuseColor.rgb, min( rc, vec3( 1.0 ) ), uRcAmt );
  }
  diffuseColor *= sampledDiffuseColor;
#endif`;
function recolorMaterial(src) {
  const m = src.clone();
  const u = { uRcTint: { value: new THREE.Color(1, 1, 1) }, uRcRef: { value: new THREE.Color(0.5, 0.5, 0.5) }, uRcAmt: { value: 0 }, uRcMode: { value: 0 }, uRcDetail: { value: 0.85 } };
  m.userData.rc = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = 'uniform vec3 uRcTint;\nuniform vec3 uRcRef;\nuniform float uRcAmt;\nuniform float uRcMode;\nuniform float uRcDetail;\n'
      + sh.fragmentShader.replace('#include <map_fragment>', RECOLOR);
  };
  m.customProgramCacheKey = () => 'qn-recolor-1';
  return m;
}
const srgbToLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const pixelCache = new WeakMap(); // ảnh → ImageData
function pixelsOf(tex) {
  const img = tex?.image;
  if (!img || !(img.width > 0)) return null;
  let d = pixelCache.get(img);
  if (!d) {
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    d = g.getImageData(0, 0, c.width, c.height);
    pixelCache.set(img, d);
  }
  return d;
}
const meanCache = new WeakMap(); // geometry → { nhóm tam giác → màu trung bình }
// group: nhóm tam giác (mesh tách áo/quần), bỏ trống thì đo cả mesh
function meanColor(mesh, tex, group) {
  const geo = mesh.geometry, key = group ? group.start : -1;
  let cache = meanCache.get(geo);
  if (!cache) meanCache.set(geo, (cache = new Map()));
  if (cache.has(key)) return cache.get(key);
  let out = null;
  const uv = geo.getAttribute('uv'), d = pixelsOf(tex);
  if (uv && d) {
    tex.updateMatrix();
    const idx = group && geo.index ? geo.index.array.subarray(group.start, group.start + group.count) : null;
    const total = idx ? idx.length : uv.count;
    const p = new THREE.Vector2(), step = Math.max(1, Math.floor(total / 5000));
    let r = 0, g = 0, b = 0, n = 0;
    for (let j = 0; j < total; j += step) {
      const i = idx ? idx[j] : j;
      p.set(uv.getX(i), uv.getY(i)).applyMatrix3(tex.matrix);
      const x = p.x - Math.floor(p.x); let y = p.y - Math.floor(p.y);
      if (tex.flipY) y = 1 - y;
      const k = (Math.min(d.height - 1, (y * d.height) | 0) * d.width + Math.min(d.width - 1, (x * d.width) | 0)) * 4;
      const a = d.data[k + 3] / 255;
      if (a < 0.5) continue;
      r += srgbToLin(d.data[k] / 255) * a; g += srgbToLin(d.data[k + 1] / 255) * a; b += srgbToLin(d.data[k + 2] / 255) * a; n += a;
    }
    if (n > 0) out = new THREE.Color(r / n, g / n, b / n);
  }
  cache.set(key, out);
  return out;
}

// Nhân vật chỉ có một mesh quần áo liền (vd. áo nỉ + quần short chung một mesh): tách tam giác dưới hông
// thành nhóm "quần" để đổi màu áo và quần riêng. Vị trí đỉnh tính theo tư thế gốc (qua xương có trọng số).
function splitOutfit(obj) {
  const meshes = [];
  obj.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); });
  if (meshes.some((m) => m.userData.slot === 'bottom')) return;
  const cloth = meshes.find((m) => m.userData.slot === 'top' && m.geometry.index && !Array.isArray(m.material));
  if (!cloth) return;
  const g = cloth.geometry, pos = g.getAttribute('position'), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight');
  const { bones, boneInverses } = cloth.skeleton;
  const hips = bones.find((b) => canon(b.name) === 'Hips');
  if (!hips || !si || !sw) return;
  const hipsY = new THREE.Vector3().setFromMatrixPosition(hips.matrixWorld).y;
  const mats = bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, boneInverses[i]));
  const y = new Float32Array(pos.count), v = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    t.set(0, 0, 0);
    for (let k = 0; k < 4; k++) {
      const w = sw.getComponent(i, k);
      if (w > 0) t.addScaledVector(v.fromBufferAttribute(pos, i).applyMatrix4(mats[si.getComponent(i, k)]), w);
    }
    y[i] = t.y;
  }
  const idx = g.index.array, top = [], bot = [];
  for (let j = 0; j < idx.length; j += 3) {
    const a = idx[j], b = idx[j + 1], c = idx[j + 2];
    ((y[a] + y[b] + y[c]) / 3 < hipsY ? bot : top).push(a, b, c);
  }
  if (bot.length < 300 || top.length < 300) return; // không phải bộ áo + quần
  const ng = g.clone();
  ng.setIndex([...top, ...bot]);
  ng.clearGroups(); ng.addGroup(0, top.length, 0); ng.addGroup(top.length, bot.length, 1);
  cloth.geometry = ng;
  cloth.material = [cloth.material, cloth.material];
  cloth.userData.split = true;
}

export async function loadPeople() {
  let man;
  try {
    const r = await fetch(BASE + 'people.json', { cache: 'no-store' });
    if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) return null;
    man = await r.json();
  } catch { return null; }
  const chars = man.characters || {};
  if (!Object.keys(chars).length) return null;

  // ---- hoạt ảnh: nạp một lần, dùng chung cho mọi nhân vật (cùng khung xương Mixamo) ----
  const clips = {};
  await Promise.all(Object.entries(man.clips || {}).map(async ([name, file]) => {
    try {
      const obj = await loadAny(BASE + file);
      const src = obj.animations?.[0];
      if (!src) return;
      const clip = src.clone();
      clip.name = name;
      for (const t of clip.tracks) t.name = trackName(t.name);
      // chỉ giữ vị trí của Hips (nhún lên xuống); bỏ vị trí các xương khác cho khỏi lệch tỉ lệ
      clip.tracks = clip.tracks.filter((t) => !t.name.endsWith('.position') || t.name === 'Hips.position');
      // giữ hông tại chỗ (phòng khi tải hoạt ảnh quên đánh dấu "In Place"): x, z cố định theo khung đầu
      for (const t of clip.tracks) if (t.name === 'Hips.position') for (let i = 3; i < t.values.length; i += 3) { t.values[i] = t.values[0]; t.values[i + 2] = t.values[2]; }
      const h = hipsOf(obj);
      clip.userData = { hipsY: h ? h.position.y : 100 };
      clips[name] = clip;
    } catch (e) { console.warn('[people] không nạp được hoạt ảnh', file, e); }
  }));
  console.info(`[people] ${Object.keys(chars).length} nhân vật, hoạt ảnh: ${Object.keys(clips).join(', ') || '(không có)'}`);

  const bases = new Map();
  async function base(id) {
    if (!bases.has(id)) bases.set(id, loadAny(BASE + chars[id]).then((obj) => {
      obj.traverse((o) => { if (o.isBone) o.name = boneName(o.name); });
      standardize(obj);
      obj.traverse((o) => { if (o.isMesh) o.userData.slot = slotOf(o); });
      obj.animations = [];
      obj.updateMatrixWorld(true);
      splitOutfit(obj);
      return obj;
    }));
    return bases.get(id);
  }

  async function create(id, { height = 1.7 } = {}) {
    if (!chars[id]) return null;
    const src = await base(id);
    const model = cloneSkinned(src);
    // tỉ lệ theo chiều cao (FBX của Mixamo tính bằng cm)
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model, true);
    const h = Math.max(0.01, box.max.y - box.min.y);
    model.scale.multiplyScalar(height / h);
    model.position.y -= box.min.y * (height / h);
    const root = new THREE.Group();
    root.add(model);

    const mixer = new THREE.AnimationMixer(model);
    const hips = hipsOf(model);
    const actions = {};
    for (const [name, c] of Object.entries(clips)) {
      const clip = c.clone();
      // nhún hông theo tỉ lệ khung xương của nhân vật này
      const k = hips && c.userData.hipsY ? hips.position.y / c.userData.hipsY : 1;
      for (const t of clip.tracks) if (t.name === 'Hips.position') for (let i = 0; i < t.values.length; i++) t.values[i] *= k;
      actions[name] = mixer.clipAction(clip);
    }
    let cur = null, forced = null, last = performance.now();
    const play = (name, fade = 0.25) => {
      const a = actions[name] || actions.idle;
      if (!a || a === cur) return;
      a.reset().setEffectiveWeight(1).fadeIn(fade).play();
      if (cur) cur.fadeOut(fade);
      cur = a;
    };
    play('idle', 0);

    // các "khớp" giả: chỗ gọi cũ (xe máy, đàn, thở) xoay chúng cũng không sao
    const dummy = () => new THREE.Object3D();
    const parts = { hips: dummy(), armL: dummy(), armR: dummy(), legL: dummy(), legR: dummy(), head: dummy() };

    // ---- đổi màu, kiểu tóc ----
    const own = []; // [mesh, slot] của chính nhân vật
    model.traverse((o) => { if (o.isMesh && o.userData.slot) own.push(o); });
    const myBones = bonesOf(model);
    const borrowed = new Map(); // id nhân vật cho mượn tóc → các mesh tóc đã gắn vào đầu nhân vật này
    // color: một màu cho cả mesh, hoặc mảng màu theo từng vật liệu (mesh áo + quần đã tách); rỗng = màu gốc
    const paint = (mesh, color, mode = 0) => {
      const colors = [].concat(color);
      if (![].concat(mesh.material).every((m) => m.userData.rc)) {
        if (!colors.some(Boolean)) return; // chưa từng đổi màu: giữ vật liệu dùng chung
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(recolorMaterial) : recolorMaterial(mesh.material);
      }
      [].concat(mesh.material).forEach((m, i) => {
        const c = colors[Math.min(i, colors.length - 1)];
        const u = m.userData.rc, ref = c && meanColor(mesh, m.map, Array.isArray(mesh.material) ? mesh.geometry.groups[i] : null);
        u.uRcAmt.value = ref ? 1 : 0;
        if (!ref) return;
        u.uRcTint.value.set(c); u.uRcRef.value.copy(ref); u.uRcMode.value = mode;
        u.uRcDetail.value = mode ? 1 : 0.85;
      });
    };
    // gắn tóc của nhân vật khác: ướm khung bao đầu của nhân vật gốc vào khung bao đầu nhân vật này
    // (trong hệ toạ độ xương Head), rồi gắn từng đỉnh vào xương cùng tên
    async function borrowHair(srcId) {
      if (borrowed.has(srcId)) return borrowed.get(srcId);
      const src = await base(srcId);
      const sb = bonesOf(src);
      // A: hệ xương Head của nhân vật gốc → hệ xương Head của nhân vật này
      const A = new THREE.Matrix4();
      const sBox = headBox(src), tBox = headBox(await base(id));
      if (sBox && tBox) {
        const sc = sBox.getCenter(new THREE.Vector3()), tc = tBox.getCenter(new THREE.Vector3());
        const ss = sBox.getSize(new THREE.Vector3()), ts = tBox.getSize(new THREE.Vector3());
        const k = new THREE.Vector3(ts.x / ss.x, ts.y / ss.y, ts.z / ss.z).multiplyScalar(1.03);
        A.makeTranslation(tc.x, tc.y, tc.z).multiply(new THREE.Matrix4().makeScale(k.x, k.y, k.z)).multiply(new THREE.Matrix4().makeTranslation(-sc.x, -sc.y, -sc.z));
      } else {
        const sLen = sb.HeadTop_End?.position.length() || 0, tLen = myBones.HeadTop_End?.position.length() || 0;
        const r = sLen && tLen ? (tLen / sLen) * 1.02 : 1;
        A.makeScale(r, r, r);
      }
      // cùng phép ướm đó, viết trong hệ toàn cục (tư thế gốc) của nhân vật gốc
      const J = sb.Head?.matrixWorld || new THREE.Matrix4();
      const F = J.clone().multiply(A).multiply(J.clone().invert());
      const list = [];
      src.traverse((o) => {
        if (!o.isSkinnedMesh || o.userData.slot !== 'hair') return;
        const bones = [], inv = [];
        o.skeleton.bones.forEach((b, i) => {
          const t = myBones[canon(b.name)] || myBones.Head;
          bones.push(t);
          // vị trí đỉnh trong hệ toạ độ xương của nhân vật gốc (sau khi co giãn quanh đầu) → gắn sang xương cùng tên
          inv.push(b.matrixWorld.clone().invert().multiply(F).multiply(b.matrixWorld).multiply(o.skeleton.boneInverses[i]));
        });
        const m = o.clone();
        m.material = Array.isArray(o.material) ? o.material.map(recolorMaterial) : recolorMaterial(o.material);
        m.bind(new THREE.Skeleton(bones, inv), o.bindMatrix);
        m.userData.slot = 'hair';
        m.visible = false;
        model.add(m);
        list.push(m);
      });
      borrowed.set(srcId, list);
      return list;
    }
    let styleVer = 0;
    // style: { top, bottom, shoes, hair, skin: '#màu' hoặc rỗng (màu gốc), hairFrom: id nhân vật (rỗng: tóc gốc), beard: false để cạo râu }
    async function restyle(style = {}) {
      const v = ++styleVer;
      const from = style.hairFrom && style.hairFrom !== id && chars[style.hairFrom] ? style.hairFrom : '';
      let swapped = [];
      if (from) { try { swapped = await borrowHair(from); } catch (e) { console.warn('[people] không mượn được tóc', from, e); } }
      if (v !== styleVer) return; // đã đổi kiểu khác trong lúc chờ
      for (const [k, list] of borrowed) for (const m of list) { m.visible = k === from && swapped.length > 0; if (m.visible) paint(m, style.hair); }
      for (const o of own) {
        const s = o.userData.slot;
        if (s === 'hair') { o.visible = !swapped.length; paint(o, style.hair); }
        else if (s === 'beard') { o.visible = style.beard !== false; paint(o, style.hair); }
        else if (s === 'skin') paint(o, style.skin, 1);
        else if (s === 'top' && o.userData.split) paint(o, [style.top, style.bottom]);
        else if (s === 'top' || s === 'bottom' || s === 'shoes') paint(o, style[s]);
      }
    }
    const slots = [...new Set(own.flatMap((o) => (o.userData.split ? [o.userData.slot, 'bottom'] : [o.userData.slot])))];

    return {
      root, model: true, parts, meshes: {}, colors: {}, height,
      slots: () => slots,
      restyle,
      has: (name) => !!actions[name],
      // giữ một động tác (ngồi xe, nói chuyện, đàn…); null: trở lại đứng/đi/chạy theo tốc độ
      setPose(name) { forced = name && actions[name] ? name : null; },
      // amp: 0 đứng, ~0.6 đi, ~1 chạy (giống createPerson)
      animate(phase, amp) {
        const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
        if (forced) play(forced);
        else if (amp < 0.05) play('idle');
        else if (amp > 0.92 && actions.run) play('run');
        else play('walk');
        if (cur && !forced) {
          const n = cur.getClip().name;
          cur.timeScale = n === 'walk' ? THREE.MathUtils.clamp(amp / 0.62, 0.6, 1.5) : n === 'run' ? THREE.MathUtils.clamp(amp, 0.8, 1.3) : 1;
        }
        mixer.update(dt);
      },
    };
  }

  return {
    has: (id) => !!chars[id],
    ids: () => Object.keys(chars),
    playerIds: () => Object.keys(chars).filter((k) => k.startsWith('player')).sort(),
    clips: () => Object.keys(clips),
    create,
  };
}
