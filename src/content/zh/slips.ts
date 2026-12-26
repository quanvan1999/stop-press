import type { Slip } from '../types'

/** Lỗi người Việt hay mắc khi viết tiếng Trung. Nguyên tắc như bên tiếng Anh: thà bỏ sót còn hơn chê oan. */
export const SLIPS: Slip[] = [
  { find: /(?:上升|下降|增加|减少)了?(?:大幅|略有)/, tip: '大幅 và 略有 phải đứng trước động từ: 大幅上升, 略有下降.' },
  { find: /[做作](?:了|过)?措施/, tip: '措施 đi với 采取: 采取措施.' },
  { find: /(?:\d|[千万百十])\s*(?:汽车|车)(?!流|辆|站|票|次|祸|道|速|队|位|厢|牌|轮|主|间|程|人|货)/, tip: 'Giữa con số và 车 cần lượng từ 辆: 8000辆车.' },
  { find: /(?:^|[^\d十百千万第零])二辆/, tip: 'Trước lượng từ thì “hai” là 两: 两辆车.' },
  { find: /(?:造成(?:了)?(?:严重)?影响|表示担忧)对(?!(?:吗|吧|不对|此)|[^，。！？]{1,8}来说)/, tip: 'Cụm 对…… đứng trước động từ: 对商店造成影响.' },
  { find: /交通是(?:很|非常)?拥挤(?!的|还是|，(?:但|可|不过))/, tip: 'Tính từ làm vị ngữ không cần 是: 交通很拥挤.' },
  { find: /(?:^|[^不而先还总只就或可但])是(?:大幅|略有)(?:上升|下降|增加|减少)(?!的)/, tip: 'Bỏ 是: 车流量大幅上升.' },
]
