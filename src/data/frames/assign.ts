import { panel, tok, type Edge, type Reel, type Tok, type Tone } from './kit'
import { allNodes, chip, mapEdges, mapHead, node, nodeTok, R } from './map'

const P = { x: 500, y: 14, w: 388, h: 348 }
const H = 376

/* 车停在左列上下两角，任务在右列上下两角：四条候选线在中间空处交叉 */
const CAR = ['L1', 'L3']
const JOB = ['R1', 'R3']
const SHOW = ['L1', 'L3', 'R1', 'R3']

const nodes4 = (state: (id: string) => Partial<Tok> = () => ({})) => SHOW.map((id) => nodeTok(id, state(id)))

/** 车/任务标贴在点的外侧：内边缘始终离圆周 9px，抬到圆点右上「肩位」，不压圆也不压连线 */
const side = (id: string, at: string, text: string, tone: Tone, dir: 1 | -1, w = 40): Tok => {
  const n = node(at)
  const inner = dir > 0 ? n.x + R + 9 : n.x - R - 9
  const x = dir > 0 ? inner : inner - w
  return chip(id, n, text, tone, { dx: x - (n.x - w / 2), dy: 26, w })
}

const colLb = (id: string, x: number, text: string): Tok =>
  tok({ id, x: x - 34, y: 358, w: 68, h: 14, kind: 'text', text, tone: 'muted', fs: 9.5 })

/** 四条候选边的标签沿线的位置（0=起点，1=终点），错开避免交叉处撞车 */
const T: Record<string, number> = { c11: 0.5, c12: 0.36, c21: 0.64, c22: 0.5 }

function candEdges(): Edge[] {
  const pairs: [string, string, string][] = [
    ['c11', CAR[0], JOB[0]],
    ['c12', CAR[0], JOB[1]],
    ['c21', CAR[1], JOB[0]],
    ['c22', CAR[1], JOB[1]],
  ]
  return pairs.map(([id, a, b]) => {
    const A = node(a)
    const B = node(b)
    const t = T[id] - 0.5
    return {
      id,
      a: { x: A.x, y: A.y },
      b: { x: B.x, y: B.y },
      arrow: true,
      pad: 26,
      tone: 'ink' as const,
      dashed: true,
      label: '',
      labelDx: (B.x - A.x) * t,
      labelDy: (B.y - A.y) * t - 10,
    }
  })
}

const dimMap = () => mapEdges().map((e) => ({ ...e, dim: true }))

