/**
 * 分配类三页的单步数据：匈牙利 / 拍卖 / GA。
 *
 * 它们共用「四角二部图」：左边两台车、右边两个任务，四条虚线是候选。
 * 数据维护各不相同：匈牙利维护代价矩阵与顶标，拍卖维护价格，GA 维护种群。
 */
import type { Lab, LabCell, LabChip, LabStep } from './labTypes'

const CARS = ['L1', 'L3']
const JOBS = ['R1', 'R3']
const cell = (text: string, tone: LabCell['tone'] = 'plain'): LabCell => ({ text, tone })

const chips = (carTone: LabChip['tone'] = 'teal', jobTone: LabChip['tone'] = 'coral'): LabChip[] => [
  { at: CARS[0], text: '车1', tone: carTone, dir: -1 },
  { at: CARS[1], text: '车2', tone: carTone, dir: -1 },
  { at: JOBS[0], text: 't1', tone: jobTone, dir: 1 },
  { at: JOBS[1], text: 't2', tone: jobTone, dir: 1 },
]

const only = [...CARS, ...JOBS]

/* ────────────────────────── 匈牙利 ────────────────────────── */
function hungarian(): LabStep[] {
  const cands = (m: string[][], tone: ('teal' | 'coral' | 'muted')[]) => [
    { a: CARS[0], b: JOBS[0], label: m[0][0], tone: tone[0], t: 0.5 },
    { a: CARS[0], b: JOBS[1], label: m[0][1], tone: tone[1], t: 0.32 },
    { a: CARS[1], b: JOBS[0], label: m[1][0], tone: tone[2], t: 0.68 },
    { a: CARS[1], b: JOBS[1], label: m[1][1], tone: tone[3], t: 0.5 },
  ]

  const keys = (u: string, v: string, match: string) => [
    { title: '顶标 · 对偶变量', hint: 'u 记行、v 记列，和就是最优代价的下界', items: [{ tag: 'u', text: u, tone: 'teal' as const }, { tag: 'v', text: v, tone: 'teal' as const }] },
    { title: '匹配', hint: '零元素刚好铺满就是最优', items: [{ text: match, tone: 'ink' as const }] },
  ]

  return [
    {
      tag: '原始代价',
      title: '车1：t1 = 1、t2 = 2；车2：t1 = 2、t2 = 100',
      note: '100 不是笔误：那台车要绕半个库才能到 t2，代价必须用真实绕障距离，不能用直线。',
      map: { only, chips: chips(), cands: cands([['1', '2'], ['2', '100']], ['teal', 'muted', 'muted', 'coral']) },
      panels: keys('u = [ 0, 0 ]', 'v = [ 0, 0 ]', '还没匹配 · 贪心会给 1 + 100 = 101'),
      cols: ['t1', 't2'],
      rows: [
        { label: '车1', cells: [cell('1', 'ok'), cell('2')] },
        { label: '车2', cells: [cell('2'), cell('100', 'hot')] },
      ],
      moves: ['贪心 101'],
    },
    {
      tag: '行减最小',
      title: '每行减去本行最小值（车1 −1、车2 −2）',
      note: '整行平移不改变「谁该配谁」，只是把每行的地板价抹到 0。已减总量 3，这是顶标的一部分。',
      map: { only, chips: chips(), cands: cands([['0', '1'], ['0', '98']], ['teal', 'muted', 'teal', 'muted']) },
      panels: keys('u = [ 1, 2 ]', 'v = [ 0, 0 ]', '零元素出现在第 1 列'),
      cols: ['t1', 't2'],
      rows: [
        { label: '车1', cells: [cell('0', 'ok'), cell('1')] },
        { label: '车2', cells: [cell('0', 'ok'), cell('98')] },
      ],
      moves: ['车1 行 −1', '车2 行 −2'],
    },
    {
      tag: '列减最小',
      title: '第 2 列再减本列最小值 1 ⇒ 三个 0 和一个 97',
      note: '顶标和 = 1 + 2 + 0 + 1 = 4，这是最优代价的下界 —— 只要它能被达到，就是答案。',
      map: { only, chips: chips(), cands: cands([['0', '0'], ['0', '97']], ['teal', 'teal', 'teal', 'muted']) },
      panels: keys('u = [ 1, 2 ]', 'v = [ 0, 1 ]', '下界 4 · 还差一次匹配'),
      cols: ['t1', 't2'],
      rows: [
        { label: '车1', cells: [cell('0', 'ok'), cell('0', 'ok')] },
        { label: '车2', cells: [cell('0', 'ok'), cell('97')] },
      ],
      moves: ['第 2 列 −1', '顶标和 4'],
    },
    {
      tag: '匹配',
      title: '零元素刚好盖出完美匹配：车1→t2、车2→t1，总代价 4',
      note: '贪心 101，最优 4，差 25 倍 —— 这就是这题不能贪的全部理由。注意匹配走的是「原始代价」，不是减完的 0。',
      map: {
        only,
        chips: chips('teal', 'teal'),
        closed: only,
        cands: [
          { a: CARS[0], b: JOBS[0], label: '0', tone: 'muted', t: 0.5 },
          { a: CARS[0], b: JOBS[1], label: '2', tone: 'teal', t: 0.32 },
          { a: CARS[1], b: JOBS[0], label: '2', tone: 'teal', t: 0.68 },
          { a: CARS[1], b: JOBS[1], label: '97', tone: 'muted', t: 0.5 },
        ],
      },
      panels: [
        ...keys('u = [ 1, 2 ]', 'v = [ 0, 1 ]', '车1→t2、车2→t1 · 总代价 2 + 2 = 4 = 顶标和'),
        {
          title: '数据结构 · 三张表',
          hint: '匈牙利没有 OPEN/CLOSED，也没有 prev',
          items: [
            { tag: '矩阵', text: 'cost[车][任务]', sub: '每轮行减、列减；零元素表示「这一对可以配」', tone: 'ink' },
            { tag: '匹配', text: 'match[任务] = 车', sub: '答案就是它 —— 每条边一条记录，不用回溯', tone: 'teal' },
            { tag: '顶标', text: 'u[车] · v[任务]', sub: '对偶变量；匹配的代价和 = 顶标和 = 最优', tone: 'muted' },
          ],
        },
      ],
      cols: ['t1', 't2'],
      rows: [
        { label: '车1', cells: [cell('0', 'dim'), cell('0', 'hot')] },
        { label: '车2', cells: [cell('0', 'hot'), cell('97', 'dim')] },
      ],
      result: { label: '答案', text: '车1 → t2（2）· 车2 → t1（2）', right: '总代价 4 = 顶标和' },
    },
  ]
}

