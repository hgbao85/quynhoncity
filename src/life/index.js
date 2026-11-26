// Chế độ "Ở Lại Quy Nhơn": sống ở Quy Nhơn, đi làm ở Cà phê Sóng, kết bạn, hẹn hò.
// Gồm: đồng hồ trong game (ngày, giờ), tiền, năng lượng, nhân vật có lịch sinh hoạt, hội thoại có lựa chọn,
// tặng quà, tin nhắn và lời mời hẹn trên điện thoại, buổi hẹn (đi cùng nhau, chụp ảnh, tỏ tình), lưu game.
import './life.css';
import { PLACES, PEOPLE, ITEMS, SHIFTS, NARRATION, INTROS, TALKS, SMALLTALK, DATES, MISSED, DECLINED, MORNING, REASONS, ME } from './content.js';
import { mountHUD, createDialogue, createSheet, createFade, money, hhmm, esc } from './ui.js';
import { createNPCs } from './npcs.js';
import { buildCafe, buildHome, buildShop, buildBeacon } from './props.js';
import { playShift } from './work.js';
import { openCreator } from './creator.js';
import { createPhone } from './phone.js';
import { loadPeople } from '../people3d.js';
import { LANDMARKS } from '../world/landmark-sites.js';

const LANDMARK_STATION = (() => { const l = LANDMARKS.find((x) => x.id === 'station'); return [l.x, l.z]; })();
import { ROAD, SEA, BUILDING } from '../world/geo.js';
import { track } from '../stats.js';

export const SAVE_KEY = 'qn3d-life-v1';
const params = new URLSearchParams(location.search);
const RATE = +(params.get('rate') || 0.75); // phút trong game cho mỗi giây thật
const BASE_DATE = Date.UTC(2026, 5, 1); // ngày 1: 1/6, mùa hè nắng đẹp
const WEEK = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const ROMANCE = ['maian', 'khoi'];
const DRAIN = 4 / 60; // năng lượng mất mỗi phút trong game

const GIFT = {
  love: { dibay: 'Trời ơi, con mua chi cho tốn! Mà dì thích lắm, cảm ơn con.', loc: '…Cái này anh thích thật. Cảm ơn em.', maian: 'Sao bạn biết mình thích cái này? Cảm ơn nhiều lắm!', khoi: 'Trời, đúng món tui mê! Bồ hiểu tui ghê.', tuan: 'Ui, đúng gu tui luôn! Cảm ơn nghen!' },
  like: { dibay: 'Dễ thương quá, cảm ơn con.', loc: 'Được đó. Cảm ơn em.', maian: 'Dễ thương ghê, cảm ơn nha.', khoi: 'Ngon lành! Cảm ơn bồ.', tuan: 'Cảm ơn nghen, quý quá!' },
  meh: { dibay: 'Cảm ơn con nghe.', loc: 'Cảm ơn em.', maian: 'Cảm ơn bạn nha.', khoi: 'Cảm ơn nghen.', tuan: 'Cảm ơn nha!' },
  hate: { dibay: 'Ờ… cảm ơn con. Mà cái này dì không dùng tới.', loc: 'Cảm ơn. Nhưng anh không hợp cái này lắm.', maian: 'Mẹ mình gói nem bán, mình ăn từ nhỏ tới ngán luôn… Nhưng cảm ơn bạn nha.', khoi: 'Ơ… tui đọc thơ là ngủ gục liền á. Cảm ơn bồ nha.', tuan: 'Hoa hả? Tui biết cắm vô đâu giờ… Cảm ơn nghen.' },
};
const OTHER_CONGRATS = {
  maian: 'Nghe nói bạn với Khôi… Chúc mừng nha. Mình vẫn ghé quán đọc sách mỗi tối đó 🙂',
  khoi: 'Tui nghe Tuấn kể hết rồi. Chúc mừng bồ nghen! Vẫn ra quảng trường nghe tui đàn nha 🎸',
};

export function readSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch { return null; } }

function freshState() {
  return {
    v: 1, profile: null, day: 1, min: 940, money: 500000, energy: 92, stage: 0,
    aff: Object.fromEntries(Object.keys(PEOPLE).map((id) => [id, 0])), met: {}, talked: {}, gifted: {}, topics: {}, known: {},
    inv: {}, dates: Object.fromEntries(ROMANCE.map((id) => [id, { done: 0, nextT: 0, blocked: false }])), invite: null, pending: {},
    partner: null, ended: false, memories: [], shiftsDone: {}, shifts: 0, earned: 0,
    msgs: {}, unread: {}, ledger: [], pos: null, ateAt: -999, coffeeAt: -999, firstShiftDone: false,
  };
}