/* ────────────────────────── 匈牙利 ────────────────────────── */
function hungarianReel(): Reel {
  const cellT = (id: string, x: number, y: number, text: string, tone: 'white' | 'teal' | 'coral' | 'muted'): Tok =>
    tok({ id, x, y, w: 64, h: 44, text, tone, fs: 14, bold: true })

  const head = [
    tok({ id: 'h-t1', x: 564, y: 64, w: 64, h: 14, kind: 'text', text: 't1', tone: 'muted', fs: 10 }),
    tok({ id: 'h-t2', x: 638, y: 64, w: 64, h: 14, kind: 'text', text: 't2', tone: 'muted', fs: 10 }),
    tok({ id: 'h-c1', x: 512, y: 100, w: 44, h: 14, kind: 'text', text: '车1', tone: 'muted', fs: 10 }),
    tok({ id: 'h-c2', x: 512, y: 156, w: 44, h: 14, kind: 'text', text: '车2', tone: 'muted', fs: 10 }),
  ]

  const base = [
    ...mapHead('圆点是车与任务，虚线是「这台车去干这个活」'),
    colLb('lbA', 92, '库区 A · 车'),
    colLb('lbB', 444, '库区 B · 任务'),
    ...nodes4((id) => ({ tone: id === 'L1' || id === 'L3' ? 'white' : id === 'R1' || id === 'R3' ? 'white' : 'muted' })),
    side('j1', 'R1', 't1', 'coral', -1),
    side('j2', 'R3', 't2', 'coral', -1),
    ...panel(P.x, P.y, P.w, P.h, '代价矩阵 C', '行 = 车，列 = 任务'),
    ...head,
    cellT('c11', 564, 82, '1', 'white'),
    cellT('c12', 638, 82, '2', 'white'),
    cellT('c21', 564, 136, '2', 'white'),
    cellT('c22', 638, 136, '100', 'coral'),
    tok({ id: 'uLb', x: 512, y: 196, w: 356, h: 14, kind: 'text', text: '顶标 u（行）· v（列）', tone: 'muted', fs: 10, align: 'left' }),
    tok({ id: 'u1', x: 512, y: 214, w: 356, h: 18, kind: 'text', text: 'u = [ 1, 2 ]', tone: 'teal', fs: 11, align: 'left' }),
    tok({ id: 'v1', x: 512, y: 236, w: 356, h: 18, kind: 'text', text: 'v = [ 0, 1 ]', tone: 'teal', fs: 11, align: 'left' }),
    tok({ id: 'note', x: 512, y: 268, w: 356, h: 44, text: '零元素铺满 = 最优', tone: 'white', dash: true, align: 'left', fs: 10.5 }),
  ]

  const chips = (): Tok[] => [side('car1', 'L1', '车1', 'teal', 1), side('car2', 'L3', '车2', 'teal', 1)]

  return {
    h: H,
    base,
    edges: [...dimMap(), ...candEdges()],
    frames: [
      {
        cap: '原始代价：车1 干 t1 是 1、干 t2 是 2；车2 干 t1 是 2、干 t2 是 100。',
        sub: '100 不是笔误：那台车要绕半个库才能到 t2 —— 代价必须用真实绕障距离，不能用直线',
        tr: 1,
        dyn: [
          ...nodes4((id) => ({ tone: id === 'L1' || id === 'L3' ? 'teal' : id === 'R1' || id === 'R3' ? 'coral' : 'muted' })),
          ...chips(),
          side('j1', 'R1', 't1', 'coral', -1),
          side('j2', 'R3', 't2', 'coral', -1),
          tok({ id: 'note', x: 512, y: 268, w: 356, h: 44, text: '贪心：车1 抢 t1(1)，车2 只剩 t2(100) ⇒ 101', tone: 'coral', align: 'left', fs: 10.5 }),
        ],
        edges: [
          { id: 'c11', label: '1', tone: 'teal', dim: false },
          { id: 'c12', label: '2', dim: false },
          { id: 'c21', label: '2', dim: false },
          { id: 'c22', label: '100', tone: 'coral', dim: false },
        ],
      },
      {
        cap: '第一步：每行减去本行最小值（车1 −1、车2 −2）。',
        sub: '整行平移不改变「谁该配谁」，只是把每行的地板价抹到 0',
        tr: 2,
        dyn: [
          ...nodes4((id) => ({ tone: id === 'L1' || id === 'L3' ? 'teal' : id === 'R1' || id === 'R3' ? 'coral' : 'muted' })),
          ...chips(),
          side('j1', 'R1', 't1', 'coral', -1),
          side('j2', 'R3', 't2', 'coral', -1),
          cellT('c11', 564, 82, '0', 'teal'),
          cellT('c12', 638, 82, '1', 'white'),
          cellT('c21', 564, 136, '0', 'teal'),
          cellT('c22', 638, 136, '98', 'white'),
          tok({ id: 'note', x: 512, y: 268, w: 356, h: 44, text: '已减总量 3；零元素开始出现', tone: 'teal', align: 'left', fs: 10.5 }),
        ],
        edges: [
          { id: 'c11', label: '0', tone: 'teal' },
          { id: 'c12', label: '1' },
          { id: 'c21', label: '0' },
          { id: 'c22', label: '98' },
        ],
      },
      {
        cap: '第二步：每列再减本列最小值（第 2 列 −1）。',
        sub: '顶标和 = 1+2+0+1 = 4，这是最优代价的下界 —— 只要它能被达到，就是答案',
        tr: 3,
        dyn: [
          ...nodes4((id) => ({ tone: id === 'L1' || id === 'L3' ? 'teal' : id === 'R1' || id === 'R3' ? 'coral' : 'muted' })),
          ...chips(),
          side('j1', 'R1', 't1', 'coral', -1),
          side('j2', 'R3', 't2', 'coral', -1),
          cellT('c11', 564, 82, '0', 'teal'),
          cellT('c12', 638, 82, '0', 'teal'),
          cellT('c21', 564, 136, '0', 'teal'),
          cellT('c22', 638, 136, '97', 'white'),
          tok({ id: 'note', x: 512, y: 268, w: 356, h: 44, text: '顶标和 4 —— 零元素够铺出完美匹配吗？够，就是最优', tone: 'teal', align: 'left', fs: 10.5 }),
        ],
        edges: [
          { id: 'c11', label: '0', tone: 'teal' },
          { id: 'c12', label: '0', tone: 'teal' },
          { id: 'c21', label: '0', tone: 'teal' },
          { id: 'c22', label: '97' },
        ],
      },
      {
        cap: '零元素刚好盖出完美匹配：车1→t2、车2→t1，总代价 4。',
        sub: '贪心 101，最优 4，差 25 倍 —— 这就是这题不能贪的全部理由',
        tr: 4,
        dyn: [
          ...nodes4((id) => ({ tone: id === 'L1' || id === 'L3' ? 'dark' : id === 'R1' || id === 'R3' ? 'dark' : 'muted' })),
          ...chips(),
          side('j1', 'R1', 't1', 'coral', -1),
          side('j2', 'R3', 't2', 'coral', -1),
          cellT('c11', 564, 82, '0', 'muted'),
          cellT('c12', 638, 82, '0', 'coral'),
          cellT('c21', 564, 136, '0', 'coral'),
          cellT('c22', 638, 136, '97', 'muted'),
          tok({ id: 'note', x: 512, y: 268, w: 356, h: 44, text: '总代价 = 2 + 2 = 4 = 顶标和', tone: 'teal', solid: true, dash: false, align: 'left', fs: 11 }),
        ],
        edges: [
          { id: 'c11', label: '0', dim: true },
          { id: 'c12', label: '0', tone: 'coral' },
          { id: 'c21', label: '0', tone: 'coral' },
          { id: 'c22', label: '97', dim: true },
        ],
      },
    ],
  }
}

