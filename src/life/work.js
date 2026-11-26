// Ca làm ở Cà phê Sóng: khách gọi món, chọn đủ nguyên liệu rồi bấm "Giao món" trước khi hết giờ.
// Đúng món: khách vui, có tiền boa. Sai hoặc hết giờ: khách không vui. Một ca có 6 khách.
import { DRINKS, INGREDIENTS, CUSTOMERS } from './content.js';
import { esc, money } from './ui.js';

const ORDERS = 6, TIME = 14;

export function playShift(sheet, shift, { late, sfx }) {
  let res = null;
  const p = sheet.custom(`☕ ${shift.name} · Cà phê Sóng`, `
    <div class="wk">
      <div class="wk-top"><span class="wk-n">Khách 1/${ORDERS}</span><span class="wk-tip">Tiền boa: 0đ</span></div>
      <div class="wk-order"><span class="wk-face"></span><div><small>Khách gọi</small><b class="wk-drink"></b></div></div>
      <div class="wk-timer"><i></i></div>
      <div class="wk-ings">${INGREDIENTS.map((g) => `<button data-id="${g.id}"><span>${g.icon}</span>${esc(g.name)}</button>`).join('')}</div>
      <div class="wk-cup"></div>
      <div class="wk-actions"><button class="wk-clear">Làm lại</button><button class="wk-serve primary">Giao món ✓</button></div>
      <p class="wk-msg">${late ? 'Bạn tới trễ, ca này bị trừ 25% lương.' : 'Chọn đủ nguyên liệu cho món khách gọi, không thừa không thiếu.'}</p>
    </div>`, (body, close) => {
    const q = (s) => body.querySelector(s);
    let i = 0, ok = 0, tips = 0, picked = new Set(), cur = null, t0 = 0, timer = null, locked = false;
    const showCup = () => { q('.wk-cup').innerHTML = picked.size ? [...picked].map((id) => INGREDIENTS.find((g) => g.id === id).icon).join(' ') : '<small>Ly đang trống</small>'; };
    const next = () => {
      if (!sheet.isOpen()) { clearInterval(timer); return; } // đóng bảng giữa ca: bỏ ca
      if (i >= ORDERS) return finish();
      cur = DRINKS[Math.floor(Math.random() * DRINKS.length)];
      picked = new Set(); showCup(); locked = false;
      body.querySelectorAll('.wk-ings button').forEach((b) => b.classList.remove('on'));
      q('.wk-n').textContent = `Khách ${i + 1}/${ORDERS}`;
      q('.wk-face').textContent = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
      q('.wk-drink').textContent = cur.name;
      t0 = performance.now();
      clearInterval(timer);
      timer = setInterval(() => {
        if (!sheet.isOpen()) { clearInterval(timer); return; }
        const left = 1 - (performance.now() - t0) / (TIME * 1000);
        q('.wk-timer i').style.width = `${Math.max(0, left) * 100}%`;
        if (left <= 0) serve(true);
      }, 80);
    };
    const serve = (timeout = false) => {
      if (locked) return;
      locked = true; clearInterval(timer);
      const right = !timeout && cur.need.length === picked.size && cur.need.every((n) => picked.has(n));
      if (right) {
        const fast = 1 - (performance.now() - t0) / (TIME * 1000);
        const tip = fast > 0.55 ? 15000 : fast > 0.25 ? 10000 : 5000;
        ok++; tips += tip; sfx?.('right');
        q('.wk-msg').innerHTML = `<span class="good">Khách: "Ngon quá!" +${money(tip)} tiền boa</span>`;
      } else {
        sfx?.('wrong');
        const names = cur.need.map((n) => INGREDIENTS.find((g) => g.id === n).name).join(', ');
        q('.wk-msg').innerHTML = `<span class="bad">${timeout ? 'Khách chờ lâu quá…' : 'Sai món rồi!'} ${esc(cur.name)} gồm: ${esc(names)}.</span>`;
      }
      q('.wk-tip').textContent = `Tiền boa: ${money(tips)}`;
      i++;
      setTimeout(next, right ? 900 : 2200);
    };
    const finish = () => {
      clearInterval(timer);
      res = { ok, total: ORDERS, tips };
      q('.wk').innerHTML = `<div class="wk-done"><div class="big">${ok >= 5 ? '🌟' : ok >= 3 ? '🙂' : '😅'}</div>
        <p>Làm đúng <b>${ok}/${ORDERS}</b> món · tiền boa <b>${money(tips)}</b></p>
        <button class="primary wk-end">Hết ca</button></div>`;
      q('.wk-end').onclick = () => close('done');
    };
    body.querySelectorAll('.wk-ings button').forEach((b) => {
      b.onclick = () => { if (locked) return; const id = b.dataset.id; picked.has(id) ? picked.delete(id) : picked.add(id); b.classList.toggle('on', picked.has(id)); sfx?.('click'); showCup(); };
    });
    q('.wk-clear').onclick = () => { if (locked) return; picked.clear(); body.querySelectorAll('.wk-ings button').forEach((b) => b.classList.remove('on')); showCup(); };
    q('.wk-serve').onclick = () => serve(false);
    next();
  }, 'wide');
  return p.then(() => res || { ok: 0, total: ORDERS, tips: 0, quit: true });
}
