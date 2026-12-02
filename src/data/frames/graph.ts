import { panel, tok, type Frame, type Reel, type Tok } from './kit'
import { EDGES, NODES, allNodes, chip, eid, mapEdges, mapHead, node, pathEdges } from './map'

/* ────────────────────────── 共用件 ──────────────────────────
 * 堆用真的二叉数组堆跑，面板显示的就是数组真实顺序
 * （顺带说明：堆数组不是有序的，只有堆顶有序）。
 */
export type HI = { node: string; d: number; f?: number }

export function heapPush(a: HI[], v: HI) {
  a.push(v)
  let i = a.length - 1
  while (i > 0) {
    const p = (i - 1) >> 1
    if (a[p].d <= a[i].d) break
    const tmp = a[p]
    a[p] = a[i]
    a[i] = tmp
    i = p
  }
}

export function heapPop(a: HI[]) {
  const top = a[0]
  const last = a.pop()!
  if (a.length) {
    a[0] = last
    let i = 0
    for (;;) {
      const l = i * 2 + 1
      const r = l + 1
      let m = i
      if (l < a.length && a[l].d < a[m].d) m = l
      if (r < a.length && a[r].d < a[m].d) m = r
      if (m === i) break
      const tmp = a[m]
      a[m] = a[i]
      a[i] = tmp
      i = m
    }
  }
  return top
}

const START = 'L2'
const GOAL = 'R2'
const P = { x: 500, y: 14, w: 388, h: 348 }
const H = 376

const fmt = (d: number) => (d === Infinity ? '∞' : String(d))

function nodeRow(
  dist: Record<string, number>,
  closed: Set<string>,
  heap: HI[],
  extra?: string,
): Tok[] {
  return allNodes((id) => ({
    tone: closed.has(id) ? 'dark' : heap.some((h) => h.node === id) ? 'teal' : id === extra ? 'coral' : 'white',
    sub: `d=${fmt(dist[id])}`,
  }))
}

function heapRow(heap: HI[], label: (h: HI) => string): Tok[] {
  return heap.slice(0, 9).map((it, i) =>
    tok({
      id: `h-${it.node}-${it.d}`,
      x: P.x + 16,
      y: 58 + i * 31,
      w: P.w - 32,
      h: 27,
      text: label(it),
      tag: `#${i}`,
      tone: i === 0 ? 'teal' : 'white',
      align: 'left',
      fs: 11.5,
    }),
  )
}

function staleRow(list: HI[]): Tok[] {
  return list.map((it, i) =>
    tok({
      id: `st-${it.node}-${it.d}`,
      x: P.x + 16,
      y: 312 + i * 24,
      w: 220,
      h: 20,
      text: `${it.node}  d=${it.d}`,
      tag: '废',
      tone: 'muted',
      strike: true,
      align: 'left',
      fs: 10,
      dash: true,
    }),
  )
}

