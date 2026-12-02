/**
 * 搜索类四页的单步数据：Dijkstra / A* / 时空 A* / SIPP。
 *
 * Dijkstra 与 A* 直接跑 graph.ts 里那个真二叉堆，堆数组的顺序是算出来的；
 * 时空 A* 与 SIPP 的重点不在堆，而在「时间怎么进状态」，所以表是时间轴与区间表。
 */
import { ARCS, eid, node } from './map'
import { heapPop, heapPush, type HI } from './graph'
import type { Lab, LabCell, LabItem, LabLane, LabPanel, LabStep } from './labTypes'

const START = 'L2'
const GOAL = 'R2'
export const IDS = ['L1', 'L2', 'L3', 'M1', 'M2', 'M3', 'R1', 'R2', 'R3']

const fmt = (n: number) => (n === Infinity ? '∞' : String(n))
/** f 统一保留一位小数：10.0 / 12.2 位数一致，被改小时一眼看得出 */
const f1 = (n: number) => (n === Infinity ? '∞' : n.toFixed(1))
const cell = (text: string, tone: LabCell['tone'] = 'plain'): LabCell => ({ text, tone })

/** CLOSED 按定稿顺序排队：顺序本身就是信息 —— 越早弹越早锁死，之后再也不会改 */
const closedItems = (closed: Set<string>, text: (id: string) => string): LabItem[] =>
  [...closed].map((id, k) => ({ tag: `#${k}`, text: text(id), tone: 'muted' }))

const heapItems = (heap: HI[], text: (h: HI) => string): LabItem[] =>
  heap.map((h, k) => ({
    tag: `#${k}`,
    text: text(h),
    right: k === 0 ? '堆顶' : undefined,
    tone: k === 0 ? 'teal' : 'ink',
  }))

const distCells = (
  dist: Record<string, number>,
  moved: { node: string; from: number; to: number }[],
): LabCell[] =>
  IDS.map((id) => {
    const m = moved.find((x) => x.node === id)
    if (m) return cell(fmt(m.to), 'hot')
    return dist[id] === Infinity ? cell('∞', 'dim') : cell(fmt(dist[id]))
  })

const prevCells = (
  prev: Record<string, string | null>,
  path: string[] = [],
  moved: string[] = [],
): LabCell[] =>
  IDS.map((id) => {
    const p = prev[id]
    if (!p) return cell('–', 'dim')
    if (moved.includes(id)) return cell(p, 'hot')
    return path.includes(id) ? cell(p, 'ok') : cell(p)
  })

/**
 * 把一张记录表写成对象字面量：只列写过的键。
 * 回溯时真正被读的就是这个对象 —— prev[点] = 上一个点，所以得让它露出来，
 * 不能只在面板上写一行「prev[]」了事。
 */
const recText = (rec: Record<string, string | number | null>): string => {
  const parts = IDS.filter((id) => {
    const v = rec[id]
    return v !== null && v !== undefined && v !== Infinity
  }).map((id) => {
    const v = rec[id]
    return `${id}:${typeof v === 'number' ? v : `"${v}"`}`
  })
  return parts.length ? `{ ${parts.join(', ')} }` : '{ }'
}

/** 入边：每个点记的是「从哪条线来」，不是「从哪个点来」 */
const inArcCells = (
  inArc: Record<string, string | null>,
  path: string[] = [],
  moved: string[] = [],
): LabCell[] =>
  IDS.map((id) => {
    const a = inArc[id]
    if (!a) return cell('–', 'dim')
    if (moved.includes(id)) return cell(a, 'hot')
    return path.includes(id) ? cell(a, 'ok') : cell(a)
  })

/**
 * 「两个容器 + 三张表」面板：把 OPEN / CLOSED 的形状和 g、prev、入边 的真实内容摆出来。
 * 学算法最容易糊的就是这里 —— 到底谁存了父指针、回溯该翻哪张表。
 */
const structPanel = (
  open: HI[],
  closed: Set<string>,
  rec: {
    g?: Record<string, number>
    prev: Record<string, string | null>
    inArc: Record<string, string | null>
  },
  sub = '回溯只读这一张：键 → 上一个点；g 和入边都不参与倒推',
): LabPanel => ({
  title: '数据结构 · 两个容器 + 三张表',
  hint: 'OPEN 决定先弹谁，CLOSED 决定谁不许改；路径本身存在下面三张表里',
  items: [
    { tag: 'OPEN', text: `[{ node, d }] × ${open.length}`, sub: '数组（堆序），同一点可重复出现', tone: 'teal' },
    { tag: 'CLOSED', text: `Set<node> × ${closed.size}`, sub: '只有点名：没有值，也没有父指针', tone: 'muted' },
    ...(rec.g
      ? [{ tag: 'g', text: recText(rec.g), sub: '到起点的代价，回溯不读它', tone: 'ink' as const }]
      : []),
    { tag: 'prev', text: recText(rec.prev), sub, tone: 'teal' },
    { tag: '入边', text: recText(rec.inArc), sub: '键 → 边 id；两条并行通道只在这里分得开', tone: 'ink' },
  ],
})

/* ────────────────────────── Dijkstra ────────────────────────── */
function dijkstra(): LabStep[] {
  const dist: Record<string, number> = {}
  const prev: Record<string, string | null> = {}
  const inArc: Record<string, string | null> = {}
  for (const id of IDS) {
    dist[id] = Infinity
    prev[id] = null
    inArc[id] = null
  }
  dist[START] = 0

  const heap: HI[] = []
  const closed = new Set<string>()
  const steps: LabStep[] = []

  const push = (n: string, d: number) => heapPush(heap, { node: n, d })

  push(START, 0)
  steps.push({
    tag: '初始化',
    title: '初始化：只把起点放进 OPEN',
    note: 'dist[L2] = 0，其余 8 个还是 ∞。没进过堆的点连候选都不是，所以地图上它们是灰的。',
    map: {
      labels: Object.fromEntries(IDS.map((id) => [id, fmt(dist[id])])),
      coords: true,
      edgeIds: true,
      open: [START],
      start: START,
      goal: GOAL,
    },
    panels: [
      {
        title: 'open · 二叉堆数组',
        hint: '数组不是有序的，只有 #0 保证最小；同一点可以有多条',
        items: heapItems(heap, (h) => `${h.node}   d=${h.d}`),
      },
      {
        title: 'closed · 已定稿',
        hint: '出队那一刻锁死，之后不再碰它',
        items: closedItems(closed, (id) => `${id}   d=${dist[id]}`),
        empty: '空 · 一个都还没弹过',
      },
    ],
    cols: IDS,
    rows: [
      { label: 'dist', cells: distCells(dist, [{ node: START, from: Infinity, to: 0 }]) },
      { label: 'prev', cells: prevCells(prev, []) },
      { label: '入边', cells: inArcCells(inArc) },
    ],
    moves: ['L2 ∞ → 0'],
  })

  while (heap.length) {
    const top = heapPop(heap)

    if (top.d > dist[top.node]) {
      steps.push({
        tag: '废条目',
        tagTone: 'coral',
        title: `弹出 ${top.node}（d=${top.d}）→ 是旧副本，丢掉`,
        note: `dist[${top.node}] 已经是 ${dist[top.node]}，这条 ${top.d} 是当初留下的快照。不做任何松弛，直接扔 —— 「懒删除」的全部代价就是堆里多几条垃圾、弹出时多一次比较。`,
        map: {
          labels: Object.fromEntries(IDS.map((id) => [id, fmt(dist[id])])),
          coords: true,
          edgeIds: true,
          closed: [...closed],
          open: heap.map((h) => h.node),
          dead: top.node,
          start: START,
          goal: GOAL,
        },
        panels: [
          {
            title: 'open · 二叉堆数组',
            hint: '旧副本不主动删，等它浮到堆顶再验一次 d',
            items: [
              ...heapItems(heap, (h) => `${h.node}   d=${h.d}`),
              { tag: '废', text: `${top.node}   d=${top.d}`, strike: true, dash: true, tone: 'coral', badge: '已丢弃' },
            ],
          },
          {
            title: 'closed · 已定稿',
            hint: '废条目进不了 CLOSED —— 它是旧快照，不是新发现',
            items: closedItems(closed, (id) => `${id}   d=${dist[id]}`),
            empty: '空 · 一个都还没弹过',
          },
        ],
        cols: IDS,
        rows: [
          { label: 'dist', cells: distCells(dist, []) },
          { label: 'prev', cells: prevCells(prev, []) },
          { label: '入边', cells: inArcCells(inArc) },
        ],
        moves: [],
      })
      continue
    }

    closed.add(top.node)

    if (top.node === GOAL) {
      const chain: string[] = []
      for (let at: string | null = GOAL; at; at = prev[at]) chain.push(at)
      chain.reverse()
      const left = heap.map((h) => `${h.node} ${h.d}`).join('、')
      steps.push({
        tag: '目标出队',
        tagTone: 'soft',
        title: `弹出 ${GOAL}（d=${dist[GOAL]}）→ 定稿，搜索停`,
        note: `堆里还剩 ${left}，都 ≥ ${dist[GOAL]}，绕哪条路都翻不了盘。Dijkstra 的结论只在「出队」这一刻成立，不是发现目标就成立。`,
        map: {
          labels: Object.fromEntries(IDS.map((id) => [id, fmt(dist[id])])),
          coords: true,
          edgeIds: true,
          closed: [...closed],
          open: heap.map((h) => h.node),
          cur: GOAL,
          start: START,
          goal: GOAL,
        },
        panels: [
          {
            title: 'open · 二叉堆数组',
            hint: '这些候选已经不可能更便宜了',
            items: heapItems(heap, (h) => `${h.node}   d=${h.d}`),
          },
          {
            title: 'closed · 已定稿',
            hint: '7 个点锁死；剩下的 M1、M3 是 8，再加一条边就 11',
            items: closedItems(closed, (id) => `${id}   d=${dist[id]}`),
          },
        ],
        cols: IDS,
        rows: [
          { label: 'dist', cells: distCells(dist, []) },
          { label: 'prev', cells: prevCells(prev, []) },
          { label: '入边', cells: inArcCells(inArc) },
        ],
        moves: [],
      })
      const arcSeq = chain.slice(1).map((id) => inArc[id]).join(' + ')
      steps.push({
        tag: '回溯',
        tagTone: 'soft',
        title: '回溯：顺着 prev 走，边从「入边」里取',
        note: `从 ${GOAL} 顺着 prev 往回走：${[...chain].reverse().join(' ← ')}，每一步的入边是 ${arcSeq}。反过来读就是「路径 + 走了哪条线」。这一步读的不是 OPEN —— OPEN 里只有「点 + 值」，没有「上一个是谁」；也不读 CLOSED —— 它只说明谁定稿，不含方向和顺序。真正被读的是每个点自己那份记录里的 prev 字段。`,
        map: {
          labels: Object.fromEntries(IDS.map((id) => [id, fmt(dist[id])])),
          coords: true,
          edgeIds: true,
          closed: [...closed],
          path: chain,
          start: START,
          goal: GOAL,
        },
        panels: [
          {
            title: 'prev · 一条父指针链',
            hint: '回溯不需要重走图，顺着箭头一路退到起点',
            items: [...chain].reverse().map((id, k) => ({
              tag: `${k + 1}`,
              text: id === START ? `${id} · 起点` : `${id} ← ${prev[id]}（${inArc[id]}）`,
              tone: 'teal' as const,
            })),
          },
          structPanel(heap, closed, { g: dist, prev, inArc }, `prev[${GOAL}] = "${prev[GOAL]}" ← 回溯第一步就从这里取`),
        ],
        cols: IDS,
        rows: [
          { label: 'dist', cells: distCells(dist, []) },
          { label: 'prev', cells: prevCells(prev, chain) },
          { label: '入边', cells: inArcCells(inArc, chain) },
        ],
        moves: [],
        result: { label: '结果', text: `${chain.join(' → ')}`, right: `总代价 ${dist[GOAL]} · ${arcSeq}` },
      })
      break
    }

    const moved: { node: string; from: number; to: number }[] = []
    const hot: string[] = []
    for (const e of ARCS) {
      if (e.a !== top.node && e.b !== top.node) continue
      const nb = e.a === top.node ? e.b : e.a
      if (closed.has(nb)) continue
      hot.push(e.id)
      const nd = dist[top.node] + e.w
      if (nd < dist[nb]) {
        moved.push({ node: nb, from: dist[nb], to: nd })
        dist[nb] = nd
        prev[nb] = top.node
        inArc[nb] = e.id
        push(nb, nd)
      }
    }

    steps.push({
      tag: '弹出 · 松弛',
      title: `弹出 ${top.node}（d=${top.d}）→ 定稿`,
      note: moved.length
        ? `${moved.map((m) => `${m.node} ${fmt(m.from)} → ${m.to}`).join('，')}；改 dist、改 prev、push 一条新快照，旧的不删。`
        : '邻点要么已定稿，要么算出来不比现有小 —— 纯弹出，数据一格不动。',
      map: {
        labels: Object.fromEntries(IDS.map((id) => [id, fmt(dist[id])])),
          coords: true,
          edgeIds: true,
        closed: [...closed],
        open: heap.map((h) => h.node),
        cur: top.node,
        hot,
        start: START,
        goal: GOAL,
      },
      panels: [
        {
          title: 'open · 二叉堆数组',
          hint: '每松弛成功一次就 push 一条，不原地更新',
          items: heapItems(heap, (h) => `${h.node}   d=${h.d}`),
        },
        {
          title: 'closed · 已定稿',
          hint: '刚弹的排最后；它们在松弛里被直接跳过',
          items: closedItems(closed, (id) => `${id}   d=${dist[id]}`),
        },
      ],
      cols: IDS,
      rows: [
        { label: 'dist', cells: distCells(dist, moved) },
        { label: 'prev', cells: prevCells(prev, []) },
        { label: '入边', cells: inArcCells(inArc, [], moved.map((m) => m.node)) },
      ],
      moves: moved.map((m) => `${m.node} ${fmt(m.from)} → ${m.to}`),
    })
  }

  return steps
}