/* ────────────────────────── 拍卖 ────────────────────────── */
function auction(): LabStep[] {
  const income = (p1: string, p2: string) => [
    { label: '价格', cells: [cell(p1, 'ok'), cell(p2, 'ok')] },
    { label: '车1 净', cells: [cell(p1 === '0' ? '5' : '1−ε'), cell('1')] },
    { label: '车2 净', cells: [cell(p1 === '0' ? '5' : '1−ε'), cell('4')] },
  ]

  const log = (a: string, b: string, c: string, tones: ('teal' | 'coral' | 'muted')[]) => [
    {
      title: '拍卖日志',
      hint: '每轮：算净收益 → 出价 → 看有没有人抢',
      items: [
        { tag: '①', text: a, tone: tones[0] },
        { tag: '②', text: b, tone: tones[1] },
        { tag: '③', text: c, tone: tones[2] },
      ],
    },
  ]

  return [
    {
      tag: '价格归零',
      title: '价格都是 0，两台车都最想要 t1（收益 5）',
      note: '收益矩阵：车1 t1=5、t2=1；车2 t1=5、t2=4。两台车的「最优 − 次优」都是 4，所以出价会撞在一起。',
      map: { only, chips: chips('teal', 'coral'), cands: [
        { a: CARS[0], b: JOBS[0], label: '5', tone: 'teal' },
        { a: CARS[0], b: JOBS[1], label: '1', tone: 'muted', t: 0.32 },
        { a: CARS[1], b: JOBS[0], label: '5', tone: 'coral', t: 0.68 },
        { a: CARS[1], b: JOBS[1], label: '4', tone: 'muted', t: 0.5 },
      ] },
      panels: log('车1 出价 4+ε', '车2 改投 t2', '无车再出价 → 收敛', ['muted', 'muted', 'muted']),
      cols: ['t1', 't2'],
      rows: income('0', '0'),
      moves: ['价格 0 / 0'],
    },
    {
      tag: '车1 出价',
      title: '车1 先出价：(5 − 1) + ε = 4+ε，拿下 t1',
      note: '减「次优」是为了让它只肯出到「再高就不如去干第二好的活」为止。出价 = 最优净收益 − 次优净收益 + ε。',
      map: { only, chips: chips('teal', 'coral'), cands: [
        { a: CARS[0], b: JOBS[0], label: '5 − (4+ε)', tone: 'teal' },
        { a: CARS[0], b: JOBS[1], label: '1', tone: 'muted', t: 0.32 },
        { a: CARS[1], b: JOBS[0], label: '5', tone: 'muted', t: 0.68 },
        { a: CARS[1], b: JOBS[1], label: '4', tone: 'teal', t: 0.5 },
      ] },
      panels: log('车1 出价 4+ε ✓', '车2 改投 t2', '无车再出价 → 收敛', ['teal', 'muted', 'muted']),
      cols: ['t1', 't2'],
      rows: income('4+ε', '0'),
      moves: ['t1 0 → 4+ε'],
    },
    {
      tag: '车2 改投',
      title: '车2 回头看：抢 t1 净 1−ε，去 t2 净 4 ⇒ 改投 t2',
      note: '允许降价，两台车就会来回抬价，永远不收敛 —— 所以「价格单调不降」是硬约束，不是优化。',
      map: { only, chips: chips('teal', 'coral'), cands: [
        { a: CARS[0], b: JOBS[0], label: '4+ε', tone: 'teal' },
        { a: CARS[0], b: JOBS[1], label: '1', tone: 'muted', t: 0.32 },
        { a: CARS[1], b: JOBS[0], label: '1−ε', tone: 'coral', t: 0.68 },
        { a: CARS[1], b: JOBS[1], label: '4', tone: 'teal', t: 0.5 },
      ] },
      panels: log('车1 出价 4+ε ✓', '车2 改投 t2 ✓', '无车再出价 → 收敛', ['muted', 'teal', 'muted']),
      cols: ['t1', 't2'],
      rows: income('4+ε', '0'),
      moves: ['车2：t1 → t2'],
    },
    {
      tag: '收敛',
      title: '车1→t1、车2→t2，总收益 9，正好最优',
      note: '另一种分法（车1→t2、车2→t1）只有 1 + 5 = 6。ε-互补松弛：任何车对任何任务的净收益差 ≤ ε，所以离最优不超过 n·ε。',
      map: { only, chips: chips('teal', 'teal'), closed: only, cands: [
        { a: CARS[0], b: JOBS[0], label: '5', tone: 'teal' },
        { a: CARS[0], b: JOBS[1], label: '1', tone: 'muted', t: 0.32 },
        { a: CARS[1], b: JOBS[0], label: '5', tone: 'muted', t: 0.68 },
        { a: CARS[1], b: JOBS[1], label: '4', tone: 'teal', t: 0.5 },
      ] },
      panels: [
        ...log('车1 出价 4+ε ✓', '车2 改投 t2 ✓', '无车再出价 → 收敛 ✓', ['muted', 'muted', 'teal']),
        {
          title: '数据结构 · 价格 + 归属',
          hint: '拍卖是「分布式」的：没有总控，全看价格',
          items: [
            { tag: '价格', text: 'p[任务]', sub: '全局唯一共享状态，每轮被出价顶上去', tone: 'teal' },
            { tag: '归属', text: 'owner[任务] = 车', sub: '最后读它拿答案，不需要回溯', tone: 'ink' },
            { tag: '出价', text: '(收益 − 价格) + ε', sub: 'ε 让价格每次至少涨一点，保证有限轮收敛', tone: 'muted' },
          ],
        },
      ],
      cols: ['t1', 't2'],
      rows: income('4+ε', '0'),
      result: { label: '答案', text: '车1 → t1（5）· 车2 → t2（4）', right: '总收益 9 ≤ 最优 + 2ε' },
    },
  ]
}

