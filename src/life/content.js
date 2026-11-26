// Nội dung chế độ "Ở Lại Quy Nhơn": địa điểm, nhân vật, lịch sinh hoạt, quà, đồ uống, ca làm,
// hội thoại hằng ngày và các buổi hẹn. Hội thoại viết dạng hàm async dùng ctx (xem life/index.js):
//   await ctx.say(id, text)            một câu thoại (id: mã nhân vật, 'me' là người chơi, null là lời dẫn)
//   const i = await ctx.ask(id, text, [lựa chọn…])   trả về số thứ tự lựa chọn
//   ctx.like(id, n)                    cộng/trừ độ thân thiết
//   await ctx.walkTo(placeKey, việc)   người đi cùng theo sau, chờ tới nơi
//   await ctx.photo(việc)              chờ người chơi bấm chụp ảnh
// {name} trong câu thoại được thay bằng tên người chơi.
import { LANDMARKS, siteToWorld } from '../world/landmark-sites.js';
import { FOODS } from '../sidequests.js';

const at = (id, lx, lz) => siteToWorld(LANDMARKS.find((l) => l.id === id), lx, lz);

// ---------- địa điểm (toạ độ mét, gốc tại tượng đài; x đông, z nam) ----------
// Vị trí được "bắt" vào ô đi được gần nhất khi vào game.
export const PLACES = {
  station: { name: 'Ga Quy Nhơn', icon: '🚉', pos: at('station', 0, 27), taxi: true },
  stationTuan: { name: 'Trước cửa ga', icon: '🚉', pos: at('station', 3.5, 22), exact: true },
  home: { name: 'Nhà trọ Dì Bảy', icon: '🏠', pos: [262, -372], taxi: true },
  cafe: { name: 'Cà phê Sóng', icon: '☕', pos: [436, -170], taxi: true },
  beach: { name: 'Bãi biển Xuân Diệu', icon: '🏖️', pos: [470, -128], taxi: true },
  shore: { name: 'Mép sóng Xuân Diệu', icon: '🌊', pos: [560, -40] },
  sunrise: { name: 'Bãi biển trước Quảng trường', icon: '🌅', pos: [224, 128] },
  plaza: { name: 'Quảng trường Nguyễn Tất Thành', icon: '🎸', pos: [140, 40], taxi: true },
  museum: { name: 'Bảo tàng Tổng hợp', icon: '🏛️', pos: at('museum', 0, 24), taxi: true },
  market: { name: 'Chợ Lớn', icon: '🛒', pos: at('market', -12, 34), taxi: true },
  shop: { name: 'Sạp quà Cô Hạnh', icon: '🎁', pos: at('market', 14, 34) },
  banhxeo: { name: 'Xe bánh xèo tôm nhảy', icon: '🥞', pos: [FOODS[0].pos[0] + 2.5, FOODS[0].pos[1] + 2.5] },
  thapdoi: { name: 'Tháp Đôi', icon: '🛕', pos: at('thapdoi', 0, 26), taxi: true },
  thapdoiIn: { name: 'Sân Tháp Đôi', icon: '🛕', pos: at('thapdoi', 4, 12) },
  hmtGate: { name: 'Chân đồi Thi Nhân', icon: '✒️', pos: at('hanmactu', -8, 9), taxi: true },
  hmtView: { name: 'Đồi Thi Nhân', icon: '✒️', pos: at('hanmactu', 0, 13) },
  hoanghau: { name: 'Bãi tắm Hoàng Hậu', icon: '🪨', pos: at('hoanghau', 4, -20), taxi: true },
  hoanghauRocks: { name: 'Bãi đá trứng', icon: '🪨', pos: at('hoanghau', 1, 4) },
  // chỗ đứng cố định quanh đồ dựng (tính lại khi đặt quầy, cổng nhà trọ trong life/index.js)
  cafeStaff: { name: 'Cà phê Sóng', icon: '☕', pos: [436, -170], exact: true },
  cafeTable: { name: 'Cà phê Sóng', icon: '☕', pos: [436, -170], exact: true },
  homeYard: { name: 'Nhà trọ Dì Bảy', icon: '🏠', pos: [262, -372], exact: true },
};

// ---------- quà (mua ở Sạp quà Cô Hạnh, chợ Lớn) ----------
export const ITEMS = {
  hoa: { name: 'Bó hoa sứ', icon: '💐', price: 40000, desc: 'Hoa sứ trắng thơm nhẹ, cột dây cói.' },
  tho: { name: 'Tập thơ Hàn Mặc Tử', icon: '📖', price: 60000, desc: 'Bản in bìa giấy dó, có lời giới thiệu về những năm ông sống ở Quy Nhơn.' },
  phim: { name: 'Cuộn phim máy ảnh', icon: '🎞️', price: 80000, desc: 'Phim màu 36 kiểu, cho máy ảnh cơ.' },
  nem: { name: 'Nem chợ Huyện', icon: '🍃', price: 30000, desc: 'Chục nem chua gói lá chuối, đặc sản Tuy Phước.' },
  banhit: { name: 'Bánh ít lá gai', icon: '🍙', price: 25000, desc: 'Bánh ít lá gai nhân đậu xanh dừa, đen bóng, dẻo thơm.' },
  vongtay: { name: 'Vòng tay vỏ ốc', icon: '🐚', price: 50000, desc: 'Vòng tay kết vỏ ốc nhặt ở bãi Kỳ Co.' },
  matong: { name: 'Hũ mật ong rừng', icon: '🍯', price: 70000, desc: 'Mật ong rừng miền núi Bình Định, sánh và thơm.' },
};

