// Màn chọn chế độ chơi sau khi dựng xong thành phố:
//   - Khám phá: dạo phố, 12 địa điểm, mảnh ghép (như trước)
//   - Ở Lại Quy Nhơn: sống, đi làm, kết bạn, hẹn hò (src/life/)
// ?mode=explore hoặc ?mode=life để bỏ qua màn này.
const LIFE_KEY = 'qn3d-life-v1';

export function chooseMode() {
  const p = new URLSearchParams(location.search).get('mode');
  let save = null;
  try { save = JSON.parse(localStorage.getItem(LIFE_KEY) || 'null'); } catch { /* không đọc được */ }
  if (p === 'explore') return Promise.resolve('explore');
  if (p === 'life') return Promise.resolve(save ? 'life' : 'new');

  const root = document.createElement('div');
  root.className = 'mode-menu';
  root.innerHTML = `
    <div class="mm-inner">
      <div class="mm-logo">QUY NHƠN <span>3D</span></div>
      <p class="mm-sub">Chọn cách bạn muốn ở lại thành phố biển</p>
      <div class="mm-cards">
        <button class="mm-card" data-m="explore">
          <span class="mm-ic">🗺️</span><b>Khám phá</b>
          <small>Dạo phố, chạy xe máy, tìm hiểu 12 địa điểm và sưu tầm mảnh ghép.</small>
        </button>
        <div class="mm-card life">
          <span class="mm-tag">MỚI</span>
          <span class="mm-ic">🏠</span><b>Ở Lại Quy Nhơn</b>
          <small>Thuê phòng trọ, làm ở quán cà phê ven biển, kết bạn, hẹn hò. Mỗi ngày một câu chuyện.</small>
          <div class="mm-actions">
            ${save?.profile ? `<button class="primary" data-m="life">Tiếp tục · ${escapeHtml(save.profile.name)}, ngày ${save.day}</button><button data-m="new">Bắt đầu mới</button>` : '<button class="primary" data-m="new">Bắt đầu</button>'}
          </div>
        </div>
      </div>
    </div>`;
  document.body.appendChild(root);
  return new Promise((resolve) => {
    root.querySelectorAll('[data-m]').forEach((b) => {
      b.onclick = () => {
        const m = b.dataset.m;
        if (m === 'new' && save?.profile && !b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Xoá bản lưu cũ và bắt đầu?'; return; }
        if (m === 'new') { try { localStorage.removeItem(LIFE_KEY); } catch { /* bỏ qua */ } }
        root.remove();
        resolve(m);
      };
    });
  });
}

const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