/* ────────────────────────── A* ────────────────────────── */
const UNIT = 50
const hOf = (id: string) => {
  const a = node(id)
  const b = node(GOAL)
  return Math.round(((Math.abs(a.x - b.x) + Math.abs(a.y - b.y)) / UNIT) * 10) / 10
}

function astar(): LabStep[] {
  const g: Record<string, number> = {}
  const prevOf: Record<string, string | null> = {}
  const inArc: Record<string, string | null> = {}
  for (const id of IDS) {
    g[id] = Infinity
    prevOf[id] = null
    inArc[id] = null
  }
  g[START] = 0

  const heap: HI[] = []
  const closed = new Set<string>()
  const steps: LabStep[] = []
  let pops = 0

  const fOf = (id: string) => (g[id] === Infinity ? Infinity : Math.round((g[id] + hOf(id)) * 10) / 10)
  const pushA = (id: string) => heapPush(heap, { node: id, d: fOf(id), f: fOf(id) })
  const labels = () =>
    Object.fromEntries(IDS.map((id) => [id, g[id] === Infinity ? '∞' : `f=${f1(fOf(id))}`]))
  const hRow = () => ({ label: 'h', cells: IDS.map((id) => cell(f1(hOf(id)))) })

  pushA(START)
  steps.push({
    tag: '初始化',
    title: `起点 f = g + h = 0 + ${f1(hOf(START))} = ${f1(fOf(START))}`,
    note: 'h 用的是曼哈顿：h = 3.52×|Δ列| + 2.24×|Δ行|（横向一格 176px、纵向 112px，再 ÷50 换成秒）。节点旁边标了坐标，可以直接对：L2 是 (0,1)、R2 是 (2,1)，h = 3.52×2 = 7.04 ≈ 7.0。',
    map: { labels: labels(), coords: true, edgeIds: true, open: [START], start: START, goal: GOAL },
    panels: [
      {
        title: 'open · 按 f 排的二叉堆',
        hint: '整个堆只按 f 一个键排序；f 相同就看谁先入堆',
        items: heapItems(heap, (h) => `${h.node}   g=${g[h.node]}   f=${f1(h.d)}`),
      },
      {
        title: 'closed · 已定稿',
        hint: 'A* 也有闭表；只是它太短，容易被漏看',
        items: closedItems(closed, (id) => `${id}   g=${fmt(g[id])}`),
        empty: '空 · 一个都还没弹过',
      },
    ],
    cols: IDS,
    rows: [
      { label: 'g', cells: IDS.map((id) => (g[id] === Infinity ? cell('∞', 'dim') : cell(fmt(g[id])))) },
      hRow(),
      { label: 'f', cells: IDS.map((id) => (g[id] === Infinity ? cell('∞', 'dim') : cell(f1(fOf(id))))) },
      { label: 'prev', cells: prevCells(prevOf) },
      { label: '入边', cells: inArcCells(inArc) },
    ],
    moves: ['g[L2] 0 · f 7'],
  })

  while (heap.length) {
    const top = heapPop(heap)
    if (top.d > fOf(top.node)) continue
    closed.add(top.node)
    pops++

    if (top.node === GOAL) {
      const chain: string[] = []
      let at: string | null = GOAL
      const par: Record<string, string | null> = { ...prevOf }
      while (at) {
        chain.push(at)
        at = par[at] ?? null
      }
      chain.reverse()
      const arcSeq = chain.slice(1).map((id) => inArc[id]).join(' + ')
      steps.push({
        tag: '目标出队',
        tagTone: 'soft',
        title: `弹出 R2：f=10.0，h=0，所以 g=10`,
        note: `一共只弹了 ${pops} 个点；同一张图 Dijkstra 要弹 7 个。堆里 L1 还压着 f=12.3 —— 它不是被剪掉，是排不上：任何走 L1 的路都不低于 12.3，已经大于 10 了。h 把「还没来得及展开的子树」提前算成了下界，所以「先不弹它」不是赌，是证明。`,
        map: {
          labels: labels(),
          coords: true,
          edgeIds: true,
          closed: [...closed],
          cur: GOAL,
          start: START,
          goal: GOAL,
        },
        panels: [
          {
            title: 'open · 出队即定稿',
            hint: 'h 可采纳 ⇒ 第一次弹出目标就是最优',
            items: [
              { tag: '✓', text: `弹出 ${pops} 个点`, right: 'Dijkstra 7 个', tone: 'teal' },
              ...heapItems(heap, (h) => `${h.node}   f=${f1(h.d)}`),
            ],
          },
          {
            title: 'closed · 已定稿',
            hint: 'h 一致 ⇒ 定稿后不会再被改小，跳过它是安全的',
            items: closedItems(closed, (id) => `${id}   g=${fmt(g[id])}`),
          },
        ],
        cols: IDS,
        rows: [
          { label: 'g', cells: IDS.map((id) => (g[id] === Infinity ? cell('∞', 'dim') : cell(fmt(g[id])))) },
          hRow(),
          { label: 'f', cells: IDS.map((id) => (g[id] === Infinity ? cell('∞', 'dim') : cell(f1(fOf(id))))) },
          { label: 'prev', cells: prevCells(prevOf) },
          { label: '入边', cells: inArcCells(inArc) },
        ],
        moves: [],
      })
      steps.push({
        tag: '回溯',
        tagTone: 'soft',
        title: '回溯：读的是 prev 表，不是 OPEN，也不是 CLOSED',
        note: `从 ${GOAL} 往回退：${chain.join(' ← ')}，prev[${START}] 是 null，到这就停。这三跳全部来自每个点自己那份记录里的 prev 字段 —— OPEN 里只有 { node, f }，没有「上一个是谁」；CLOSED 只有一个点名，连 g 都没有；所以路径既不是从堆里倒推的，也不是从闭表里倒推的。入边表补的是「走了哪条线」：这张图上每对点只有一条通道，所以它和 prev 一一对应；换成叉车那种并行通道就会分叉。`,
        map: {
          labels: labels(),
          coords: true,
          edgeIds: true,
          closed: [...closed],
          path: chain,
          pathArcs: chain.slice(1).map((id) => inArc[id]).filter(Boolean) as string[],
          start: START,
          goal: GOAL,
        },
        panels: [
          {
            title: 'prev · 一条父指针链',
            hint: '从目标往回退，遇到 null 就是起点；每行右边是这一步走的通道号',
            items: [...chain].reverse().map((id, k) => ({
              tag: `${k + 1}`,
              text: id === START ? `${id} · 起点（prev = null）` : `${id} ← prev[${id}] = "${prevOf[id]}"`,
              right: id === START ? undefined : (inArc[id] ?? undefined),
              tone: 'teal' as const,
            })),
          },
          structPanel(heap, closed, { g, prev: prevOf, inArc }, `prev 是一个 Map<node, node>：prev[${GOAL}] = "${prevOf[GOAL]}" 就是回溯的第一步`),
        ],
        cols: IDS,
        rows: [
          { label: 'g', cells: IDS.map((id) => (g[id] === Infinity ? cell('∞', 'dim') : cell(fmt(g[id])))) },
          hRow(),
          { label: 'f', cells: IDS.map((id) => (g[id] === Infinity ? cell('∞', 'dim') : cell(f1(fOf(id))))) },
          { label: 'prev', cells: prevCells(prevOf, chain) },
          { label: '入边', cells: inArcCells(inArc, chain) },
        ],
        moves: [],
        result: { label: '结果', text: chain.join(' → '), right: `总代价 ${g[GOAL]} · ${arcSeq} · 扩展 ${pops} 次` },
      })
      break
    }

    const ups: string[] = []
    const touched: string[] = []
    for (const e of ARCS) {
      if (e.a !== top.node && e.b !== top.node) continue
      const nb = e.a === top.node ? e.b : e.a
      if (closed.has(nb)) continue
      if (g[top.node] + e.w < g[nb]) {
        g[nb] = g[top.node] + e.w
        prevOf[nb] = top.node
        inArc[nb] = e.id
        pushA(nb)
        touched.push(nb)
        ups.push(`${nb} 经 ${e.id} g=${g[nb]} f=${f1(fOf(nb))}`)
      }
    }

    steps.push({
      tag: '弹出 · 松弛',
      title: `弹出 ${top.node}（f=${top.d}）：${ups.length ? '发现更便宜的走法' : '没有改进'}`,
      note: ups.length
        ? `${ups.join('，')}。沿着一条路径走，f 只增不减，会变的只有 g —— 这就是「h 一致」的意思。改了 g 的同时把「走的是哪条线」记进入边，回溯时才拿得出通道号。`
        : '邻点要么已定稿，要么新的 g 不比现有小。这一步只消耗一次弹出，数据不变。',
      map: {
        labels: labels(),
        coords: true,
        edgeIds: true,
        closed: [...closed],
        open: heap.map((h) => h.node),
        cur: top.node,
        hot: ARCS.filter((e) => e.a === top.node || e.b === top.node).map((e) => e.id),
        start: START,
        goal: GOAL,
      },
      panels: [
        {
          title: 'open · 按 f 排的二叉堆',
          hint: '只有 #0 保证最小，其余位置无序；比的是 f 不是 g',
          items: heapItems(heap, (h) => `${h.node}   g=${g[h.node]}   f=${f1(h.d)}`),
        },
        {
          title: 'closed · 已定稿',
          hint: '刚弹的排最后；这些点的 g 不会再变',
          items: closedItems(closed, (id) => `${id}   g=${fmt(g[id])}`),
        },
      ],
      cols: IDS,
      rows: [
        { label: 'g', cells: IDS.map((id) => (g[id] === Infinity ? cell('∞', 'dim') : cell(fmt(g[id])))) },
        hRow(),
        { label: 'f', cells: IDS.map((id) => (g[id] === Infinity ? cell('∞', 'dim') : cell(f1(fOf(id))))) },
        { label: 'prev', cells: prevCells(prevOf, [], touched) },
        { label: '入边', cells: inArcCells(inArc, [], touched) },
      ],
      moves: ups,
    })
  }

  return steps
}