// ---------- nhân vật ----------
// schedule: [phút bắt đầu, phút kết thúc, địa điểm, hoạt động]; ngoài các khung giờ là ở nhà (không hiện).
// likes: love (+12), like (+7), hate (−6); quà khác: +4.
export const PEOPLE = {
  dibay: {
    name: 'Dì Bảy', role: 'Chủ nhà trọ', color: '#b0648e', initials: 'B',
    look: { shirt: '#8e5ba8', pants: '#2b2b38', skin: '#d6a07a', hair: '#3a2f2a', hairStyle: 'bun', height: 1.55 },
    schedule: [[330, 420, 'market'], [420, 1290, 'homeYard']], offset: [1.8, 0.6],
    likes: { love: ['hoa', 'matong'], like: ['banhit'], hate: ['vongtay'] },
  },
  loc: {
    name: 'Anh Lộc', role: 'Chủ quán Cà phê Sóng', color: '#8a5a3c', initials: 'L', props: ['apron'],
    look: { shirt: '#f2efe6', pants: '#3b3f46', skin: '#c68f66', hair: '#141210', height: 1.74 },
    schedule: [[360, 1320, 'cafeStaff']], offset: [0, 0],
    likes: { love: ['matong'], like: ['banhit', 'nem'], hate: [] },
  },
  maian: {
    name: 'Mai An', role: 'Hướng dẫn viên Bảo tàng', color: '#d9a441', initials: 'A', props: ['camera'], romance: true,
    look: { shirt: '#f3dfa2', pants: '#d8c7a5', skin: '#efc6a4', hair: '#1d1a18', hairStyle: 'long', height: 1.6 },
    schedule: [[330, 450, 'sunrise'], [480, 990, 'museum'], [1020, 1110, 'beach'], [1140, 1290, 'cafeTable']], offset: [-2.4, 1.2],
    likes: { love: ['tho', 'phim'], like: ['hoa', 'vongtay'], hate: ['nem'] },
  },
  khoi: {
    name: 'Khôi', role: 'Dạy chèo SUP, cứu hộ bãi biển', color: '#2a8fa8', initials: 'K', props: ['guitar'], romance: true,
    look: { shirt: '#1f6f8b', pants: '#e8e2d2', skin: '#b97c55', hair: '#141210', height: 1.76 },
    schedule: [[330, 600, 'beach'], [630, 840, 'market'], [900, 1050, 'beach'], [1140, 1320, 'plaza', 'guitar']], offset: [2.6, -1.4],
    likes: { love: ['nem', 'banhit'], like: ['vongtay', 'matong'], hate: ['tho'] },
  },
  tuan: {
    name: 'Tuấn', role: 'Xe ôm, giao hàng', color: '#e07b39', initials: 'T',
    look: { shirt: '#e67e22', pants: '#2c3e50', skin: '#c68f66', hair: '#2b1e16', height: 1.68 },
    schedule: [[360, 660, 'station'], [690, 1020, 'market'], [1050, 1320, 'plaza']], offset: [-2, -2],
    likes: { love: ['nem', 'banhit'], like: ['matong'], hate: ['hoa'] },
  },
};
export const ME = { name: 'Bạn', color: '#2f7f86' };

// lý do tới Quy Nhơn (chọn lúc tạo nhân vật): thêm chút thân thiết ban đầu với một người
export const REASONS = [
  { id: 'slow', text: 'Muốn sống chậm lại', bonus: 'dibay' },
  { id: 'photo', text: 'Đi tìm cảm hứng chụp ảnh', bonus: 'maian' },
  { id: 'sea', text: 'Thương biển từ nhỏ', bonus: 'khoi' },
];

// ---------- công việc: Cà phê Sóng ----------
export const SHIFTS = [
  { id: 'sang', name: 'Ca sáng', from: 420, to: 660, pay: 120000 },
  { id: 'chieu', name: 'Ca chiều', from: 840, to: 1080, pay: 120000 },
  { id: 'toi', name: 'Ca tối', from: 1110, to: 1320, pay: 140000 },
];
export const INGREDIENTS = [
  { id: 'caphe', name: 'Cà phê', icon: '☕' }, { id: 'suadac', name: 'Sữa đặc', icon: '🥫' },
  { id: 'suatuoi', name: 'Sữa tươi', icon: '🥛' }, { id: 'kemmuoi', name: 'Kem muối', icon: '🧂' },
  { id: 'tra', name: 'Trà', icon: '🍵' }, { id: 'chanh', name: 'Chanh', icon: '🍋' },
  { id: 'duong', name: 'Đường', icon: '🍬' }, { id: 'da', name: 'Đá', icon: '🧊' },
  { id: 'xoai', name: 'Xoài', icon: '🥭' }, { id: 'dua', name: 'Dừa', icon: '🥥' },
];
export const DRINKS = [
  { name: 'Cà phê đen đá', need: ['caphe', 'da'] },
  { name: 'Cà phê sữa đá', need: ['caphe', 'suadac', 'da'] },
  { name: 'Bạc xỉu', need: ['caphe', 'suadac', 'suatuoi', 'da'] },
  { name: 'Cà phê muối', need: ['caphe', 'suadac', 'kemmuoi'] },
  { name: 'Trà chanh', need: ['tra', 'chanh', 'duong', 'da'] },
  { name: 'Sinh tố xoài', need: ['xoai', 'suadac', 'da'] },
  { name: 'Dừa tươi', need: ['dua'] },
  { name: 'Trà đá', need: ['tra', 'da'] },
];
export const CUSTOMERS = ['🧑‍🦱', '👩', '👨‍🦳', '👧', '🧔', '👵', '🧑', '👱‍♀️', '👨‍🎓', '👩‍🦰'];

// ---------- mở đầu ----------
export const NARRATION = [
  'Ba năm chạy deadline ở Sài Gòn, bạn quyết định dừng lại.',
  'Trong ba lô có vài bộ đồ, một chiếc máy ảnh cũ và tờ giấy ghi địa chỉ phòng trọ của Dì Bảy, bạn thân của mẹ.',
  'Tàu vào ga Quy Nhơn lúc xế chiều. Gió biển thổi qua sân ga, mặn và mát.',
];

