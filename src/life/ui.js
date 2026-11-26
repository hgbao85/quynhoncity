// Giao diện chung của chế độ "Ở Lại Quy Nhơn": thẻ tiền/năng lượng, bảng việc cần làm, nút tương tác,
// hộp hội thoại (có lựa chọn), bảng chọn chung, màn chuyển cảnh.
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const money = (n) => `${Math.round(n).toLocaleString('vi-VN')}đ`;
export const hhmm = (min) => { const m = ((Math.floor(min) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

// ---------- HUD ----------
export function mountHUD({ onPhone, onAction }) {
  const $ = (id) => document.getElementById(id);
  const stats = el('div', 'card life-stats', `
    <div class="ls-row"><span>💰</span><b id="ls-money">0đ</b></div>
    <div class="ls-row"><span>⚡</span><div class="track"><i id="ls-energy-bar"></i></div><b id="ls-energy">100</b></div>`);
  $('hud').querySelector('.cards').appendChild(stats);

  const card = el('div', 'card life-card', '<h3>Việc cần làm</h3><ul id="lc-list"></ul>');
  card.id = 'life-card';
  $('hud').querySelector('.cards').appendChild(card); // nằm ngay dưới thẻ tiền/năng lượng

  const phoneBtn = el('button', 'card icon-btn', '<span>📱</span><small>Điện thoại</small><em id="phone-badge" hidden>0</em>');
  phoneBtn.id = 'phone-btn'; phoneBtn.title = 'Điện thoại (phím P)';
  phoneBtn.onclick = onPhone;
  $('hud').querySelector('.top-right').insertBefore(phoneBtn, $('map-btn'));

  const act = el('button', 'action life-action');
  act.id = 'life-action'; act.hidden = true;
  act.onclick = () => onAction();
  $('hud').querySelector('.bottom-right').prepend(act);

  const hint = $('hud').querySelector('.hint');
  if (hint) hint.textContent = 'WASD: đi · Shift: chạy · E: nói chuyện / dùng · P: điện thoại · F: xe máy · M: bản đồ';

  let lastObj = '';
  return {
    set(moneyV, energyV) {
      $('ls-money').textContent = money(moneyV);
      $('ls-energy').textContent = Math.round(energyV);
      const bar = $('ls-energy-bar');
      bar.style.width = `${Math.max(0, Math.min(100, energyV))}%`;
      bar.style.background = energyV < 20 ? 'linear-gradient(90deg,#e74c3c,#f39c12)' : 'linear-gradient(90deg,#f1c40f,#7ee081)';
    },
    objectives(lines) {
      const html = lines.map((l) => `<li class="${l.done ? 'done' : ''}${l.hot ? ' hot' : ''}"><span class="t">${l.text}</span></li>`).join('');
      if (html !== lastObj) { $('lc-list').innerHTML = html; lastObj = html; }
    },
    badge(n) { const b = $('phone-badge'); b.hidden = !n; b.textContent = n; },
    action(label) {
      if (!label) { act.hidden = true; return; }
      if (act.textContent !== label) act.textContent = label;
      act.hidden = false;
    },
  };
}

// ---------- hội thoại ----------
// speaker: { name, color, initials } hoặc null (lời dẫn)
export function createDialogue() {
  const root = el('div', 'dlg', `
    <div class="dlg-box">
      <div class="dlg-who"><i class="dlg-face"></i><b class="dlg-name"></b><small class="dlg-role"></small></div>
      <p class="dlg-text"></p>
      <div class="dlg-choices"></div>
      <div class="dlg-next">Tiếp ▸</div>
    </div>`);
  root.hidden = true;
  document.body.appendChild(root);
  const q = (s) => root.querySelector(s);
  let typing = null, waiting = null;

  function show(sp, text) {
    root.hidden = false;
    root.classList.toggle('narr', !sp);
    if (sp) {
      q('.dlg-face').textContent = sp.initials || sp.name[0];
      q('.dlg-face').style.background = sp.color;
      q('.dlg-name').textContent = sp.name;
      q('.dlg-role').textContent = sp.role || '';
    }
    const p = q('.dlg-text');
    p.textContent = '';
    clearInterval(typing?.id);
    if (!text) { typing = null; return; }
    let i = 0;
    typing = { text, id: setInterval(() => { i += 2; p.textContent = text.slice(0, i); if (i >= text.length) finishType(); }, 22) };
  }
  function finishType() { if (!typing) return; clearInterval(typing.id); q('.dlg-text').textContent = typing.text; typing = null; }

  function advance() {
    if (typing) { finishType(); return; }
    if (waiting?.kind === 'line') { const w = waiting; waiting = null; w.resolve(); }
  }
  root.addEventListener('pointerdown', (e) => { if (!e.target.closest('.dlg-choices')) { e.preventDefault(); advance(); } });
  addEventListener('keydown', (e) => {
    if (root.hidden || e.target.tagName === 'INPUT') return;
    if (waiting?.kind === 'line' && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE')) { e.preventDefault(); e.stopImmediatePropagation(); advance(); }
    else if (waiting?.kind === 'ask') {
      const n = +e.key;
      if (n >= 1 && n <= waiting.n) { e.preventDefault(); e.stopImmediatePropagation(); q(`.dlg-choices button:nth-child(${n})`)?.click(); }
      else if (typing && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE')) { e.preventDefault(); e.stopImmediatePropagation(); finishType(); }
    }
  }, true);

  return {
    isOpen: () => !root.hidden,
    say(sp, text) {
      show(sp, text);
      q('.dlg-choices').innerHTML = ''; q('.dlg-next').hidden = false;
      return new Promise((resolve) => { waiting = { kind: 'line', resolve }; });
    },
    ask(sp, text, options) {
      if (text) show(sp, text); else if (sp) show(sp, ''); else show(null, '');
      q('.dlg-next').hidden = true;
      const box = q('.dlg-choices');
      box.innerHTML = options.map((o, i) => `<button><kbd>${i + 1}</kbd>${esc(o)}</button>`).join('');
      return new Promise((resolve) => {
        waiting = { kind: 'ask', n: options.length };
        box.querySelectorAll('button').forEach((b, i) => {
          b.onclick = (e) => { e.stopPropagation(); finishType(); waiting = null; box.innerHTML = ''; resolve(i); };
        });
      });
    },
    close() { clearInterval(typing?.id); typing = null; waiting = null; root.hidden = true; },
  };
}

// ---------- bảng chọn chung ----------
// items: [{ key, label, sub, disabled }] → trả về key (null nếu đóng)
export function createSheet() {
  const root = el('div', 'life-sheet', '<div class="ls-panel"><button class="ls-close" aria-label="Đóng">✕</button><h2></h2><div class="ls-body"></div></div>');
  root.hidden = true;
  document.body.appendChild(root);
  const q = (s) => root.querySelector(s);
  let done = null;
  const close = (v = null) => { if (root.hidden) return; root.hidden = true; const d = done; done = null; d?.(v); };
  q('.ls-close').onclick = () => close(null);
  root.addEventListener('pointerdown', (e) => { if (e.target === root) close(null); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !root.hidden) close(null); });
  return {
    isOpen: () => !root.hidden,
    close,
    // mở với nội dung HTML tuỳ ý; bind(root, close) để gắn sự kiện
    custom(title, html, bind, cls = '') {
      close(null);
      q('h2').textContent = title;
      q('.ls-body').innerHTML = html;
      q('.ls-panel').className = `ls-panel ${cls}`;
      root.hidden = false;
      return new Promise((resolve) => { done = resolve; bind?.(q('.ls-body'), close); });
    },
    menu(title, items, intro = '') {
      const html = (intro ? `<p class="ls-intro">${intro}</p>` : '') + `<div class="ls-items">${items.map((it, i) => `
        <button data-i="${i}" ${it.disabled ? 'disabled' : ''}><b>${it.label}</b>${it.sub ? `<small>${it.sub}</small>` : ''}</button>`).join('')}</div>`;
      return this.custom(title, html, (body, cl) => {
        body.querySelectorAll('.ls-items button').forEach((b) => { b.onclick = () => cl(items[+b.dataset.i].key); });
      });
    },
  };
}

// ---------- màn chuyển cảnh (tối dần, hiện chữ, sáng lại) ----------
export function createFade() {
  const root = el('div', 'life-fade', '<p></p>');
  document.body.appendChild(root);
  let busy = false;
  return {
    isOpen: () => busy,
    async play(text, ms = 2200, during) {
      busy = true;
      root.querySelector('p').textContent = text || '';
      root.classList.add('on');
      await new Promise((r) => setTimeout(r, 600));
      await during?.();
      await new Promise((r) => setTimeout(r, ms));
      root.classList.remove('on');
      await new Promise((r) => setTimeout(r, 500));
      busy = false;
    },
  };
}