/* ──────────────── A* · 换个问法：目标挪到 R1，「后来居上」才看得见 ────────────────
 * 这是被追问最多的一点：一个点先拿了差的值，后面怎么还会被"用回来"？
 * 答案是——它从来没被丢掉，要么在堆里排队轮到它，要么 g 被更便宜的走法改小、
 * 带着新的 f 重新入堆。这张图上 L1 当不了主角（只有 L2 一个入口，g 永远是 3），
 * 真正被改写的是 M1 和 R1。目标从 R2 换到 R1 就能把这两次改写逼出来。
 */
const GOAL_UP = 'R1'
const hUp = (id: string) => {
  const a = node(id)
  const b = node(GOAL_UP)
  return Math.round(((Math.abs(a.x - b.x) + Math.abs(a.y - b.y)) / UNIT) * 10) / 10
}

function astarSwap(): LabStep[] {
  const g: Record<string, number> = {}
  const prev: Record<string, string | null> = {}
  const inArc: Record<string, string | null> = {}
  for (const id of IDS) {
    g[id] = Infinity
    prev[id] = null
    inArc[id] = null
  }
  g[START] = 0

  const heap: HI[] = []
  const closed = new Set<string>()
  const steps: LabStep[] = []
  let pops = 0

  const fOf = (id: string) => (g[id] === Infinity ? Infinity : Math.round((g[id] + hUp(id)) * 10) / 10)
  const pushA = (id: string) => heapPush(heap, { node: id, d: fOf(id), f: fOf(id) })
  const labels = (over?: Record<string, string>) => ({
    ...Object.fromEntries(IDS.map((id) => [id, g[id] === Infinity ? '∞' : `f=${f1(fOf(id))}`])),
    ...over,
  })

  /** 堆里记的是入堆那一刻的 g（= f − h），所以旧条目能如实显示它当年的值 */
  const items = (): LabItem[] =>
    heap.map((h, k) => {
      const gThen = Math.round((h.d - hUp(h.node)) * 10) / 10
      const dead = h.d > fOf(h.node)
      return {
        tag: `#${k}`,
        text: `${h.node}   g=${fmt(gThen)}   f=${f1(h.d)}`,
        right: dead ? `废 · 现 f=${f1(fOf(h.node))}` : k === 0 ? '堆顶' : undefined,
        tone: dead ? 'coral' : k === 0 ? 'teal' : 'ink',
        strike: dead,
        dash: dead,
        badge: dead ? '作废' : undefined,
      }
    })

  const gRow = (hot: string[] = []) => ({
    label: 'g',
    cells: IDS.map((id) => (hot.includes(id) ? cell(fmt(g[id]), 'hot') : g[id] === Infinity ? cell('∞', 'dim') : cell(fmt(g[id])))),
  })
  const fRow = (hot: string[] = []) => ({
    label: 'f',
    cells: IDS.map((id) => (hot.includes(id) ? cell(f1(fOf(id)), 'hot') : g[id] === Infinity ? cell('∞', 'dim') : cell(f1(fOf(id))))),
  })
  const hRowUp = () => ({ label: 'h', cells: IDS.map((id) => cell(f1(hUp(id)))) })

  pushA(START)
  steps.push({
    tag: '换个问法',
    title: '同样是 L2 出发，目标从 R2 挪到 R1',
    note: '去 R2 时 L1 的 f=12.3 已经大于 R2 的 10，A* 根本没弹它就收工。目标换到正上方一格，h 整套重算 —— 这回 L1 只值 10.0，比 M2 的 10.8 还靠前。但先弹出的点，结论不一定对。',
    map: { labels: labels(), coords: true, edgeIds: true, open: [START], start: START, goal: GOAL_UP },
    panels: [
      { title: 'open · 按 f 排的堆', hint: 'f = g + h，换目标后每一格都要重算', items: items() },
      {
        title: 'closed · 已定稿',
        hint: '两个集合各管一件事：OPEN 管先弹谁，CLOSED 管谁不许再改',
        items: closedItems(closed, (id) => `${id}   g=${fmt(g[id])}`),
        empty: '空 · 一个都还没弹过',
      },
    ],
    cols: IDS,
    rows: [gRow([START]), hRowUp(), fRow([START]), { label: 'prev', cells: prevCells(prev) }, { label: '入边', cells: inArcCells(inArc) }],
    moves: ['g[L2] = 0 · f = 0 + 9.3 = 9.3'],
  })

  while (heap.length) {
    const top = heapPop(heap)
    if (top.d > fOf(top.node)) continue
    closed.add(top.node)
    pops++

    if (top.node === GOAL_UP) {
      const chain: string[] = []
      for (let at: string | null = GOAL_UP; at; at = prev[at]) chain.push(at)
      chain.reverse()
      steps.push({
        tag: '目标出队',
        tagTone: 'soft',
        title: `弹出 ${GOAL_UP}（f=13.0，h=0，所以 g=13）→ 定稿`,
        note: `一共弹了 ${pops} 个点。堆里还压着两条废条目（M1 的 13.5、R1 的 16）—— 搜索到这里停了，它们永远轮不到；就算再弹，也会被「d 大于当前 f 就扔」那一行当场丢掉。`,
        map: {
          labels: labels(),
          coords: true,
          edgeIds: true,
          closed: [...closed],
          cur: GOAL_UP,
          path: chain,
          start: START,
          goal: GOAL_UP,
        },
        panels: [
          { title: 'open · 出队即定稿', hint: '划掉的是被改小之后作废的旧条目', items: items() },
          {
            title: 'closed · 已定稿',
            hint: `${pops} 个点依次锁死；被改写过的 M1、R1 只以新的 g 进表`,
            items: closedItems(closed, (id) => `${id}   g=${fmt(g[id])}`),
          },
          structPanel(heap, closed, { g, prev, inArc }, 'prev 被改写过两次：M1 从 "L1" 变 "M2"，R1 从 "M1" 变 "R2" —— 父指针跟着 g 一起换'),
        ],
        cols: IDS,
        rows: [
          gRow(),
          hRowUp(),
          fRow(),
          { label: 'prev', cells: prevCells(prev, chain) },
          { label: '入边', cells: inArcCells(inArc, chain) },
        ],
        moves: [],
        result: {
          label: '结果',
          text: chain.join(' → '),
          right: `总代价 ${g[GOAL_UP]} · ${chain.slice(1).map((id) => inArc[id]).join(' + ')} · 弹出 ${pops} 次`,
        },
      })
      break
    }

    const rewrites: string[] = []
    const firsts: string[] = []
    const ups: string[] = []
    const hot: string[] = []
    for (const e of ARCS) {
      if (e.a !== top.node && e.b !== top.node) continue
      const nb = e.a === top.node ? e.b : e.a
      if (closed.has(nb)) continue
      hot.push(e.id)
      const nd = g[top.node] + e.w
      if (nd < g[nb]) {
        const before = g[nb]
        const fBefore = before === Infinity ? Infinity : Math.round((before + hUp(nb)) * 10) / 10
        g[nb] = nd
        prev[nb] = top.node
        inArc[nb] = e.id
        pushA(nb)
        if (before === Infinity) {
          firsts.push(nb)
          ups.push(`${nb} 经 ${e.id} g ∞ → ${nd} · f=${f1(fOf(nb))}`)
        } else {
          rewrites.push(nb)
          ups.push(`${nb} 经 ${e.id} g ${fmt(before)} → ${nd} · f ${f1(fBefore)} → ${f1(fOf(nb))}`)
        }
      }
    }

    const touched = [...rewrites, ...firsts]
    const title = rewrites.length
      ? `弹出 ${top.node}（f=${f1(top.d)}）：${rewrites.join('、')} 被改小，重新入堆`
      : firsts.length
        ? `弹出 ${top.node}（f=${f1(top.d)}）：${firsts.join('、')} 第一次被够到`
        : `弹出 ${top.node}（f=${f1(top.d)}）：邻点没有更便宜的走法`

    const note = rewrites.length
      ? `${ups.join('；')}。这不是「原地更新」—— 是往堆里 push 一条更小的新条目，旧条目留在原处，等它浮到堆顶时靠「d 大于当前 f」验出来再扔。`
      : firsts.length
        ? `${ups.join('；')}。这些是新候选，不是改写 —— 堆里此前没有它们。`
        : '邻点要么已经定稿，要么算出来不比现有小 —— 纯弹出，数据一格不动。'

    steps.push({
      tag: rewrites.length ? '后来居上' : firsts.length ? '弹出 · 松弛' : '弹出 · 无改进',
      tagTone: rewrites.length ? 'coral' : firsts.length ? 'teal' : 'soft',
      title,
      note,
      map: {
        labels: labels(),
        coords: true,
        edgeIds: true,
        closed: [...closed],
        open: heap.map((h) => h.node),
        cur: top.node,
        hot,
        start: START,
        goal: GOAL_UP,
      },
      panels: [
        { title: 'open · 按 f 排的堆', hint: '同一点可以有多条，只有 #0 保证最小', items: items() },
        {
          title: 'closed · 已定稿',
          hint: rewrites.length
            ? `${rewrites.join('、')} 这次刚被改小 —— 它还没弹过、不在 CLOSED 里，所以改得动`
            : '定稿 = 已经弹过；这些点在松弛里被直接跳过',
          items: closedItems(closed, (id) => `${id}   g=${fmt(g[id])}`),
        },
      ],
      cols: IDS,
      rows: [gRow(touched), hRowUp(), fRow(touched), { label: 'prev', cells: prevCells(prev, [], touched) }, { label: '入边', cells: inArcCells(inArc, [], touched) }],
      moves: ups,
    })
  }

  steps.push({
    tag: '所以「用回」是什么',
    tagTone: 'soft',
    title: '一个点从来不会被丢掉，只会排队或被改小',
    note: '这张图上 L1 当不了主角：它只有 L2 一个入口，g 永远是 3，f 永远不变 —— 要么按时出队（本次 f=10.0 排第一），要么一直压到搜索结束（去 R2 那次 f=12.3 就被 R2 的 10 压在后面）。真正「回来」的是 M1 和 R1：它们不是被重新发现，是被更便宜的走法改写了 g。CLOSED 只收「弹过」的点 —— M1、R1 被改写时都还没进这张表，所以改得动。',
    panels: [
      {
        title: '① 它还在队列里 · 只是轮不到',
        hint: '不丢、不剪，全靠 f 排序',
        items: [
          { tag: 'L1', text: 'f=10.0 排第 1 → 下一轮就弹', right: '目标 R1', tone: 'teal' },
          { tag: 'L1', text: 'f=12.3 排在 R2 的 10 之后', right: '目标 R2 · 不弹', tone: 'muted' },
          { tag: '区别', text: '同一格、同一个 f 公式，只是目标换了', tone: 'muted' },
        ],
      },
      {
        title: '② g 被改小 · 才叫插队回来',
        hint: '改小 = 入堆一条新的 + 旧的作废',
        items: [
          { tag: 'M1', text: 'g 10 → 8，f 13.5 → 11.5', right: '绕 L1 改走 M2', tone: 'teal' },
          { tag: 'R1', text: 'g 16 → 13，f 16.0 → 13.0', right: '绕 M1 改走 R2', tone: 'teal' },
          { tag: '旧值', text: '不删、标记作废，弹出时再扔', tone: 'coral' },
        ],
      },
      {
        title: '③「子树也许更好」不用展开就能算',
        hint: '这是 A* 敢提前收工的全部理由',
        items: [
          { tag: '定义', text: 'f = g + h，是「经过该点的最优解」的下界', tone: 'ink' },
          { tag: '推论', text: 'f(L1) ≥ 已定稿的最优解 ⇒ 等它也不可能更便宜', tone: 'teal' },
          { tag: '推论', text: 'f(L1) < 最优解 ⇒ 会弹它；可能白弹，但不会漏', tone: 'muted' },
        ],
      },
      {
        title: '④ CLOSED 卡在哪一步',
        hint: '分界线是「弹过」，不是「被发现过」',
        items: [
          { tag: '候选', text: 'M1 / R1 被改小时，都还只是堆里的候选', right: '改得动', tone: 'teal' },
          { tag: '定稿', text: '弹过的点进 CLOSED，松弛时直接跳过', right: '改不动', tone: 'muted' },
          { tag: '前提', text: 'h 一致（沿每条边 h 降幅 ≤ 边权）才敢这样跳过', tone: 'coral' },
        ],
      },
    ],
    moves: ['6 次弹出 · 2 次改写 · 2 条废条目'],
  })

  return steps
}

