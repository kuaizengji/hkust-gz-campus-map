// The masterplan gives limits (H ≤ …), not as-built elevations. Heights below
// approximate the roof lines in the photographs and exclude rooftop services.
export const plans = {
  master: 'https://ghzyj.gz.gov.cn/ywpd/cxgh/ghxkgsgb/phgbnew/gbt/2025/content/post_10768506.html',
  library: 'https://ghzyj.gz.gov.cn/attachment/7/7545/7545463/9463935.pdf',
  administration: 'https://ghzyj.gz.gov.cn/ywpd/cxgh/ghxkgsgb/phgbnew/gbt/content/post_7601199.html',
  nn123: 'https://ghzyj.gz.gov.cn/ywpd/cxgh/ghxkgsgb/phgbnew/gbt/content/post_9487731.html',
  nn69: 'https://ghzyj.gz.gov.cn/ywpd/cxgh/ghxkgsgb/phgbnew/gbt/content/post_9487207.html',
  labs: 'https://ghzyj.gz.gov.cn/ywpd/cxgh/ghxkgsgb/phgbnew/gcghxkz/content/mpost_7672968.html',
}

type Profile = {
  floors: number
  height: number
  limit: number
  drawing: keyof typeof plans
}

function profile(floors: number, height: number, limit: number, drawing: keyof typeof plans = 'master'): Profile {
  if (height > limit) throw new Error('Model exceeds the planning envelope')
  return { floors, height, limit, drawing }
}

const east = profile(6, 30, 33.2)
const west = profile(6, 30, 33.2, 'labs')
const link = profile(2, 12.1, 13.7)
export const profiles: Record<string, Profile> = {
  w1154868988: profile(7, 32.4, 36.3, 'administration'),
  w1098450394: profile(6, 28.6, 33.2, 'library'),
  w1098450388: profile(2, 15.8, 18),
  r14632285: profile(3, 20.4, 22.3),
  w1096048403: west, w1096048404: west, w1098450398: west, w1098450397: west,
  w1098450389: east, w1096049211: east, w1096049213: east, w1096049212: east,
  w1098450390: link, w1098450391: link, w1098450392: link,
  w1098450395: link, w1098450396: link, w1098450399: link,
  // NN-6, NN-9, NN-1, NN-(4,5), NN-3, NN-2, NN-8 in OSM order.
  w1098450450: profile(9, 31, 32.9, 'nn69'),
  w1098450451: profile(6, 21.7, 23, 'nn69'),
  w1098450452: profile(9, 31, 32.9, 'nn123'),
  w1098450453: profile(11, 37.5, 39.5),
  w1098450454: profile(9, 31, 32.9, 'nn123'),
  w1098450455: profile(6, 21.7, 23, 'nn123'),
  w1098450456: profile(7, 24, 25.5),
  // Long wings and courtyard returns have different storey counts.
  w1098450403: profile(8, 29, 31.5),
  w1098450404: profile(6, 22, 24),
  w1098450405: profile(13, 45, 48),
  w1098450406: profile(6, 22, 24),
  w1098450407: profile(8, 29, 31.5),
  w1098450408: profile(6, 22, 24),
  w1098450409: profile(15, 52.5, 54),
  w1098450434: profile(6, 22, 24),
  w1098450435: profile(17, 59, 61.2),
  w1098450436: profile(13, 45, 48),
  w1098450437: profile(7, 25, 27),
  w1098450438: profile(15, 52.5, 54),
  w1098450439: profile(13, 45, 48),
  w1098450440: profile(9, 32, 34.8),
  w1098450441: profile(10, 35, 38.1),
  w1098450442: profile(12, 42, 45),
  w1098450443: profile(18, 62, 64.5),
  w1526136016: profile(6, 22, 24),
  w1526136009: profile(8, 29, 31.5),
  w1526136008: profile(1, 5.4, 6.5),
  w1098962787: profile(3, 19.5, 25.9),
  w1098962788: profile(3, 17.2, 24.1),
  w1098962789: profile(2, 17, 21),
}

// Wing divisions are interpreted from the published plan. Their intersections
// with the OSM footprint are approximate.
const storeys: Record<string, string> = {
  w1098450403: '8 层，侧翼 6 层',
  w1098450437: '7 层，两侧 6 层',
  w1098450438: '15 层，沿街翼楼 13 层',
  w1098450439: '13 层，另外两段为 8 层和 6 层',
  w1098450436: '13 层，侧翼 9 层',
  w1098450443: '18 层，侧翼 11 层',
}

export function architectureNote(id: string) {
  const part = profiles[id]
  if (id === 'w1526136018' || id === 'w1526136017') {
    const high = profiles[id === 'w1526136018' ? 'w1098450405' : 'w1098450409']
    return '规划图中主楼为 ' + high.floors + ' 层，侧翼为 6 层。模型高度按最高翼楼估算。'
  }
  if (part) {
    const basis = ['library', 'nn69', 'nn123'].includes(part.drawing) ? '规划核实资料' : '规划图'
    return basis + '所列主体地上 ' + (storeys[id] ?? part.floors + ' 层') + '。总图主体限高 ' + part.limit + ' 米，模型高度按外观估算。'
  }
}