export async function createLife({ scene, player, grid, tiles, ui, audio, travel, fresh, uiBlocked }) {
  const saved = fresh ? null : readSave();
  const S = saved ? { ...freshState(), ...saved } : freshState();
  const T = () => (S.day - 1) * 1440 + S.min;
  const hearts = (id) => Math.max(0, Math.min(5, Math.floor((S.aff[id] || 0) / 20)));
  const sfx = (k) => audio?.sfx?.(k);
  const persist = () => { try { const p = player.state.pos; S.pos = [p.x, p.z]; localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch { /* bộ nhớ đầy */ } };

  // ---- người 3D giống thật (Mixamo, nếu đã tải về public/models/people) ----
  const people = await loadPeople().catch((e) => { console.warn('[people]', e); return null; });
  const makeModel = async (id, height) => { try { return people?.has(id) ? await people.create(id, { height }) : null; } catch (e) { console.warn('[people] lỗi nạp', id, e); return null; } };

  // ---- nhân vật người chơi ----
  let creatorOpen = false;
  if (!S.profile) {
    creatorOpen = true;
    const prof = await openCreator({ people });
    creatorOpen = false;
    S.profile = prof;
    const bonus = REASONS.find((r) => r.id === prof.reason)?.bonus;
    if (bonus) S.aff[bonus] += 8;
    track('life-start', { reason: prof.reason, model: prof.model || '' });
  }
  // người chơi: mô hình đã chọn (nếu có file), không thì người khối theo màu đã chọn
  async function applyLook() {
    const m = S.profile.model ? await makeModel(S.profile.model, 1.7) : null;
    if (m) { await m.restyle?.(S.profile.style || {}); player.setPerson(m); } else player.setLook(S.profile.look);
  }
  await applyLook();
  const nameOf = (id) => (id === 'me' ? S.profile.name : PEOPLE[id]?.name);
  const fill = (t) => String(t).replaceAll('{name}', S.profile.name);

  // ---- giao diện ----
  document.body.classList.add('life');
  const dlg = createDialogue();
  const sheet = createSheet();
  const fade = createFade();
  const hud = mountHUD({ onPhone: () => togglePhone(), onAction: () => doAction() });

  // ---- thế giới: nhân vật, quầy cà phê, nhà trọ, sạp quà ----
  // Nhà ống chỉ được ghi vào lưới va chạm khi ô bản đồ chứa nó được dựng (và giữ nguyên sau đó).
  // Dựng trước các ô quanh những chỗ quan trọng để đặt người, quầy, cổng không lọt vào trong nhà.
  {
    const centers = [];
    for (const p of Object.values(PLACES)) if (!centers.some((c) => Math.hypot(c[0] - p.pos[0], c[1] - p.pos[1]) < 200)) centers.push(p.pos);
    await Promise.all(centers.map(([x, z]) => tiles.loadAround({ x, z }, 40)));
  }
  const models = {};
  await Promise.all(Object.keys(PEOPLE).map(async (id) => { const m = await makeModel(id, PEOPLE[id].look.height || 1.7); if (m) models[id] = m; }));
  const npcs = createNPCs({ scene, grid, people: PEOPLE, places: PLACES, player, models });
  // đặt đồ dựng ở chỗ không phải lòng đường, quay mặt ra phía đường gần nhất
  const propSpot = ([x, z]) => {
    const good = (a, b) => { const v = grid.get(a, b); return v !== ROAD && v !== SEA && v !== BUILDING; };
    const clear = (a, b) => { for (let dx = -3; dx <= 3; dx += 1.5) for (let dz = -3; dz <= 3; dz += 1.5) if (!good(a + dx, b + dz)) return false; return true; };
    for (let r = 0; r < 60; r += 1.5) for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; const nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r; if (clear(nx, nz)) return [nx, nz]; }
    return [x, z];
  };
  const faceRoad = ([x, z]) => {
    for (let r = 3; r < 30; r += 1.5) for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; if (grid.get(x + Math.sin(a) * r, z + Math.cos(a) * r) === ROAD) return a; }
    return 0;
  };
  // toạ độ local của đồ dựng (lx sang phải, lz về phía trước) → toạ độ thế giới
  const local = ([x, z], yaw, lx, lz) => [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), z - lx * Math.sin(yaw) + lz * Math.cos(yaw)];
  const placeProp = (key, build, front, spots = {}) => {
    const spot = propSpot(PLACES[key].pos), yaw = faceRoad(spot);
    const obj = build(scene, spot, yaw);
    // điểm tương tác: trước mặt đồ dựng (phía đường)
    PLACES[key].pos = npcs.snap(local(spot, yaw, ...front));
    for (const [k, [lx, lz]] of Object.entries(spots)) PLACES[k].pos = npcs.snap(local(spot, yaw, lx, lz));
    return obj;
  };
  // Anh Lộc đứng sau quầy, An ngồi bàn bên trái, Dì Bảy ngồi ghế đá trước cổng
  const cafe = placeProp('cafe', buildCafe, [0.9, 1.7], { cafeStaff: [0, -0.75], cafeTable: [-2.6, 4.1] });
  const home = placeProp('home', buildHome, [0, 1.6], { homeYard: [2.6, 2.2] });
  placeProp('shop', buildShop, [0, 1.8]);
  const beacon = buildBeacon(scene);

  // ---- điện thoại ----
  const stamp = () => `${hhmm(S.min)} · ngày ${S.day}`;
  function message(who, text, choices) {
    (S.msgs[who] ||= []).push({ me: false, text: fill(text), t: stamp(), ts: T() });
    S.unread[who] = (S.unread[who] || 0) + 1;
    if (choices) S.pending[who] = { choices };
    refreshBadge();
    if (!phone.isOpen()) ui.toast(`📱 ${nameOf(who)}: ${fill(text).slice(0, 70)}${text.length > 70 ? '…' : ''}`, 5000);
    sfx('found');
    phone.render();
  }
  const myMsg = (who, text) => (S.msgs[who] ||= []).push({ me: true, text, t: stamp(), ts: T() });
  const unreadTotal = () => Object.values(S.unread).reduce((a, b) => a + b, 0);
  const refreshBadge = () => hud.badge(unreadTotal());

  const placeName = (k) => PLACES[k]?.name || k;
  const whereNow = (id) => {
    if (S.invite?.who === id && dateWindow()) return placeName(DATES[id][S.invite.idx].place) + ' (đợi bạn)';
    for (const [a, b, place] of PEOPLE[id].schedule) if (S.min >= a && S.min < b) return `${placeName(place)} (${hhmm(a)}–${hhmm(b)})`;
    const nxt = PEOPLE[id].schedule.find(([a]) => a > S.min) || PEOPLE[id].schedule[0];
    return `Ở nhà · ${hhmm(nxt[0])} ra ${placeName(nxt[2])}`;
  };

  const game = {
    state: S, people: PEOPLE, hearts, whereNow, unreadTotal, refreshBadge,
    dateLabel: () => dateLabel(),
    knownLikes(id) {
      const k = S.known[id]; if (!k) return '';
      const f = (a) => a.map((i) => ITEMS[i].icon).join(' ');
      return `<small class="likes">${k.love?.length ? `Thích: ${f(k.love)} ` : ''}${k.hate?.length ? `· Không thích: ${f(k.hate)}` : ''}</small>`;
    },
    reply(who, i) {
      const p = S.pending[who]; if (!p) return;
      delete S.pending[who];
      myMsg(who, p.choices[i]);
      if (S.invite?.who === who && !S.invite.accepted) {
        const d = DATES[who][S.invite.idx];
        if (i === 0) {
          S.invite.accepted = true;
          const when = S.invite.day === S.day ? 'hôm nay' : 'ngày mai';
          setTimeout(() => message(who, `Vậy hẹn ${when} lúc ${hhmm(d.from)} ở ${placeName(d.place)} nha!`), 1200);
        } else {
          S.dates[who].nextT = T() + 1440; S.invite = null;
          setTimeout(() => message(who, DECLINED[who]), 1200);
        }
      }
      persist();
    },
    calendar() {
      const out = [];
      if (S.invite?.accepted) {
        const d = DATES[S.invite.who][S.invite.idx];
        out.push({ title: `💞 ${d.title} · ${nameOf(S.invite.who)}`, when: `${S.invite.day === S.day ? 'Hôm nay' : 'Ngày mai'} ${hhmm(d.from)}–${hhmm(d.to)}`, where: placeName(d.place), today: S.invite.day === S.day });
      }
      if (S.stage >= 3) for (const sh of SHIFTS) if (!(S.shiftsDone[S.day] || []).includes(sh.id) && S.min < sh.to) out.push({ title: `☕ ${sh.name} · ${money(sh.pay)}`, when: `Hôm nay ${hhmm(sh.from)}–${hhmm(sh.to)}`, where: 'Cà phê Sóng', today: true });
      return out;
    },
    taxiOptions() {
      const p = player.state.pos;
      return Object.entries(PLACES).filter(([, v]) => v.taxi).map(([key, v]) => {
        const km = Math.hypot(v.pos[0] - p.x, v.pos[1] - p.z) / 1000;
        return { key, name: v.name, icon: v.icon, km, fare: fare(km), mins: Math.round((km / 28) * 60 + 4), disabled: km < 0.15 };
      }).sort((a, b) => a.km - b.km);
    },
    taxi: (k) => taxi(k),
    wait: (m) => waitFor(m),
    objectiveLines: () => objectives(),
    stats: () => ({ shifts: S.shifts, friends: Object.keys(S.met).length, earned: S.earned, dates: S.memories }),
    save: () => persist(),
    changeMode() { persist(); const u = new URL(location.href); u.searchParams.delete('mode'); location.href = u.href; },
    resetAll() { try { localStorage.removeItem(SAVE_KEY); } catch { /* bỏ qua */ } const u = new URL(location.href); u.searchParams.set('mode', 'life'); location.href = u.href; },
    onPhoneClosed: () => {},
  };
  const phone = createPhone(game);
  const togglePhone = () => { if (dlg.isOpen() || sheet.isOpen() || fade.isOpen()) return; phone.isOpen() ? phone.close() : phone.open(); sfx('click'); };

  // ---- tiền, năng lượng, thời gian ----
  function addMoney(n, what) {
    S.money = Math.max(0, S.money + n);
    if (n > 0) S.earned += n;
    S.ledger.push({ n: Math.round(n), what, t: stamp() });
    if (S.ledger.length > 60) S.ledger.splice(0, S.ledger.length - 60);
  }
  const fare = (km) => Math.round((12 + km * 6)) * 1000;
  function dateLabel() { const d = new Date(BASE_DATE + (S.day - 1) * 864e5); return `Ngày ${S.day} · ${WEEK[d.getUTCDay()]}`; }
  function advance(m, drain = true) {
    S.min += m;
    if (drain) S.energy = Math.max(0, S.energy - m * DRAIN);
    while (S.min >= 1440) { S.min -= 1440; S.day += 1; }
  }

  // ---- hội thoại: ctx cho các đoạn hội thoại trong content.js ----
  let dateRun = null; // { id, d, walk: {key, label}, photo: {label, resolve} }
  const speaker = (id) => (id === 'me' ? { name: S.profile.name, color: ME.color, initials: S.profile.name[0], role: 'Bạn' } : id ? PEOPLE[id] : null);
  const ctx = {
    get name() { return S.profile.name; },
    say: (id, text) => dlg.say(speaker(id), fill(text)),
    ask: (id, text, options) => dlg.ask(speaker(id), fill(text), options.map(fill)),
    like(id, n) {
      const before = hearts(id);
      S.aff[id] = Math.max(0, Math.min(100, (S.aff[id] || 0) + n));
      if (n > 0) sfx('right');
      if (hearts(id) > before) setTimeout(() => ui.toast(`💗 Bạn và ${nameOf(id)} thân hơn rồi! (${'♥'.repeat(hearts(id))})`, 3500), 300);
      updateTag(id);
    },
    energy(n) { S.energy = Math.min(100, S.energy + n); },
    async walkTo(key, label) {
      dlg.close();
      const id = dateRun.id;
      npcs.setFollow(id, true);
      dateRun.walk = { key, label };
      ui.toast(`💞 ${label} (theo cột sáng hồng)`, 4000);
      await new Promise((resolve) => { dateRun.walk.resolve = resolve; });
      dateRun.walk = null;
      npcs.setFollow(id, false);
      const s = player.state;
      // người hẹn đứng chếch phía trước bên phải người chơi, trong khung hình
      npcs.teleport(id, s.pos.x + Math.cos(s.facing) * 1.4 + Math.sin(s.facing) * 1.2, s.pos.z - Math.sin(s.facing) * 1.4 + Math.cos(s.facing) * 1.2);
      const np = npcs.byId[id].pos;
      npcs.setOverride(id, [np.x, np.z]);
    },
    async photo(label) {
      dlg.close();
      ui.toast(`📸 ${label}`, 5000);
      await new Promise((resolve) => { dateRun.photo = { label, resolve }; });
      dateRun.photo = null;
    },
    async confess(id, options) {
      const c = await ctx.ask('me', '', options);
      if (c === 0) {
        S.partner = id; ctx.like(id, 20);
        await ctx.say(id, id === 'maian' ? '…Thật hả? Vậy từ giờ, chiều nào mình cũng có người đi dạo cùng rồi.' : 'Thiệt hông? Trời ơi… Vậy tui khỏi phải viết thêm bài nào nữa, hát bài này cả đời luôn!');
        await ctx.say(null, `Đèn vàng hắt lên ${id === 'maian' ? 'hai ngọn tháp cổ' : 'bãi đá trứng'}. Quy Nhơn hôm đó có thêm một đôi.`);
      } else {
        S.dates[id].blocked = true;
        await ctx.say(id, id === 'maian' ? 'Ừ… mình hiểu. Cảm ơn bạn đã nói thật. Mình vẫn là bạn thân nha, hứa đó.' : 'Hiểu rồi. Hông sao hết! Bạn thân thì vẫn được nghe tui hát hoài nghen.');
      }
      dateRun.ending = true;
    },
  };
  function updateTag(id) {
    if (!S.met[id]) return;
    const h = hearts(id);
    npcs.setTag(id, `${PEOPLE[id].name}${S.partner === id ? ' 💞' : h ? ' ' + '♥'.repeat(h) : ''}`);
  }
  Object.keys(PEOPLE).forEach(updateTag);

  // ---- nói chuyện ----
  let busy = false;
  const greet = (id) => {
    const h = S.min < 660 ? 'Chào buổi sáng' : S.min < 840 ? 'Trưa rồi' : S.min < 1080 ? 'Chiều nay nắng ghê' : 'Tối rồi';
    if (S.partner === id) return `${h}! Đang nhớ bạn đó, {name}.`;
    return { dibay: `${h} nghe con.`, loc: `${h}. Có chuyện gì không em?`, maian: `${h}, {name}!`, khoi: `${h} nghen bồ!`, tuan: `${h}! Đi đâu tui chở nè!` }[id];
  };
  async function talk(id) {
    busy = true;
    const n = npcs.byId[id];
    n.talkTo = true;
    try {
      if (!S.met[id]) {
        await INTROS[id](ctx);
        S.met[id] = true; updateTag(id);
        sfx('found');
        await afterIntro(id);
      } else if (dateReady(id)) {
        await runDate(id);
      } else {
        const opts = ['💬 Trò chuyện'];
        const hasItems = Object.values(S.inv).some((v) => v > 0);
        if (hasItems) opts.push('🎁 Tặng quà');
        opts.push('👋 Tạm biệt');
        const c = await ctx.ask(id, greet(id), opts);
        if (opts[c] === '💬 Trò chuyện') await chat(id);
        else if (opts[c] === '🎁 Tặng quà') await gift(id);
      }
    } finally {
      dlg.close();
      n.talkTo = false;
      busy = false;
      persist();
    }
  }
  async function chat(id) {
    if (S.talked[id] === S.day) { await ctx.say(id, pickOne(SMALLTALK[id])); return; }
    S.talked[id] = S.day;
    const seen = (S.topics[id] ||= []);
    const t = TALKS[id].find((x) => !seen.includes(x.id) && hearts(id) >= x.need);
    if (t) { seen.push(t.id); await t.run(ctx); }
    else { await ctx.say(id, pickOne(SMALLTALK[id])); ctx.like(id, 2); }
  }
  async function gift(id) {
    if (S.gifted[id] === S.day) { await ctx.say(id, 'Hôm nay tặng rồi mà, để dành bữa khác đi.'); return; }
    const own = Object.entries(S.inv).filter(([, v]) => v > 0).map(([k]) => k);
    const c = await ctx.ask('me', 'Tặng gì đây?', [...own.map((k) => `${ITEMS[k].icon} ${ITEMS[k].name}`), 'Thôi, để sau']);
    if (c >= own.length) return;
    const it = own[c];
    S.inv[it]--; S.gifted[id] = S.day;
    const L = PEOPLE[id].likes, k = (S.known[id] ||= { love: [], hate: [] });
    if (L.love.includes(it)) { if (!k.love.includes(it)) k.love.push(it); ctx.like(id, 12); await ctx.say(id, GIFT.love[id]); }
    else if (L.like.includes(it)) { ctx.like(id, 7); await ctx.say(id, GIFT.like[id]); }
    else if (L.hate.includes(it)) { if (!k.hate.includes(it)) k.hate.push(it); ctx.like(id, -6); sfx('wrong'); await ctx.say(id, GIFT.hate[id]); }
    else { ctx.like(id, 4); await ctx.say(id, GIFT.meh[id]); }
    track('gift', { to: id, item: it });
  }
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];

  // các bước mở đầu
  async function afterIntro(id) {
    if (id === 'tuan' && S.stage === 0) {
      await fade.play('Tuấn chở bạn băng qua những con phố rợp bóng bàng, gió biển lùa qua vai áo…', 1800, async () => {
        const h = PLACES.home.pos;
        await travel(h, null);
        advance(15);
        npcs.setOverride('tuan', null);
        npcs.teleport('tuan', h[0] + 3, h[1] + 2);
        npcs.setOverride('dibay', 'homeYard');
        npcs.teleport('dibay', h[0] - 1.5, h[1] + 1.5);
      });
      S.stage = 1;
      message('tuan', 'Lưu số tui nghen! Tối rảnh ra quảng trường nghe thằng Khôi bạn tui đàn, hay lắm 🎸');
    } else if (id === 'dibay' && S.stage <= 1) {
      S.stage = Math.max(S.stage, 2);
      npcs.setOverride('dibay', null);
      ui.toast('☕ Việc tiếp theo: ra Cà phê Sóng gặp anh Lộc (theo cột sáng)', 5000);
    } else if (id === 'loc' && S.stage <= 2) {
      S.stage = 3;
      npcs.setOverride('loc', null);
      message('loc', 'Lưu số anh. Ca sáng 7 giờ, ca chiều 2 giờ, ca tối 6 rưỡi. Tới quầy bấm "Vào ca".');
      ui.toast('🎉 Bạn có việc làm rồi! Mở 📱 điện thoại (phím P) để xem lịch và tin nhắn.', 6000);
      track('life-hired');
    }
  }

  // ---- buổi hẹn ----
  const curDate = () => (S.invite ? DATES[S.invite.who][S.invite.idx] : null);
  const dateWindow = () => { const d = curDate(); return d && S.invite.accepted && S.invite.day === S.day && S.min >= d.from - 30 && S.min <= d.to; };
  const dateReady = (id) => !dateRun && S.invite?.who === id && dateWindow();
  async function runDate(id) {
    const d = curDate();
    dateRun = { id, d };
    track('date-start', { id: d.id });
    try {
      await d.run(ctx);
      S.dates[id].done++;
      S.memories.push(`${d.title} · ${PEOPLE[id].name}`);
      if (!dateRun.ending) {
        ctx.like(id, 15);
        await ctx.say(null, `💞 Buổi hẹn "${d.title}" thật đáng nhớ.`);
      }
      S.dates[id].nextT = T() + 720;
      S.invite = null;
      track('date-done', { id: d.id });
    } finally {
      const ending = dateRun?.ending;
      npcs.setFollow(id, false); npcs.setOverride(id, null);
      dateRun = null;
      dlg.close();
      if (ending) await afterConfession(id);
    }
  }
  async function afterConfession(id) {
    if (S.partner) {
      for (const o of ROMANCE) if (o !== S.partner && S.met[o]) { S.dates[o].blocked = true; setTimeout(() => message(o, OTHER_CONGRATS[o]), 8000); }
      await ending('love');
    } else if (ROMANCE.every((o) => S.dates[o].blocked)) await ending('friend');
    else persist();
  }
  async function ending(kind) {
    if (S.ended) return;
    S.ended = true; persist();
    track('life-ending', { kind, partner: S.partner || '' });
    sfx('piece');
    const p = S.partner ? PEOPLE[S.partner].name : null;
    const text = kind === 'love'
      ? `Bạn quyết định ở lại Quy Nhơn. Có ${esc(p)} để cùng đi dọc bãi biển mỗi chiều, có Dì Bảy để phần bánh ít mỗi sáng, có quầy cà phê nhìn ra sóng.`
      : 'Bạn quyết định ở lại Quy Nhơn. Không vì một người nào, mà vì chính mình và những người bạn ở đây.';
    await sheet.custom('🌅 Chương 1 · Ở Lại', `<div class="ending"><p>${text}</p>
      <div class="end-stats"><div><b>${S.day}</b><small>ngày</small></div><div><b>${S.shifts}</b><small>ca làm</small></div><div><b>${Object.keys(S.met).length}</b><small>người quen</small></div><div><b>${money(S.earned)}</b><small>đã kiếm</small></div></div>
      <ul>${S.memories.map((m) => `<li>💞 ${esc(m)}</li>`).join('')}</ul>
      <p class="muted">Bạn vẫn có thể tiếp tục sống, làm việc và dạo phố ở Quy Nhơn.</p>
      <button class="primary end-ok">Tiếp tục sống ở Quy Nhơn</button></div>`, (body, close) => { body.querySelector('.end-ok').onclick = () => close(); }, 'ending-panel');
  }
  // gửi lời mời hẹn khi đủ thân
  function checkInvites() {
    if (S.stage < 3 || S.invite || S.min < 420 || S.min > 1260 || dateRun) return;
    for (const id of ROMANCE) {
      const ds = S.dates[id], d = DATES[id][ds.done];
      if (!S.met[id] || ds.blocked || !d || (S.partner && S.partner !== id) || S.aff[id] < d.need || T() < ds.nextT) continue;
      const day = S.min <= d.from - 90 ? S.day : S.day + 1;
      S.invite = { who: id, idx: ds.done, day, accepted: false };
      message(id, d.invite, ['Đi chứ! 😊', 'Hôm khác nhé']);
      track('date-invite', { id: d.id });
      return;
    }
  }
  function checkMissed() {
    const inv = S.invite, d = curDate();
    if (!inv || dateRun) return;
    const over = inv.day < S.day || (inv.day === S.day && S.min > d.to);
    if (!over) return;
    if (inv.accepted) { S.aff[inv.who] = Math.max(0, S.aff[inv.who] - 8); message(inv.who, MISSED[inv.who]); updateTag(inv.who); }
    else delete S.pending[inv.who];
    S.dates[inv.who].nextT = T() + (inv.accepted ? 1440 : 720);
    S.invite = null;
    npcs.setOverride(inv.who, null);
    persist();
  }

  // ---- đi làm, mua quà, về nhà ----
  async function cafeMenu() {
    if (S.stage < 3) { busy = true; try { await ctx.say('loc', S.met.loc ? 'Vô quầy đi em.' : 'Quán đang đông, em cần gì? (Nói chuyện với anh Lộc trước đã)'); } finally { dlg.close(); busy = false; } return; }
    const done = S.shiftsDone[S.day] || [];
    const items = [];
    for (const sh of SHIFTS) {
      if (done.includes(sh.id)) continue;
      const open = S.min >= sh.from - 30 && S.min <= sh.from + 60;
      if (open) items.push({ key: `shift:${sh.id}`, label: `☕ Vào ${sh.name.toLowerCase()} (${hhmm(sh.from)}–${hhmm(sh.to)})`, sub: `${money(sh.pay)}${S.min > sh.from + 15 ? ' · trễ giờ, trừ 25%' : ''} + tiền boa` });
    }
    const next = SHIFTS.find((sh) => !done.includes(sh.id) && S.min < sh.from - 30);
    const coffeeOk = T() - S.coffeeAt >= 120;
    items.push({ key: 'coffee', label: '🥤 Mua ly cà phê muối · 15.000đ', sub: coffeeOk ? '+12 năng lượng' : 'Vừa uống rồi, để lát nữa', disabled: !coffeeOk || S.money < 15000 });
    const intro = items.length > 1 ? 'Ca làm đang mở:' : next ? `Chưa tới ca. ${next.name} bắt đầu lúc ${hhmm(next.from)} (vào ca từ ${hhmm(next.from - 30)}).` : 'Hôm nay hết ca rồi. Mai quay lại nhé!';
    const k = await sheet.menu('☕ Cà phê Sóng', items, intro);
    if (k === 'coffee') { addMoney(-15000, 'Cà phê muối'); S.energy = Math.min(100, S.energy + 12); S.coffeeAt = T(); ui.toast('🥤 Ly cà phê muối mằn mặn, béo béo. +12 năng lượng'); sfx('right'); }
    else if (k?.startsWith('shift:')) await work(SHIFTS.find((s) => s.id === k.slice(6)));
  }
  async function work(sh) {
    if (S.energy < 15) { ui.toast('😴 Bạn mệt quá, về ngủ hoặc ăn gì đó trước đã.'); return; }
    const late = S.min > sh.from + 15;
    const r = await playShift(sheet, sh, { late, sfx });
    if (r.quit) { ui.toast('Bạn bỏ ca giữa chừng. Anh Lộc nhìn theo, thở dài.', 4000); return; }
    const bonus = hearts('loc') >= 3 ? 20000 : 0;
    const pay = Math.round(sh.pay * (late ? 0.75 : 1)) + bonus;
    await fade.play(`${sh.name} kết thúc. Bạn lau quầy, xếp ghế, nhìn ra biển.`, 1200, async () => {
      if (S.min < sh.to) advance(sh.to - S.min, false);
      S.energy = Math.max(0, S.energy - 20);
    });
    addMoney(pay, `Lương ${sh.name.toLowerCase()}`);
    if (r.tips) addMoney(r.tips, 'Tiền boa');
    (S.shiftsDone[S.day] ||= []).push(sh.id);
    S.shifts++;
    if (!S.firstShiftDone) { S.firstShiftDone = true; ctx.like('loc', 6); }
    else if (r.ok >= 5) ctx.like('loc', 3);
    ui.toast(`💵 +${money(pay + r.tips)} (lương ${money(pay)}${r.tips ? `, boa ${money(r.tips)}` : ''})`, 5000);
    sfx('piece');
    track('shift', { id: sh.id, ok: r.ok });
    persist();
  }
  async function shopMenu() {
    for (;;) {
      const items = Object.entries(ITEMS).map(([k, it]) => ({ key: k, label: `${it.icon} ${it.name} · ${money(it.price)}`, sub: `${it.desc}${S.inv[k] ? ` · đang có ${S.inv[k]}` : ''}`, disabled: S.money < it.price }));
      const k = await sheet.menu('🎁 Sạp quà Cô Hạnh', items, `Quà để tặng người quen. Mỗi người thích một kiểu, tặng đúng ý thì thân nhanh hơn. Bạn có ${money(S.money)}.`);
      if (!k) break;
      addMoney(-ITEMS[k].price, `Mua ${ITEMS[k].name}`);
      S.inv[k] = (S.inv[k] || 0) + 1;
      sfx('click');
      ui.toast(`Đã mua ${ITEMS[k].icon} ${ITEMS[k].name}`);
    }
    persist();
  }
  async function homeMenu() {
    if (S.stage < 1) return;
    const canSleep = S.min >= 1080 || S.min < 300 || S.energy < 35;
    const k = await sheet.menu('🏠 Phòng trọ', [
      { key: 'sleep', label: '🛏️ Ngủ tới sáng', sub: canSleep ? 'Hồi đầy năng lượng, sang ngày mới' : 'Còn sớm, chưa buồn ngủ (ngủ được sau 18:00 hoặc khi mệt)', disabled: !canSleep },
      { key: 'rest', label: '🪑 Nghỉ một tiếng', sub: '+15 năng lượng' },
      { key: 'dress', label: '👕 Thay đồ', sub: 'Đổi kiểu tóc, quần áo' },
    ], 'Căn phòng nhỏ trên lầu, cửa sổ nhìn về phía biển.');
    if (k === 'sleep') await sleep();
    else if (k === 'rest') await fade.play('Bạn nằm nghe quạt trần quay, ngoài kia có tiếng rao bánh mì.', 900, async () => { advance(60, false); S.energy = Math.min(100, S.energy + 15); });
    else if (k === 'dress') {
      creatorOpen = true;
      const r = await openCreator({ initial: S.profile, outfitOnly: true, people });
      creatorOpen = false;
      S.profile.look = r.look; S.profile.style = r.style; S.profile.model = r.model; await applyLook(); persist();
    }
  }
  async function sleep(passOut = false) {
    await fade.play(passOut ? 'Bạn mệt lả… Có người dìu bạn về phòng trọ.' : 'Một ngày ở Quy Nhơn khép lại. Tiếng sóng vọng về từ xa…', 1600, async () => {
      if (passOut) await travel(PLACES.home.pos, null);
      if (S.min >= 300) S.day += 1;
      S.min = passOut ? 540 : 360;
      S.energy = passOut ? 70 : 100;
      if (passOut) addMoney(-Math.min(S.money, 50000), 'Tiền thuốc, tiền xe');
    });
    morning(passOut);
    persist();
  }
  function morning(passOut) {
    if (passOut) { setTimeout(() => message('dibay', 'Con làm dì hết hồn! Lần sau mệt thì về ngủ sớm, đừng ráng nghe chưa.'), 1500); return; }
    let delay = 1500;
    if (hearts('dibay') >= 2) { S.energy = 100; setTimeout(() => message('dibay', pickOne(MORNING.dibay)), delay); delay += 2500; }
    for (const id of ['maian', 'khoi', 'tuan']) {
      if (S.met[id] && hearts(id) >= 3 && Math.random() < 0.6) { const t = pickOne(MORNING[id]); setTimeout(() => message(id, t), delay); delay += 2500; }
    }
  }
  async function taxi(key) {
    const pl = PLACES[key], p = player.state.pos;
    const km = Math.hypot(pl.pos[0] - p.x, pl.pos[1] - p.z) / 1000, f = fare(km);
    if (S.money < f) { ui.toast(`Không đủ tiền gọi xe (${money(f)}).`); return; }
    if (player.riding()) player.setRiding(false);
    addMoney(-f, `Xe tới ${pl.name}`);
    await travel(pl.pos, pl.name);
    advance(Math.round((km / 28) * 60 + 4));
    if (dateRun) { const s = player.state.pos; npcs.teleport(dateRun.id, s.x + 1.2, s.z + 1.2); }
    persist();
  }
  async function waitFor(m) {
    await fade.play(`⏳ Bạn ngồi nghỉ, lướt điện thoại…`, 600, async () => { advance(m); });
  }

  // ---- tương tác (nút / phím E) ----
  let action = null;
  function findAction(pos) {
    if (dateRun) {
      return null; // đang hẹn: đi tới cột sáng hoặc chụp ảnh
    }
    const npcAct = (n) => {
      const id = n.id;
      if (!S.met[id]) return { label: `👋 Chào ${PEOPLE[id].name}`, run: () => talk(id) };
      if (dateReady(id)) return { label: `💞 Bắt đầu hẹn với ${PEOPLE[id].name}`, run: () => talk(id) };
      return { label: `💬 Nói chuyện với ${PEOPLE[id].name}`, run: () => talk(id) };
    };
    // đứng sát một người: nói chuyện; không thì xét chỗ (quầy, nhà, sạp); rồi mới tới người hơi xa
    const close = npcs.nearest(pos, 1.9);
    if (close) return npcAct(close);
    // người chưa quen hoặc đang đợi hẹn ở gần: ưu tiên hơn quầy, cổng
    const near3 = npcs.nearest(pos, 3.4);
    if (near3 && (!S.met[near3.id] || dateReady(near3.id))) return npcAct(near3);
    const near = (k, r) => Math.hypot(pos.x - PLACES[k].pos[0], pos.z - PLACES[k].pos[1]) < r;
    if (near('cafe', 2.6)) return { label: '☕ Quầy Cà phê Sóng', run: cafeMenu };
    if (near('home', 2.8) && S.stage >= 2) return { label: '🏠 Về phòng trọ', run: homeMenu };
    if (near('shop', 3)) return { label: '🎁 Sạp quà Cô Hạnh', run: shopMenu };
    const n = npcs.nearest(pos, 3.4);
    return n ? npcAct(n) : null;
  }
  async function doAction() {
    if (!action || busy || blocking()) return;
    const a = action;
    action = null; hud.action(null);
    await a.run();
  }
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.repeat) return;
    if (e.code === 'KeyE' && !dlg.isOpen()) doAction();
    else if (e.code === 'KeyP') togglePhone();
  });

  // ---- việc cần làm ----
  function objectives() {
    const L = [];
    if (S.stage === 0) return [{ text: '🛵 Tìm anh xe ôm Tuấn trước cửa ga', hot: true }];
    if (S.stage === 1) return [{ text: '🏠 Chào Dì Bảy ở nhà trọ', hot: true }];
    if (S.stage === 2) return [{ text: '☕ Ra Cà phê Sóng gặp anh Lộc (đường Xuân Diệu)', hot: true }];
    if (dateRun?.walk) L.push({ text: `💞 ${dateRun.walk.label}`, hot: true });
    if (dateRun?.photo) L.push({ text: `📸 ${dateRun.photo.label}`, hot: true });
    if (dateRun) return L;
    if (S.invite) {
      const d = curDate(), nm = nameOf(S.invite.who);
      if (!S.invite.accepted) L.push({ text: `📱 ${nm} nhắn tin cho bạn — mở điện thoại trả lời`, hot: true });
      else if (S.invite.day === S.day) L.push({ text: `💞 Hẹn ${nm}: ${d.title} · ${hhmm(d.from)}–${hhmm(d.to)} · ${placeName(d.place)}`, hot: dateWindow() });
      else L.push({ text: `📅 Ngày mai hẹn ${nm} lúc ${hhmm(d.from)} · ${placeName(d.place)}` });
    }
    const done = S.shiftsDone[S.day] || [];
    const sh = SHIFTS.find((x) => !done.includes(x.id) && S.min <= x.from + 60);
    if (sh) L.push({ text: `☕ ${sh.name} ${hhmm(sh.from)}–${hhmm(sh.to)} ở Cà phê Sóng`, hot: S.min >= sh.from - 30 });
    if (!S.met.maian) L.push({ text: '👋 Làm quen Mai An (tối ở Cà phê Sóng, ngày ở Bảo tàng)' });
    if (!S.met.khoi) L.push({ text: '👋 Làm quen Khôi (tối ở Quảng trường, sáng ở bãi biển)' });
    if (S.energy < 25) L.push({ text: '😴 Mệt rồi: ăn ở xe hàng (chấm cam) hoặc về phòng ngủ', hot: true });
    else if (S.min >= 1290 || S.min < 300) L.push({ text: '🌙 Khuya rồi, về nhà trọ ngủ thôi', hot: true });
    if (S.ended) L.unshift({ text: '🌅 Chương 1 hoàn thành · sống tự do ở Quy Nhơn', done: true });
    if (L.length < 2) L.push({ text: '♥ Trò chuyện, tặng quà (Sạp quà ở chợ Lớn) để thân hơn' });
    return L.slice(0, 5);
  }
  // chỗ cần tới (cột sáng + chấm trên bản đồ nhỏ)
  function target() {
    if (S.stage === 0) return { pos: npcPos('tuan'), color: '#ffd76a' };
    if (S.stage === 1) return { pos: PLACES.home.pos, color: '#ffd76a' };
    if (S.stage === 2) return { pos: PLACES.cafe.pos, color: '#ffd76a' };
    if (dateRun?.walk) return { pos: PLACES[dateRun.walk.key].pos, color: '#ff7eb6' };
    if (dateRun) return null;
    if (S.invite?.accepted && S.invite.day === S.day) { const d = curDate(); if (S.min >= d.from - 120) return { pos: PLACES[d.place].pos, color: '#ff7eb6' }; }
    const done = S.shiftsDone[S.day] || [];
    if (SHIFTS.some((x) => !done.includes(x.id) && S.min >= x.from - 60 && S.min <= x.from + 60)) return { pos: PLACES.cafe.pos, color: '#ffd76a' };
    if (S.energy < 15 || S.min >= 1320 || S.min < 300) return { pos: PLACES.home.pos, color: '#8fd3ff' };
    return null;
  }
  const npcPos = (id) => { const n = npcs.byId[id]; return [n.pos.x, n.pos.z]; };

  // ---- khởi đầu / tiếp tục ----
  if (S.stage === 0) {
    // Tuấn đứng cách chỗ xuống tàu ~4,5 m, nhìn thấy được (không có nhà chắn giữa), ưu tiên phía nhà ga
    const st = PLACES.station.pos, ga = LANDMARK_STATION;
    const prefer = Math.atan2(ga[0] - st[0], ga[1] - st[1]);
    const los = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5); for (let i = 1; i < n; i++) if (!grid.walkable(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false; return true; };
    let best = null, bs = -9;
    for (let k = 0; k < 24; k++) {
      const ang = (k / 24) * Math.PI * 2, p = [st[0] + Math.sin(ang) * 4.5, st[1] + Math.cos(ang) * 4.5], s = npcs.snap(p);
      if (Math.hypot(s[0] - p[0], s[1] - p[1]) > 1 || !los(st, s)) continue;
      const score = Math.cos(ang - prefer);
      if (score > bs) { bs = score; best = s; }
    }
    PLACES.stationTuan.pos = best || PLACES.stationTuan.pos;
    npcs.setOverride('tuan', 'stationTuan');
  }
  else if (S.stage === 1) npcs.setOverride('dibay', 'homeYard');
  else if (S.stage === 2) npcs.setOverride('loc', 'cafeStaff');
  const startPos = S.pos || PLACES.station.pos;
  await travel(startPos, null, true);
  if (!S.pos) { // mới vào: đứng trước ga nhìn về phía nhà ga (Tuấn đứng chếch bên phải), camera phía sau
    const st = PLACES.station.pos, tu = PLACES.stationTuan.pos;
    player.state.facing = Math.atan2(tu[0] - st[0], tu[1] - st[1]) - 0.12; // Tuấn hơi lệch phải, vẫn trong khung hình dọc
    player.state.camYaw = player.state.facing + Math.PI;
    player.state.camPitch = 0.22;
  }
  // ăn ở xe hàng, chạy xe ôm (sidequests.js gọi qua ui)
  ui.onEat = () => {
    if (T() - S.ateAt < 90) { ui.toast('Bạn còn no, lát nữa ăn tiếp nhé.'); return; }
    if (S.money < 30000) { ui.toast('Không đủ 30.000đ để ăn.'); return; }
    S.ateAt = T(); addMoney(-30000, 'Ăn ở xe hàng'); S.energy = Math.min(100, S.energy + 30);
    ui.toast('😋 No bụng rồi! −30.000đ · +30 năng lượng', 4000);
  };
  ui.onEarn = (pay) => {
    const bonus = hearts('tuan') >= 2 ? Math.round(pay * 0.2 / 1000) * 1000 : 0;
    addMoney(pay + bonus, 'Chạy xe ôm');
    if (bonus) setTimeout(() => ui.toast(`🛵 Mẹo của Tuấn: thêm ${money(bonus)}!`, 3000), 2500);
  };
  addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });

  // ---- mỗi khung hình ----
  let saveTimer = 20, slowTimer = 0;
  const blocking = () => creatorOpen || dlg.isOpen() || sheet.isOpen() || phone.isOpen() || fade.isOpen();
  function update(dt, pos, env) {
    const t = performance.now() / 1000;
    const paused = blocking() || uiBlocked?.() || busy;
    if (!paused) advance(dt * RATE);
    npcs.update(dt, pos, S.min);
    cafe.setNight(env.night); home.setNight(env.night);
    // đang hẹn: tới nơi thì xong bước đi bộ
    if (dateRun?.walk) { const p = PLACES[dateRun.walk.key].pos; if (Math.hypot(pos.x - p[0], pos.z - p[1]) < 4.5) dateRun.walk.resolve(); }
    // buổi hẹn: người hẹn đợi ở chỗ hẹn từ 30 phút trước giờ
    if (S.invite?.accepted && !dateRun) {
      const d = curDate();
      if (dateWindow()) { if (!npcs.byId[S.invite.who].override) npcs.setOverride(S.invite.who, d.place); }
      else if (npcs.byId[S.invite.who].override && S.stage >= 3) npcs.setOverride(S.invite.who, null);
    }
    slowTimer -= dt;
    if (slowTimer <= 0) {
      slowTimer = 0.2;
      const a = busy || blocking() ? null : findAction(pos);
      action = a; hud.action(a ? a.label + (document.body.classList.contains('touch') ? '' : '  [E]') : null);
      hud.set(S.money, S.energy);
      hud.objectives(objectives());
      // chỗ hẹn, điểm tương tác gần người chơi: bắt lại nếu ô bản đồ mới dựng có nhà đè lên
      for (const p of Object.values(PLACES)) {
        if (Math.abs(p.pos[0] - pos.x) < 400 && Math.abs(p.pos[1] - pos.z) < 400 && !grid.walkable(p.pos[0], p.pos[1])) p.pos = npcs.snap(p.pos);
      }
      const tg = target(); beacon.show(tg?.pos, tg?.color);
      if (!paused) {
        checkInvites(); checkMissed();
        // kiệt sức hoặc quá khuya
        if (S.stage >= 1 && !dateRun && (S.energy <= 0 || (S.min >= 120 && S.min < 300))) { busy = true; sleep(true).finally(() => { busy = false; }); }
        else if (S.energy < 12 && !S.warned) { S.warned = true; ui.toast('😴 Bạn sắp kiệt sức rồi! Ăn gì đó hoặc về phòng ngủ.', 5000); }
        if (S.energy > 30) S.warned = false;
      }
    }
    beacon.update(t);
    saveTimer -= dt;
    if (saveTimer <= 0) { saveTimer = 20; persist(); }
  }

  // phần mở đầu (sau khi màn hình chờ đã tắt)
  async function begin() {
    if (S.stage === 0 && !S.introSeen) {
      S.introSeen = true;
      for (const line of NARRATION) await fade.play(line, 2000);
      ui.toast('🛵 Ra trước cửa ga, tìm anh xe ôm Tuấn (theo cột sáng vàng). Đến gần rồi bấm E.', 7000);
    } else {
      ui.toast(`🌤️ ${dateLabel()}, ${hhmm(S.min)}. Chào mừng ${S.profile.name} trở lại Quy Nhơn!`, 5000);
    }
    refreshBadge();
    persist();
  }

  const api = {
    update, begin, blocking,
    time: () => ({ d: new Date(BASE_DATE + (S.day - 1) * 864e5 + S.min * 60e3), h: S.min / 60 }),
    dateLabel,
    markers: () => {
      const m = [];
      const tg = target(); if (tg?.pos) m.push({ pos: tg.pos, color: tg.color });
      for (const id of ROMANCE) if (!S.met[id] && S.stage >= 3) { const n = npcs.byId[id]; if (n.person.root.visible) m.push({ pos: [n.pos.x, n.pos.z], color: '#ff7eb6' }); }
      return m;
    },
    onPhoto() {
      if (!dateRun?.photo) return;
      const n = npcs.byId[dateRun.id], p = player.state.pos;
      if (Math.hypot(n.pos.x - p.x, n.pos.z - p.z) < 15) setTimeout(() => dateRun?.photo?.resolve(), 700);
      else ui.toast(`Đứng gần ${PEOPLE[dateRun.id].name} hơn để chụp chung nhé.`);
    },
    debug: { S, npcs, PLACES, advance, ctx, cafeMenu, shopMenu, homeMenu, talk, phone, sheet, dlg, message, checkInvites, runDate, game },
  };
  return api;
}