/* ───────────── 记录的是线：同一对点并两条通道（叉车主通道 / 慢道） ─────────────
 * 用户的原话：「记录的不是点，而应该是线；两点之间也许超过 1 条线，例如叉车。」
 * 这张图上 M2–R2 本来只有一条 5 秒的主通道，这里并一条 9 秒的叉车慢道。
 * 两条线端点完全一样，只记 prev = M2 就分不出走了哪条；所以入边记的是边的 id。
 */
const SLOW_LANE: LabLane = { id: 's1', a: 'M2', b: 'R2', w: 9, label: '叉车慢道' }

function twoLanes(): LabStep[] {
  const arcs = [...ARCS, { id: 's1', a: 'M2', b: 'R2', w: 9 }]
  const g: Record<string, number> = {}
  const prev: Record<string, string | null> = {}
  const inArc: Record<string, string | null> = {}
  for (const id of IDS) {
    g[id] = Infinity
    prev[id] = null
    inArc[id] = null
  }
  g[START] = 0

  const heap: HI[] = []
  const closed = new Set<string>()
  const steps: LabStep[] = []
  let pops = 0

  const fOf = (id: string) => (g[id] === Infinity ? Infinity : Math.round((g[id] + hOf(id)) * 10) / 10)
  const pushA = (id: string) => heapPush(heap, { node: id, d: fOf(id), f: fOf(id) })
  const labels = () => Object.fromEntries(IDS.map((id) => [id, g[id] === Infinity ? '∞' : `f=${f1(fOf(id))}`]))
  const gRow = (hot: string[] = []) => ({
    label: 'g',
    cells: IDS.map((id) => (hot.includes(id) ? cell(fmt(g[id]), 'hot') : g[id] === Infinity ? cell('∞', 'dim') : cell(fmt(g[id])))),
  })
  const fRow = (hot: string[] = []) => ({
    label: 'f',
    cells: IDS.map((id) => (hot.includes(id) ? cell(f1(fOf(id)), 'hot') : g[id] === Infinity ? cell('∞', 'dim') : cell(f1(fOf(id))))),
  })
  const hRow = () => ({ label: 'h', cells: IDS.map((id) => cell(f1(hOf(id)))) })
  const baseMap = () => ({ lanes: [SLOW_LANE], coords: true, edgeIds: true, labels: labels(), start: START, goal: GOAL })

  pushA(START)
  steps.push({
    tag: '两种线',
    title: 'M2 到 R2 之间并了两条通道',
    note: '主通道 a8 走 5 秒；叉车专用慢道 s1 要走 9 秒。图上两条线平行，端点完全一样 —— 只记「从 M2 来」的话，这两条线在数据里就变成同一个值了。',
    map: { ...baseMap(), open: [START], hot: ['a8', 's1'] },
    panels: [
      {
        title: '同一对点的两条线',
        hint: '起点、终点都一样，只有代价不同',
        items: [
          { tag: 'a8', text: 'M2 ↔ R2 · 5 秒', right: '主通道', tone: 'teal' },
          { tag: 's1', text: 'M2 ↔ R2 · 9 秒', right: '叉车慢道', tone: 'muted' },
          { tag: '记点', text: 'prev[R2] = M2 —— 两条线写成同一个值', tone: 'coral' },
        ],
      },
    ],
    cols: IDS,
    rows: [gRow([START]), hRow(), fRow([START]), { label: 'prev', cells: prevCells(prev) }, { label: '入边', cells: inArcCells(inArc) }],
    moves: ['g[L2] 0 · f 7 · 入边 –'],
  })

  while (heap.length) {
    const top = heapPop(heap)
    if (top.d > fOf(top.node)) continue
    closed.add(top.node)
    pops++

    if (top.node === GOAL) {
      const chain: string[] = []
      for (let at: string | null = GOAL; at; at = prev[at]) chain.push(at)
      chain.reverse()
      const arcSeq = chain.slice(1).map((id) => inArc[id]).join(' + ')
      steps.push({
        tag: '目标出队',
        tagTone: 'soft',
        title: `弹出 R2（f=10.0）→ 答案：走 a8，不走 s1`,
        note: `整条路是 ${chain.join(' → ')}，两条边 ${arcSeq}。如果数据结构里只存了 prev[R2]=M2，回溯出来的路径一模一样，但没人知道走的是 5 秒那条还是 9 秒那条 —— 入边这一行把它补上。`,
        map: { ...baseMap(), closed: [...closed], cur: GOAL, path: chain, pathArcs: chain.slice(1).map((id) => inArc[id]!).filter(Boolean) },
        panels: [
          { title: 'open · 出队即定稿', items: heapItems(heap, (h) => `${h.node}   f=${f1(h.d)}`) },
          { title: 'closed · 已定稿', hint: '定稿顺序就是弹出顺序', items: closedItems(closed, (id) => `${id}   g=${fmt(g[id])}`) },
          structPanel(heap, closed, { g, prev, inArc }, 'prev[R2] = "M2" 两种走法一样；入边[R2] = "a8" 才分得出 5 秒 / 9 秒'),
        ],
        cols: IDS,
        rows: [gRow(), hRow(), fRow(), { label: 'prev', cells: prevCells(prev, chain) }, { label: '入边', cells: inArcCells(inArc, chain) }],
        moves: [],
        result: { label: '结果', text: chain.join(' → '), right: `总代价 ${g[GOAL]} · ${arcSeq}` },
      })
      break
    }

    const ups: string[] = []
    const touched: string[] = []
    const tried: LabItem[] = []
    for (const e of arcs) {
      if (e.a !== top.node && e.b !== top.node) continue
      const nb = e.a === top.node ? e.b : e.a
      if (closed.has(nb)) continue
      const nd = g[top.node] + e.w
      const better = nd < g[nb]
      if (e.id === 's1' || (e.id === 'a8' && top.node === 'M2')) {
        tried.push({
          tag: e.id,
          text: `→ ${nb}：${g[top.node]} + ${e.w} = ${nd}`,
          right: better ? '收' : `比 ${fmt(g[nb])} 差 · 丢`,
          tone: better ? 'teal' : 'coral',
          strike: !better,
        })
      }
      if (better) {
        g[nb] = nd
        prev[nb] = top.node
        inArc[nb] = e.id
        pushA(nb)
        touched.push(nb)
        ups.push(`${nb} 经 ${e.id} g=${nd}`)
      }
    }

    steps.push({
      tag: poppedTag(top.node),
      title: `弹出 ${top.node}（f=${f1(top.d)}）`,
      note: touched.length
        ? `${ups.join('，')}。同一对点的两条线都会被试：a8 给出 g=10，s1 给出 g=14，只有更小的那个会被收进入边。`
        : '邻点要么已定稿，要么没有更便宜的走法 —— 数据不动。',
      map: {
        ...baseMap(),
        closed: [...closed],
        open: heap.map((h) => h.node),
        cur: top.node,
        hot: arcs.filter((e) => e.a === top.node || e.b === top.node).map((e) => e.id),
      },
      panels: [
        { title: 'open · 按 f 排的堆', hint: '堆里只收更便宜的那条', items: heapItems(heap, (h) => `${h.node}   f=${f1(h.d)}`) },
        ...(tried.length ? [{ title: '两条线都试了', hint: '同一起点、同一终点，代价不同', items: tried }] : []),
        { title: 'closed · 已定稿', items: closedItems(closed, (id) => `${id}   g=${fmt(g[id])}`) },
      ],
      cols: IDS,
      rows: [gRow(touched), hRow(), fRow(touched), { label: 'prev', cells: prevCells(prev, [], touched) }, { label: '入边', cells: inArcCells(inArc, [], touched) }],
      moves: ups,
    })
  }

  steps.push({
    tag: '如果封路',
    tagTone: 'soft',
    title: '主通道一关，同一个「prev=M2」就走成了 14 秒',
    note: '这就是为什么必须记线：节点层面的记录在两种情况下完全一样，代价却差 4 秒。仓储里同一对库位之间有主通道 / 叉车慢道 / 单行绕行很常见，边才是这类问题的基本单位。',
    panels: [
      {
        title: '只记到点 · 两种情况长得一样',
        items: [
          { tag: 'a8', text: 'prev[R2]=M2 · 5 秒', right: '分不出', tone: 'muted' },
          { tag: 's1', text: 'prev[R2]=M2 · 9 秒', right: '分不出', tone: 'muted' },
        ],
      },
      {
        title: '记到线 · 一眼看出走了哪条',
        items: [
          { tag: 'a8', text: '入边[R2] = a8 → 总代价 10', right: '主通道', tone: 'teal' },
          { tag: 's1', text: '入边[R2] = s1 → 总代价 14', right: '慢道（封路后）', tone: 'coral' },
        ],
      },
    ],
    moves: ['封 a8：10 → 14（多 4 秒）'],
  })

  return steps
}

