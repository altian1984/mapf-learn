/**
 * 单步数据面板的通用数据结构。
 *
 * 一类东西是「一张表」：cols 是列头，rows 是若干行，每个格子单独定色
 * （dist/prev、代价矩阵、基因串、入度表都是它）。
 * 另一类是「一个队列」：panels 里的条目列表，tag 显示 #0/① 之类的序号
 * （二叉堆、OPEN/FOCAL、约束树、拍卖日志都是它）。
 *
 * 这样 11 个算法共用同一个渲染器，只是喂进去的 Step 不同。
 */

export type CellTone = 'hot' | 'ok' | 'dim' | 'plain'

export type LabCell = { text: string; tone?: CellTone }

export type LabRow = { label: string; cells: LabCell[] }

export type LabItem = {
  tag?: string
  text: string
  right?: string
  /** 第二行小字 */
  sub?: string
  tone?: 'teal' | 'coral' | 'ink' | 'muted'
  strike?: boolean
  dash?: boolean
  badge?: string
}

export type LabPanel = {
  title: string
  hint?: string
  items: LabItem[]
  empty?: string
}

export type LabChip = {
  at: string
  text: string
  tone?: 'teal' | 'coral' | 'ink'
  /** 1 = 贴在点的右侧，-1 = 左侧 */
  dir?: -1 | 1
  /** above = 贴在圆点右上角（不压连线），优先于 dir */
  pos?: 'above'
  dy?: number
  solid?: boolean
}

/** 分配类特有的「候选虚线」：车 → 任务 */
export type LabCand = { a: string; b: string; label?: string; tone?: 'teal' | 'coral' | 'muted'; /** 标签沿线位置 0~1，默认 0.5 */ t?: number }

export type LabMap = {
  /** 节点下方的小字，key = 节点 id */
  labels?: Record<string, string>
  /** 在节点上方标出网格坐标，例如 (0,1) —— 用来核对 h 的算法 */
  coords?: boolean
  /** 边线上标出边的 id（a7 · 5），强调「记录的是线」 */
  edgeIds?: boolean
  /** 额外并行的通道：同一对点之间可以画第二条线（叉车主通道 / 慢道） */
  lanes?: LabLane[]
  /** 指定高亮哪几条边（不给就用 path 的边） */
  pathArcs?: string[]
  closed?: string[]
  open?: string[]
  cur?: string | null
  dead?: string | null
  hot?: string[]
  dim?: string[]
  path?: string[]
  chips?: LabChip[]
  /** 只画这几个点（分配类用四角） */
  only?: string[]
  cands?: LabCand[]
  start?: string
  goal?: string
  /** 地图下方一行小字 */
  caption?: string
}

/** 并行通道：和 ARCS 里的边同一套 id，只是不在地图默认的 12 条里 */
export type LabLane = { id: string; a: string; b: string; w: number; label?: string; tone?: 'teal' | 'coral' | 'muted' }

export type LabStep = {
  tag: string
  tagTone?: 'teal' | 'coral' | 'soft'
  title: string
  note: string
  /** 省略或 null = 这一步没有地图，只用面板 + 表格 */
  map?: LabMap | null
  panels?: LabPanel[]
  cols?: string[]
  rows?: LabRow[]
  /** 本步改动，一条一个 chip */
  moves?: string[]
  result?: { label?: string; text: string; right?: string }
  legend?: ('closed' | 'open' | 'unseen' | 'cur' | 'car' | 'task' | 'badge')[]
}

export type Lab = {
  id: string
  label: string
  intro: string
  steps: LabStep[]
  /** 同一页里的第二块演示（比如 A* 换个起终点再看一遍） */
  extra?: Lab[]
}