/* ────────────────────────── Dijkstra ────────────────────────── */
function dijkstraReel(): Reel {
  const dist: Record<string, number> = {}
  const prev: Record<string, string | null> = {}
  for (const n of NODES.map((x) => x.id)) {
    dist[n] = Infinity
    prev[n] = null
  }
  dist[START] = 0

  const heap: HI[] = []
  const closed = new Set<string>()
  const stale: HI[] = []
  const frames: Frame[] = []

  const push = (nodeId: string, d: number) => {
    const v = { node: nodeId, d }
    heapPush(heap, v)
  }

  push(START, 0)

  frames.push({
      cap: '初始化：起点 L2 的 d=0，其余 8 个点先记成 ∞。',
      sub: '堆里只有起点；没进过堆的点，连「候选」都还不是',
      tr: 1,
      dyn: [...nodeRow(dist, closed, heap), ...heapRow(heap, (h) => `${h.node}  d=${h.d}`)],
  })

  while (heap.length) {
    const top = heapPop(heap)

    if (top.d > dist[top.node]) {
      stale.push(top)
      frames.push({
        cap: `弹出 ${top.node}（d=${top.d}）—— 但它已经被改成 ${dist[top.node]} 了，这是废条目。`,
        sub: '懒删除：不主动从堆里删旧值，弹出来时比一下 dist 就丢；堆会大一点，换来每次更新 O(1)',
        tr: 3,
        dyn: [...nodeRow(dist, closed, heap), ...heapRow(heap, (h) => `${h.node}  d=${h.d}`), ...staleRow(stale)],
      })
      continue
    }

    closed.add(top.node)

    if (top.node === GOAL) {
      const chain: string[] = []
      for (let at: string | null = GOAL; at; at = prev[at]) chain.push(at)
      chain.reverse()
      const left = heap.map((h) => `${h.node} ${h.d}`).join('、')
      frames.push({
        cap: `弹出 ${GOAL}（d=${dist[GOAL]}）—— 出队即定稿，搜索停。`,
        sub: `堆里还剩 ${left}，都 ≥ ${dist[GOAL]}，翻不了盘；路径靠 prev 回溯：${chain.join(' ← ')}`,
        tr: 4,
        dyn: [...nodeRow(dist, closed, heap), ...heapRow(heap, (h) => `${h.node}  d=${h.d}`), ...staleRow(stale)],
        edges: pathEdges(chain).map((id) => ({ id, tone: 'teal' as const })),
      })
      break
    }

    const ups: string[] = []
    const hot = EDGES.filter(([a, b]) => a === top.node || b === top.node)

    for (const [a, b, w] of hot) {
      const nb = a === top.node ? b : a
      if (closed.has(nb)) continue
      const nd = dist[top.node] + w
      if (nd < dist[nb]) {
        const before = dist[nb]
        dist[nb] = nd
        prev[nb] = top.node
        push(nb, nd)
        ups.push(`${nb} ${before === Infinity ? '∞' : before}→${nd}`)
      }
    }

    frames.push({
      cap: `弹出 ${top.node}（d=${top.d}），定稿，开始松弛它的 ${hot.length} 条边。`,
      sub: ups.length ? `有改进：${ups.join('、')}` : '邻点都没有更便宜的走法，纯弹出',
      tr: top.node === START ? 2 : top.node === 'M2' ? 3 : undefined,
      dyn: [...nodeRow(dist, closed, heap, top.node), ...heapRow(heap, (h) => `${h.node}  d=${h.d}`), ...staleRow(stale)],
      edges: hot.map(([a, b]) => ({ id: eid(a, b), tone: 'coral' as const })),
    })
  }

  return {
    h: H,
    base: [...mapHead('圆点 = 路口，连线 = 通道，边上的数字 = 通过要几秒'), ...allNodes(), ...panel(P.x, P.y, P.w, P.h, '优先队列 · 二叉堆数组', '数组不是有序的，只有堆顶有序')],
    edges: mapEdges(),
    frames,
  }
}

/* ────────────────────────── A* ────────────────────────── */
const UNIT = 50
const hOf = (id: string) => {
  const a = node(id)
  const b = node(GOAL)
  return Math.round(((Math.abs(a.x - b.x) + Math.abs(a.y - b.y)) / UNIT) * 10) / 10
}