/* ────────────────────────── 拍卖 ────────────────────────── */
function auctionReel(): Reel {
  const line = (id: string, y: number, text: string, tone: 'teal' | 'coral' | 'muted' | 'white', h = 22): Tok =>
    tok({ id, x: 512, y, w: 356, h, text, tone, align: 'left', fs: 10.5 })

  const lg = (id: string, y: number, text: string, tone: 'teal' | 'coral' | 'muted'): Tok =>
    tok({ id, x: 520, y, w: 340, h: 16, kind: 'text', text, tone, align: 'left', fs: 10 })

  const base = [
    ...mapHead('同一张图：任务有价格，车按「净收益」出价'),
    colLb('lbA', 92, '库区 A · 车'),
    colLb('lbB', 444, '库区 B · 任务'),
    ...nodes4((id) => ({ tone: id === 'R1' || id === 'R3' ? 'white' : id === 'L1' || id === 'L3' ? 'white' : 'muted' })),
    side('j1', 'R1', 't1', 'coral', -1),
    side('j2', 'R3', 't2', 'coral', -1),
    ...panel(P.x, P.y, P.w, P.h, '拍卖 · 价格只涨不跌', '出价 =（最优净收益 − 次优净收益）+ ε'),
    line('p', 52, 't1 价格 0   ·   t2 价格 0', 'muted'),
    line('a', 92, '车1：t1 净 5 · t2 净 1', 'teal'),
    line('b', 116, '车2：t1 净 5 · t2 净 4', 'coral'),
  ]

  const chips = (): Tok[] => [side('car1', 'L1', '车1', 'teal', 1), side('car2', 'L3', '车2', 'coral', 1)]

  return {
    h: H,
    base,
    edges: [...dimMap(), ...candEdges()],
    frames: [
      {
        cap: '价格都是 0，两台车都最想要 t1（收益 5）。',
        sub: '收益矩阵：车1 t1=5、t2=1；车2 t1=5、t2=4',
        tr: 1,
        dyn: [
          ...nodes4((id) => ({ tone: id === 'L1' || id === 'L3' ? 'teal' : id === 'R1' || id === 'R3' ? 'coral' : 'muted' })),
          ...chips(),
          side('j1', 'R1', 't1', 'coral', -1),
          side('j2', 'R3', 't2', 'coral', -1),
          line('p', 52, 't1 价格 0   ·   t2 价格 0', 'muted'),
          line('a', 92, '车1：t1 净 5 · t2 净 1', 'teal'),
          line('b', 116, '车2：t1 净 5 · t2 净 4', 'coral'),
          line('n', 176, '两台车的「最优 − 次优」都是 4，出价会撞在一起', 'coral', 40),
          lg('l1', 236, '① 车1 出价 4+ε', 'muted'),
          lg('l2', 258, '② 车2 改投 t2', 'muted'),
          lg('l3', 280, '③ 无车再出价 → 收敛', 'muted'),
        ],
        edges: [
          { id: 'c11', label: '5', tone: 'teal' },
          { id: 'c12', label: '1' },
          { id: 'c21', label: '5', tone: 'coral' },
          { id: 'c22', label: '4' },
        ],
      },
      {
        cap: '车1 先出价：(5 − 1) + ε = 4+ε，拿下 t1。',
        sub: '减「次优」是为了让它只肯出到「再高就不如去干第二好的活」为止',
        tr: 2,
        dyn: [
          ...nodes4((id) => ({ tone: id === 'L1' ? 'dark' : id === 'L3' ? 'teal' : id === 'R1' || id === 'R3' ? 'coral' : 'muted' })),
          ...chips(),
          side('j1', 'R1', 't1 @4+ε', 'coral', -1, 54),
          side('j2', 'R3', 't2', 'coral', -1),
          line('p', 52, 't1 价格 4+ε   ·   t2 价格 0', 'teal'),
          line('a', 92, '车1：拿着 t1，净 1−ε', 'muted'),
          line('b', 116, '车2：t1 要 4+ε，t2 免费', 'coral'),
          line('n', 176, '价格从 0 涨到 4+ε —— 只涨不跌是终止性的来源', 'teal', 40),
          lg('l1', 236, '① 车1 出价 4+ε ✓', 'teal'),
          lg('l2', 258, '② 车2 改投 t2', 'muted'),
          lg('l3', 280, '③ 无车再出价 → 收敛', 'muted'),
        ],
        edges: [
          { id: 'c11', label: '5−(4+ε)', tone: 'teal' },
          { id: 'c12', label: '1', dim: true },
          { id: 'c21', label: '5', dim: true },
          { id: 'c22', label: '4' },
        ],
      },
      {
        cap: '车2 回头看：抢 t1 净 1−ε，去 t2 净 4 ⇒ 改投 t2，不再抬价。',
        sub: '允许降价，两台车就会来回抬价，永远不收敛 —— 所以价格单调是硬约束',
        tr: 3,
        dyn: [
          ...nodes4((id) => ({ tone: id === 'L1' || id === 'L3' ? 'dark' : id === 'R1' || id === 'R3' ? 'coral' : 'muted' })),
          ...chips(),
          side('j1', 'R1', 't1 @4+ε', 'coral', -1, 54),
          side('j2', 'R3', 't2 @0', 'coral', -1, 48),
          line('p', 52, 't1 价格 4+ε   ·   t2 价格 0', 'teal'),
          line('a', 92, '车1：拿着 t1，净 1−ε', 'muted'),
          line('b', 116, '车2：t1 净 1−ε ✗ → 改投 t2，净 4 ✓', 'teal'),
          line('n', 176, '改投之后价格不用再变，拍卖在这里就停了', 'teal', 40),
          lg('l1', 236, '① 车1 出价 4+ε ✓', 'muted'),
          lg('l2', 258, '② 车2 改投 t2 ✓', 'teal'),
          lg('l3', 280, '③ 无车再出价 → 收敛', 'muted'),
        ],
        edges: [
          { id: 'c11', label: '4+ε', dim: true },
          { id: 'c12', label: '1', dim: true },
          { id: 'c21', label: '1−ε', tone: 'coral' },
          { id: 'c22', label: '4', tone: 'teal' },
        ],
      },
      {
        cap: '收敛：车1→t1、车2→t2，总收益 9，正好是最优（另一种分法只有 6）。',
        sub: 'ε-互补松弛：任何车对任何任务的净收益差 ≤ ε，所以离最优不超过 n·ε',
        tr: 4,
        dyn: [
          ...nodes4((id) => ({ tone: id === 'L1' || id === 'L3' ? 'dark' : id === 'R1' || id === 'R3' ? 'dark' : 'muted' })),
          ...chips(),
          side('j1', 'R1', 't1', 'coral', -1),
          side('j2', 'R3', 't2', 'coral', -1),
          line('p', 52, 't1 价格 4+ε   ·   t2 价格 0', 'teal'),
          line('a', 92, '车1 → t1', 'teal'),
          line('b', 116, '车2 → t2', 'coral'),
          line('n', 176, '总收益 5 + 4 = 9 ≤ 最优 + 2ε', 'teal', 34),
          lg('l1', 236, '① 车1 出价 4+ε ✓', 'muted'),
          line('l2', 258, '② 车2 改投 t2 ✓', 'muted'),
          lg('l3', 280, '③ 无车再出价 → 收敛 ✓', 'teal'),
        ],
        edges: [
          { id: 'c11', label: '5', dim: true },
          { id: 'c12', label: '1', dim: true },
          { id: 'c21', label: '5', dim: true },
          { id: 'c22', label: '4', tone: 'teal' },
        ],
      },
    ],
  }
}

