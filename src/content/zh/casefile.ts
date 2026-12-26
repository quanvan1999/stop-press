import type { CaseFile } from '../types'

export const CASE: CaseFile = {
  reading: {
    title: '北门大桥的三个星期',
    paragraphs: [
      '3月3日，海州的北门大桥通车。旧的北桥已经拆了，官府希望新桥能缓解拥堵。但是因为资金不足，一月的时候，施工队换了便宜的石料。',
      '二月，工匠宋青三次对石料表示担忧。官府看了她的信，却没有回信。3月2日晚上，她把安全报告交给何大人。报告的第七页说，大桥不符合安全标准。第二天早上，第七页不见了。',
      '3月15日，工人发现了一条裂缝。3月24日，工匠对大桥进行了检查，大桥当天就关闭了。从那以后，石桥的车流量大幅上升，去码头的出行时间也增加了一倍多。',
    ],
    items: [
      [
        { text: '因为钱不够，施工队用了便宜的石料。', answer: 'True', why: '资金不足 = 钱不够.' },
        { text: '施工队的钱多得用不完。', answer: 'False', why: 'Bài viết nói 资金不足, tức là thiếu tiền.' },
      ],
      [
        { text: '大桥通车以后，何大人才拿到报告。', answer: 'False', why: 'Tống Thanh đưa báo cáo tối 2/3. Cầu thông xe ngày 3/3.' },
        { text: '通车以前，何大人已经拿到报告了。', answer: 'True', why: 'Ông ta nhận báo cáo tối 2/3, một ngày trước khi thông xe.' },
      ],
      [
        { text: '北门大桥比石桥长。', answer: 'Not Given', why: 'Bài không so sánh chiều dài hai cây cầu.' },
        { text: '宋青已经工作了十年。', answer: 'Not Given', why: 'Bài không nói cô ấy làm việc bao lâu.' },
      ],
      [
        { text: '现在去码头的时间是以前的两倍多。', answer: 'True', why: '增加了一倍 (tăng thêm một lần) = 是以前的两倍 (gấp đôi trước đây).' },
        { text: '大桥关闭以后，石桥上的车少了。', answer: 'False', why: '车流量大幅上升: xe tăng mạnh, không phải ít đi.' },
      ],
    ],
  },
  interview: {
    lines: [
      { who: 'theo', audio: 'int_0', text: '何大人，您第一次看到安全报告是什么时候？' },
      { who: 'hale', audio: 'int_1', text: '我说过了，三月五号。' },
      { who: 'theo', audio: 'int_2', text: '那三月二号晚上，您在哪儿？' },
      { who: 'hale', audio: 'int_3', text: '在家，整个晚上都在家。我夫人做了鱼汤。' },
      { who: 'theo', audio: 'int_4', text: '可是晚上十一点，有人看见您在官府的书房亮着灯。' },
      { who: 'hale', audio: 'int_5', text: '啊，对。我回去了一下，我忘了拿雨伞。' },
      { who: 'theo', audio: 'int_6', text: '那天下雨了吗？' },
      { who: 'hale', audio: 'int_7', text: '没有。没有，那天晚上天气很好。' },
      { who: 'theo', audio: 'int_8', text: '为什么一定要按时通车？' },
      { who: 'hale', audio: 'int_9', text: '朝廷答应给我们两百万，但是五号以前必须通车。官府一文钱也没有。如果是你，你怎么办？' },
    ],
    items: [
      [
        { q: 'Lúc đầu, Hà Thụy nói tối 2/3 ông ở đâu?', options: ['在家', '在官府', '在大桥上'], answer: '在家', why: '“整个晚上都在家。”' },
        { q: 'Có người thấy ánh đèn lúc mấy giờ?', options: ['七点', '九点', '十一点'], answer: '十一点', why: '“晚上十一点，有人看见您在官府的书房亮着灯。”' },
      ],
      [
        { q: 'Chi tiết nào khiến cớ “quay lại lấy ô” đáng ngờ?', options: ['那天晚上没下雨', '他没有雨伞', '雨伞在他夫人那儿'], answer: '那天晚上没下雨', why: 'Trời đẹp mà quay lại lấy ô lúc 11 giờ đêm.' },
        { q: 'Hà Thụy nói ông quay lại quan phủ để lấy gì?', options: ['雨伞', '帽子', '晚饭'], answer: '雨伞', why: '“我忘了拿雨伞。”' },
      ],
      [
        { q: 'Vì sao ông ta không muốn cầu thông xe trễ?', options: ['海州就没有那两百万了', '他会没有房子', '工匠都回家了'], answer: '海州就没有那两百万了', why: '“五号以前必须通车”, nếu không thì mất hai triệu.' },
        { q: 'Triều đình hứa cho thành bao nhiêu tiền?', options: ['两百万', '一千万', '两千'], answer: '两百万', why: '“朝廷答应给我们两百万。”' },
      ],
    ],
  },
  gaps: [
    [
      { text: '二月，宋青第一次对石料表示___。', item: { hint: 'd__ y__', accept: ['担忧', 'danyou', '担心', 'danxin'], word: 'raise-concerns' } },
      { text: '她一共三次对石料___担忧。', item: { hint: 'b___ s__', accept: ['表示', 'biaoshi'], word: 'raise-concerns' } },
    ],
    [
      { text: '官府看了她的信，却___警告。', item: { hint: 'w_ s__', accept: ['无视', 'wushi'], word: 'ignore-warnings' } },
      { text: '如果无视___，就可能有人受伤。', item: { hint: 'j___ g__', accept: ['警告', 'jinggao'], word: 'ignore-warnings' } },
    ],
    [
      { text: '因为资金___，施工队选了便宜的石料。', item: { hint: 'b_ z_', accept: ['不足', 'buzu'], word: 'lack-of-funding' } },
      { text: '施工队换了石料，是因为___不足。', item: { hint: 'z_ j__', accept: ['资金', 'zijin'], word: 'lack-of-funding' } },
    ],
    [
      { text: '大桥不___安全标准，可是还是通车了。', item: { hint: 'f_ h_', accept: ['符合', 'fuhe'], word: 'meet-standards' } },
      { text: '第七页说，大桥不符合安全___。', item: { hint: 'b___ z___', accept: ['标准', 'biaozhun'], word: 'meet-standards' } },
    ],
    [
      { text: '大桥关闭，对小商店造成了严重___。', item: { hint: 'y___ x____', accept: ['影响', 'yingxiang'], word: 'serious-impact' } },
      { text: '官府必须采取___，帮助小商店。', item: { hint: 'c__ s__', accept: ['措施', 'cuoshi'], word: 'take-measures' } },
    ],
  ],
  verdict: [
    {
      q: 'Ai đã gỡ trang 7?',
      options: [
        { text: 'Tống Thanh', right: false, reply: 'Chính cô ấy viết trang đó và ba lần viết thư cảnh báo.' },
        { text: 'Hà Thụy', right: true, reply: 'Báo cáo tới tay ông ta tối 2/3. Sáng 3/3 thì mất trang 7.' },
        { text: 'Người gác đêm', right: false, reply: 'Ông ấy chỉ nhìn thấy ánh đèn.' },
      ],
    },
    {
      q: 'Bằng chứng nào phá lời khai “ngày 5/3”?',
      options: [
        { text: 'Vết nứt ở trụ số 4', right: false, reply: 'Vết nứt cho thấy cầu yếu, không cho thấy ông ta biết từ khi nào.' },
        { text: 'Bức tranh lễ khánh thành', right: true, reply: 'Ngày 3/3, tập báo cáo đỏ đã nằm trong tay ông ta.' },
        { text: 'Giá vé đò', right: false, reply: 'Rẻ hơn 2 văn thì tốt, nhưng không liên quan.' },
      ],
    },
    {
      q: 'Vì sao ông ta làm vậy?',
      options: [
        { text: 'Để thành phố không mất 2 triệu', right: true, reply: 'Khoản tiền chỉ được trao nếu cầu thông xe trước 5/3.' },
        { text: 'Để trả thù Tống Thanh', right: false, reply: 'Không có gì cho thấy điều đó.' },
        { text: 'Vì không đọc báo cáo', right: false, reply: 'Không đọc thì đâu biết phải gỡ đúng trang 7.' },
      ],
    },
  ],
  writing: {
    chart: {
      type: 'chart', title: 'Lượt xe qua cầu Đá mỗi ngày', unit: 'xe',
      bars: [
        { label: 'Tháng 2 (còn cầu cũ)', value: 8300, display: '8.300' },
        { label: 'Giữa tháng 3 (cầu mới mở)', value: 8000, display: '8.000' },
        { label: 'Cuối tháng 3 (cầu mới đóng)', value: 15000, display: '15.000', hot: true },
      ],
    },
    prompt: 'Viết 2–3 câu tiếng Trung tả biểu đồ này cho bài điều tra. Dùng ít nhất 3 cụm từ của chương.',
    placeholder: '石桥的车流量……',
    suggest: ['fall-slightly', 'rise-sharply', 'heavy-traffic', 'journey-time', 'serious-impact'],
    samples: [
      '北门大桥通车以后，石桥的车流量略有下降，从每天8300辆降到8000辆。',
      '但是新桥关闭以后，石桥的车流量大幅上升，现在每天有15000辆车。',
      '石桥交通拥挤，对大家的出行时间造成了严重影响。',
    ],
  },
  air: {
    prompt: 'Kể lại vụ án trong 30–45 giây. Chỉ nhìn ba gợi ý này.',
    cues: ['资金不足', '无视警告', '大幅上升'],
    model: {
      audio: 'final_a',
      text: '北门大桥通车三个星期就关闭了。因为资金不足，施工队用了便宜的石料。工匠表示担忧，但是官府无视她的警告。大桥关闭以后，石桥的车流量大幅上升。',
    },
  },
  tape: 'Lâm Triệt ghi lại tối Chủ Nhật 28/3, trước khi cho ông Hà xem bức tranh khánh thành.',
  front: {
    dateline: '长明三年3月30日 星期二',
    headline: '何大人拿走第七页',
    deck: '通车前一天晚上，安全报告被人改了',
    lede: '北门大桥通车三个星期就关闭了，官府一直没有说明原因。今天，我们把原因告诉大家。',
    close: '现在，石桥的车流量大幅上升，每天有15000辆车。',
    caption: '3月3日，红色的报告就在他手里',
  },
  ending: {
    complete: [
      'Báo ra lúc 5 giờ sáng. Đến trưa, Hà Thụy từ quan.',
      'Quan phủ hứa xây lại trụ cầu, lần này theo đúng bản vẽ của Tống Thanh.',
    ],
    incomplete: 'Bài đã lên khuôn, nhưng hồ sơ vẫn thiếu vài mảnh. Vẫn còn một người trong tòa soạn chưa nói hết.',
    secret: {
      audio: ['sec_0', 'sec_1', 'sec_2', 'sec_3'],
      lines: [
        '你找到了我的活字。我一直希望你能找到。',
        '二月，宋青先给我写了信。我看了，把信放进了那个抽屉。',
        '我也无视了警告。我害怕失去这份报纸。',
        '所以，我需要一个不害怕的编辑。你做得很好。明天晚上见。',
      ],
      vi: 'Tống Thanh đã viết cho Tô Văn Chiêu trước tiên. Bà đọc rồi cất thư vào ngăn kéo vì sợ mất tờ báo. Các mẩu giấy nặc danh là cách bà sửa lỗi của mình.',
    },
  },
}