function astarReel(): Reel {
  const g: Record<string, number> = {}
  const closed = new Set<string>()
  for (const id of ['L1', 'L2', 'L3', 'M1', 'M2', 'M3', 'R1', 'R2', 'R3']) g[id] = Infinity
  g[START] = 0

  const heap: HI[] = []
  const frames: Frame[] = []
  const pushA = (nodeId: string) => {
    const f = (g[nodeId] ?? Infinity) + hOf(nodeId)
    heapPush(heap, { node: nodeId, d: f, f })
  }

  const rows = (extra?: string): Tok[] =>
    allNodes((id) => ({
      tone: closed.has(id) ? 'dark' : heap.some((h) => h.node === id) ? 'teal' : id === extra ? 'coral' : 'white',
      sub: g[id] === Infinity ? '∞' : `f=${Math.round((g[id] + hOf(id)) * 10) / 10}`,
    }))

  const line = (h: HI) => `${h.node}  g=${g[h.node]}  f=${h.d}`

  pushA(START)
  frames.push({
    cap: `起点 f = g0 + h7.0 = 7.0。h 是到 R2 的曼哈顿距离 ÷ 50。`,
    sub: 'h 不高估，所以 g+h 是「这条路乐观总价」的下界',
    tr: 1,
    dyn: [...rows(), ...heapRow(heap, line)],
  })

  while (heap.length) {
    const top = heapPop(heap)
    if (top.d > (g[top.node] ?? Infinity) + hOf(top.node)) continue
    closed.add(top.node)

    if (top.node === GOAL) {
      frames.push({
        cap: `弹出 R2：f=10，h=0，所以 g=10。一共只弹了 3 个点。`,
        sub: '同一张图 Dijkstra 要弹 7 个 —— 少掉的 4 次，就是 h 把搜索拉向目标省下来的',
        tr: 4,
        dyn: [
          ...rows(),
          ...heapRow(heap, line),
          tok({
            id: 'cnt',
            x: P.x + 16,
            y: 292,
            w: P.w - 32,
            h: 30,
            text: '弹出 3 个点 · Dijkstra 同一张图要 7 个',
            tone: 'teal',
            solid: true,
            align: 'left',
            fs: 10,
          }),
        ],
        edges: pathEdges(['L2', 'M2', 'R2']).map((id) => ({ id, tone: 'teal' as const })),
      })
      break
    }

    const ups: string[] = []
    for (const [a, b, w] of EDGES.filter(([a, b]) => a === top.node || b === top.node)) {
      const nb = a === top.node ? b : a
      if (closed.has(nb)) continue
      if (g[top.node] + w < g[nb]) {
        g[nb] = g[top.node] + w
        pushA(nb)
        ups.push(`${nb} g=${g[nb]} f=${Math.round((g[nb] + hOf(nb)) * 10) / 10}`)
      }
    }

    frames.push({
      cap: `弹出 ${top.node}（f=${top.d}）：${ups.length ? '发现更便宜的走法' : '没有改进'}。`,
      sub: ups.length
        ? ups.join('、') + ' —— f 沿路径不减，会变的只有 g'
        : '堆里同 f 时先弹 g 大的（走得更深），扩展数能降一个数量级',
      tr: top.node === START ? 2 : 3,
      dyn: [...rows(top.node), ...heapRow(heap, line)],
      edges: EDGES.filter(([a, b]) => a === top.node || b === top.node).map(([a, b]) => ({
        id: eid(a, b),
        tone: 'coral' as const,
      })),
    })
  }

  return {
    h: H,
    base: [
      ...mapHead('同一张图：Dijkstra 弹 7 个点，A* 只弹 3 个'),
      ...allNodes(),
      ...panel(P.x, P.y, P.w, P.h, '优先队列 · 按 f 排', 'f 相同时先弹 g 大的（tie-break）'),
    ],
    edges: mapEdges(),
    frames,
  }
}

