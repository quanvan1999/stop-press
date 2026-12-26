import type { World } from '../types'

/** Tòa soạn năm 1954. */
export const WORLD: World = {
  cast: {
    harriet: { name: 'Harriet Vale', said: 'Harriet', job: 'tổng biên tập' }, theo: { name: 'Theo Lark', said: 'Theo', job: 'phóng viên ảnh' },
    nadia: { name: 'Nadia Brandt', said: 'Nadia', job: 'kỹ sư' }, hale: { name: 'Rupert Hale', said: 'Hale', job: 'ủy viên hội đồng' },
  },
  year: '/1954', caseBrief: 'nghe băng ghi âm',
  air: { title: 'Lên sóng', done: 'Xong phần lên sóng', lamp: 'ON AIR', stage: 'Micro phát thanh' },
  call: { prop: 'phone', alt: 'Điện thoại', answer: 'Nhấc máy', ring: 'ring', hint: 'Bật tiếng để nghe các cuộc gọi' },
  record: { kind: 'tape', title: 'Băng ghi âm', play: 'Bật băng' },
  print: 'Cho chạy máy in', sfx: 'Máy chữ, con dấu, chuông điện thoại.',
  ribbon: 'Nghị viên Hale tại lễ khánh thành, kẹp bản báo cáo đỏ dưới tay',
}