// lần gặp đầu tiên với từng người
export const INTROS = {
  async tuan(ctx) {
    await ctx.say('tuan', 'Ê, mới xuống tàu hả? Đi đâu tui chở, giá sinh viên nghen!');
    const c = await ctx.ask('tuan', 'Đi đâu nè?', ['Cho mình tới nhà trọ Dì Bảy', 'Chở tới đó hết bao nhiêu vậy?']);
    if (c === 1) await ctx.say('tuan', 'Tiền bạc gì, người mới tới mà! Mà đi đâu mới được?');
    await ctx.say('me', 'Nhà trọ Dì Bảy, gần đường Xuân Diệu.');
    await ctx.say('tuan', 'Dì Bảy hả? Ở khu này ai mà hông biết Dì Bảy! Lên xe, tui chở miễn phí, coi như quà làm quen.');
    await ctx.say('tuan', 'Tui tên Tuấn, chạy xe ôm với giao hàng. Có gì cần cứ nhắn tui nghen, {name}!');
  },
  async dibay(ctx) {
    await ctx.say('dibay', 'Trời đất, {name} đó hả? Mẹ con gọi cho dì cả tuần nay rồi. Vô đây, phòng dì dọn sẵn rồi.');
    await ctx.say('dibay', 'Phòng trên lầu, cửa sổ nhìn ra hướng biển. Tối có gió, khỏi cần mở quạt.');
    const c = await ctx.ask('dibay', 'Con tính ở đây lâu không?', ['Con muốn ở lại tìm việc làm, dì ạ', 'Con cũng chưa biết nữa', 'Ở tới khi nào hết tiền thì thôi dì']);
    if (c === 0) { ctx.like('dibay', 4); await ctx.say('dibay', 'Vậy thì tốt quá. Người trẻ ở đây ít, ở lại cho phố vui.'); }
    else if (c === 1) await ctx.say('dibay', 'Chưa biết thì cứ ở đi rồi biết. Biển nó giữ chân người ta lắm.');
    else { ctx.like('dibay', 2); await ctx.say('dibay', 'Cái đứa này! Ở đây có dì, đâu ai để con đói.'); }
    await ctx.say('dibay', 'Thằng Lộc mở quán Cà phê Sóng ngoài đường Xuân Diệu đang kiếm người phụ. Con ra đó hỏi thử, nói dì giới thiệu.');
    await ctx.say('dibay', 'Mệt thì về phòng ngủ. Đói thì ra chợ Lớn ăn bánh xèo tôm nhảy. Ở Quy Nhơn sống chậm thôi con.');
  },
  async loc(ctx) {
    await ctx.say('loc', 'Dì Bảy gọi anh rồi. Em là {name} hả? Biết pha cà phê không?');
    const c = await ctx.ask('loc', '', ['Biết chút chút ạ', 'Chưa, nhưng em học nhanh', 'Em uống giỏi lắm']);
    if (c === 0) { ctx.like('loc', 3); await ctx.say('loc', 'Chút chút là đủ. Phần còn lại anh chỉ.'); }
    else if (c === 1) { ctx.like('loc', 4); await ctx.say('loc', 'Được. Anh thích người nói thật.'); }
    else { ctx.like('loc', 2); await ctx.say('loc', '…Uống giỏi thì ít nhất cũng biết ngon dở. Tạm chấp nhận.'); }
    await ctx.say('loc', 'Quán có ba ca: sáng 7 tới 11 giờ, chiều 2 tới 6 giờ, tối 6 rưỡi tới 10 giờ. Tới ca thì vô quầy bấm "Vào ca". Làm đúng món khách vui, có thêm tiền boa.');
    await ctx.say('loc', 'À, tối nào cũng có cô An bên bảo tàng ghé đây đọc sách, ngồi cái bàn sát biển. Khách quen, nhớ mặt nghen.');
  },
  async maian(ctx) {
    await ctx.say('maian', 'À, bạn là người mới ở quán anh Lộc hả? Mình là An, làm hướng dẫn viên ở Bảo tàng Tổng hợp.');
    await ctx.say('maian', 'Mình hay ra đây ngồi đọc sách. Tiếng sóng vừa đủ, không ồn mà cũng không buồn.');
    const c = await ctx.ask('maian', '', ['Bạn đang đọc gì vậy?', 'Làm hướng dẫn viên chắc biết nhiều chuyện hay lắm', 'Mình cũng mang theo máy ảnh nè']);
    if (c === 0) { ctx.like('maian', 4); await ctx.say('maian', 'Thơ Hàn Mặc Tử. Ông sống những năm cuối đời ở Quy Nhơn, mộ ông ở đồi Thi Nhân bên Ghềnh Ráng.'); }
    else if (c === 1) { ctx.like('maian', 3); await ctx.say('maian', 'Cũng nhiều. Hôm nào bạn ghé bảo tàng, mình kể chuyện mấy con sư tử đá Chăm Pa cho nghe.'); }
    else { ctx.like('maian', 5); await ctx.say('maian', 'Thật hả? Máy gì vậy? Mình chụp phim, nhưng toàn chụp biển lúc sáng sớm thôi.'); }
    await ctx.say('maian', 'Rất vui được làm quen nha, {name}.');
  },
  async khoi(ctx) {
    await ctx.say('khoi', 'Ê, người mới hả? Nhìn là biết, da chưa ăn nắng biển.');
    await ctx.say('khoi', 'Tui là Khôi. Sáng dạy chèo ván SUP, chiều trực cứu hộ ngoài bãi. Quê tui ở Nhơn Lý, gần Eo Gió.');
    const c = await ctx.ask('khoi', '', ['Bạn đàn hay ghê', 'Dạy mình chèo SUP được không?', 'Cứu hộ chắc vất vả lắm hả?']);
    if (c === 0) { ctx.like('khoi', 4); await ctx.say('khoi', 'Đàn chơi thôi. Tối nào ở quảng trường cũng có người ngồi nghe, đông vui lắm.'); }
    else if (c === 1) { ctx.like('khoi', 5); await ctx.say('khoi', 'Được chứ! Sáng sớm biển êm nhất. Bữa nào rảnh tui dạy, bồ chỉ cần đừng sợ ướt.'); }
    else { ctx.like('khoi', 3); await ctx.say('khoi', 'Mùa hè thì cực. Mà thấy người ta bơi vui, tui cũng vui.'); }
    await ctx.say('khoi', 'Gọi tui là Khôi được rồi. Gặp lại nghen, {name}!');
  },
};

