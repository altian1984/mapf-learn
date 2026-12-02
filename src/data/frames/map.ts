/**
 * 一张共用的「标准点线地图」。
 *
 * 全部算法都在同一张图上演示：
 *   · 圆点 = 路口 / 库位（节点）
 *   · 连线 = 通道（边）
 *   · 边上的数字 = 通过这条通道要几秒（代价）
 *
 * 地图形状刻意做成「哑铃」：左右两条纵向通道，只在 M2 一处贯通。
 * 于是同一张图既能演示单车的松弛与绕行，也能演示多车在唯一瓶颈处抢行。
 */
import { tok, type Edge, type Tok, type Tone } from './kit'

/** 节点半径（像素） */
export const R = 25

export type MapNode = {
  id: string
  x: number
  y: number
  /** 网格坐标：列 0/1/2、行 0/1/2（行从下往上，方便和 h 的算法对上） */
  col: number
  row: number
}

/** 9 个节点：左列 L / 中列 M / 右列 R，各 3 层。x 每格 176px、y 每格 112px */
export const NODES: MapNode[] = [
  { id: 'L1', x: 92, y: 100, col: 0, row: 2 },
  { id: 'L2', x: 92, y: 212, col: 0, row: 1 },
  { id: 'L3', x: 92, y: 324, col: 0, row: 0 },
  { id: 'M1', x: 268, y: 100, col: 1, row: 2 },
  { id: 'M2', x: 268, y: 212, col: 1, row: 1 },
  { id: 'M3', x: 268, y: 324, col: 1, row: 0 },
  { id: 'R1', x: 444, y: 100, col: 2, row: 2 },
  { id: 'R2', x: 444, y: 212, col: 2, row: 1 },
  { id: 'R3', x: 444, y: 324, col: 2, row: 0 },
]

/** 12 条边。括号里是通行代价（秒），全部 ≥ 曼哈顿下界，启发函数不会高估 */
export const EDGES: [string, string, number][] = [
  ['L1', 'L2', 3],
  ['L2', 'L3', 3],
  ['M1', 'M2', 3],
  ['M2', 'M3', 3],
  ['R1', 'R2', 3],
  ['R2', 'R3', 3],
  ['L2', 'M2', 5],
  ['M2', 'R2', 5],
  ['L1', 'M1', 7],
  ['M1', 'R1', 8],
  ['L3', 'M3', 5],
  ['M3', 'R3', 6],
]

/**
 * 边 = 一条通道，有自己的 id（a1…a12）。
 * 记录「从哪条边来」比记录「从哪个点来」更细：同一对点之间可以并两条线（主通道 / 叉车慢道），
 * 只记点就把这个区别丢了。见 labSearch.ts 里「两条线」那块演示。
 */
export type Arc = { id: string; a: string; b: string; w: number; lane?: string }

export const ARCS: Arc[] = EDGES.map(([a, b, w], i) => ({ id: `a${i + 1}`, a, b, w }))

export function arcById(id: string): Arc | undefined {
  return ARCS.find((x) => x.id === id)
}

export function arcsOf(id: string): Arc[] {
  return ARCS.filter((x) => x.a === id || x.b === id)
}

/** 两点之间可能有多条线，默认取最快的那条 */
export function arcBetween(a: string, b: string): Arc | undefined {
  return ARCS.filter((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a)).sort((m, n) => m.w - n.w)[0]
}

export const coordOf = (id: string) => {
  const n = node(id)
  return `(${n.col},${n.row})`
}

export const MAP_W = 500
export const MAP_H = 352

export function node(id: string): MapNode {
  const n = NODES.find((x) => x.id === id)
  if (!n) throw new Error(`no node ${id}`)
  return n
}

/** 边的 id（与绘制时一致）。一对点只有一条线时就是它；多条时返回最快的那条 */
export function eid(a: string, b: string) {
  return arcBetween(a, b)?.id ?? ''
}

/** 路径 → 边的 id 列表（用于高亮走过的边） */
export function pathEdges(path: string[]) {
  const out: string[] = []
  for (let i = 0; i < path.length - 1; i++) out.push(eid(path[i], path[i + 1]))
  return out.filter(Boolean)
}

/** 路径 → 边对象列表（带 id 与代价，用来把「走了哪条线」写出来） */
export function pathArcs(path: string[]) {
  const out: Arc[] = []
  for (let i = 0; i < path.length - 1; i++) {
    const e = arcBetween(path[i], path[i + 1])
    if (e) out.push(e)
  }
  return out
}

/** 两个节点之间按比例取点（0 = a，1 = b） */
export function lerp(a: string, b: string, t: number) {
  const A = node(a)
  const B = node(b)
  return { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t }
}

/** 一个节点令牌（圆心对齐节点坐标，距离/代价写在圆下方） */
export function nodeTok(id: string, o: Partial<Tok> = {}): Tok {
  const n = node(id)
  return tok({
    id: `n-${id}`,
    x: n.x - R,
    y: n.y - R,
    w: R * 2,
    h: R * 2,
    kind: 'node',
    text: id,
    fs: 15,
    subFs: 11,
    bold: true,
    ...o,
  })
}

/** 9 个节点一次画全 */
export function allNodes(state: (id: string) => Partial<Tok> = () => ({})): Tok[] {
  return NODES.map((n) => nodeTok(n.id, state(n.id)))
}

/** 全部边，权重标在线的侧面 */
export function mapEdges(): Edge[] {
  return ARCS.map(({ id, a, b, w }) => {
    const A = node(a)
    const B = node(b)
    const vert = Math.abs(A.x - B.x) < 1
    return {
      id,
      a: `n-${a}`,
      b: `n-${b}`,
      label: String(w),
      tone: 'muted' as Tone,
      pad: R + 4,
      arrow: false,
      labelDx: vert ? 12 : 0,
      labelDy: vert ? 0 : -8,
    }
  })
}

/** 车辆标记：贴在节点上方（同一节点两车时用 dx 分开） */
export function chip(
  id: string,
  at: { x: number; y: number },
  text: string,
  tone: Tone,
  o: { dx?: number; dy?: number; w?: number } = {},
): Tok {
  const w = o.w ?? 42
  return tok({
    id,
    x: at.x - w / 2 + (o.dx ?? 0),
    y: at.y - R - 24 + (o.dy ?? 0),
    w,
    h: 18,
    kind: 'chip',
    text,
    tone,
    solid: true,
    fs: 9,
  })
}

/** 地图标题 + 图例（所有图共用同一条说法） */
export function mapHead(sub: string): Tok[] {
  return [
    tok({ id: 'mapTitle', x: 40, y: 16, w: 420, h: 14, kind: 'text', text: '标准点线地图 · 仓库主干网', tone: 'muted', fs: 9, align: 'left' }),
    tok({ id: 'mapSub', x: 40, y: 32, w: 440, h: 13, kind: 'text', text: sub, tone: 'muted', fs: 8.4, align: 'left' }),
  ]
}