/* ────────────────────────── GA ────────────────────────── */
const STOPS: [string, string][] = [
  ['1', 'L1'],
  ['2', 'M1'],
  ['3', 'R1'],
  ['4', 'R2'],
  ['5', 'M3'],
]

const p1 = ['1', '2', '3', '4', '5']
const p2 = ['2', '4', '5', '1', '3']
const child = ['5', '2', '3', '1', '4']

function ga(): LabStep[] {
  const labels = Object.fromEntries(STOPS.map(([k, at]) => [at, `任务${k}`]))
  const badges = (seq: string[]): LabChip[] =>
    seq.map((task, k) => {
      const at = STOPS.find(([t]) => t === task)![1]
      return { at, text: String(k + 1), tone: 'coral' as const, pos: 'above' as const }
    })

  const geneRow = (label: string, seq: string[], tone: LabCell['tone'][]): { label: string; cells: LabCell[] } => ({
    label,
    cells: seq.map((g, k) => cell(g, tone[k])),
  })

  const fit = (a: string, b: string, c: string) => [
    {
      title: '适应度 = 1 / 总完工时间',
      hint: '右边是这一代的实测值',
      items: [
        { tag: '父1', text: p1.join(' '), right: a, tone: 'teal' as const },
        { tag: '父2', text: p2.join(' '), right: b, tone: 'coral' as const },
        { tag: '子代', text: c, right: '—', tone: 'ink' as const },
      ],
    },
  ]

  return [
    {
      tag: '编码',
      title: '5 个任务铺在地图上，染色体 = 访问顺序',
      note: '角标 ①~⑤ 是访问次序；顺序一变，路线和总完工时间就变。基因不是坐标，是排列 —— 这是后面所有算子的前提。',
      map: { labels, chips: badges(p1), open: STOPS.map(([, at]) => at), start: 'L1', goal: 'R2' },
      panels: fit('0.62', '0.55', '—'),
      cols: ['位1', '位2', '位3', '位4', '位5'],
      rows: [geneRow('父1', p1, ['plain', 'plain', 'plain', 'plain', 'plain']), geneRow('父2', p2, ['plain', 'plain', 'plain', 'plain', 'plain'])],
      moves: ['种群 2 个个体'],
    },
    {
      tag: '选父代',
      title: '按适应度抽样：高的多生、低的也有机会',
      note: '只取最好的两个会早熟；留一点随机性，种群才不会塌成一个样。这一步只选，不改基因。',
      map: { labels, chips: badges(p1), closed: STOPS.map(([, at]) => at), start: 'L1', goal: 'R2' },
      panels: [
        {
          title: '选择',
          hint: '轮盘赌 / 锦标赛都行，目的都是「偏高但不绝对」',
          items: [
            { tag: '父1', text: p1.join(' '), right: '0.62 ← 选中', tone: 'teal' },
            { tag: '父2', text: p2.join(' '), right: '0.55 ← 选中', tone: 'coral' },
          ],
        },
      ],
      cols: ['位1', '位2', '位3', '位4', '位5'],
      rows: [geneRow('父1', p1, ['ok', 'ok', 'ok', 'ok', 'ok']), geneRow('父2', p2, ['hot', 'hot', 'hot', 'hot', 'hot'])],
      moves: ['选中 父1 × 父2'],
    },
    {
      tag: 'OX 交叉',
      title: '保留父1 的 [2,3]，其余按父2 从切点之后的顺序补齐',
      note: '排列编码不能单点切：直接拼前半后半会重复基因，出来的是非法解。OX 保证「不重不漏」。',
      map: { labels, chips: badges(child), start: 'L1', goal: 'R2' },
      panels: fit('0.62', '0.55', '5 2 3 1 4'),
      cols: ['位1', '位2', '位3', '位4', '位5'],
      rows: [
        geneRow('父1', p1, ['dim', 'ok', 'ok', 'dim', 'dim']),
        geneRow('父2', p2, ['plain', 'plain', 'plain', 'plain', 'plain']),
        geneRow('子代', child, ['hot', 'plain', 'plain', 'plain', 'hot']),
      ],
      moves: ['保留段 [2,3]', '子代 5 2 3 1 4'],
    },
    {
      tag: '变异',
      title: '交换两位得到 5 2 3 4 1，第 2 代最好 0.66',
      note: '变异用来跳出「个体都长得差不多」。工程上必须配修复算子：交叉/变异出的顺序可能违反优先级，直接跑会死锁。',
      map: { labels, chips: badges(['5', '2', '3', '4', '1']), closed: STOPS.map(([, at]) => at), start: 'L1', goal: 'R2' },
      panels: [
        {
          title: '这一代',
          hint: '最好个体替换掉最差个体',
          items: [
            { tag: '父1', text: p1.join(' '), right: '0.62', tone: 'muted' },
            { tag: '父2', text: p2.join(' '), right: '0.55', tone: 'muted' },
            { tag: '子代', text: '5 2 3 4 1', right: '0.66', tone: 'teal' },
          ],
        },
        {
          title: '数据结构 · 种群 + 适应度',
          hint: '遗传算法没有队列，只有一代代的数组',
          items: [
            { tag: '种群', text: 'string[][]', sub: '每个个体 = 一条访问顺序（染色体）', tone: 'ink' },
            { tag: '适应度', text: 'number[]', sub: '和种群同下标，1 / 总完工时间', tone: 'teal' },
            { tag: '代', text: '父代 → 子代 → 替换最差', sub: '没有 prev：答案就是当代最好的那个串', tone: 'muted' },
          ],
        },
      ],
      cols: ['位1', '位2', '位3', '位4', '位5'],
      rows: [
        geneRow('父1', p1, ['dim', 'dim', 'dim', 'dim', 'dim']),
        geneRow('父2', p2, ['dim', 'dim', 'dim', 'dim', 'dim']),
        geneRow('子代', ['5', '2', '3', '4', '1'], ['plain', 'plain', 'plain', 'hot', 'plain']),
      ],
      moves: ['位4 1 → 4', '第 2 代 · 最好 0.66'],
      result: { label: '第 2 代', text: '5 2 3 4 1', right: '适应度 0.66' },
    },
  ]
}

export const hungarianLab: Lab = {
  id: 'hungarian',
  label: '代价矩阵 · 单步数据',
  intro: '看矩阵怎么被一步步抹出零元素，再看零元素怎么盖出匹配、和顶标对得上。',
  steps: hungarian(),
}

export const auctionLab: Lab = {
  id: 'auction',
  label: '价格与净收益 · 单步数据',
  intro: '价格只涨不跌：每轮算净收益，看谁出价、谁改投，直到没人再出价。',
  steps: auction(),
}

export const gaLab: Lab = {
  id: 'ga',
  label: '种群与基因 · 单步数据',
  intro: '三个个体并排看：哪一段被保留、哪一位被交换、适应度怎么变。',
  steps: ga().map((st) => ({ ...st, legend: ['badge'] })),
}