const poppedTag = (id: string) => (id === START ? '起点弹出' : '弹出 · 松弛')

/* ───────── A* · 从 CLOSED 里取出：h 不一致时必须「重开」 ─────────
 * 用户问：「有没有情况要从 CLOSED 中取出？」
 * 有 —— 只要 h 只可采纳、不满足一致性，「弹出即定稿」就不成立。
 * 这张图上故意只给 R2 一个真实 h（10），其余全 0：
 *   h(R2) = 10 = 真值 ⇒ 可采纳（不高估）；
 *   但 h(R2) = 10 > w(R2,M2) + h(M2) = 5 + 0 ⇒ 不一致。
 * 于是 R2 明明离起点只有 3 秒，f 却被抬到 13，排在 M2（11）后面：
 * M2 先以 11 定稿，等 R2 弹出来才发现 M2 其实只值 8 —— 只能把它从 CLOSED 里捞回来。
 * 不重开 16 秒，重开 13 秒。差的那 3 秒就是「漏解」。
 */
const RS = 'R1'
const RG = 'L2'
const hReopen = (id: string) => (id === 'R2' ? 10 : 0)

function astarReopen(): LabStep[] {
  const g: Record<string, number> = {}
  const prev: Record<string, string | null> = {}
  const inArc: Record<string, string | null> = {}
  for (const id of IDS) {
    g[id] = Infinity
    prev[id] = null
    inArc[id] = null
  }
  g[RS] = 0

  const heap: HI[] = []
  const closed = new Set<string>()
  const steps: LabStep[] = []
  let pops = 0
  let reopens = 0

  const fOf = (id: string) => (g[id] === Infinity ? Infinity : Math.round((g[id] + hReopen(id)) * 10) / 10)
  const pushA = (id: string) => heapPush(heap, { node: id, d: fOf(id), f: fOf(id) })
  const labels = (over: Record<string, string> = {}) => ({
    ...Object.fromEntries(IDS.map((id) => [id, g[id] === Infinity ? '∞' : `f=${f1(fOf(id))}`])),
    ...over,
  })
  /** 堆里记的是入堆那一刻的 g = f − h：旧条目也能如实显示它当年的值 */
  const items = (): LabItem[] =>
    heap.map((h, k) => {
      const gThen = Math.round((h.d - hReopen(h.node)) * 10) / 10
      const dead = h.d > fOf(h.node)
      return {
        tag: `#${k}`,
        text: `${h.node}   g=${fmt(gThen)}   f=${f1(h.d)}`,
        right: dead ? `废 · 现 f=${f1(fOf(h.node))}` : k === 0 ? '堆顶' : undefined,
        tone: dead ? 'coral' : k === 0 ? 'teal' : 'ink',
        strike: dead,
        dash: dead,
        badge: dead ? '作废' : undefined,
      }
    })
  const gRow = (hot: string[] = []) => ({
    label: 'g',
    cells: IDS.map((id) => (hot.includes(id) ? cell(fmt(g[id]), 'hot') : g[id] === Infinity ? cell('∞', 'dim') : cell(fmt(g[id])))),
  })
  const hRow = () => ({
    label: 'h',
    cells: IDS.map((id) => (id === 'R2' ? cell(f1(hReopen(id)), 'ok') : cell(f1(hReopen(id)), 'dim'))),
  })
  const fRow = (hot: string[] = []) => ({
    label: 'f',
    cells: IDS.map((id) => (hot.includes(id) ? cell(f1(fOf(id)), 'hot') : g[id] === Infinity ? cell('∞', 'dim') : cell(f1(fOf(id))))),
  })

  pushA(RS)
  const hPanel: LabPanel = {
    title: 'h · 只给 R2 一个真值',
    hint: '可采纳 ≠ 一致 —— 这是整块演示的引信',
    items: [
      { tag: 'R2', text: 'h = 10 = 真值', right: '可采纳', tone: 'teal' },
      { tag: '其余', text: 'h = 0', right: '偏低但合法', tone: 'muted' },
      { tag: '边', text: `${eid('R2', 'M2')}：h 掉 10，边权 5`, right: '不一致', tone: 'coral' },
    ],
  }
  steps.push({
    tag: '初始化',
    title: '初始化：起点 R1，h 只在 R2 上给了真值',
    note: 'h 一般是曼哈顿那样的「处处一致」函数；这里故意换成一张只在一个点上准确的表。每个点单独看都没高估（h(R2)=10 正好等于真值 10），所以 h 仍然可采纳；但沿 R2→M2 这条边，h 掉了 10 而边权只有 5，一致性破了。A* 的「弹出即定稿」只在 h 一致时成立 —— 后面就看它怎么破。',
    map: { labels: labels(), coords: true, edgeIds: true, open: [RS], start: RS, goal: RG },
    panels: [
      {
        title: 'open · 按 f 排的堆',
        hint: '只有 R1 一条',
        items: items(),
      },
      {
        title: 'closed · 已定稿',
        hint: '空 —— 还没有点被弹出过',
        items: closedItems(closed, (id) => `${id}   g=${fmt(g[id])}`),
        empty: '空 · 一个都还没弹过',
      },
      hPanel,
    ],
    cols: IDS,
    rows: [gRow([RS]), hRow(), fRow([RS]), { label: 'prev', cells: prevCells(prev) }, { label: '入边', cells: inArcCells(inArc) }],
    moves: ['h: R2 = 10，其余 0'],
  })

  while (heap.length) {
    const top = heapPop(heap)
    if (top.d > fOf(top.node)) continue
    closed.add(top.node)
    pops++

    if (top.node === RG) {
      const chain: string[] = []
      for (let at: string | null = RG; at; at = prev[at]) chain.push(at)
      chain.reverse()
      const arcSeq = chain.slice(1).map((id) => inArc[id]).join(' + ')
      steps.push({
        tag: '答案',
        tagTone: 'soft',
        title: `弹出 ${RG}（f=13，h=0，所以 g=13）→ 停`,
        note: `路径 ${chain.join(' → ')}，13 秒。堆里还压着三条废条目（M3 的 12、14，L2 的 16）—— 它们是被重开改写后作废的旧值，永远轮不到；就算轮到了，也会被「d 大于当前 f 就扔」那一行丢掉。`,
        map: {
          labels: labels(),
          coords: true,
          edgeIds: true,
          closed: [...closed],
          cur: RG,
          path: chain,
          start: RS,
          goal: RG,
        },
        panels: [
          { title: 'open · 收工时的堆', hint: '划掉的全是废条目，不删只是不弹', items: items() },
          {
            title: 'closed · 已定稿',
            hint: `${pops} 次弹出 · ${reopens} 次重开；M2 在里面只占一条（重开不会留下两条记录）`,
            items: closedItems(closed, (id) => `${id}   g=${fmt(g[id])}`),
          },
          structPanel(heap, closed, { g, prev, inArc }, 'M2 的 g 被改写过一次（11 → 8），prev[M2] 也跟着从 "M1" 换成了 "R2"'),
        ],
        cols: IDS,
        rows: [gRow(), hRow(), fRow(), { label: 'prev', cells: prevCells(prev, chain) }, { label: '入边', cells: inArcCells(inArc, chain) }],
        moves: [],
        result: { label: '结果', text: chain.join(' → '), right: `总代价 ${g[RG]} · ${arcSeq} · 重开 ${reopens} 次` },
      })
      break
    }

    const ups: string[] = []
    const touched: string[] = []
    const hot: string[] = []
    let reopened: string | null = null
    let reopenFrom = 0

    for (const e of ARCS) {
      if (e.a !== top.node && e.b !== top.node) continue
      const nb = e.a === top.node ? e.b : e.a
      hot.push(e.id)
      const nd = g[top.node] + e.w
      if (closed.has(nb)) {
        if (nd < g[nb]) {
          // ★ 从 CLOSED 里取出来 —— 整个演示只有这一处
          closed.delete(nb)
          const before = g[nb]
          reopenFrom = before
          g[nb] = nd
          prev[nb] = top.node
          inArc[nb] = e.id
          pushA(nb)
          reopens++
          reopened = nb
          touched.push(nb)
          ups.push(`${nb} 移出 CLOSED：g ${fmt(before)} → ${nd} · f=${f1(fOf(nb))}`)
        }
        continue
      }
      if (nd < g[nb]) {
        const before = g[nb]
        g[nb] = nd
        prev[nb] = top.node
        inArc[nb] = e.id
        pushA(nb)
        touched.push(nb)
        ups.push(`${nb} 经 ${e.id} g ${before === Infinity ? '∞' : fmt(before)} → ${nd} · f=${f1(fOf(nb))}`)
      }
    }

    const closedPanel = (hint: string): LabPanel => ({
      title: 'closed · 已定稿',
      hint,
      items: [
        ...[...closed].map((id, k) => ({
          tag: `#${k}`,
          text: `${id}   g=${fmt(g[id])}`,
          tone: 'muted' as const,
        })),
        // 移出的那一条留在原位划掉 —— 这样才能看见「闭表少了一个」
        ...(reopened
          ? [
              {
                tag: '✕',
                text: `${reopened}   g=${fmt(reopenFrom)}`,
                right: '刚移出',
                tone: 'coral' as const,
                strike: true,
                dash: true,
              },
            ]
          : []),
      ],
      empty: '空 · 一个都还没弹过',
    })

    const special =
      top.node === 'M2' && g[top.node] === 11
        ? '注意 M2 是带着 11 进 CLOSED 的 —— 它的最优是 8，但走 R2 的那条路还没被算出来。同时 L2 拿到 16，这个数会变成「不重开」时的最终答案。'
        : top.node === RS
          ? `R2 只拿到 g=3，可 h(R2)=10 把它的 f 顶到 13，只能排在 M1 的 8 后面 —— 这就是不一致的代价：很近的点被 h 推到了后面。`
          : ''

    steps.push({
      tag: reopened ? '重开 · reopen' : top.node === RS ? '起点弹出' : '弹出 · 松弛',
      tagTone: reopened ? 'coral' : ups.length ? 'teal' : 'soft',
      title: reopened
        ? `弹出 ${top.node}（f=${f1(top.d)}）：${reopened} 已定稿，却被改小 —— 把它从 CLOSED 里取出来`
        : `弹出 ${top.node}（f=${f1(top.d)}）：${ups.length ? `${ups.length} 个邻点被更新` : '邻点没有更便宜的走法'}`,
      note: reopened
        ? `松弛到 ${reopened} 时先查 CLOSED：它已经在里面，g=${fmt(reopenFrom)}，但眼前这条线只值 ${g[reopened]}。这时候只有三条路 —— ① 直接跳过（continue）⇒ ${reopened} 永远停在 ${fmt(reopenFrom)}，L2 最后只能给 16，答案就是错的；② 改 g 但不重新入堆 ⇒ 数据对不上，它永远不会再被弹；③ 从 CLOSED 删掉、改 g、push 新条目 ⇒ 就是本步做的。注意 prev 也一起改了：prev[${reopened}] 从旧父点换成刚弹的 ${top.node} —— 不换的话，g 是新的、回溯出来的路径还是旧的。旧条目还留在堆里，靠「d 大于当前 f」验废。`
        : ups.length
          ? `${ups.join('；')}。${special}`
          : special || '邻点要么已定稿且不比现有小，要么算出来不更便宜 —— 纯弹出，数据一格不动。',
      map: {
        labels: labels(reopened ? { [reopened]: `g ${fmt(reopenFrom)} → ${fmt(g[reopened])}` } : {}),
        coords: true,
        edgeIds: true,
        closed: [...closed],
        open: heap.map((h) => h.node),
        cur: top.node,
        hot,
        chips: reopened ? [{ at: reopened, text: '移出 CLOSED', tone: 'coral', pos: 'above' }] : undefined,
        start: RS,
        goal: RG,
      },
      panels: [
        { title: 'open · 按 f 排的堆', hint: reopened ? `${reopened} 重新入堆一条更小的；旧值那条当年已经被弹出，堆里不会重复` : '同一点可以有多条，只有 #0 保证最小', items: items() },
        closedPanel(
          reopened
            ? `划掉的 ${reopened} 已被移出 —— 它重新变成候选，不再是「定稿」`
            : '定稿 = 已经弹过；h 一致时这里面的点不会再被改',
        ),
      ],
      cols: IDS,
      rows: [gRow(touched), hRow(), fRow(touched), { label: 'prev', cells: prevCells(prev, [], touched) }, { label: '入边', cells: inArcCells(inArc, [], touched) }],
      moves: ups,
    })
  }

  steps.push({
    tag: '所以什么时候要取',
    tagTone: 'soft',
    title: '从 CLOSED 取出只有一种理由：这张表里的「定稿」已经不可信了',
    note: 'h 一致时，点一弹出，它的 g 就是最优，谁也不用回头。h 只可采纳（本例就是）时，f 只能保证「不高估最优解」，保证不了「先弹的更好」—— R2 只值 3 秒却排在 M2 的 11 后面，M2 就带着错的值先定稿了。所以要不要重开，不是代码风格问题，是 h 的性质问题。',
    panels: [
      {
        title: '① 什么时候必须重开',
        hint: '按「定稿为什么失效」分三类',
        items: [
          { tag: 'h 不一致', text: '∃ 边：h(u) > w(u,v) + h(v)', right: '本例', tone: 'coral' },
          { tag: '边权会变', text: '封路、拥堵 —— 旧的最优值过期', right: '动态地图', tone: 'ink' },
          { tag: 'h 一致', text: '弹出即定稿，跳过是安全的', right: '不用重开', tone: 'teal' },
        ],
      },
      {
        title: '② 不重开会怎样',
        hint: '同一个 h、同一张图，只差这一行代码',
        items: [
          { tag: '重开', text: 'M2 8 → L2 13', right: '13 秒 · 最优', tone: 'teal' },
          { tag: '不重开', text: 'M2 停在 11 → L2 16', right: '16 秒 · 次优', tone: 'coral' },
          { tag: '差 3 秒', text: '不是精度问题，是「解错了」', tone: 'muted' },
        ],
      },
      {
        title: '③ 代码就三行',
        hint: '松弛里加一个分支，其余不动',
        items: [
          { tag: '判', text: 'if (closed.has(v) && g[u]+w < g[v])', tone: 'ink' },
          { tag: '取', text: 'closed.delete(v)   ← 就这一句是「从闭表取出」', tone: 'coral' },
          { tag: '放', text: 'g[v] = g[u]+w; prev[v]=u; push(v)', tone: 'ink' },
          { tag: '代价', text: '重开可能变成指数级；工程上宁可用一致 h', tone: 'muted' },
        ],
      },
      {
        title: '④ 三个容器各存什么',
        hint: '重开移动的只是「点名」，值一直在第三张表里',
        items: [
          { tag: 'OPEN', text: '[{ node, d }]', sub: '候选 + 入堆那一刻的值，同一点可重复', tone: 'teal' },
          { tag: 'CLOSED', text: 'Set<node>', sub: '只有点名：delete 一下就算「取出来了」', tone: 'muted' },
          { tag: '记录', text: 'prev[v] = u  ← 父指针', sub: '重开不只改 g：prev 和入边一起换成新的 u，否则回溯出来还是旧路', tone: 'ink' },
        ],
      },
    ],
    moves: [`重开 ${reopens} 次 · 13 秒 vs 不重开 16 秒`],
  })

  return steps
}


