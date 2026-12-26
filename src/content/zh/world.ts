import type { World } from '../types'

/** Tòa báo ở thành Hải Châu, một triều đại tưởng tượng mang dáng thời Đường. */
export const WORLD: World = {
  cast: {
    harriet: { name: 'Tô Văn Chiêu', said: '苏文昭', job: 'chủ bút' }, theo: { name: 'Lâm Triệt', said: '林澈', job: 'họa sư' },
    nadia: { name: 'Tống Thanh', said: '宋青', job: 'thợ cả xây cầu' }, hale: { name: 'Hà Thụy', said: '何大人', job: 'quan nghị sự' },
  },
  year: ' năm Trường Minh thứ ba', caseBrief: 'nghe lại buổi hỏi chuyện',
  air: { title: 'Lên đài', done: 'Xong phần lên đài', lamp: '开讲', stage: 'Đài kể chuyện' },
  call: { prop: 'bell', alt: 'Chuông cửa', answer: 'Mời vào', ring: 'chime', hint: 'Bật tiếng để nghe người báo tin' },
  record: { kind: 'scroll', title: 'Buổi hỏi chuyện', play: 'Nghe kể lại' },
  print: 'Cho in báo', sfx: 'Chữ rời, con dấu, chuông cửa.',
  ribbon: 'Ông Hà tại lễ khánh thành, kẹp bản báo cáo đỏ dưới tay',
}
