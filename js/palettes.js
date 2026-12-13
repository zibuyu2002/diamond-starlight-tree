// 星钻圣诞树 · 配色流转色盘（彩色流转版专用，不影响原 index.html）
// 每组 7 色：主色 / 次色 / 亮色 / 深色 / 高光白 / 中间色 / 柔化过渡
// 全部按「深夜蓝底 + 星海冷光」现场调过：比原主题色略提饱和，才能在蓝底上不发灰

export const FLOW_PALETTES = [
  {
    key: 'silver',
    name: '星海银钻',
    note: '原始配色，冰蓝偏白，最清透',
    treeColors: ['#e8f6ff', '#b5e1ff', '#8dceff', '#74bdff', '#f2faff', '#9ed7ff', '#ffffff'],
  },
  {
    key: 'champagne',
    name: '香槟金钻',
    note: '淡香槟金，暖而不艳，和蓝底对比最强',
    treeColors: ['#ffe9a6', '#ffd062', '#ffe08b', '#f0bf52', '#fff7de', '#f7cf6d', '#ffe49a'],
  },
  {
    key: 'rose',
    name: '玫瑰粉钻',
    note: '樱花玫瑰，粉得通透不土气',
    treeColors: ['#ff9ecb', '#ff74ae', '#ffc0de', '#ff8ab9', '#ffe0ef', '#fa86b8', '#ffb0d3'],
  },
  {
    key: 'emerald',
    name: '祖母绿夜',
    note: '冰翠薄荷绿，冷调统一，夜里最贵气',
    treeColors: ['#6cf2bd', '#3dd99a', '#a2ffd7', '#2fc78b', '#d0ffe9', '#ffe79c', '#5ce5b0'],
  },
  {
    key: 'aurora',
    name: '极光紫霞',
    note: '薰衣草紫，和蓝底是天然搭子，梦幻不脏',
    treeColors: ['#b79bff', '#8f6cf5', '#d3c2ff', '#7c58e6', '#e9e0ff', '#a888ff', '#c3aeff'],
  },
  {
    key: 'mint',
    name: '冰薄荷',
    note: '青碧薄荷，比祖母绿更轻更透',
    treeColors: ['#93eeda', '#57dcc4', '#c2fff2', '#3ccdb6', '#e0fff8', '#7ce4d6', '#a9fff0'],
  },
  {
    key: 'twilight',
    name: '雾霭青紫',
    note: '青紫双色混纺，最接近真实星云',
    treeColors: ['#7cc6ff', '#a184ff', '#a9e4ff', '#7a63e8', '#d2e9ff', '#8fa8ff', '#ab95ff'],
  },
];