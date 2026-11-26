// Điện thoại trong game: tin nhắn (trả lời bằng lựa chọn), người quen (độ thân thiết, đang ở đâu),
// lịch hẹn, ví, gọi xe (dịch chuyển có tính tiền và thời gian), chờ (tua giờ), nhật ký, cài đặt.
import { esc, money, hhmm } from './ui.js';

const APPS = [
  { id: 'msg', icon: '💬', name: 'Tin nhắn' },
  { id: 'people', icon: '👥', name: 'Người quen' },
  { id: 'cal', icon: '📅', name: 'Lịch hẹn' },
  { id: 'wallet', icon: '👛', name: 'Ví' },
  { id: 'taxi', icon: '🛵', name: 'Gọi xe' },
  { id: 'wait', icon: '⏳', name: 'Chờ' },
  { id: 'journal', icon: '📓', name: 'Nhật ký' },
  { id: 'settings', icon: '⚙️', name: 'Cài đặt' },
];
const hearts = (n) => '♥'.repeat(n) + '♡'.repeat(5 - n);

export function createPhone(game) {
  const root = document.createElement('div');
  root.className = 'phone';
  root.hidden = true;
  root.innerHTML = '<div class="ph-frame"><div class="ph-status"><b class="ph-time"></b><span class="ph-money"></span></div><div class="ph-screen"></div><div class="ph-home-bar"><button class="ph-back" aria-label="Quay lại">‹</button><button class="ph-home" aria-label="Màn hình chính">●</button><button class="ph-close" aria-label="Đóng">✕</button></div></div>';
  document.body.appendChild(root);
  const q = (s) => root.querySelector(s);
  const scr = q('.ph-screen');
  let view = { id: 'home' }, history = [];

  const go = (v, push = true) => { if (push) history.push(view); view = v; render(); };
  q('.ph-back').onclick = () => { view = history.pop() || { id: 'home' }; render(); };
  q('.ph-home').onclick = () => { history = []; go({ id: 'home' }, false); };
  q('.ph-close').onclick = () => close();
  root.addEventListener('pointerdown', (e) => { if (e.target === root) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !root.hidden) close(); });

  function open(v) { root.hidden = false; history = []; view = v || { id: 'home' }; render(); }
  function close() { root.hidden = true; game.onPhoneClosed?.(); }

  function status() {
    const s = game.state;
    q('.ph-time').textContent = `${hhmm(s.min)} · Ngày ${s.day}`;
    q('.ph-money').textContent = money(s.money);
  }

  function render() {
    status();
    const s = game.state;
    const v = view;
    if (v.id === 'home') {
      const unread = game.unreadTotal();
      scr.innerHTML = `<div class="ph-wall"><div class="ph-clock">${hhmm(s.min)}</div><div class="ph-date">${esc(game.dateLabel())} · Quy Nhơn</div></div>
        <div class="ph-grid">${APPS.map((a) => `<button data-app="${a.id}"><span>${a.icon}${a.id === 'msg' && unread ? `<em>${unread}</em>` : ''}</span><small>${a.name}</small></button>`).join('')}</div>`;
      scr.querySelectorAll('[data-app]').forEach((b) => { b.onclick = () => go({ id: b.dataset.app }); });
    } else if (v.id === 'msg') {
      const ids = Object.keys(s.msgs).filter((id) => s.msgs[id].length);
      ids.sort((a, b) => (s.msgs[b].at(-1).ts || 0) - (s.msgs[a].at(-1).ts || 0));
      scr.innerHTML = `<h3 class="ph-title">Tin nhắn</h3>` + (ids.length ? `<div class="ph-list">${ids.map((id) => {
        const p = game.people[id], last = s.msgs[id].at(-1), un = s.unread[id] || 0;
        return `<button data-id="${id}" class="ph-thread"><i style="background:${p.color}">${p.initials}</i><div><b>${esc(p.name)}</b><small>${last.me ? 'Bạn: ' : ''}${esc(last.text)}</small></div>${un ? `<em>${un}</em>` : ''}</button>`;
      }).join('')}</div>` : '<p class="ph-empty">Chưa có tin nhắn nào.</p>');
      scr.querySelectorAll('.ph-thread').forEach((b) => { b.onclick = () => go({ id: 'thread', who: b.dataset.id }); });
    } else if (v.id === 'thread') {
      const p = game.people[v.who], msgs = s.msgs[v.who] || [];
      s.unread[v.who] = 0; game.refreshBadge();
      const pend = s.pending[v.who];
      scr.innerHTML = `<h3 class="ph-title"><i class="ph-av" style="background:${p.color}">${p.initials}</i>${esc(p.name)}</h3>
        <div class="ph-bubbles">${msgs.map((m) => `<div class="bub ${m.me ? 'me' : ''}">${esc(m.text)}<small>${esc(m.t || '')}</small></div>`).join('')}</div>
        ${pend ? `<div class="ph-replies">${pend.choices.map((c, i) => `<button data-i="${i}">${esc(c)}</button>`).join('')}</div>` : ''}`;
      const box = scr.querySelector('.ph-bubbles'); box.scrollTop = box.scrollHeight;
      scr.querySelectorAll('.ph-replies button').forEach((b) => { b.onclick = () => { game.reply(v.who, +b.dataset.i); render(); }; });
    } else if (v.id === 'people') {
      const ids = Object.keys(game.people).filter((id) => s.met[id]);
      scr.innerHTML = `<h3 class="ph-title">Người quen</h3>` + (ids.length ? `<div class="ph-people">${ids.map((id) => {
        const p = game.people[id], h = game.hearts(id), where = game.whereNow(id);
        const status = s.partner === id ? '💞 Người yêu' : p.romance && h >= 3 ? 'Thân thiết' : '';
        return `<div class="ph-person"><i style="background:${p.color}">${p.initials}</i><div><b>${esc(p.name)} ${status ? `<em>${status}</em>` : ''}</b><small>${esc(p.role)}</small>
          <span class="hearts">${hearts(h)}</span><small class="where">📍 ${esc(where)}</small>${game.knownLikes(id)}</div></div>`;
      }).join('')}</div>` : '<p class="ph-empty">Bạn chưa quen ai. Ra phố bắt chuyện thử đi!</p>');
    } else if (v.id === 'cal') {
      const items = game.calendar();
      scr.innerHTML = `<h3 class="ph-title">Lịch hẹn</h3>` + (items.length ? `<div class="ph-list">${items.map((it) => `<div class="ph-cal ${it.today ? 'today' : ''}"><b>${esc(it.title)}</b><small>${esc(it.when)}</small><small>📍 ${esc(it.where)}</small></div>`).join('')}</div>` : '<p class="ph-empty">Chưa có hẹn nào.</p>')
        + `<p class="ph-note">Ca làm ở Cà phê Sóng: sáng 07:00–11:00 · chiều 14:00–18:00 · tối 18:30–22:00</p>`;
    } else if (v.id === 'wallet') {
      scr.innerHTML = `<h3 class="ph-title">Ví</h3><div class="ph-balance"><small>Số dư</small><b>${money(s.money)}</b></div>
        <div class="ph-list">${s.ledger.slice(-12).reverse().map((l) => `<div class="ph-tx"><span>${esc(l.what)}<small>${esc(l.t)}</small></span><b class="${l.n >= 0 ? 'plus' : 'minus'}">${l.n >= 0 ? '+' : ''}${money(l.n)}</b></div>`).join('') || '<p class="ph-empty">Chưa có giao dịch.</p>'}</div>`;
    } else if (v.id === 'taxi') {
      const opts = game.taxiOptions();
      scr.innerHTML = `<h3 class="ph-title">Gọi xe</h3><p class="ph-note">Tài xế tới đón ngay. Giá tính theo quãng đường, thời gian trôi theo đường đi.</p>
        <div class="ph-list">${opts.map((o) => `<button class="ph-taxi" data-k="${o.key}" ${o.disabled ? 'disabled' : ''}><span>${o.icon}</span><div><b>${esc(o.name)}</b><small>${o.km.toFixed(1)} km · ~${o.mins} phút</small></div><em>${money(o.fare)}</em></button>`).join('')}</div>`;
      scr.querySelectorAll('.ph-taxi').forEach((b) => { b.onclick = () => { close(); game.taxi(b.dataset.k); }; });
    } else if (v.id === 'wait') {
      scr.innerHTML = `<h3 class="ph-title">Chờ</h3><p class="ph-note">Ngồi nghỉ, lướt điện thoại cho thời gian trôi qua. Năng lượng vẫn giảm dần.</p>
        <div class="ph-list">${[[30, '30 phút'], [60, '1 tiếng'], [120, '2 tiếng'], [180, '3 tiếng']].map(([m, l]) => `<button class="ph-wait" data-m="${m}">⏳ Chờ ${l} <small>tới ${hhmm(s.min + m)}</small></button>`).join('')}</div>`;
      scr.querySelectorAll('.ph-wait').forEach((b) => { b.onclick = () => { close(); game.wait(+b.dataset.m); }; });
    } else if (v.id === 'journal') {
      const st = game.stats();
      scr.innerHTML = `<h3 class="ph-title">Nhật ký</h3>
        <ul class="ph-obj">${game.objectiveLines().map((l) => `<li>${l.text}</li>`).join('')}</ul>
        <div class="ph-stats"><div><b>${s.day}</b><small>ngày ở Quy Nhơn</small></div><div><b>${st.shifts}</b><small>ca làm</small></div><div><b>${st.friends}</b><small>người quen</small></div><div><b>${money(st.earned)}</b><small>đã kiếm được</small></div></div>
        ${st.dates.length ? `<h4>Kỷ niệm</h4><ul class="ph-mem">${st.dates.map((d) => `<li>💞 ${esc(d)}</li>`).join('')}</ul>` : ''}`;
    } else if (v.id === 'settings') {
      scr.innerHTML = `<h3 class="ph-title">Cài đặt</h3><div class="ph-list">
        <button class="ph-set" data-a="save">💾 Lưu game <small>Game cũng tự lưu mỗi 20 giây</small></button>
        <button class="ph-set" data-a="mode">🗺️ Đổi chế độ chơi <small>Quay về màn hình chọn chế độ</small></button>
        <button class="ph-set danger" data-a="reset">🗑️ Chơi lại từ đầu <small>Xoá bản lưu "Ở Lại Quy Nhơn"</small></button></div>`;
      scr.querySelectorAll('.ph-set').forEach((b) => {
        b.onclick = () => {
          const a = b.dataset.a;
          if (a === 'save') { game.save(); b.querySelector('small').textContent = 'Đã lưu ✓'; }
          else if (a === 'mode') game.changeMode();
          else if (a === 'reset') {
            if (b.dataset.sure) game.resetAll();
            else { b.dataset.sure = '1'; b.querySelector('small').textContent = 'Bấm lần nữa để xoá hẳn. Không hoàn tác được.'; }
          }
        };
      });
    }
  }

  return { open, close, isOpen: () => !root.hidden, render: () => { if (!root.hidden) render(); }, get view() { return view; } };
}
