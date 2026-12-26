import type { Word } from '../types'

/** Chỗ tự gõ nhận chữ Hán hoặc pinyin không dấu, vì nhiều người chưa cài bàn phím tiếng Trung. */
export const WORDS: Word[] = [
  {
    id: 'heavy-traffic', day: 1,
    term: '交通拥挤', say: 'jiāotōng yōngjǐ', vi: 'xe cộ đông đúc',
    tip: '拥挤 là tính từ, đứng ngay sau chủ ngữ, không cần 是. Muốn nói “rất đông” thì thêm 很: 交通很拥挤.',
    match: /交通(?:也|都|还)?(?:很|非常|十分|太|特别|更加|更|越来越)?拥挤/,
    reviews: [
      { from: 'Cô Bạch, tiệm hoa', text: '海边的路上___，我的花晚到了两个小时。', options: ['交通拥挤', '交通方便', '天气很好'], answer: '交通拥挤' },
      { from: 'Ông Đỗ, phu xe', text: '下午五点大家都坐车回家，路上总是___，马车走不动。', options: ['交通拥挤', '交通方便', '非常安静', '没有马车'], answer: '交通拥挤' },
      { from: 'Cô Lâm, giáo viên', fact: '8 giờ sáng: 600 xe. 11 giờ sáng: 90 xe.', text: '早上八点交通很___，所以我们九点才上课。', hint: 'y___ j_', answer: '拥挤', accept: ['拥挤', 'yongji'] },
    ],
  },
  {
    id: 'rise-sharply', day: 1,
    term: '大幅上升', say: 'dàfú shàngshēng', vi: 'tăng mạnh',
    tip: 'Tiếng Việt nói “tăng mạnh”, tiếng Trung đảo lại: 大幅 (mạnh) đứng trước, 上升 (tăng) đứng sau.',
    match: /大幅度?地?(?:上升|增加|上涨)/,
    reviews: [
      { from: 'Ông Phan, chủ nhà trọ', text: '五月有5位客人，六月有40位。一个月里，客人的数量___。', options: ['大幅上升', '略有上升', '大幅下降'], answer: '大幅上升' },
      { from: 'Cô Mai, tiệm sách', text: '去年冬天，来书店的人数___，从每周200人增加到900人。', options: ['大幅上升', '略有上升', '没有变化', '略有下降'], answer: '大幅上升' },
      { from: 'Ông Cao, tiệm lụa', fact: 'Giá một tấm lụa: 80 văn → 150 văn trong một năm.', text: '去年，丝绸的价格大幅___。', hint: 's____ s____', answer: '上升', accept: ['上升', 'shangsheng', '上涨'] },
    ],
  },
  {
    id: 'journey-time', day: 1,
    term: '出行时间', say: 'chūxíng shíjiān', vi: 'thời gian đi lại',
    tip: '出行 là ra ngoài đi lại, gần hay xa đều được, âm Hán Việt là “xuất hành”. Đi du lịch thì nói 旅行.',
    match: /出行时间/,
    reviews: [
      { from: 'Bà Đồng, khách bộ hành', text: '新船更快了。去京城的___现在只要两个小时。', options: ['出行时间', '营业时间', '船票价格'], answer: '出行时间' },
      { from: 'Ông Mạnh, đưa thư', text: '我换了一条路，每天的___从40分钟减少到25分钟。', options: ['出行时间', '城门', '上班地点', '马车价格'], answer: '出行时间' },
      { from: 'Cô Lý, y quán', fact: 'Từ nhà tới y quán: trước 15 phút, nay 30 phút.', text: '我去医馆的出行___增加了一倍。', hint: 's__ j___', answer: '时间', accept: ['时间', 'shijian'] },
    ],
  },
  {
    id: 'fall-slightly', day: 2,
    term: '略有下降', say: 'lüèyǒu xiàjiàng', vi: 'giảm nhẹ',
    tip: '略有 nghĩa là “có chút”, đứng trước từ chỉ tăng giảm: 略有下降, 略有增加. Khi nói chuyện thì dùng 少了一点儿.',
    match: /略有(?:下降|减少)|(?:略微|稍微|略)下降/,
    reviews: [
      { from: 'Ông Hồ, bán cá', text: '一箱鱼以前50文，今天48文，价格___。', options: ['略有下降', '大幅下降', '略有上升'], answer: '略有下降' },
      { from: 'Cô Mai, tiệm sách', text: '四月有410位读者，五月有400位，读者人数___。', options: ['略有下降', '大幅下降', '略有上升', '增加一倍'], answer: '略有下降' },
      { from: 'Ông Tạ, chủ đò', fact: 'Khách qua sông hôm qua: 140 người. Hôm nay: 136 người.', text: '今天，渡船的客人数量略有___。', hint: 'x__ j____', answer: '下降', accept: ['下降', 'xiajiang'] },
    ],
  },
  {
    id: 'raise-concerns', day: 2,
    term: '表示担忧', say: 'biǎoshì dānyōu', vi: 'bày tỏ lo ngại',
    tip: 'Điều đáng lo đứng trước động từ, đi sau 对: 对大桥表示担忧.',
    match: /表示(?:过|了)?(?:很|非常)?担[忧心]/,
    reviews: [
      { from: 'Bà Vương, phụ huynh', text: '家长对学校的破大门___，所以学校把门修好了。', options: ['表示担忧', '表示感谢', '表示欢迎'], answer: '表示担忧' },
      { from: 'Thầy thuốc Lục', text: '大夫对河边的脏水___，请大家不要喝。', options: ['表示担忧', '表示满意', '表示同意', '表示祝贺'], answer: '表示担忧' },
      { from: 'Ông Cảnh, ngư dân', fact: 'Ngư dân viết thư: “Chúng tôi lo cho đàn cá.”', text: '渔民对河水的情况表示___。', hint: 'd__ y__', answer: '担忧', accept: ['担忧', 'danyou', '担心', 'danxin'] },
    ],
  },
  {
    id: 'public-transport', day: 2,
    term: '公共交通', say: 'gōnggòng jiāotōng', vi: 'phương tiện công cộng',
    tip: 'Âm Hán Việt là “công cộng giao thông”, đọc lên là đoán được nghĩa. Ngày nay là xe buýt, tàu điện; trong truyện này là xe ngựa chung và đò.',
    match: /公共交通/,
    reviews: [
      { from: 'Ông Ngụy, về hưu', text: '我把马卖了，现在出门都靠___：早上坐公共马车，晚上坐渡船。', options: ['公共交通', '公共厨房', '私人马车'], answer: '公共交通' },
      { from: 'Cô Tạ, học trò', text: '更好的___可以帮助没有马车的人。', options: ['公共交通', '公共假期', '私人马车', '停车的地方'], answer: '公共交通' },
      { from: 'Quán trọ Cổng Bắc', fact: 'Khách không cần thuê ngựa: có xe ngựa chung và đò.', text: '客人不用租马，靠公共___就能走遍全城。', hint: 'j___ t___', answer: '交通', accept: ['交通', 'jiaotong'] },
    ],
  },
  {
    id: 'reduce-congestion', day: 3,
    term: '缓解拥堵', say: 'huǎnjiě yōngdǔ', vi: 'giảm ùn tắc',
    tip: '拥堵 nặng hơn 拥挤: xe gần như không nhích được. Khi nói chuyện thì dùng 堵车.',
    match: /缓解[^，。！？]{0,10}拥堵/,
    reviews: [
      { from: 'Ông Đỗ, phu xe', text: '多修一条路可以___，我们就不用等这么久了。', options: ['缓解拥堵', '造成拥堵', '降低价格'], answer: '缓解拥堵' },
      { from: 'Cô Tạ, học trò', text: '如果更多人坐船上班，就能___。', options: ['缓解拥堵', '造成拥堵', '减少运动', '增加马车'], answer: '缓解拥堵' },
      { from: 'Đội tuần phố', fact: 'Mục tiêu: ít xe hơn trong trung tâm vào giờ cao điểm.', text: '更多的公共马车可以___城里的拥堵。', hint: 'h___ j__', answer: '缓解', accept: ['缓解', 'huanjie'] },
    ],
  },
  {
    id: 'take-measures', day: 3,
    term: '采取措施', say: 'cǎiqǔ cuòshī', vi: 'thực hiện biện pháp',
    tip: '“Thực hiện biện pháp” là 采取措施. Đừng dịch từng chữ thành 做措施.',
    match: /采取(?:了|过)?.{0,4}措施/,
    reviews: [
      { from: 'Bà Vương, phụ huynh', text: '冬天快到了，学校应该___，让孩子们不觉得冷。', options: ['采取措施', '做措施', '参加比赛'], answer: '采取措施' },
      { from: 'Ông Cảnh, ngư dân', text: '港口已经___，不让脏水流进海里。', options: ['采取了措施', '做了措施', '发生了问题', '打了措施'], answer: '采取了措施' },
      { from: 'Đội cứu hỏa', fact: 'Sau vụ cháy: treo chuông báo, mở thêm lối thoát.', text: '客店必须采取___，防止再次起火。', hint: 'c__ s__', answer: '措施', accept: ['措施', 'cuoshi'] },
    ],
  },
  {
    id: 'rely-on', day: 3,
    term: '依靠', say: 'yīkào', vi: 'dựa vào, trông cậy vào',
    tip: 'Sau 依靠 là người hoặc vật, không cần thêm từ nào ở giữa. Khi nói chuyện chỉ cần 靠.',
    match: /依靠|依赖/,
    reviews: [
      { from: 'Bà Âu, 81 tuổi', text: '我走不远，买东西要___邻居。', options: ['依靠', '离开', '批评'], answer: '依靠' },
      { from: 'Ông Hồ, bán cá', text: '小岛上的人___渡船运来食物和药。', options: ['依靠', '拒绝', '忘记', '参观'], answer: '依靠' },
      { from: 'Hội chủ tàu', fact: '9 trong 10 gia đình ở đây sống nhờ nghề cá.', text: '这里大多数家庭___打鱼生活。', hint: 'y_ k__', answer: '依靠', accept: ['依靠', 'yikao', '靠', 'kao'] },
    ],
  },
  {
    id: 'carry-out-inspection', day: 4,
    term: '进行检查', say: 'jìnxíng jiǎnchá', vi: 'tiến hành kiểm tra',
    tip: 'Mẫu câu: 对 + thứ được kiểm tra + 进行检查. 进行 còn đi với 调查 (điều tra), 讨论 (thảo luận).',
    match: /进行(?:了|过)?.{0,3}检查/,
    reviews: [
      { from: 'Chủ quán Mỏ Neo', text: '官府的人来对我们的厨房___，每个地方都看了。', options: ['进行检查', '进行表演', '进行比赛'], answer: '进行检查' },
      { from: 'Bến đò', text: '每年夏天以前，我们都要对六条船___。', options: ['进行检查', '参加检查', '取消检查', '进行旅行'], answer: '进行检查' },
      { from: 'Trường làng', fact: 'Thứ Hai, hai người thợ sẽ tới xem xét mái nhà.', text: '两位工匠会对学校的屋顶进行___。', hint: 'j___ c__', answer: '检查', accept: ['检查', 'jiancha'] },
    ],
  },
  {
    id: 'meet-standards', day: 4,
    term: '符合安全标准', say: 'fúhé ānquán biāozhǔn', vi: 'đạt tiêu chuẩn an toàn',
    tip: 'Âm Hán Việt là “phù hợp an toàn tiêu chuẩn”. Không đạt là 不符合. Đừng nhầm với 适合, nghĩa là hợp với ai đó.',
    match: /符合.{0,6}标准/,
    reviews: [
      { from: 'Bà Đồng, khách bộ hành', text: '这座旧木桥不___，所以谁都不能过。', options: ['符合安全标准', '认识新朋友', '采取措施'], answer: '符合安全标准' },
      { from: 'Xưởng đóng tàu', text: '每条船都必须___，才能出海。', options: ['符合安全标准', '见到船长', '无视安全标准', '适合安全标准'], answer: '符合安全标准' },
      { from: 'Hội đèn lồng', fact: 'Tháp đèn: kiểm tra 12 chỗ, 4 chỗ không đạt.', text: '这座灯楼不___安全标准。', hint: 'f_ h_', answer: '符合', accept: ['符合', 'fuhe'] },
    ],
  },
  {
    id: 'lack-of-funding', day: 4,
    term: '资金不足', say: 'zījīn bùzú', vi: 'thiếu kinh phí',
    tip: '不足 nghĩa là không đủ, âm Hán Việt là “bất túc”. Còn có 时间不足, 经验不足.',
    match: /资金不足|缺[乏少]资金/,
    reviews: [
      { from: 'Cô Mai, tiệm sách', text: '因为___，书店可能要关门。六月以前我们需要5000文。', options: ['资金不足', '时间不足', '睡眠不足'], answer: '资金不足' },
      { from: 'Đoàn kịch Bến Tàu', text: '我们的演出一周就停了。原因是___，不是演得不好。', options: ['资金不足', '资金很多', '天气太好', '客人太多'], answer: '资金不足' },
      { from: 'Chùa Bến Cảng', fact: 'Cần 30.000 văn để sửa mái. Hiện có 7.000 văn.', text: '因为资金___，我们不能修屋顶。', hint: 'b_ z_', answer: '不足', accept: ['不足', 'buzu'] },
    ],
  },
  {
    id: 'ignore-warnings', day: 5,
    term: '无视警告', say: 'wúshì jǐnggào', vi: 'phớt lờ cảnh báo',
    tip: '无视 là thấy mà cố tình lờ đi. 忽视 là sơ ý không để tâm. Trong vụ này quan phủ đã đọc thư, nên là 无视.',
    match: /无视(?:了|过)?.{0,6}(?:警告|提醒)/,
    reviews: [
      { from: 'Đội cứu hộ biển', text: '有两个人___，在大风里开船出海，我们只好去救他们。', options: ['无视警告', '听从警告', '发出警告'], answer: '无视警告' },
      { from: 'Thầy thuốc Lục', text: '我的信他每封都看了，可是他___，继续喝酒。', options: ['无视我的警告', '没看到我的警告', '听从我的警告', '无视他的酒'], answer: '无视我的警告' },
      { from: 'Người giữ rừng', fact: 'Biển báo “Nguy hiểm”. Nhóm leo núi đọc rồi vẫn đi tiếp.', text: '他们看到了牌子，却___警告，继续爬山。', hint: 'w_ s__', answer: '无视', accept: ['无视', 'wushi'] },
    ],
  },
  {
    id: 'serious-impact', day: 5,
    term: '造成严重影响', say: 'zàochéng yánzhòng yǐngxiǎng', vi: 'gây ảnh hưởng nghiêm trọng',
    tip: 'Mẫu câu: 对 + người hoặc vật + 造成严重影响. 造成 thường dùng cho chuyện xấu.',
    match: /造成(?:了)?[^，。！？]{0,8}影响/,
    reviews: [
      { from: 'Ông Cảnh, ngư dân', text: '今年春天太冷，对打鱼___，我们几乎什么都没打到。', options: ['造成了严重影响', '没有影响', '有很大帮助'], answer: '造成了严重影响' },
      { from: 'Cô Lâm, giáo viên', text: '睡得太少会对孩子的学习___。', options: ['造成严重影响', '做严重影响', '造成严重帮助', '没有影响'], answer: '造成严重影响' },
      { from: 'Hội nông dân', fact: 'Sau ba tháng không mưa, sản lượng mất một nửa.', text: '三个月没下雨，对农场造成了严重___。', hint: 'y___ x____', answer: '影响', accept: ['影响', 'yingxiang'] },
    ],
  },
  {
    id: 'responsible-for', day: 5,
    term: '负责', say: 'fùzé', vi: 'chịu trách nhiệm',
    tip: 'Mẫu câu: 对 + việc + 负责. Âm Hán Việt là “phụ trách”, nhưng ở đây nghĩa là chịu trách nhiệm.',
    match: /负责/,
    reviews: [
      { from: 'Chủ bến xe', text: '老白对车站的安全___，每天早上都检查一次。', options: ['负责', '害怕', '迟到'], answer: '负责' },
      { from: 'Bà Âu, 81 tuổi', text: '谁应该对这扇破窗户___？当然是那个踢球的孩子。', options: ['负责', '有名', '迟到', '满意'], answer: '负责' },
      { from: 'Bến đò', fact: 'Thuyền trưởng phải lo an toàn cho mọi hành khách.', text: '船长要对船上每个人的安全___。', hint: 'f_ z_', answer: '负责', accept: ['负责', 'fuze'] },
    ],
  },
]