/* ────────────────────────── 时空 A* ────────────────────────── */
function spaceTimeReel(): Reel {
  const base = [
    ...mapHead('两车要穿过唯一的瓶颈 M2，反向对开'),
    ...allNodes((id) => ({ tone: id === 'M2' ? 'coral' : 'white' })),
    ...panel(P.x, P.y, P.w, P.h, '预约表 · 谁在什么时候占着 M2', '时间是状态的一部分，不是备注'),
    tok({ id: 'pl1', x: P.x + 16, y: 92, w: 356, h: 18, kind: 'text', text: '车1  L2 → M2 → R2   10 秒', tone: 'muted', fs: 10, align: 'left' }),
    tok({ id: 'pl2', x: P.x + 16, y: 116, w: 356, h: 18, kind: 'text', text: '车2  R2 → M2 → L2   10 秒', tone: 'muted', fs: 10, align: 'left' }),
    tok({ id: 'res', x: P.x + 16, y: 156, w: 356, h: 16, kind: 'text', text: '预约表：M2 暂无占用', tone: 'muted', fs: 10, align: 'left' }),
    tok({ id: 'blk', x: P.x + 16, y: 182, w: 356, h: 26, text: '空闲', tone: 'white', dash: true, align: 'left', fs: 10 }),
    tok({ id: 'sum', x: P.x + 16, y: 246, w: 356, h: 44, text: '问题：两车都要过 5~10 这一秒', tone: 'coral', align: 'left', fs: 10.5 }),
  ]
  const clock = (t: string) =>
    tok({ id: 'clock', x: P.x + 16, y: P.y + 26, w: 120, h: 16, kind: 'text', text: `时钟 ${t}`, tone: 'coral', fs: 10, align: 'left' })

  const path1 = pathEdges(['L2', 'M2', 'R2']).map((id) => ({ id, tone: 'teal' as const }))
  const path2 = pathEdges(['R2', 'M2', 'L2']).map((id) => ({ id, tone: 'coral' as const, dashed: true }))

  return {
    h: H,
    base,
    edges: mapEdges(),
    frames: [
      {
        cap: '车1 L2→R2、车2 R2→L2，各自最短路都是 L2–M2–R2，代价 10。',
        sub: '两条路长度一样、方向相反，问题从「找路」变成「排时间」',
        tr: 1,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'M2' ? 'coral' : 'white' })),
          chip('c1', node('L2'), '车1', 'teal', { dx: -14 }),
          chip('c2', node('R2'), '车2', 'coral', { dx: 14 }),
          clock('t=0'),
        ],
        edges: [...path1, ...path2],
      },
      {
        cap: 't=0：搜索从 (L2,0) 与 (R2,0) 出发，两个状态互不知道对方。',
        sub: '状态键是 (格, t)：同一格在 t=0 和 t=5 是两间房',
        tr: 2,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'L2' || id === 'R2' ? 'teal' : id === 'M2' ? 'coral' : 'white' })),
          chip('c1', node('L2'), '车1', 'teal', { dx: -14 }),
          chip('c2', node('R2'), '车2', 'coral', { dx: 14 }),
          clock('t=0'),
        ],
        edges: [...path1, ...path2],
      },
      {
        cap: 't=5：车2 先规划，占住 (M2, 5~10)；车1 想进 M2，那个状态直接不可达。',
        sub: '冲突在搜索里不是「撞了再改」，是「这个格子此刻不存在」',
        tr: 2,
        dyn: [
          ...allNodes((id) => ({
            tone: id === 'M2' ? 'dark' : id === 'L2' ? 'coral' : id === 'R2' ? 'teal' : 'white',
            sub: id === 'M2' ? '车2' : undefined,
          })),
          chip('c1', node('L2'), '车1 · 等', 'coral', { dx: -14 }),
          chip('c2', node('M2'), '车2', 'coral', { dx: 14 }),
          clock('t=5'),
          tok({ id: 'res', x: P.x + 16, y: 156, w: 356, h: 16, kind: 'text', text: '预约表：M2 [5,10) = 车2', tone: 'coral', fs: 10, align: 'left' }),
          tok({ id: 'blk', x: P.x + 16, y: 182, w: 356, h: 26, text: 'M2  占用  [5, 10)  车2', tone: 'coral', align: 'left', fs: 10.5, tag: '✕' }),
        ],
        edges: [{ id: eid('L2', 'M2'), tone: 'coral', dashed: true }, { id: eid('M2', 'R2'), tone: 'coral' }],
      },
      {
        cap: 't=10：车2 离开 M2 到 L2，车1 才进 M2 —— 代价从 10 变成 20。',
        sub: '多出来的 10 秒就是「等待」，它是解的一部分，不是浪费',
        tr: 3,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'M2' ? 'dark' : id === 'L2' ? 'teal' : 'white' })),
          chip('c1', node('M2'), '车1', 'teal', { dx: -14 }),
          chip('c2', node('L2'), '车2', 'coral', { dx: 14 }),
          clock('t=10'),
          tok({ id: 'res', x: P.x + 16, y: 156, w: 356, h: 16, kind: 'text', text: '预约表：M2 [10,15) = 车1', tone: 'teal', fs: 10, align: 'left' }),
          tok({ id: 'blk', x: P.x + 16, y: 182, w: 356, h: 26, text: 'M2  占用  [10, 15)  车1', tone: 'teal', align: 'left', fs: 10.5, tag: '✓' }),
        ],
        edges: [{ id: eid('M2', 'R2'), tone: 'teal' }],
      },
      {
        cap: 't=20：车1 到 R2，两车都到达，总耗时 20（原计划 10）。',
        sub: '同一张图、同一套边，只因为多了一辆车，代价翻倍 —— 这就是多车规划为什么不能各算各的',
        tr: 4,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'R2' ? 'dark' : id === 'L2' ? 'teal' : 'white' })),
          chip('c1', node('R2'), '车1', 'teal', { dx: -14 }),
          chip('c2', node('L2'), '车2', 'coral', { dx: 14 }),
          clock('t=20'),
          tok({ id: 'res', x: P.x + 16, y: 156, w: 356, h: 16, kind: 'text', text: '两车都到达', tone: 'teal', fs: 10, align: 'left' }),
          tok({ id: 'blk', x: P.x + 16, y: 182, w: 356, h: 26, text: '车1 20 秒 · 车2 10 秒', tone: 'teal', align: 'left', fs: 10.5 }),
        ],
        edges: pathEdges(['L2', 'M2', 'R2']).map((id) => ({ id, tone: 'teal' as const })),
      },
    ],
  }
}

