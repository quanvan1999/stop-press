import type { CaseFile } from '../types'

export const CASE: CaseFile = {
  reading: {
    title: 'The three weeks of Northgate Bridge',
    paragraphs: [
      'Northgate Bridge opened on 3 March. The city wanted it to reduce congestion, and it replaced the old North Bridge, which is now gone. However, there was a lack of funding, and in January the builders changed to cheaper concrete.',
      'In February, engineer Nadia Brandt raised concerns three times. The council read her letters but did not reply. On the evening of 2 March, she gave her safety report to Councillor Hale. Page 7 said that the bridge did not meet safety standards. The next morning, page 7 was gone.',
      'On 15 March, workers found a crack. On 24 March, engineers carried out an inspection, and the bridge closed the same day. Traffic on Mill Bridge has risen sharply since then, and journey times to the harbour have more than doubled.',
    ],
    items: [
      [
        { text: 'The builders used cheaper concrete because there was not enough money.', answer: 'True', why: 'A lack of funding = not enough money.' },
        { text: 'The builders had more money than they needed.', answer: 'False', why: 'Bài viết nói there was a lack of funding.' },
      ],
      [
        { text: 'Councillor Hale received the report after the bridge opened.', answer: 'False', why: 'Nadia đưa báo cáo tối 2/3. Cầu mở ngày 3/3.' },
        { text: 'Councillor Hale had the report before the opening.', answer: 'True', why: 'Ông ta nhận báo cáo tối 2/3, một ngày trước lễ khánh thành.' },
      ],
      [
        { text: 'Northgate Bridge is longer than Mill Bridge.', answer: 'Not Given', why: 'Bài không so sánh chiều dài hai cây cầu.' },
        { text: 'Nadia Brandt has worked for the city for ten years.', answer: 'Not Given', why: 'Bài không nói cô ấy làm việc bao lâu.' },
      ],
      [
        { text: 'It now takes more than twice as long to reach the harbour.', answer: 'True', why: 'Journey times have more than doubled = more than twice as long.' },
        { text: 'Traffic on Mill Bridge has fallen since the closure.', answer: 'False', why: 'Has risen sharply: tăng mạnh, không phải giảm.' },
      ],
    ],
  },
  interview: {
    lines: [
      { who: 'theo', audio: 'int_0', text: 'Mr Hale, when did you first see the safety report?' },
      { who: 'hale', audio: 'int_1', text: 'As I told you, on the fifth of March.' },
      { who: 'theo', audio: 'int_2', text: 'And where were you on the evening of the second?' },
      { who: 'hale', audio: 'int_3', text: 'At home. All evening. My wife made fish soup.' },
      { who: 'theo', audio: 'int_4', text: 'The guard saw a light in your office at eleven o’clock.' },
      { who: 'hale', audio: 'int_5', text: 'Ah. Yes. I went back for a moment. I forgot my umbrella.' },
      { who: 'theo', audio: 'int_6', text: 'Was it raining, sir?' },
      { who: 'hale', audio: 'int_7', text: 'No. No, it was a clear night.' },
      { who: 'theo', audio: 'int_8', text: 'Why was it so important to open on time?' },
      { who: 'hale', audio: 'int_9', text: 'The government promised us two million pounds, but only if we opened before the fifth. The city had nothing. What would you do?' },
    ],
    items: [
      [
        { q: 'Lúc đầu, Hale nói tối 2/3 ông ở đâu?', options: ['At home', 'In his office', 'On the bridge'], answer: 'At home', why: '“At home. All evening.”' },
        { q: 'Người gác nhìn thấy ánh đèn lúc mấy giờ?', options: ['Seven o’clock', 'Nine o’clock', 'Eleven o’clock'], answer: 'Eleven o’clock', why: '“…a light in your office at eleven o’clock.”' },
      ],
      [
        { q: 'Chi tiết nào khiến cớ “quay lại lấy ô” đáng ngờ?', options: ['It was a clear night', 'He has no umbrella', 'His wife took it'], answer: 'It was a clear night', why: 'Trời quang mà quay lại lấy ô lúc 11 giờ đêm.' },
        { q: 'Hale nói ông quay lại văn phòng để lấy gì?', options: ['His umbrella', 'His hat', 'His dinner'], answer: 'His umbrella', why: '“I forgot my umbrella.”' },
      ],
      [
        { q: 'Vì sao ông ta không muốn cầu mở trễ?', options: ['The city would lose money', 'He would lose his house', 'The engineers were on holiday'], answer: 'The city would lose money', why: '“Two million pounds, but only if we opened before the fifth.”' },
        { q: 'Thành phố sẽ mất bao nhiêu nếu mở cầu trễ?', options: ['Two million pounds', 'Ten million pounds', 'Two thousand pounds'], answer: 'Two million pounds', why: '“The government promised us two million pounds.”' },
      ],
    ],
  },
  gaps: [
    [
      { text: 'Nadia Brandt first ___ concerns in February.', item: { hint: 'r_____', accept: ['raised'], word: 'raise-concerns' } },
      { text: 'She raised ___ about the concrete three times.', item: { hint: 'c_______', accept: ['concerns', 'concern'], word: 'raise-concerns' } },
    ],
    [
      { text: 'The council read her letters but ___ the warnings.', item: { hint: 'i______', accept: ['ignored'], word: 'ignore-warnings' } },
      { text: 'If you ignore a ___, people can get hurt.', item: { hint: 'w______', accept: ['warning'], word: 'ignore-warnings' } },
    ],
    [
      { text: 'The builders chose cheaper concrete because of a lack of ___.', item: { hint: 'f______', accept: ['funding', 'funds'], word: 'lack-of-funding' } },
      { text: 'There was a ___ of funding in January.', item: { hint: 'l___', accept: ['lack'], word: 'lack-of-funding' } },
    ],
    [
      { text: 'The bridge did not ___ safety standards, but it still opened.', item: { hint: 'm___', accept: ['meet'], word: 'meet-standards' } },
      { text: 'Page 7 said the bridge did not meet safety ___.', item: { hint: 's________', accept: ['standards'], word: 'meet-standards' } },
    ],
    [
      { text: 'The closure has had a serious ___ on local shops.', item: { hint: 'i_____', accept: ['impact'], word: 'serious-impact' } },
      { text: 'The city must take ___ to help local shops.', item: { hint: 'm_______', accept: ['measures'], word: 'take-measures' } },
    ],
  ],
  verdict: [
    {
      q: 'Ai đã gỡ trang 7?',
      options: [
        { text: 'Nadia Brandt', right: false, reply: 'Chính cô ấy viết trang đó và ba lần xin dừng mở cầu.' },
        { text: 'Rupert Hale', right: true, reply: 'Báo cáo tới tay ông ta tối 2/3. Sáng 3/3 thì mất trang 7.' },
        { text: 'Người gác đêm', right: false, reply: 'Ông ấy chỉ nhìn thấy ánh đèn.' },
      ],
    },
    {
      q: 'Bằng chứng nào phá lời khai “ngày 5/3”?',
      options: [
        { text: 'Vết nứt ở trụ số 4', right: false, reply: 'Vết nứt cho thấy cầu yếu, không cho thấy ông ta biết từ khi nào.' },
        { text: 'Tấm ảnh lễ khánh thành', right: true, reply: 'Ngày 3/3, tập báo cáo đỏ đã nằm dưới tay ông ta.' },
        { text: 'Giá vé phà', right: false, reply: 'Rẻ hơn 2 shilling thì tốt, nhưng không liên quan.' },
      ],
    },
    {
      q: 'Vì sao ông ta làm vậy?',
      options: [
        { text: 'Để thành phố không mất £2 triệu', right: true, reply: 'Khoản tiền chỉ được trao nếu cầu mở trước 5/3.' },
        { text: 'Để trả thù Nadia', right: false, reply: 'Không có gì cho thấy điều đó.' },
        { text: 'Vì không đọc báo cáo', right: false, reply: 'Không đọc thì đâu biết phải gỡ đúng trang 7.' },
      ],
    },
  ],
  writing: {
    chart: {
      type: 'chart', title: 'Lượt xe qua Mill Bridge mỗi ngày', unit: 'xe',
      bars: [
        { label: 'Tháng 2 (còn cầu cũ)', value: 8300, display: '8.300' },
        { label: 'Giữa tháng 3 (cầu mới mở)', value: 8000, display: '8.000' },
        { label: 'Cuối tháng 3 (cầu mới đóng)', value: 15000, display: '15.000', hot: true },
      ],
    },
    prompt: 'Viết 2–3 câu tả biểu đồ này cho bài điều tra. Dùng ít nhất 3 cụm từ của chương.',
    placeholder: 'Traffic on Mill Bridge…',
    suggest: ['fall-slightly', 'rise-sharply', 'heavy-traffic', 'journey-time', 'serious-impact'],
    samples: [
      'Traffic on Mill Bridge fell slightly after Northgate Bridge opened, from 8,300 to 8,000 cars a day.',
      'However, it has risen sharply since the new bridge closed, and there are now 15,000 cars a day.',
      'This heavy traffic has had a serious impact on journey times.',
    ],
  },
  air: {
    prompt: 'Kể lại vụ án trong 30–45 giây. Chỉ nhìn ba gợi ý này.',
    cues: ['a lack of funding', 'ignored warnings', 'has risen sharply'],
    model: {
      audio: 'final_a',
      text: 'Northgate Bridge closed after only three weeks. There was a lack of funding, so the builders used cheaper concrete. An engineer raised concerns, but the council ignored her warnings. Since the bridge closed, traffic in the city has risen sharply.',
    },
  },
  tape: 'Theo thu tối Chủ Nhật 28/3, trước khi rửa xong tấm ảnh khánh thành.',
  front: {
    dateline: '30 March 1954',
    headline: 'Councillor removed page 7',
    deck: 'Safety report was changed the night before the bridge opened',
    lede: 'Northgate Bridge closed three weeks after it opened. The council has never explained why. Tonight this newspaper can.',
    /** Dùng khi chưa có bài của người chơi. */
    close: 'Meanwhile, traffic has risen sharply on Mill Bridge, which now carries 15,000 cars a day.',
    caption: '3 March: the red report is under his arm',
  },
  ending: {
    complete: [
      'Báo ra lúc 5 giờ sáng. Đến trưa, Rupert Hale từ chức.',
      'Hội đồng hứa xây lại trụ cầu, lần này theo đúng bản vẽ của Nadia.',
    ],
    incomplete: 'Bài đã lên khuôn, nhưng hồ sơ vẫn thiếu vài mảnh. Vẫn còn một người trong tòa soạn chưa nói hết.',
    secret: {
      audio: ['sec_0', 'sec_1', 'sec_2', 'sec_3'],
      lines: [
        'You found my typewriter. I hoped you would.',
        'Nadia wrote to me first, in February. I read her letter, and I put it in that drawer.',
        'I ignored a warning, too. I was afraid of losing the newspaper.',
        'So I needed an editor who was not afraid. Good work. See you tomorrow night.',
      ],
      vi: 'Nadia đã viết cho Harriet trước tiên. Bà đọc rồi cất thư vào ngăn kéo vì sợ mất tờ báo. Các mẩu giấy nặc danh là cách bà sửa lỗi của mình.',
    },
  },
}