// ---------- chuyện hằng ngày ----------
// Mỗi ngày nói chuyện lần đầu với một người: mở một chủ đề chưa nói (need: số tim tối thiểu).
const topic = (id, need, run) => ({ id, need, run });
export const TALKS = {
  maian: [
    topic('cham', 0, async (ctx) => {
      await ctx.say('maian', 'Hôm nay có đoàn khách hỏi mình vì sao tháp Chăm ở Quy Nhơn không còn chóp. Bạn đoán thử xem?');
      const c = await ctx.ask('maian', '', ['Chắc do thời gian, mưa gió làm sụp mất', 'Người xưa xây vậy cho mát', 'Mình không rành mấy chuyện này']);
      if (c === 0) { ctx.like('maian', 6); await ctx.say('maian', 'Đúng rồi! Phần chóp cao, mỏng, chịu mưa gió nhiều nhất nên sụp trước. Bạn hợp làm hướng dẫn viên đó.'); }
      else if (c === 1) { ctx.like('maian', 3); await ctx.say('maian', 'Haha, với nắng Quy Nhơn thì nghe cũng hợp lý ghê.'); }
      else { ctx.like('maian', 1); await ctx.say('maian', 'Không sao, hôm nào ghé bảo tàng mình kể từ đầu cho nghe.'); }
    }),
    topic('film', 0, async (ctx) => {
      await ctx.say('maian', 'Mình vừa rửa cuộn phim chụp tuần trước. Có tấm thuyền thúng lúc 5 giờ sáng, nước biển xanh như mực.');
      const c = await ctx.ask('maian', 'Bạn thích chụp điện thoại hay máy phim hơn?', ['Máy phim, vì phải chờ mới biết ảnh ra sao', 'Điện thoại cho nhanh', 'Mình chỉ thích được người khác chụp thôi']);
      if (c === 0) { ctx.like('maian', 7); await ctx.say('maian', 'Đúng vậy! Cái lúc chờ rửa phim hồi hộp như chờ thư vậy.'); }
      else if (c === 1) { ctx.like('maian', 2); await ctx.say('maian', 'Cũng đúng. Đẹp hay không là ở người cầm máy mà.'); }
      else { ctx.like('maian', 4); await ctx.say('maian', 'Vậy bữa nào mình chụp cho bạn một cuộn luôn.'); }
    }),
    topic('work', 1, async (ctx) => {
      await ctx.say('maian', 'Làm ở quán anh Lộc quen chưa? Ảnh ít nói nhưng tốt bụng lắm.');
      const c = await ctx.ask('maian', '', ['Quen rồi, pha cà phê muối giờ chuẩn luôn', 'Vẫn hay quên công thức', 'Mệt lắm, chắc mình nghỉ']);
      if (c === 0) { ctx.like('maian', 5); await ctx.say('maian', 'Vậy tối nay pha cho mình một ly nha. Ít ngọt.'); }
      else if (c === 1) { ctx.like('maian', 4); await ctx.say('maian', 'Hồi mới làm hướng dẫn viên mình cũng quên trước quên sau. Từ từ là nhớ.'); }
      else { ctx.like('maian', 0); await ctx.say('maian', 'Đừng nghỉ vội. Mới tới mà, cho Quy Nhơn thêm chút thời gian.'); }
    }),
    topic('poem', 1, async (ctx) => {
      await ctx.say('maian', 'Bạn biết không, Hàn Mặc Tử bị bệnh nặng mà vẫn viết. Những bài hay nhất của ông ra đời trong mấy năm cuối ở đây.');
      const c = await ctx.ask('maian', '', ['Chắc biển Quy Nhơn cho ông nhiều cảm hứng', 'Buồn quá, đổi chủ đề đi', 'Bạn đọc thơ cho mình nghe đi']);
      if (c === 0) { ctx.like('maian', 6); await ctx.say('maian', 'Mình cũng nghĩ vậy. Ở đây trăng lên trên biển, đẹp đến mức thấy buồn.'); }
      else if (c === 1) { ctx.like('maian', -2); await ctx.say('maian', 'À… ừ, xin lỗi, mình hay nói mấy chuyện này quá.'); }
      else { ctx.like('maian', 7); await ctx.say('maian', 'Ở đây đông người, ngại lắm. Để hôm nào lên đồi Thi Nhân, mình đọc.'); }
    }),
    topic('family', 2, async (ctx) => {
      await ctx.say('maian', 'Nhà mình ở Tuy Phước, cách đây chừng nửa tiếng. Mẹ mình gói nem chợ Huyện bán, nên từ nhỏ mình ăn nem tới ngán luôn.');
      const c = await ctx.ask('maian', 'Còn bạn, nhớ nhà không?', ['Nhớ, nhưng ở đây ai cũng tử tế nên đỡ', 'Không nhớ lắm', 'Nhớ nhất là món mẹ nấu']);
      if (c === 0) { ctx.like('maian', 6); await ctx.say('maian', 'Vậy là bạn bắt đầu thành người Quy Nhơn rồi đó.'); }
      else if (c === 1) { ctx.like('maian', 2); await ctx.say('maian', 'Chắc tại bạn mới đi. Mấy tháng nữa mới thấm.'); }
      else { ctx.like('maian', 5); await ctx.say('maian', 'Bữa nào về Tuy Phước chơi, mẹ mình nấu cho ăn. Trừ nem nha.'); }
    }),
    topic('dream', 3, async (ctx) => {
      await ctx.say('maian', 'Mình đang để dành tiền làm một triển lãm ảnh nho nhỏ. Tên là "Quy Nhơn trước sáu giờ sáng".');
      const c = await ctx.ask('maian', 'Bạn thấy sao?', ['Tên hay quá. Mình muốn là người xem đầu tiên', 'Có ai đi xem ảnh lúc sáu giờ sáng đâu', 'Cần phụ gì cứ gọi mình']);
      if (c === 0) { ctx.like('maian', 8); await ctx.say('maian', 'Hứa nha. Người xem đầu tiên được chọn một tấm mang về.'); }
      else if (c === 1) { ctx.like('maian', 1); await ctx.say('maian', 'Ý là ảnh chụp lúc sáu giờ sáng… nhưng mà ý bạn cũng làm mình cười.'); }
      else { ctx.like('maian', 7); await ctx.say('maian', 'Thật không? Vậy bạn lo phần treo ảnh, mình lo phần lo lắng.'); }
    }),
  ],
  khoi: [
    topic('sea', 0, async (ctx) => {
      await ctx.say('khoi', 'Hôm nay biển êm re. Mà bồ có biết nhìn chỗ nào có dòng rút không?');
      const c = await ctx.ask('khoi', '', ['Chỗ nước sẫm màu, sóng không vỗ vào bờ', 'Chỗ nhiều người tắm nhất', 'Biển là biển, nhìn sao biết']);
      if (c === 0) { ctx.like('khoi', 7); await ctx.say('khoi', 'Chuẩn! Gặp dòng rút thì bơi ngang song song bờ, đừng bơi thẳng vô. Nhớ nghen.'); }
      else if (c === 1) { ctx.like('khoi', 1); await ctx.say('khoi', 'Ờ… chỗ đông người thì an toàn hơn thật, nhưng hông phải vậy đâu.'); }
      else { ctx.like('khoi', 2); await ctx.say('khoi', 'Để tui chỉ: chỗ nước sẫm, sóng hông vỗ, rác nổi trôi ra ngoài. Né chỗ đó.'); }
    }),
    topic('nhonly', 0, async (ctx) => {
      await ctx.say('khoi', 'Quê tui ở Nhơn Lý. Sáng ra chạy xe qua cầu Thị Nại, gió đầm thổi mát rượi.');
      const c = await ctx.ask('khoi', 'Bồ đi Kỳ Co với Eo Gió chưa?', ['Chưa, mà nghe nói đẹp lắm', 'Đông khách du lịch quá, ngại', 'Đi rồi, đẹp mê luôn']);
      if (c === 0) { ctx.like('khoi', 6); await ctx.say('khoi', 'Đẹp thiệt. Đi sáng sớm, nước trong thấy cả san hô. Bữa nào tui dẫn đường.'); }
      else if (c === 1) { ctx.like('khoi', 3); await ctx.say('khoi', 'Đi ngày thường là vắng. Dân làng tui còn biết mấy góc khách hông biết.'); }
      else { ctx.like('khoi', 4); await ctx.say('khoi', 'Vậy là bồ có mắt nhìn đó. Lần sau đi với dân bản địa, còn đẹp hơn.'); }
    }),
    topic('food', 1, async (ctx) => {
      await ctx.say('khoi', 'Bồ ăn bánh xèo tôm nhảy ở chợ Lớn chưa? Tôm nhảy tưng tưng trong khuôn luôn.');
      const c = await ctx.ask('khoi', '', ['Rồi, ăn một lần là ghiền', 'Chưa, để bữa nào bạn dẫn đi', 'Mình ăn kiêng']);
      if (c === 0) { ctx.like('khoi', 5); await ctx.say('khoi', 'Đó, người cùng hội rồi. Chấm nước mắm ớt xanh mới đúng điệu.'); }
      else if (c === 1) { ctx.like('khoi', 7); await ctx.say('khoi', 'Được! Tui biết xe ngon nhất. Tui bao.'); }
      else { ctx.like('khoi', 0); await ctx.say('khoi', 'Ăn kiêng ở Quy Nhơn hả? Khó à nghen…'); }
    }),
    topic('rescue', 1, async (ctx) => {
      await ctx.say('khoi', 'Hè rồi có thằng nhỏ bị dòng rút kéo ra xa. Tui bơi ra kéo vô, cũng hú hồn.');
      const c = await ctx.ask('khoi', '', ['Bạn giỏi thật đó', 'Lúc đó bạn có sợ không?', 'Cha mẹ nó đâu mà để vậy']);
      if (c === 0) { ctx.like('khoi', 4); await ctx.say('khoi', 'Giỏi gì, làm đúng việc thôi.'); }
      else if (c === 1) { ctx.like('khoi', 8); await ctx.say('khoi', 'Sợ chứ. Mà lúc đó hông kịp nghĩ. Tối về mới run. Chưa ai hỏi tui câu đó hết.'); }
      else { ctx.like('khoi', 2); await ctx.say('khoi', 'Ai cũng có lúc lơ là. Nên mới cần tụi tui.'); }
    }),
    topic('mom', 2, async (ctx) => {
      await ctx.say('khoi', 'Má tui bán cá ở chợ Lớn từ hồi tui chưa đẻ. Tui đang để dành tiền mua cho má chiếc ghe nhỏ.');
      const c = await ctx.ask('khoi', '', ['Má bạn chắc tự hào về bạn lắm', 'Mua ghe làm gì, má bạn nên nghỉ ngơi', 'Mình góp được không?']);
      if (c === 0) { ctx.like('khoi', 6); await ctx.say('khoi', 'Má hay khoe tui với mấy bà bán rau. Nghe mắc cỡ muốn chết.'); }
      else if (c === 1) { ctx.like('khoi', 3); await ctx.say('khoi', 'Tui cũng nói vậy. Mà má nói ngồi không má buồn. Thôi chiều má.'); }
      else { ctx.like('khoi', 7); await ctx.say('khoi', 'Haha, góp một ly cà phê muối là được rồi. Cảm ơn bồ nghen.'); }
    }),
    topic('song', 3, async (ctx) => {
      await ctx.say('khoi', 'Tui đang viết một bài hát về Quy Nhơn. Mới có đoạn đầu, nói về gió nồm thổi qua ghềnh đá.');
      const c = await ctx.ask('khoi', 'Bồ nghĩ bài hát nên kể về cái gì nữa?', ['Về những người tới đây rồi muốn ở lại', 'Về cá, chợ cá', 'Bạn hát cho mình nghe trước đi']);
      if (c === 0) { ctx.like('khoi', 8); await ctx.say('khoi', '…Hay. Hay thiệt. Chắc tui biết viết tiếp về ai rồi.'); }
      else if (c === 1) { ctx.like('khoi', 3); await ctx.say('khoi', 'Haha, bài hát chợ cá. Má tui chắc thích.'); }
      else { ctx.like('khoi', 6); await ctx.say('khoi', 'Chưa xong mà. Xong rồi tui hát cho bồ nghe đầu tiên.'); }
    }),
  ],
  dibay: [
    topic('cook', 0, async (ctx) => {
      await ctx.say('dibay', 'Bánh ít lá gai là phải lấy lá gai giã nhuyễn, trộn bột nếp. Bánh đen bóng mới là bánh ngon.');
      const c = await ctx.ask('dibay', '', ['Dì dạy con làm với', 'Nghe công phu quá dì', 'Mua cho nhanh dì ơi']);
      if (c === 0) { ctx.like('dibay', 7); await ctx.say('dibay', 'Được! Bữa nào rằm dì gói, con xuống phụ.'); }
      else if (c === 1) { ctx.like('dibay', 4); await ctx.say('dibay', 'Đồ ngon thì phải công phu con à.'); }
      else { ctx.like('dibay', 1); await ctx.say('dibay', 'Mua thì mua, mà bánh mua sao bằng bánh dì.'); }
    }),
    topic('mom', 0, async (ctx) => {
      await ctx.say('dibay', 'Hồi trẻ mẹ con với dì học chung trường, chiều nào cũng ra biển ngồi ăn bánh tráng nướng.');
      const c = await ctx.ask('dibay', '', ['Mẹ con hồi đó chắc lí lắc lắm dì', 'Sao mẹ con lại vào Sài Gòn vậy dì?', 'Dạ']);
      if (c === 0) { ctx.like('dibay', 6); await ctx.say('dibay', 'Lí lắc nhất lớp! Bữa nào dì kể chuyện mẹ con trốn học ra biển.'); }
      else if (c === 1) { ctx.like('dibay', 5); await ctx.say('dibay', 'Đi học rồi lấy chồng trong đó. Mà tháng nào cũng gọi ra hỏi thăm dì.'); }
      else { ctx.like('dibay', 2); await ctx.say('dibay', 'Cái đứa này, nói chuyện với dì mà "dạ" không vậy à.'); }
    }),
    topic('rain', 1, async (ctx) => {
      await ctx.say('dibay', 'Mùa mưa ở đây có bão. Có năm nước lên tới bậc thềm nhà dì.');
      const c = await ctx.ask('dibay', '', ['Lúc đó dì làm sao?', 'Vậy mùa mưa con về Sài Gòn', 'Con sẽ phụ dì chằng nhà']);
      if (c === 0) { ctx.like('dibay', 4); await ctx.say('dibay', 'Hàng xóm qua phụ nhau hết. Ở đây là vậy đó con.'); }
      else if (c === 1) { ctx.like('dibay', 0); await ctx.say('dibay', 'Ừ… thì tùy con.'); }
      else { ctx.like('dibay', 7); await ctx.say('dibay', 'Có đứa này dì đỡ lo hẳn.'); }
    }),
    topic('advice', 2, async (ctx) => {
      await ctx.say('dibay', 'Dì thấy con dạo này hay cười hơn hồi mới tới. Ở đây hợp với con.');
      const c = await ctx.ask('dibay', '', ['Nhờ dì với mọi người hết', 'Chắc tại ngủ đủ giấc', 'Con vẫn chưa chắc ở lại lâu']);
      if (c === 0) { ctx.like('dibay', 7); await ctx.say('dibay', 'Nói vậy dì nấu chè cho ăn nghen.'); }
      else if (c === 1) { ctx.like('dibay', 4); await ctx.say('dibay', 'Ừ, ở Sài Gòn chắc con thức khuya dữ lắm.'); }
      else { ctx.like('dibay', 3); await ctx.say('dibay', 'Không sao. Muốn ở bao lâu thì phòng vẫn để đó.'); }
    }),
  ],
  loc: [
    topic('coffee', 0, async (ctx) => {
      await ctx.say('loc', 'Kem muối phải đánh với chút muối biển, không phải muối bột. Vị nó tròn hơn.');
      const c = await ctx.ask('loc', '', ['Bí quyết của quán hả anh?', 'Muối nào chẳng là muối', 'Em ghi lại liền']);
      if (c === 0) { ctx.like('loc', 4); await ctx.say('loc', 'Bí quyết của ba anh. Ổng làm muối ở Phương Mai.'); }
      else if (c === 1) { ctx.like('loc', 0); await ctx.say('loc', '…Mai pha thử hai ly rồi nói lại.'); }
      else { ctx.like('loc', 6); await ctx.say('loc', 'Được. Ghi xong thì thôi đừng đăng lên mạng.'); }
    }),
    topic('boat', 0, async (ctx) => {
      await ctx.say('loc', 'Hồi trước anh đi ghe với ba. Say sóng ba năm mới hết.');
      const c = await ctx.ask('loc', '', ['Sao anh chuyển qua mở quán?', 'Ba năm mới hết say sóng luôn hả anh?']);
      if (c === 0) { ctx.like('loc', 5); await ctx.say('loc', 'Đi biển thì thấy biển hoài. Mở quán thì ngồi ngó biển. Anh thích ngó hơn.'); }
      else { ctx.like('loc', 4); await ctx.say('loc', 'Ừ. Cá còn chưa say bằng anh.'); }
    }),
    topic('quiet', 1, async (ctx) => {
      await ctx.say('loc', 'Mùa mưa quán vắng lắm. Có bữa cả ngày bán được năm ly.');
      const c = await ctx.ask('loc', '', ['Hay mình làm thêm bánh mì ăn sáng?', 'Vậy thì đóng cửa nghỉ cho khỏe', 'Có em rồi, quán sẽ đông']);
      if (c === 0) { ctx.like('loc', 7); await ctx.say('loc', 'Ý được đó. Để anh tính.'); }
      else if (c === 1) { ctx.like('loc', 1); await ctx.say('loc', 'Nghỉ thì lấy gì trả lương em?'); }
      else { ctx.like('loc', 4); await ctx.say('loc', 'Tự tin dữ. Nhưng anh mong vậy thật.'); }
    }),
    topic('hint', 2, async (ctx) => {
      await ctx.say('loc', 'Cô An tối nào cũng gọi một ly cà phê muối ít ngọt. Thằng Khôi thì toàn uống dừa.');
      await ctx.say('loc', 'Anh nói vậy thôi. Biết khách thích gì cũng là nghề.');
      ctx.like('loc', 3);
    }),
  ],
  tuan: [
    topic('route', 0, async (ctx) => {
      await ctx.say('tuan', 'Chạy xe ôm ở đây dễ lắm: lên xe máy chạy vòng vòng là có khách đứng chờ bên đường.');
      const c = await ctx.ask('tuan', '', ['Chở khách có được nhiều tiền không?', 'Mình sợ lạc đường']);
      if (c === 0) { ctx.like('tuan', 4); await ctx.say('tuan', 'Chở xa thì được nhiều. Mà nhớ chạy chậm, đội mũ, khách mới khen.'); }
      else { ctx.like('tuan', 5); await ctx.say('tuan', 'Theo cột sáng xanh với chấm trên bản đồ nhỏ là hông lạc. Tui cũng từng lạc hoài.'); }
    }),
    topic('food', 0, async (ctx) => {
      await ctx.say('tuan', 'Sáng ăn bún chả cá, trưa ăn bánh xèo, chiều ăn nem, tối… ăn lại bún chả cá. Đời tui vậy đó.');
      const c = await ctx.ask('tuan', '', ['Nghe ngon mà chán quá', 'Chỉ mình chỗ ăn ngon đi', 'Bạn không ngán hả?']);
      if (c === 1) { ctx.like('tuan', 6); await ctx.say('tuan', 'Mấy xe hàng có dù màu ở gần chợ, gần chùa, gần tháp đó. Chấm cam trên bản đồ nhỏ!'); }
      else { ctx.like('tuan', 3); await ctx.say('tuan', 'Ngán gì! Đồ ăn Quy Nhơn ăn cả đời hông ngán.'); }
    }),
    topic('dream', 1, async (ctx) => {
      await ctx.say('tuan', 'Tui đang gom tiền mở quán ốc nhỏ ở đường Ngô Mây. Tên quán thì nghĩ hoài chưa ra.');
      const c = await ctx.ask('tuan', '', ['"Ốc Tuấn Lạc Đường"', '"Ốc Ngon Hông"', 'Kêu "Ốc" thôi cho gọn']);
      if (c === 0) { ctx.like('tuan', 7); await ctx.say('tuan', 'Hahaha! Lấy luôn! Mai mốt khai trương bạn ăn miễn phí.'); }
      else if (c === 1) { ctx.like('tuan', 5); await ctx.say('tuan', 'Nghe cũng có giọng Bình Định đó nghen.'); }
      else { ctx.like('tuan', 2); await ctx.say('tuan', 'Gọn quá người ta tưởng tiệm bán ốc vít.'); }
    }),
    topic('gossip', 2, async (ctx) => {
      await ctx.say('tuan', 'Nói nhỏ nghe nè: thằng Khôi nó hỏi tui về bạn đó. Hỏi bạn thích uống gì, thích đi đâu.');
      await ctx.say('tuan', 'Mà cô An bên bảo tàng cũng hỏi bạn làm ca nào. Ủa, sao ai cũng hỏi tui vậy trời?');
      ctx.like('tuan', 3);
    }),
  ],
};
export const SMALLTALK = {
  maian: ['Hôm nay trời trong, chắc tối có trăng.', 'Bảo tàng vừa nhận thêm một bia đá Chăm, mình háo hức cả ngày.', 'Bạn ăn gì chưa? Đừng có nhịn nha.'],
  khoi: ['Sóng hôm nay cao, cấm tắm xa nghen.', 'Tối ra quảng trường nghe tui đàn nha.', 'Da bồ bắt đầu ăn nắng rồi đó, giống dân biển rồi.'],
  dibay: ['Đi đâu nhớ mang áo mưa nghe con.', 'Tối về khoá cổng giùm dì.', 'Ăn uống đàng hoàng vô, nhìn ốm quá.'],
  loc: ['Hôm nay khách đông.', 'Nhớ lau bàn sát biển, gió thổi cát vô.', 'Uống nước đi, đứng quầy cả ngày mệt.'],
  tuan: ['Có cuốc xe nào xa hông, tui chạy giùm cho!', 'Trời nắng vầy bán nước dừa là giàu.', 'Mai tui chở hàng ra Nhơn Lý, có cần mua gì hông?'],
};

