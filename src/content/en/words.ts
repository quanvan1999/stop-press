import type { Word } from '../types'

export const WORDS: Word[] = [
  {
    id: 'heavy-traffic', day: 1,
    term: 'heavy traffic', say: '/ˌhevi ˈtræfɪk/', vi: 'xe cộ đông đúc',
    tip: 'Tiếng Anh nói heavy traffic, không nói crowded traffic. Traffic không đếm được, nên không có a và không thêm s.',
    match: /\bheavy traffic\b/i,
    reviews: [
      { from: 'Mrs Pell, tiệm hoa', text: 'My flowers arrived two hours late because of ___ on the coast road.', options: ['heavy traffic', 'heavy bags', 'light traffic'], answer: 'heavy traffic' },
      { from: 'Ông Dobbs, tài xế taxi', text: 'I never drive at five o’clock. There is always ___ when the offices close.', options: ['heavy traffic', 'crowded traffic', 'heavy rain', 'light traffic'], answer: 'heavy traffic' },
      { from: 'Miss Lowe, giáo viên', fact: '8 giờ sáng: 600 xe. 11 giờ sáng: 90 xe.', text: 'We start school at nine to avoid the ___ at eight.', hint: 'h____ t______', answer: 'heavy traffic', accept: ['heavy traffic'] },
    ],
  },
  {
    id: 'rise-sharply', day: 1,
    term: 'rise sharply', say: '/raɪz ˈʃɑːpli/', vi: 'tăng mạnh',
    tip: 'rise → rose → risen. Nghĩa gần giống increase dramatically. Hay dùng khi tả biểu đồ.',
    match: /\b(?:(?:rise|rises|rose|risen|rising) sharply|sharply (?:rise|rises|rose|risen|rising))\b/i,
    reviews: [
      { from: 'Ông Finch, chủ trọ', text: 'I had 5 guests in May and 40 in June. The number ___ in one month.', options: ['rose sharply', 'rose slightly', 'fell sharply'], answer: 'rose sharply' },
      { from: 'Cô Amery, thư viện', text: 'Visits to the library ___ last winter, from 200 to 900 a week.', options: ['rose sharply', 'rose slightly', 'stayed the same', 'fell slightly'], answer: 'rose sharply' },
      { from: 'Ông Cole, tiệm radio', fact: 'Giá một chiếc radio: £8 → £15 trong một năm.', text: 'The price of a radio ___ last year.', hint: 'r___ s______', answer: 'rose sharply', accept: ['rose sharply'] },
    ],
  },
  {
    id: 'journey-time', day: 1,
    term: 'journey time', say: '/ˈdʒɜːni taɪm/', vi: 'thời gian đi lại',
    tip: 'Là thời gian để đi từ nơi này đến nơi khác. Số nhiều là journey times.',
    match: /\bjourney times?\b/i,
    reviews: [
      { from: 'Bà Tully, hành khách', text: 'The new train is faster. The ___ to the capital is now only two hours.', options: ['journey time', 'opening time', 'ticket price'], answer: 'journey time' },
      { from: 'Ông Marsh, đưa thư', text: 'I changed my route, and my ___ went down from 40 minutes to 25.', options: ['journey time', 'bus stop', 'waiting list', 'timetable'], answer: 'journey time' },
      { from: 'Cô Reed, y tá', fact: 'Từ nhà tới bệnh viện: trước 15 phút, nay 30 phút.', text: 'My ___ to the hospital has doubled.', hint: 'j______ t___', answer: 'journey time', accept: ['journey time'] },
    ],
  },
  {
    id: 'fall-slightly', day: 2,
    term: 'fall slightly', say: '/fɔːl ˈslaɪtli/', vi: 'giảm nhẹ',
    tip: 'fall → fell → fallen. Slightly nghĩa là một chút. Giảm nhiều thì nói fall sharply.',
    match: /\b(?:(?:fall|falls|fell|fallen|falling) slightly|slightly (?:fall|falls|fell|fallen|falling))\b/i,
    reviews: [
      { from: 'Ông Hobb, bán cá', text: 'A box of fish was 50 shillings. Today it is 48. The price has ___.', options: ['fallen slightly', 'fallen sharply', 'risen slightly'], answer: 'fallen slightly' },
      { from: 'Cô Amery, thư viện', text: 'We had 410 readers in April and 400 in May. The number ___.', options: ['fell slightly', 'fell sharply', 'rose slightly', 'doubled'], answer: 'fell slightly' },
      { from: 'Trạm thời tiết cảng', fact: 'Nhiệt độ hôm qua: 14°C. Hôm nay: 13°C.', text: 'The temperature ___ today.', hint: 'f___ s_______', answer: 'fell slightly', accept: ['fell slightly', 'has fallen slightly'] },
    ],
  },
  {
    id: 'raise-concerns', day: 2,
    term: 'raise concerns', say: '/reɪz kənˈsɜːnz/', vi: 'nêu lo ngại',
    tip: 'raise concerns about + điều đáng lo. Raise cần có tân ngữ theo sau, còn rise thì không.',
    match: /\b(raise|raises|raised|raising) (\w+ ){0,2}concerns?\b/i,
    reviews: [
      { from: 'Bà Ives, phụ huynh', text: 'Parents ___ about the broken school gate, so the school repaired it.', options: ['raised concerns', 'raised money', 'raised children'], answer: 'raised concerns' },
      { from: 'Bác sĩ Lund', text: 'Doctors have ___ about the dirty water near the factory.', options: ['raised concerns', 'risen concerns', 'raised prices', 'reduced concerns'], answer: 'raised concerns' },
      { from: 'Ông Gant, ngư dân', fact: 'Ngư dân viết thư: “Chúng tôi lo cho đàn cá.”', text: 'Fishermen have ___ about the river.', hint: 'r_____ c_______', answer: 'raised concerns', accept: ['raised concerns', 'raised concern'] },
    ],
  },
  {
    id: 'public-transport', day: 2,
    term: 'public transport', say: '/ˌpʌblɪk ˈtrænspɔːt/', vi: 'phương tiện công cộng',
    tip: 'Gồm xe buýt, tàu, phà. Không đếm được: không nói public transports.',
    match: /\bpublic transport\b/i,
    reviews: [
      { from: 'Ông Webb, về hưu', text: 'I sold my car. Now I use ___: the bus in the morning and the ferry at night.', options: ['public transport', 'public opinion', 'private cars'], answer: 'public transport' },
      { from: 'Cô Shaw, sinh viên', text: 'Better ___ would help people who cannot drive.', options: ['public transport', 'public transports', 'public holidays', 'car parks'], answer: 'public transport' },
      { from: 'Văn phòng du lịch', fact: 'Khách không cần thuê ô tô: có xe buýt, tàu điện và phà.', text: 'Visitors can see the whole city by ___.', hint: 'p_____ t________', answer: 'public transport', accept: ['public transport'] },
    ],
  },
  {
    id: 'reduce-congestion', day: 3,
    term: 'reduce congestion', say: '/rɪˌdjuːs kənˈdʒestʃən/', vi: 'giảm ùn tắc',
    tip: 'Congestion trang trọng hơn traffic jams, rất hợp cho bài viết.',
    match: /\b(reduce|reduces|reduced|reducing) (\w+ ){0,2}congestion\b/i,
    reviews: [
      { from: 'Ông Dobbs, tài xế taxi', text: 'A second lane would ___. We would not wait so long.', options: ['reduce congestion', 'cause congestion', 'reduce prices'], answer: 'reduce congestion' },
      { from: 'Cô Shaw, sinh viên', text: 'If more people cycle to work, it will ___ in the centre.', options: ['reduce congestion', 'increase congestion', 'reduce exercise', 'avoid cycling'], answer: 'reduce congestion' },
      { from: 'Cảnh sát giao thông', fact: 'Mục tiêu: ít xe hơn trong trung tâm vào giờ cao điểm.', text: 'The new one-way streets will ___.', hint: 'r_____ c_________', answer: 'reduce congestion', accept: ['reduce congestion'] },
    ],
  },
  {
    id: 'take-measures', day: 3,
    term: 'take measures', say: '/teɪk ˈmeʒəz/', vi: 'thực hiện biện pháp',
    tip: 'Hay đi với take, không đi với make hay do. Theo sau thường là to + động từ.',
    match: /\b(take|takes|took|taken|taking) (\w+ ){0,2}measures\b/i,
    reviews: [
      { from: 'Bà Ives, phụ huynh', text: 'The school must ___ to keep children warm this winter.', options: ['take measures', 'make measures', 'take photographs'], answer: 'take measures' },
      { from: 'Ông Gant, ngư dân', text: 'The harbour office has ___ to stop oil leaking into the water.', options: ['taken measures', 'made measures', 'taken place', 'done measures'], answer: 'taken measures' },
      { from: 'Đội cứu hỏa', fact: 'Sau vụ cháy: lắp chuông báo, mở thêm lối thoát.', text: 'The cinema must ___ to prevent another fire.', hint: 't___ m_______', answer: 'take measures', accept: ['take measures'] },
    ],
  },
  {
    id: 'rely-on', day: 3,
    term: 'rely on', say: '/rɪˈlaɪ ɒn/', vi: 'phụ thuộc vào, trông cậy vào',
    tip: 'rely on = depend on. Đừng quên giới từ on.',
    match: /\b(rely|relies|relied|relying) (\w+ ){0,1}on\b/i,
    reviews: [
      { from: 'Bà Orme, 81 tuổi', text: 'I cannot walk far, so I ___ my neighbour for shopping.', options: ['rely on', 'rely with', 'argue with'], answer: 'rely on' },
      { from: 'Ông Hobb, bán cá', text: 'Small islands ___ the ferry for food and medicine.', options: ['rely on', 'rely in', 'live on', 'look like'], answer: 'rely on' },
      { from: 'Hội chủ tàu', fact: '9 trong 10 gia đình ở đây sống nhờ nghề cá.', text: 'Most families here ___ fishing.', hint: 'r___ o_', answer: 'rely on', accept: ['rely on'] },
    ],
  },
  {
    id: 'carry-out-inspection', day: 4,
    term: 'carry out an inspection', say: '/ˌkæri ˈaʊt ən ɪnˈspekʃn/', vi: 'tiến hành kiểm tra',
    tip: 'carry out còn đi với research, a survey, a plan. Đều là thực hiện một việc có quy trình.',
    match: /\b(carry|carries|carried|carrying) out (\w+ ){0,2}inspections?\b/i,
    reviews: [
      { from: 'Chủ quán The Anchor', text: 'Health officers came to ___ of our kitchen. They checked everything.', options: ['carry out an inspection', 'cook a meal', 'carry out a robbery'], answer: 'carry out an inspection' },
      { from: 'Hãng phà', text: 'Before every summer, we ___ of all six boats.', options: ['carry out an inspection', 'carry on an inspection', 'cancel an inspection', 'carry out a sale'], answer: 'carry out an inspection' },
      { from: 'Trường Saint Anne', fact: 'Thứ Hai, hai chuyên gia sẽ tới xem xét mái nhà.', text: 'Two experts will ___ out an inspection of the roof.', hint: 'c____', answer: 'carry', accept: ['carry'] },
    ],
  },
  {
    id: 'meet-standards', day: 4,
    term: 'meet safety standards', say: '/miːt ˈseɪfti ˌstændədz/', vi: 'đạt tiêu chuẩn an toàn',
    tip: 'Meet ở đây nghĩa là đạt được, không phải gặp. Còn có meet a deadline, meet a need.',
    match: /\b(meet|meets|met|meeting) (\w+ ){0,3}standards?\b/i,
    reviews: [
      { from: 'Bà Tully, hành khách', text: 'This old lift does not ___, so nobody can use it.', options: ['meet safety standards', 'meet new people', 'raise concerns'], answer: 'meet safety standards' },
      { from: 'Xưởng đóng tàu', text: 'Every boat must ___ before it leaves the harbour.', options: ['meet safety standards', 'meet the captain', 'ignore safety standards', 'match safety people'], answer: 'meet safety standards' },
      { from: 'Hội chợ mùa xuân', fact: 'Đu quay: kiểm tra 12 mục, không đạt 4 mục.', text: 'The big wheel does not ___ safety standards.', hint: 'm___', answer: 'meet', accept: ['meet'] },
    ],
  },
  {
    id: 'lack-of-funding', day: 4,
    term: 'a lack of funding', say: '/ə ˌlæk əv ˈfʌndɪŋ/', vi: 'sự thiếu kinh phí',
    tip: 'a lack of + danh từ: a lack of time, a lack of space. Funding là tiền cấp cho một dự án.',
    match: /\black of (funding|money)\b/i,
    reviews: [
      { from: 'Cô Amery, thư viện', text: 'The library may close because of ___. We need £500 before June.', options: ['a lack of funding', 'a lack of rain', 'a lack of sleep'], answer: 'a lack of funding' },
      { from: 'Đoàn kịch The Pier', text: 'Our show stopped after one week. The reason was ___, not bad acting.', options: ['a lack of funding', 'a lot of funding', 'a lack of interest in money', 'a loss of fun'], answer: 'a lack of funding' },
      { from: 'Bảo tàng cảng', fact: 'Cần £3.000 để sửa mái. Hiện có £700.', text: 'We cannot repair the roof because of a ___ of funding.', hint: 'l___', answer: 'lack', accept: ['lack'] },
    ],
  },
  {
    id: 'ignore-warnings', day: 5,
    term: 'ignore warnings', say: '/ɪɡˌnɔː ˈwɔːnɪŋz/', vi: 'phớt lờ cảnh báo',
    tip: 'Cẩn thận: ignore là biết mà lờ đi, khác với not know là không biết.',
    match: /\b(ignore|ignores|ignored|ignoring) (\w+ ){0,3}warnings?\b/i,
    reviews: [
      { from: 'Đội cứu hộ biển', text: 'Two men ___ about the storm and took their boat out. We had to save them.', options: ['ignored warnings', 'gave warnings', 'followed advice'], answer: 'ignored warnings' },
      { from: 'Bác sĩ Lund', text: 'He read every letter from me, but he ___ and kept smoking.', options: ['ignored my warnings', 'did not know my warnings', 'accepted my warnings', 'ignored his cigarettes'], answer: 'ignored my warnings' },
      { from: 'Sở kiểm lâm', fact: 'Biển báo “Nguy hiểm”. Nhóm leo núi đọc rồi vẫn đi tiếp.', text: 'The climbers ___ the warning signs.', hint: 'i______', answer: 'ignored', accept: ['ignored'] },
    ],
  },
  {
    id: 'serious-impact', day: 5,
    term: 'have a serious impact on', say: '/hæv ə ˌsɪəriəs ˈɪmpækt ɒn/', vi: 'ảnh hưởng nghiêm trọng đến',
    tip: 'have an impact ON something. Có thể đổi serious thành major, positive, negative.',
    match: /\b(have|has|had|having) (a|an) (\w+ )?impact on\b/i,
    reviews: [
      { from: 'Ông Gant, ngư dân', text: 'The cold spring has ___ fishing. We caught almost nothing.', options: ['had a serious impact on', 'had no effect on', 'had a good time with'], answer: 'had a serious impact on' },
      { from: 'Miss Lowe, giáo viên', text: 'Poor sleep can ___ how well children learn.', options: ['have a serious impact on', 'have a serious impact in', 'have an interest in', 'take a serious impact on'], answer: 'have a serious impact on' },
      { from: 'Hội nông dân', fact: 'Sau ba tháng không mưa, sản lượng mất một nửa.', text: 'The dry weather has had a serious ___ on farms.', hint: 'i_____', answer: 'impact', accept: ['impact'] },
    ],
  },
  {
    id: 'responsible-for', day: 5,
    term: 'be responsible for', say: '/bi rɪˈspɒnsəbl fɔː/', vi: 'chịu trách nhiệm về',
    tip: 'responsible FOR + việc. Dùng cho cả nhiệm vụ lẫn lỗi lầm.',
    match: /\bresponsible for\b/i,
    reviews: [
      { from: 'Nhà ga trung tâm', text: 'Mr Bray ___ the station clock. He checks it every morning.', options: ['is responsible for', 'is afraid of', 'is late for'], answer: 'is responsible for' },
      { from: 'Bà Orme, 81 tuổi', text: 'Who ___ the broken window? The boy with the ball, of course.', options: ['is responsible for', 'is responsible to', 'is late for', 'is famous for'], answer: 'is responsible for' },
      { from: 'Hãng phà', fact: 'Thuyền trưởng phải lo an toàn cho mọi hành khách.', text: 'The captain is ___ for everyone on the boat.', hint: 'r__________', answer: 'responsible', accept: ['responsible'] },
    ],
  },
]