/* ────────────────────────── SIPP ────────────────────────── */
function sippReel(): Reel {
  const base = [
    ...mapHead('同一张图，把「每一秒」压成「每一段空档」'),
    ...allNodes((id) => ({ tone: id === 'M2' ? 'coral' : 'white' })),
    ...panel(P.x, P.y, P.w, P.h, 'M2 的区间表 · 每个区间只存最早到达', '状态数 = 格数 × 区间数，不是 格数 × 时间'),
    tok({ id: 'cnt', x: P.x + 16, y: 210, w: 356, h: 40, text: '9 格 × 20 秒 = 180 个状态', tone: 'muted', align: 'left', fs: 10.5 }),
  ]

  const rows = (items: [string, string, string][]): Tok[] =>
    items.map(([tag, text, sub], i) =>
      tok({
        id: `iv-${tag}`,
        x: P.x + 16,
        y: 56 + i * 34,
        w: P.w - 32,
        h: 28,
        text,
        sub,
        tag,
        align: 'left',
        fs: 10.5,
        tone: i === 0 ? 'muted' : 'white',
      }),
    )

  return {
    h: H,
    base,
    edges: mapEdges(),
    frames: [
      {
        cap: 'M2 只在 t=5~10 被车2 占着，其余时间都是空的。',
        sub: '逐秒展开（时空 A*）会为 M2 建 20 个状态，其中 15 个的后续完全一样',
        tr: 1,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'M2' ? 'coral' : 'white' })),
          ...rows([
            ['t0', 'M2  空', '车2 还没进来'],
            ['t5', 'M2  被车2 占', 't = 5 ~ 9'],
            ['t10', 'M2  空', '车2 已到 L2'],
          ]),
        ],
        edges: [{ id: eid('M2', 'M1'), tone: 'muted' }],
      },
      {
        cap: '合并：M2 只有两段「能待」的区间 —— [0,5) 和 [10,∞)。',
        sub: '同一段空档里的 t=0、t=1、t=2 后续一模一样，压成一个状态，只记最早到达',
        tr: 2,
        dyn: [
          ...allNodes((id) => ({
            tone: id === 'M2' ? 'teal' : 'white',
            sub: id === 'M2' ? '2 段' : undefined,
          })),
          ...rows([
            ['A', 'M2’  [0, 5)', 'entry = ∞（车1 到不了这么早）'],
            ['B', 'M2’’ [10, ∞)', 'entry = 10'],
          ]),
          tok({ id: 'cnt', x: P.x + 16, y: 210, w: 356, h: 40, text: '压成 9 格 × 2 段 = 18 个状态', tone: 'teal', align: 'left', fs: 10.5 }),
        ],
        edges: [{ id: eid('M2', 'M1'), tone: 'teal' }],
      },
      {
        cap: '车1 到 M2 只可能落在区间 B，记一个数：entry = 10。',
        sub: '「t=10 到」和「t=11 到」在 SIPP 里是同一个状态 —— 这就是压缩的来源',
        tr: 3,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'M2' ? 'dark' : id === 'L2' ? 'white' : 'white' })),
          chip('c1', node('M2'), '车1', 'teal', { dx: -14 }),
          ...rows([
            ['A', 'M2’  [0, 5)', 'entry = ∞'],
            ['B', 'M2’’ [10, ∞)', 'entry = 10  ← 车1 落在这里'],
          ]),
        ],
        edges: pathEdges(['L2', 'M2']).map((id) => ({ id, tone: 'teal' as const })),
      },
      {
        cap: '状态数从 9×20 = 180 降到 9×2 = 18，答案不变。',
        sub: '代价：加一条约束会在区间中间插一刀（[10,∞) 变 [10,12)、[13,∞)），区间编号全要重建',
        tr: 4,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'M2' ? 'dark' : 'white' })),
          ...rows([
            ['A', 'M2’  [0, 5)', 'entry = ∞'],
            ['B', 'M2’’ [10, 12)  [13, ∞)', '插一刀 → 两段，编号变了'],
          ]),
          tok({ id: 'cnt', x: P.x + 16, y: 210, w: 356, h: 40, text: '180 → 18 个状态，答案不变', tone: 'teal', solid: true, align: 'left', fs: 10.5 }),
          tok({
            id: 'split',
            x: P.x + 16,
            y: 266,
            w: 356,
            h: 34,
            kind: 'text',
            text: '只有 M2 这一格的区间被重切，其余 8 格原样不动',
            tone: 'muted',
            fs: 9.4,
            align: 'left',
          }),
        ],
        edges: mapEdges()
          .filter((e) => e.id === eid('M2', 'M1'))
          .map((e) => ({ id: e.id, tone: 'coral' as const })),
      },
    ],
  }
}

export const graphReels: Record<string, () => Reel> = {
  dijkstra: dijkstraReel,
  astar: astarReel,
  'space-time-astar': spaceTimeReel,
  sipp: sippReel,
}