// ---------- các buổi hẹn ----------
// need: độ thân thiết tối thiểu để được mời; from/to: khung giờ gặp; place: chỗ gặp.
export const DATES = {
  maian: [
    {
      id: 'maian1', need: 20, title: 'Hoàng hôn trên bãi Xuân Diệu', place: 'beach', from: 1020, to: 1125,
      invite: 'Chiều nay 5 giờ bạn rảnh không? Mình muốn đi bộ dọc bãi Xuân Diệu, có người đi cùng thì vui hơn 🙂',
      async run(ctx) {
        await ctx.say('maian', 'Bạn tới rồi! Mình mang máy ảnh nè. Mình đi dọc mép sóng một đoạn nha.');
        await ctx.walkTo('shore', 'Đi dạo cùng An tới mép sóng');
        await ctx.say('maian', 'Mặt trời lặn sau núi, nên hoàng hôn ở biển Quy Nhơn có màu hồng tím, không đỏ rực như mấy nơi khác.');
        const c = await ctx.ask('maian', 'Chiều nào mình cũng đi đoạn này. Một mình.', ['Từ giờ có mình đi cùng rồi', 'Đi một mình cũng thích mà', 'Sao không rủ người yêu đi?']);
        if (c === 0) { ctx.like('maian', 8); await ctx.say('maian', '…Nói vậy là phải giữ lời đó nha.'); }
        else if (c === 1) { ctx.like('maian', 3); await ctx.say('maian', 'Ừ, nhưng đi hai người thì có người để chỉ: "Nhìn kìa!"'); }
        else { ctx.like('maian', 6); await ctx.say('maian', 'Thì… đang rủ đây còn gì.'); }
        await ctx.say('maian', 'Chụp chung một tấm không? Lấy hoàng hôn làm nền.');
        await ctx.photo('Bấm 📷 để chụp ảnh cùng An');
        await ctx.say('maian', 'Đẹp ghê. Để mình chụp thêm bằng máy phim, rửa ra rồi tặng bạn một tấm.');
      },
    },
    {
      id: 'maian2', need: 45, title: 'Lên đồi Thi Nhân', place: 'hmtGate', from: 900, to: 1050,
      invite: 'Chủ nhật bảo tàng nghỉ sớm. Chiều nay 3 giờ lên đồi Thi Nhân với mình không? Mình hứa đọc thơ rồi mà.',
      async run(ctx) {
        await ctx.say('maian', 'Đường lên dốc chút xíu. Người ta gọi đoạn này là dốc Mộng Cầm, theo tên người con gái Hàn Mặc Tử từng thương.');
        await ctx.walkTo('hmtView', 'Cùng An lên đồi Thi Nhân');
        await ctx.say('maian', 'Ông mất năm 1940, mới hai mươi tám tuổi. Mộ được dời về đây năm 1959, nhìn thẳng ra biển.');
        await ctx.say('maian', 'Mình hay lên đây những hôm thấy lòng chật chội. Nhìn biển rộng vậy, chuyện gì cũng nhỏ lại.');
        const c = await ctx.ask('maian', 'Còn bạn, hồi ở Sài Gòn có chỗ nào như vậy không?', ['Không có. Nên mình mới tới đây', 'Có, ban công phòng trọ, nhìn ra… ban công nhà khác', 'Giờ thì có rồi: chỗ này, với bạn']);
        if (c === 0) { ctx.like('maian', 6); await ctx.say('maian', 'Vậy mình chia cho bạn chỗ này. Không lấy tiền.'); }
        else if (c === 1) { ctx.like('maian', 5); await ctx.say('maian', 'Haha! Buồn mà mắc cười quá.'); }
        else { ctx.like('maian', 9); await ctx.say('maian', '…Gió lớn quá, mình không nghe rõ. Nói lại lần nữa coi.'); }
        await ctx.say('maian', 'Thôi, mình không đọc thơ người khác nữa. Hôm nay mình chỉ muốn ngồi im với bạn một lát.');
      },
    },
    {
      id: 'maian3', need: 70, title: 'Tháp Đôi lúc lên đèn', place: 'thapdoi', from: 1140, to: 1260,
      invite: 'Tối nay Tháp Đôi lên đèn đẹp lắm. 7 giờ mình đợi bạn ở cổng nha. Có chuyện muốn nói.',
      async run(ctx) {
        await ctx.say('maian', 'Bạn tới đúng giờ ghê. Vào sân tháp với mình nha.');
        await ctx.walkTo('thapdoiIn', 'Cùng An vào sân Tháp Đôi');
        await ctx.say('maian', 'Hai ngọn tháp này đứng cạnh nhau tám trăm năm rồi. Một cao một thấp, mà chưa bao giờ xa nhau.');
        await ctx.say('maian', 'Mình làm hướng dẫn viên, ngày nào cũng kể chuyện người xưa. Hôm nay mình muốn kể chuyện của mình.');
        await ctx.say('maian', 'Từ hôm bạn tới, sáng nào mình cũng mong tới tối để ghé quán. Mình thích bạn, {name}.');
        await ctx.confess('maian', ['Mình cũng thích bạn. Từ hôm đầu tiên rồi', 'Mình quý bạn lắm, nhưng mình muốn mình là bạn thân']);
      },
    },
  ],
  khoi: [
    {
      id: 'khoi1', need: 20, title: 'Ván chèo lúc bình minh', place: 'beach', from: 330, to: 450,
      invite: 'Sáng mai 5 rưỡi ra bãi Xuân Diệu nghen! Biển êm, tui dạy bồ chèo SUP. Đừng ngủ nướng 🏄',
      async run(ctx) {
        await ctx.say('khoi', 'Dậy sớm được luôn, giỏi! Mình đi ra chỗ ván để sẵn ở mép nước.');
        await ctx.walkTo('shore', 'Đi cùng Khôi ra mép nước');
        await ctx.say('khoi', 'Đây. Ván rộng, nước tới đầu gối thôi. Giờ bồ muốn lên ván kiểu nào?');
        const c = await ctx.ask('khoi', '', ['Quỳ trước cho quen, rồi mới đứng', 'Đứng lên liền cho ngầu', 'Bạn làm mẫu trước đi']);
        if (c === 0) { ctx.like('khoi', 7); await ctx.say('khoi', 'Chuẩn bài! Người học nhanh là người biết từ từ.'); await ctx.say(null, 'Bạn quỳ trên ván, chèo được mười mấy nhịp rồi mới run run đứng dậy. Khôi vỗ tay rần rần.'); }
        else if (c === 1) { ctx.like('khoi', 4); await ctx.say(null, 'Bạn đứng phắt dậy… và rơi ùm xuống nước sau đúng hai giây.'); await ctx.say('khoi', 'Hahaha! Ngầu thiệt! Ngầu nhất buổi sáng nay luôn!'); }
        else { ctx.like('khoi', 5); await ctx.say(null, 'Khôi nhảy lên ván, chèo một vòng nhẹ như không, còn quay lại vẫy tay.'); await ctx.say('khoi', 'Thấy chưa, dễ ợt. Giờ tới lượt bồ.'); }
        await ctx.say('khoi', 'Mặt trời lên rồi kìa. Chụp một tấm làm kỷ niệm buổi học đầu tiên đi.');
        await ctx.photo('Bấm 📷 để chụp ảnh cùng Khôi');
        await ctx.say('khoi', 'Mai mốt bồ chèo giỏi, tụi mình chèo ra tới mỏm đá đằng kia luôn.');
      },
    },
    {
      id: 'khoi2', need: 45, title: 'Bánh xèo tôm nhảy', place: 'banhxeo', from: 1080, to: 1230,
      invite: 'Tối nay 6 giờ ra xe bánh xèo gần chợ Lớn nghen. Tui hứa bao rồi, hông được từ chối 😤',
      async run(ctx) {
        await ctx.say('khoi', 'Cô ơi, hai phần bánh xèo, nhiều tôm nghen cô!');
        await ctx.say(null, 'Khuôn bánh nhỏ xèo xèo trên than. Tôm đất còn nhảy tanh tách khi bột đổ vào.');
        await ctx.say('khoi', 'Cuốn với bánh tráng, rau sống, chấm nước mắm ớt xanh. Ăn thử coi!');
        ctx.energy(25);
        const c = await ctx.ask('khoi', 'Ngon hông?', ['Ngon nhất từ hồi tới Quy Nhơn', 'Ngon, mà cay quá trời', 'Ngon, nhất là vì có bạn ngồi cùng']);
        if (c === 0) { ctx.like('khoi', 5); await ctx.say('khoi', 'Thấy chưa! Ở Sài Gòn có đâu.'); }
        else if (c === 1) { ctx.like('khoi', 4); await ctx.say('khoi', 'Ớt xanh Bình Định đó, cay mà thơm. Uống miếng nước đi.'); }
        else { ctx.like('khoi', 9); await ctx.say(null, 'Khôi khựng lại, gãi đầu, rồi gắp thêm cho bạn một cái bánh nhiều tôm nhất.'); }
        await ctx.say('khoi', 'Hồi nhỏ má tui dẫn đi ăn ở đây mỗi lần tui được điểm mười. Nên tui học giỏi lắm à nghen.');
        await ctx.say('khoi', 'Giờ tui dẫn bồ tới. Hông cần điểm mười.');
      },
    },
    {
      id: 'khoi3', need: 70, title: 'Hoàng hôn Ghềnh Ráng', place: 'hoanghau', from: 990, to: 1110,
      invite: 'Chiều nay 4 rưỡi ra bãi tắm Hoàng Hậu với tui nghen. Bài hát xong rồi. Tui muốn bồ nghe đầu tiên.',
      async run(ctx) {
        await ctx.say('khoi', 'Xuống bãi đá trứng đi. Đá ở đây tròn như được sóng mài cả ngàn năm.');
        await ctx.walkTo('hoanghauRocks', 'Cùng Khôi xuống bãi đá trứng');
        await ctx.say(null, 'Khôi ngồi lên một tảng đá, chỉnh dây đàn. Sóng vỗ vào đá thành nhịp.');
        await ctx.say('khoi', 'Bài này kể về một người từ thành phố khác tới, tính ở vài tuần, rồi ở luôn. Vì có người giữ lại.');
        await ctx.say(null, 'Giọng Khôi hơi run ở đoạn đầu, rồi vững dần theo tiếng sóng.');
        await ctx.say('khoi', 'Tui hông giỏi nói. Nên tui hát. Tui thích bồ, {name}. Thích lâu rồi.');
        await ctx.confess('khoi', ['Mình cũng thích bạn. Bài hát hay lắm', 'Bài hát hay lắm. Nhưng mình muốn mình là bạn thân']);
      },
    },
  ],
};

// tin nhắn khi lỡ hẹn / từ chối
export const MISSED = {
  maian: 'Mình đợi mà không thấy bạn… Chắc bạn bận. Không sao đâu, hôm khác nha.',
  khoi: 'Ủa bồ quên hả? Tui đợi muốn mọc rễ luôn. Thôi để bữa khác nghen.',
};
export const DECLINED = {
  maian: 'Ừm, vậy để hôm khác nha 🙂',
  khoi: 'Hông sao, bữa khác tui rủ tiếp!',
};

// tin nhắn chào buổi sáng khi đã thân (≥ 3 tim)
export const MORNING = {
  maian: ['Sáng nay biển đẹp lắm, tiếc là bạn còn ngủ 📷', 'Chúc bạn ca làm vui vẻ nha!', 'Hôm qua về mình ngủ ngon lắm. Cảm ơn bạn.'],
  khoi: ['Dậy chưa bồ? Biển êm re nè 🌊', 'Nay má tui hỏi bồ là ai đó, haha.', 'Tối ra quảng trường hông?'],
  dibay: ['Dì để phần bánh ít trên bàn, ăn rồi hẵng đi làm nghe con.'],
  tuan: ['Hôm nay khách đông lắm, chạy xe ôm đi bạn ơi!'],
};