/* ────────────────────────── 时空 A* ────────────────────────── */
function spaceTime(): LabStep[] {
  const T = ['t=0', 't=5', 't=10', 't=15']

  return [
    {
      tag: '两条最短路',
      title: '车1 与车2 各走 L2–M2–R2，都是 10 秒',
      note: '两条路长度一样、方向相反。问题从「找路」变成「排时间」：M2 只有一个，两车都要在 5~10 这一秒用。',
      map: {
        labels: { M2: '瓶颈' },
        open: ['L2', 'R2'],
        hot: [eid('L2', 'M2'), eid('M2', 'R2')],
        chips: [
          { at: 'L2', text: '车1', tone: 'teal', pos: 'above' },
          { at: 'R2', text: '车2', tone: 'coral', pos: 'above' },
        ],
      },
      panels: [
        {
          title: '两条最短路',
          hint: '先各算各的，谁也不知道对方',
          items: [
            { tag: '车1', text: 'L2 → M2 → R2', right: '5 + 5 = 10 秒', tone: 'teal' },
            { tag: '车2', text: 'R2 → M2 → L2', right: '5 + 5 = 10 秒', tone: 'coral' },
          ],
        },
      ],
      cols: T,
      rows: [
        { label: '车1', cells: [cell('L2'), cell('M2'), cell('R2'), cell('–', 'dim')] },
        { label: '车2', cells: [cell('R2'), cell('M2'), cell('L2'), cell('–', 'dim')] },
        { label: 'M2 占用', cells: [cell('空闲', 'dim'), cell('车1 + 车2', 'hot'), cell('空闲', 'dim'), cell('空闲', 'dim')] },
      ],
      moves: ['冲突：M2 @ [5, 10)'],
    },
    {
      tag: '冲突',
      title: '同一格、同一秒 → 状态不可达',
      note: '在时空 A* 里冲突不是「撞了再改」，而是 (M2, 5) 这个状态在车1 的搜索里根本不存在。状态键是 (格, t)，同一格在 t=0 和 t=5 是两间房。',
      map: {
        labels: { M2: 't=5 撞车' },
        hot: [eid('L2', 'M2'), eid('M2', 'R2')],
        cur: 'M2',
        chips: [
          { at: 'L2', text: '车1 等', tone: 'teal', pos: 'above' },
          { at: 'M2', text: '车2', tone: 'coral', pos: 'above' },
        ],
      },
      panels: [
        {
          title: '预约表 · 谁在什么时候占着 M2',
          hint: '时间是状态的一部分，不是备注',
          items: [
            { tag: 't=0', text: 'M2 空闲', tone: 'muted' },
            { tag: 't=5', text: 'M2 被车2 占住', right: '[5, 10)', tone: 'coral', badge: '冲突' },
            { tag: 't=10', text: 'M2 重新空闲', tone: 'muted' },
          ],
        },
      ],
      cols: T,
      rows: [
        { label: '车1', cells: [cell('L2'), cell('M2 ✕', 'hot'), cell('R2'), cell('–', 'dim')] },
        { label: '车2', cells: [cell('R2'), cell('M2'), cell('L2'), cell('–', 'dim')] },
        { label: 'M2 占用', cells: [cell('空闲', 'dim'), cell('车1 + 车2', 'hot'), cell('空闲', 'dim'), cell('空闲', 'dim')] },
      ],
      moves: ['(M2, 5) 从 OPEN 里删掉'],
    },
    {
      tag: '等待',
      title: '车1 只能等：把 (L2, 5) 当成一个新状态',
      note: '等待不是「额外动作」，是同一格在下一秒的另一条边。时间维展开之后，等 5 秒就是走 5 条自环边 —— 路径长了，但状态空间依然可枚举。',
      map: {
        labels: { L2: '等到 10', M2: '[10, ∞)' },
        open: ['L2', 'M2'],
        cur: 'L2',
        hot: [eid('L2', 'M2')],
        chips: [
          { at: 'L2', text: '车1', tone: 'teal', pos: 'above' },
          { at: 'M2', text: '车2 已过', tone: 'coral', pos: 'above' },
        ],
      },
      panels: [
        {
          title: '预约表 · M2',
          hint: '车2 的占用一旦写进去就不会再撤销',
          items: [
            { tag: '车2', text: 'M2 [5, 10)', right: '已定', tone: 'coral' },
            { tag: '车1', text: 'M2 最早 [10, ∞)', right: '等 5 秒', tone: 'teal' },
          ],
        },
      ],
      cols: T,
      rows: [
        { label: '车1', cells: [cell('L2'), cell('L2 等', 'ok'), cell('M2', 'ok'), cell('R2')] },
        { label: '车2', cells: [cell('R2'), cell('M2'), cell('L2', 'dim'), cell('–', 'dim')] },
        { label: 'M2 占用', cells: [cell('空闲', 'dim'), cell('车2', 'hot'), cell('车1', 'ok'), cell('空闲', 'dim')] },
      ],
      moves: ['(L2, 0) → (L2, 5) → (M2, 10)'],
    },
    {
      tag: '收敛',
      title: '车1 10 秒 + 车2 10 秒 + 等 5 秒 = 25',
      note: '同一组路径，加不加时间维，答案差 5 秒。这就是「时间进状态」的代价与收益：状态数从 9 涨到 9 × 16，换来的是解一定不撞。',
      map: {
        labels: { L2: '起点', R2: '终点' },
        closed: ['L2', 'M2', 'R2'],
        path: ['L2', 'M2', 'R2'],
        chips: [
          { at: 'R2', text: '车1 到达', tone: 'teal', pos: 'above' },
          { at: 'L2', text: '车2 到达', tone: 'coral', pos: 'above' },
        ],
      },
      panels: [
        {
          title: '结果',
          hint: '两条时间表叠在一起，没有任何一格同一秒被两车占用',
          items: [
            { tag: '车1', text: 'L2 等 5 → M2 → R2', right: '15 秒', tone: 'teal' },
            { tag: '车2', text: 'R2 → M2 → L2', right: '10 秒', tone: 'coral' },
            { tag: '状态', text: '9 格 × 16 秒 = 144', right: 'vs 9', tone: 'muted' },
          ],
        },
        {
          title: '数据结构 · 状态多了一维',
          hint: '算法没变，变的是「一个状态长什么样」',
          items: [
            { tag: '状态', text: '(格, 秒) 而不是 格', sub: '同一格在不同秒是两个不同状态，各有一份 g', tone: 'ink' },
            { tag: '记录', text: 'prev[(R2,15)] = (M2,10)', sub: '键和值都多一个时间坐标；回溯照旧：顺着 prev 退，每步带时间', tone: 'teal' },
            { tag: 'CLOSED', text: 'Set<(格, 秒)>', sub: '同样是「弹出即定稿」；本页不涉及重开', tone: 'muted' },
          ],
        },
      ],
      cols: T,
      rows: [
        { label: '车1', cells: [cell('L2'), cell('L2 等', 'ok'), cell('M2', 'ok'), cell('R2', 'ok')] },
        { label: '车2', cells: [cell('R2'), cell('M2'), cell('L2', 'ok'), cell('–', 'dim')] },
        { label: 'M2 占用', cells: [cell('空闲', 'dim'), cell('车2', 'ok'), cell('车1', 'ok'), cell('空闲', 'dim')] },
      ],
      result: { label: '总完工', text: '10 + 15 = 25 秒', right: '无冲突' },
    },
  ]
}