/* ────────────────────────── GA ────────────────────────── */
const STOPS: [string, string][] = [
  ['1', 'L1'],
  ['2', 'M1'],
  ['3', 'R1'],
  ['4', 'R2'],
  ['5', 'M3'],
]

function gaReel(): Reel {
  const gene = (id: string, x: number, y: number, text: string, tone: 'white' | 'teal' | 'coral' | 'muted'): Tok =>
    tok({ id, x, y, w: 32, h: 28, text, tone, align: 'center', fs: 11 })

  const base = [
    ...mapHead('染色体 = 5 个任务的访问顺序；适应度 = 1 / 总完工时间'),
    ...allNodes((id) => {
      const hit = STOPS.find(([, at]) => at === id)
      return { tone: hit ? 'white' : 'muted', sub: hit ? `任务${hit[0]}` : undefined }
    }),
    ...panel(P.x, P.y, P.w, P.h, '种群 · 两条父代与一个子代', 'OX 交叉：保留一段，其余按另一父代的顺序补齐'),
    tok({ id: 'lb-p1', x: P.x + 16, y: 50, w: 120, h: 14, kind: 'text', text: '父 1', tone: 'teal', fs: 10, align: 'left' }),
    tok({ id: 'lb-p2', x: P.x + 16, y: 100, w: 120, h: 14, kind: 'text', text: '父 2', tone: 'coral', fs: 10, align: 'left' }),
    tok({ id: 'lb-c', x: P.x + 16, y: 166, w: 120, h: 14, kind: 'text', text: '子代', tone: 'muted', fs: 10, align: 'left' }),
  ]

  const p1 = ['1', '2', '3', '4', '5']
  const p2 = ['2', '4', '5', '1', '3']
  const child = ['5', '2', '3', '1', '4']

  const row = (
    prefix: string,
    seq: string[],
    y: number,
    tone: 'teal' | 'coral' | 'white' | 'muted',
    keep?: string[],
  ): Tok[] => seq.map((g, i) => gene(`${prefix}-${i}`, P.x + 70 + i * 36, y, g, keep?.includes(g) ? 'coral' : tone))

  const badges = (seq: string[]): Tok[] =>
    seq.map((task, i) => {
      const at = STOPS.find(([t]) => t === task)![1]
      const n = node(at)
      return tok({
        id: `g-${task}`,
        x: n.x + 12,
        y: n.y - 48,
        w: 22,
        h: 18,
        kind: 'chip',
        text: String(i + 1),
        tone: 'coral',
        solid: true,
        fs: 9,
      })
    })

  return {
    h: H,
    base,
    edges: dimMap(),
    frames: [
      {
        cap: '5 个任务铺在地图上，染色体就是「按这个顺序访问」。',
        sub: '角标 ①~⑤ 是访问次序；顺序一变，路线和总完工时间就变',
        tr: 1,
        dyn: [
          ...allNodes((id) => {
            const hit = STOPS.find(([, at]) => at === id)
            return { tone: hit ? 'white' : 'muted', sub: hit ? `任务${hit[0]}` : undefined }
          }),
          ...badges(p1),
          ...row('p1', p1, 68, 'teal'),
          ...row('p2', p2, 118, 'coral'),
          tok({ id: 'fit-p1', x: P.x + 256, y: 68, w: 100, h: 28, text: '0.62', tone: 'teal', align: 'left', fs: 11 }),
          tok({ id: 'fit-p2', x: P.x + 256, y: 118, w: 100, h: 28, text: '0.55', tone: 'coral', align: 'left', fs: 11 }),
          tok({ id: 'note', x: P.x + 16, y: 222, w: 356, h: 44, text: '适应度 = 1 / 总完工时间；右边的数就是它', tone: 'white', dash: true, align: 'left', fs: 10.5 }),
        ],
      },
      {
        cap: '选父代：按适应度抽样，高的多生、低的也有机会。',
        sub: '只取最好的两个会早熟；留一点随机性，种群才不会塌成一个样',
        tr: 2,
        dyn: [
          ...allNodes((id) => {
            const hit = STOPS.find(([, at]) => at === id)
            return { tone: hit ? 'teal' : 'muted', sub: hit ? `任务${hit[0]}` : undefined }
          }),
          ...badges(p1),
          ...row('p1', p1, 68, 'teal'),
          ...row('p2', p2, 118, 'coral'),
          tok({ id: 'fit-p1', x: P.x + 256, y: 68, w: 100, h: 28, text: '0.62 ← 选中', tone: 'teal', align: 'left', fs: 11 }),
          tok({ id: 'fit-p2', x: P.x + 256, y: 118, w: 100, h: 28, text: '0.55 ← 选中', tone: 'coral', align: 'left', fs: 11 }),
          tok({ id: 'note', x: P.x + 16, y: 222, w: 356, h: 44, text: 'P1 × P2 · 交叉出 1 个子代', tone: 'teal', align: 'left', fs: 10.5 }),
        ],
      },
      {
        cap: 'OX 交叉：保留父1 的 [2,3]，其余按父2 从切点之后的顺序补齐 ⇒ 5 2 3 1 4。',
        sub: '排列编码不能单点切：直接拼前半后半会重复基因，出来的是非法解',
        tr: 3,
        dyn: [
          ...allNodes((id) => {
            const hit = STOPS.find(([, at]) => at === id)
            return { tone: hit ? 'white' : 'muted', sub: hit ? `任务${hit[0]}` : undefined }
          }),
          ...badges(child),
          ...row('p1', p1, 68, 'teal', ['2', '3']),
          ...row('p2', p2, 118, 'coral'),
          ...row('c', child, 184, 'teal'),
          tok({ id: 'keepLb', x: P.x + 200, y: 146, w: 140, h: 14, kind: 'text', text: '↑ 保留段 [2,3]', tone: 'coral', fs: 10, align: 'left' }),
          tok({ id: 'note', x: P.x + 16, y: 226, w: 356, h: 40, text: '子代 5 2 3 1 4 · 不重不漏', tone: 'teal', align: 'left', fs: 10.5 }),
        ],
      },
      {
        cap: '变异：交换两位得到 5 2 3 4 1，用来跳出「个体都长得差不多」。',
        sub: '工程上必须配修复算子：交叉/变异出的顺序可能违反优先级，直接跑会死锁',
        tr: 4,
        dyn: [
          ...allNodes((id) => {
            const hit = STOPS.find(([, at]) => at === id)
            return { tone: hit ? 'dark' : 'muted', sub: hit ? `任务${hit[0]}` : undefined }
          }),
          ...badges(['5', '2', '3', '4', '1']),
          ...row('p1', p1, 68, 'muted'),
          ...row('p2', p2, 118, 'muted'),
          ...row('c', ['5', '2', '3', '4', '1'], 184, 'teal', ['4']),
          tok({ id: 'note', x: P.x + 16, y: 226, w: 356, h: 30, text: '变异后：5 2 3 4 1', tone: 'teal', align: 'left', fs: 10.5 }),
          tok({ id: 'gen', x: P.x + 16, y: 268, w: 356, h: 30, text: '第 2 代 · 最好 0.66', tone: 'white', dash: true, align: 'left', fs: 10.5 }),
        ],
      },
    ],
  }
}

export const assignReels: Record<string, () => Reel> = {
  hungarian: hungarianReel,
  auction: auctionReel,
  ga: gaReel,
}