/* ────────────────────────── SIPP ────────────────────────── */
function sipp(): LabStep[] {
  const cols = IDS
  const seg = (id: string) => (id === 'M2' ? '0–5 · 10–∞' : '0–∞')
  const segCells = (hot?: string[]): LabCell[] =>
    cols.map((id) => {
      if (hot?.includes(id)) return cell(seg(id), 'hot')
      return cell(seg(id), id === 'M2' ? 'ok' : 'plain')
    })
  const rows = (hot?: string[]): { label: string; cells: LabCell[] }[] => [
    { label: '安全区间', cells: segCells(hot) },
    { label: '状态数', cells: cols.map((id) => (id === 'M2' ? cell('2', 'ok') : cell('1'))) },
  ]

  return [
    {
      tag: '切区间',
      title: 'M2 被占 [5, 10) → 时间轴切成两段',
      note: '其余 8 格没人占，各自只有一段 [0, ∞)。区间的意义是「这段时间里我待在这格一定安全」，把 16 个时间点压成 2 段。',
      map: {
        labels: { M2: '0–5 · 10–∞' },
        hot: [eid('L2', 'M2'), eid('M2', 'R2')],
        dim: ['L1', 'L3', 'M1', 'M3', 'R1', 'R3'],
        start: 'L2',
        goal: 'R2',
      },
      panels: [
        {
          title: '区间表 · 每格的安全时段',
          hint: '占用是输入，区间是推导出来的',
          items: [
            { tag: 'M2', text: '[0, 5) 可进 · [5, 10) 占用 · [10, ∞) 可进', tone: 'coral' },
            { tag: '其余', text: '8 格都是 [0, ∞) 一整段', tone: 'muted' },
          ],
        },
      ],
      cols,
      rows: rows(['M2']),
      moves: ['M2：1 段 → 2 段'],
    },
    {
      tag: '状态定义',
      title: '状态不再是「格」，是 (格, 区间)',
      note: '9 格 → 10 个状态：M2 有两个安全区间，所以算两个状态；其余 8 格各一个。时间不再是状态的一个坐标，而是区间的一个属性。',
      map: {
        labels: { M2: '×2 状态' },
        open: ['L2', 'M2'],
        dim: ['L1', 'L3', 'M1', 'M3', 'R1', 'R3'],
        start: 'L2',
        goal: 'R2',
      },
      panels: [
        {
          title: '状态清单',
          hint: '每个状态 = 一个格子 + 一段安全区间',
          items: [
            { tag: 'L2', text: '(L2, [0, ∞))', right: '起点', tone: 'teal' },
            { tag: 'M2', text: '(M2, [0, 5))', right: '进不去', tone: 'muted', strike: true },
            { tag: 'M2', text: '(M2, [10, ∞))', right: '能用', tone: 'teal' },
            { tag: 'R2', text: '(R2, [0, ∞))', right: '目标', tone: 'teal' },
          ],
        },
      ],
      cols,
      rows: rows(['M2']),
      moves: ['9 格 → 10 个状态'],
    },
    {
      tag: '搜索',
      title: '从 (L2, [0,∞)) 出发，只能进 M2 的 [10,∞)',
      note: '第一段 [0, 5) 进不去：5 秒正好撞上车2 的占用。区间表在这里省掉了「逐秒试」的过程 —— 一次比较就排除掉一整段时间。',
      map: {
        labels: { L2: '[0, ∞)', M2: '[10, ∞)', R2: '[15, ∞)' },
        path: ['L2', 'M2', 'R2'],
        closed: ['L2', 'M2', 'R2'],
        start: 'L2',
        goal: 'R2',
      },
      panels: [
        {
          title: 'open · 按到达时刻排',
          hint: '状态值 = 最早到达该区间的时间',
          items: [
            { tag: '#0', text: '(L2, [0,∞))  t=0', right: '弹出', tone: 'teal' },
            { tag: '#1', text: '(M2, [10,∞))  t=10', right: '5+5', tone: 'ink' },
            { tag: '#2', text: '(M2, [0,5))  ✕', right: '撞占用', tone: 'coral', strike: true },
            { tag: '#3', text: '(R2, [15,∞))  t=15', right: '目标', tone: 'ink' },
          ],
        },
      ],
      cols,
      rows: rows(['M2']),
      moves: ['(M2,[0,5)) 被剪掉'],
      result: { label: '路径', text: 'L2 → M2 → R2', right: '15 秒（含等 5 秒）' },
    },
    {
      tag: '对比',
      title: '144 个状态 → 10 个',
      note: '时间维展开要 9 格 × 16 秒 = 144 个状态；SIPP 只有 10 个。代价是区间表要随占用动态重切 —— 换个环境就得重算，不能缓存太久。',
      map: {
        labels: { M2: '2 段' },
        dim: ['L1', 'L3', 'M1', 'M3', 'R1', 'R3'],
        start: 'L2',
        goal: 'R2',
      },
      panels: [
        {
          title: '两种建模的规模',
          hint: '同一张图、同一组占用',
          items: [
            { tag: '时空 A*', text: '9 格 × 16 秒', right: '144 状态', tone: 'muted' },
            { tag: 'SIPP', text: '9 格 × 平均 1.1 段', right: '10 状态', tone: 'teal' },
            { tag: '注意', text: '区间一变就要重切，缓存有效期短', tone: 'coral' },
          ],
        },
        {
          title: '数据结构 · 状态换成区间',
          hint: '同一格的安全时间被压成了几段',
          items: [
            { tag: '状态', text: '(格, [t0, t1)) 而不是 (格, 秒)', sub: '一个连续安全区间算一个状态，10 个而不是 144 个', tone: 'ink' },
            { tag: '区间表', text: 'safeIntervals[格] = [[0,5), [5,15)…]', sub: '按占用切，改一格就要重切这张表', tone: 'teal' },
            { tag: '记录', text: 'prev[(R2,[15,∞))] = (M2,[10,∞))', sub: '键和值都是「格 + 区间」；回溯方式不变：仍是顺着 prev 退', tone: 'muted' },
          ],
        },
      ],
      cols,
      rows: rows(['M2']),
      result: { label: '规模', text: '144 → 10 个状态', right: '答案不变' },
    },
  ]
}

export const laneLab: Lab = {
  id: 'astar-lane',
  label: '记录的是线 · 两点两条通道',
  intro:
    '同一对库位之间可能有不止一条通道：主通道 5 秒，叉车慢道 9 秒。只记「从哪个点来」，这两种走法在数据里一模一样；把入边（边的 id）也记下来，才拿得出「到底走了哪条线」。',
  steps: twoLanes(),
}

export const dijkstraLab: Lab = {
  id: 'dijkstra',
  label: '同一段搜索 · 单步数据',
  intro: '从初始化点起，每一步只高亮被改动的格子，最后两步用 prev 把答案捞出来。',
  steps: dijkstra(),
}

export const astarSwapLab: Lab = {
  id: 'astar-swap',
  label: '换个问法 · 目标挪到 R1',
  intro:
    '「先被排到后面的点，后来怎么还会被用上？」把目标从 R2 挪到 R1，这张图上就会真的出现两次改写：M1 从 10 改到 8、R1 从 16 改到 13。看这两步，就能看清「重新入堆」到底长什么样。',
  steps: astarSwap(),
}

export const astarReopenLab: Lab = {
  id: 'astar-reopen',
  label: 'CLOSED 里取回来 · h 不一致时必须重开',
  intro:
    '「有没有情况要从 CLOSED 中取出？」有 —— 只要 h 只可采纳、不满足一致性。这张图只给 R2 一个真实 h，于是 R2 被 h 顶到后面，M2 带着错的值先定稿；等 R2 弹出来才发现 M2 只值 8，只能把它从闭表里捞回来。不重开 16 秒，重开 13 秒。',
  steps: astarReopen(),
}

export const astarLab: Lab = {
  id: 'astar',
  label: '同一张图 · 换成 h 之后的单步数据',
  intro:
    '和 Dijkstra 用同一张图、同一套边：看 f = g + h 怎么改变弹出顺序，为什么只弹 3 个点。右侧同时列出 OPEN 与 CLOSED —— 前者决定先弹谁，后者决定谁不许再改。最后一步「回溯」把 prev 表整个摊开：路径不是从 OPEN 倒推、也不是从 CLOSED 倒推，而是顺着每个点自己记的 prev 走。节点旁边标了网格坐标，表里多一行 h，方便直接核对「h = 3.52×|Δ列| + 2.24×|Δ行|」。下面还有三块：「换个问法」看改小重排，「记录的是线」看同一对点的两条通道，「从 CLOSED 取回来」看 h 不一致时为什么必须重开。',
  steps: astar(),
  extra: [astarSwapLab, laneLab, astarReopenLab],
}

export const spaceTimeLab: Lab = {
  id: 'space-time-astar',
  label: '一张时间表 · 单步数据',
  intro: '时间是状态的一部分：看同一格在不同秒怎么变成两个状态，等待又是怎么被算进路径的。',
  steps: spaceTime().map((st) => ({ ...st, legend: [] })),
}

export const sippLab: Lab = {
  id: 'sipp',
  label: '一张区间表 · 单步数据',
  intro: '把「每秒一个状态」压成「每段一个状态」：看区间怎么切、状态怎么少了 90%。',
  steps: sipp().map((st) => ({ ...st, legend: [] })),
}
