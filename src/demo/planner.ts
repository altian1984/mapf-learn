export type Cell = { x: number; y: number }

/** 工厂里的工位：单通道路网末端的取放货点 */
export type Station = { id: string; label: string; cell: Cell }

export type AgentSpec = {
  name: string
  color: string
  start: Cell
  goal: Cell
}

export type Scenario = {
  id: string
  name: string
  blurb: string
  width: number
  height: number
  obstacles: Cell[]
  agents: AgentSpec[]
  stations?: Station[]
}

export type PlanStep = {
  name: string
  color: string
  length: number
  waits: number
  note: string
}

export type PlanResult = {
  paths: Cell[][]
  makespan: number
  soc: number
  log: PlanStep[]
  ok: boolean
  expanded: number
}

const DIRS: Cell[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
]

class MinHeap<T> {
  private data: T[] = []
  private less: (a: T, b: T) => boolean
  constructor(less: (a: T, b: T) => boolean) {
    this.less = less
  }
  get size() {
    return this.data.length
  }
  push(value: T) {
    this.data.push(value)
    this.up(this.data.length - 1)
  }
  pop(): T | undefined {
    if (this.data.length === 0) return undefined
    const top = this.data[0]
    const last = this.data.pop()!
    if (this.data.length > 0) {
      this.data[0] = last
      this.down(0)
    }
    return top
  }
  private up(i: number) {
    while (i > 0) {
      const p = (i - 1) >> 1
      if (!this.less(this.data[i], this.data[p])) break
      ;[this.data[i], this.data[p]] = [this.data[p], this.data[i]]
      i = p
    }
  }
  private down(i: number) {
    for (;;) {
      let s = i
      const l = i * 2 + 1
      const r = l + 1
      if (l < this.data.length && this.less(this.data[l], this.data[s])) s = l
      if (r < this.data.length && this.less(this.data[r], this.data[s])) s = r
      if (s === i) break
      ;[this.data[i], this.data[s]] = [this.data[s], this.data[i]]
      i = s
    }
  }
}

function cellKey(x: number, y: number, t: number) {
  return `${x},${y},${t}`
}

function edgeKey(x: number, y: number, nx: number, ny: number, t: number) {
  return `${x},${y}>${nx},${ny}@${t}`
}

function manhattan(a: Cell, b: Cell) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
}

/**
 * 从目标点做一次 BFS，得到每个可走格子到目标的「路网距离」。
 * 判断一辆车是不是在往回走，看这个距离比看曼哈顿距离准：
 * 单通道巷子里绕一个 L 形弯，曼哈顿距离会先变大，但那不是倒车。
 */
function distanceField(
  width: number,
  height: number,
  blocked: Uint8Array,
  goal: Cell,
): Int32Array {
  const dist = new Int32Array(width * height).fill(-1)
  const start = goal.y * width + goal.x
  if (start < 0 || start >= dist.length || blocked[start]) return dist
  dist[start] = 0
  const queue = [start]
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head]
    const x = cur % width
    const y = (cur - x) / width
    for (const d of DIRS) {
      if (d.x === 0 && d.y === 0) continue
      const nx = x + d.x
      const ny = y + d.y
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
      const next = ny * width + nx
      if (blocked[next] || dist[next] >= 0) continue
      dist[next] = dist[cur] + 1
      queue.push(next)
    }
  }
  return dist
}

/** 路径里「离目标更远」的步数：这才是真的往回走（倒车让位、出死胡同） */
function countRetreats(path: Cell[], width: number, dist: Int32Array) {
  let n = 0
  for (let t = 1; t < path.length; t++) {
    const before = dist[path[t - 1].y * width + path[t - 1].x]
    const after = dist[path[t].y * width + path[t].x]
    if (before >= 0 && after > before) n++
  }
  return n
}

/**
 * 方案怎么比：先比「最晚到达」，再比「一共倒了几步」。
 * 时间权重远大于后退权重，所以不会为了少倒一步而白白绕远；
 * 但同样快的时候，它会挑那条不用倒车的 —— 比「先挤过去再倒回来」好看。
 *
 * 这条偏好在搜索内部也生效：时空 A* 的代价是「时间 × 大权重 + 后退步数」，
 * 于是同一个到达时间下，车会选原地等，而不是先冲进窄道再退出来。
 */
const TIME_WEIGHT = 1000
const RETREAT_WEIGHT = 1

/**
 * 「让位要趁早」的微调项（不打乱上面的两级比较）。
 * 让开一步和先在路口等着、等对方贴到车头再挪开，耗时完全一样，
 * 不加这一项时搜索会挑后者 —— 画面上就是「一直杵在路口，最后一秒才闪」。
 * 这里给「让位那一步发生的时刻」加一点点价，越晚越贵，
 * 于是同样的方案会变成「还没碰面就先退进货位等着，对方过去了再出来」。
 */
const EARLY_YIELD = 0.0002

function spaceTimeAStar(
  width: number,
  height: number,
  blocked: Uint8Array,
  start: Cell,
  goal: Cell,
  dist: Int32Array,
  reserved: Set<string>,
  edges: Set<string>,
  maxT: number,
): { path: Cell[] | null; expanded: number } {
  type Node = {
    x: number
    y: number
    t: number
    back: number
    /** 让位步发生时刻的累计值：同样要退，退得早的更便宜 */
    early: number
    f: number
    p: number
  }
  const nodes: Node[] = []
  const best = new Map<string, number>()
  const open = new MinHeap<number>((i, j) =>
    nodes[i].f === nodes[j].f ? nodes[i].t > nodes[j].t : nodes[i].f < nodes[j].f,
  )

  /** 到目标的剩余路网步数；不可达给一个很大的值，让这条路自然落选 */
  const h = (x: number, y: number) => {
    const d = dist[y * width + x]
    return d < 0 ? 1e6 : d
  }

  /** 代价 = 时间 × 大权重 + 后退步数（+ 让位时刻的微调），用来在同样快慢的解里挑不倒车、早让路的 */
  const keyOf = (t: number, back: number, early: number) =>
    t * TIME_WEIGHT + back * RETREAT_WEIGHT + early * EARLY_YIELD

  const push = (x: number, y: number, t: number, back: number, early: number, p: number) => {
    const k = cellKey(x, y, t)
    const value = keyOf(t, back, early)
    const prev = best.get(k)
    if (prev !== undefined && prev <= value) return
    best.set(k, value)
    const idx = nodes.length
    nodes.push({ x, y, t, back, early, f: value + h(x, y) * TIME_WEIGHT, p })
    open.push(idx)
  }

  if (reserved.has(cellKey(start.x, start.y, 0))) return { path: null, expanded: 0 }
  push(start.x, start.y, 0, 0, 0, -1)

  let expanded = 0
  while (open.size > 0) {
    const idx = open.pop()!
    const cur = nodes[idx]
    const k = cellKey(cur.x, cur.y, cur.t)
    if (best.get(k) !== keyOf(cur.t, cur.back, cur.early)) continue
    expanded++
    if (cur.x === goal.x && cur.y === goal.y) {
      const path: Cell[] = []
      let i = idx
      while (i >= 0) {
        path.push({ x: nodes[i].x, y: nodes[i].y })
        i = nodes[i].p
      }
      path.reverse()
      return { path, expanded }
    }
    if (cur.t >= maxT) continue
    for (const d of DIRS) {
      const nx = cur.x + d.x
      const ny = cur.y + d.y
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
      if (blocked[ny * width + nx]) continue
      const nt = cur.t + 1
      if (reserved.has(cellKey(nx, ny, nt))) continue
      if (d.x !== 0 || d.y !== 0) {
        if (
          edges.has(edgeKey(cur.x, cur.y, nx, ny, cur.t)) ||
          edges.has(edgeKey(nx, ny, cur.x, cur.y, cur.t))
        ) {
          continue
        }
      }
      const retreat = h(nx, ny) > h(cur.x, cur.y)
      push(nx, ny, nt, cur.back + (retreat ? 1 : 0), cur.early + (retreat ? nt : 0), idx)
    }
  }
  return { path: null, expanded }
}

function occupy(path: Cell[], reserved: Set<string>, edges: Set<string>, maxT: number) {
  for (let t = 0; t < path.length; t++) {
    reserved.add(cellKey(path[t].x, path[t].y, t))
    if (t > 0) {
      const a = path[t - 1]
      const b = path[t]
      if (a.x !== b.x || a.y !== b.y) {
        edges.add(edgeKey(a.x, a.y, b.x, b.y, t - 1))
        edges.add(edgeKey(b.x, b.y, a.x, a.y, t - 1))
      }
    }
  }
  const goal = path[path.length - 1]
  for (let t = path.length; t <= maxT; t++) {
    reserved.add(cellKey(goal.x, goal.y, t))
  }
}

function countWaits(path: Cell[]) {
  let waits = 0
  for (let i = 1; i < path.length; i++) {
    if (path[i].x === path[i - 1].x && path[i].y === path[i - 1].y) waits++
  }
  return waits
}

function pad(paths: Array<Cell[] | undefined>, makespan: number) {
  return paths.map((path) => {
    if (!path || path.length === 0 || path.some((cell) => !cell)) return []
    const next = path.map((cell) => ({ x: cell.x, y: cell.y }))
    const last = next[next.length - 1]
    while (next.length <= makespan) next.push({ x: last.x, y: last.y })
    return next
  })
}

function pathsAreUsable(paths: Cell[][], agentCount: number) {
  return (
    paths.length === agentCount &&
    paths.every((path) => path.length > 0 && path.every((cell) => Number.isFinite(cell?.x) && Number.isFinite(cell?.y)))
  )
}

export function hasConflict(paths: Cell[][]) {
  const horizon = Math.max(...paths.map((p) => p.length))
  for (let t = 0; t < horizon; t++) {
    const at = paths.map((p) => p[Math.min(t, p.length - 1)])
    for (let i = 0; i < at.length; i++) {
      for (let j = i + 1; j < at.length; j++) {
        if (at[i].x === at[j].x && at[i].y === at[j].y) return true
        if (t === 0) continue
        const pi = paths[i][Math.min(t - 1, paths[i].length - 1)]
        const pj = paths[j][Math.min(t - 1, paths[j].length - 1)]
        if (pi.x === at[j].x && pi.y === at[j].y && pj.x === at[i].x && pj.y === at[i].y) {
          if (pi.x !== at[i].x || pi.y !== at[i].y) return true
        }
      }
    }
  }
  return false
}

function planOrder(
  scenario: Scenario,
  order: number[],
  blocked: Uint8Array,
  fields: Int32Array[],
  maxT: number,
): PlanResult | null {
  const reserved = new Set<string>()
  const edges = new Set<string>()
  const paths: Cell[][] = Array(scenario.agents.length)
  const log: PlanStep[] = []
  let expanded = 0

  for (const idx of order) {
    const agent = scenario.agents[idx]
    const { path, expanded: n } = spaceTimeAStar(
      scenario.width,
      scenario.height,
      blocked,
      agent.start,
      agent.goal,
      fields[idx],
      reserved,
      edges,
      maxT,
    )
    expanded += n
    if (!path) return null
    occupy(path, reserved, edges, maxT)
    paths[idx] = path
    const waits = countWaits(path)
    const direct = fields[idx][agent.start.y * scenario.width + agent.start.x]
    const extra = path.length - 1 - (direct >= 0 ? direct : manhattan(agent.start, agent.goal))
    const retreats = countRetreats(path, scenario.width, fields[idx])
    const note =
      order.indexOf(idx) === 0
        ? '先规划，走自己的最短路'
        : retreats > 0 && waits > 0
          ? `等待 ${waits} 步，并退让 ${retreats} 步让别人先过`
          : retreats > 0
            ? `退让 ${retreats} 步，先让别的车过去`
            : waits > 0 && extra > waits
              ? `等待 ${waits} 步，并多绕 ${extra - waits} 步`
              : waits > 0
                ? `原地等待 ${waits} 步，让已占用的格子空出来`
                : extra > 0
                  ? `绕行 ${extra} 步，避开已被占用的格子`
                  : '没有撞上前面的车，按最短路走'
    log.push({
      name: agent.name,
      color: agent.color,
      length: path.length - 1,
      waits,
      note,
    })
  }

  const makespan = Math.max(...paths.map((p) => p.length - 1))
  const soc = paths.reduce((sum, p) => sum + (p.length - 1), 0)
  return {
    paths: pad(paths, makespan),
    makespan,
    soc,
    log,
    ok: true,
    expanded,
  }
}

function permutations(n: number): number[][] {
  const out: number[][] = []
  const used = Array(n).fill(false)
  const cur: number[] = []
  const walk = () => {
    if (cur.length === n) {
      out.push(cur.slice())
      return
    }
    for (let i = 0; i < n; i++) {
      if (used[i]) continue
      used[i] = true
      cur.push(i)
      walk()
      cur.pop()
      used[i] = false
    }
  }
  walk()
  return out
}

function ordersToTry(scenario: Scenario) {
  const n = scenario.agents.length
  const id = scenario.agents.map((_, i) => i)
  const byLen = [...id].sort(
    (a, b) =>
      manhattan(scenario.agents[b].start, scenario.agents[b].goal) -
      manhattan(scenario.agents[a].start, scenario.agents[a].goal),
  )
  const orders = [id, byLen, [...byLen].reverse()]
  for (let r = 1; r < n; r++) orders.push([...id.slice(r), ...id.slice(0, r)])
  if (n <= 4) orders.push(...permutations(n))
  const seen = new Set<string>()
  return orders.filter((order) => {
    const key = order.join(',')
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * 一组方案里挑哪一组：先看最晚到达，再看一共倒了几步。
 * 单通道里「谁先走」换个顺序，时长能差好几步，倒车的次数更是从十几次掉到一两次，
 * 所以不再像以前那样「排出第一组能用的就收工」。
 */
function planScore(result: PlanResult, width: number, fields: Int32Array[]) {
  let retreats = 0
  result.paths.forEach((path, i) => {
    retreats += countRetreats(path, width, fields[i])
  })
  return result.makespan * TIME_WEIGHT + retreats * RETREAT_WEIGHT
}

export function planScenario(scenario: Scenario): PlanResult {
  const longest = Math.max(
    ...scenario.agents.map((a) => manhattan(a.start, a.goal)),
    1,
  )
  const maxT = Math.min(90, Math.max(28, longest * scenario.agents.length + 12))
  const orders = ordersToTry(scenario)
  const blocked = new Uint8Array(scenario.width * scenario.height)
  for (const o of scenario.obstacles) blocked[o.y * scenario.width + o.x] = 1
  // 每个车的目标点做一次 BFS，既是启发函数，也是判断「有没有在倒车」的尺子
  const fields = scenario.agents.map((a) =>
    distanceField(scenario.width, scenario.height, blocked, a.goal),
  )

  let best: PlanResult | null = null
  let bestScore = Infinity
  for (const order of orders) {
    const result = planOrder(scenario, order, blocked, fields, maxT)
    if (!result) continue
    const score = planScore(result, scenario.width, fields)
    if (score < bestScore) {
      best = result
      bestScore = score
    }
  }

  if (!best || !pathsAreUsable(best.paths, scenario.agents.length) || hasConflict(best.paths)) {
    return {
      paths: scenario.agents.map((a) => [a.start]),
      makespan: 0,
      soc: 0,
      log: [],
      ok: false,
      expanded: 0,
    }
  }
  return best
}

const COLORS = ['#d97757', '#1f6a6b', '#b8860b', '#3d5a80', '#7a4e68', '#3f6b4a']
const NAMES = ['甲', '乙', '丙', '丁', '戊', '己']
const STATION_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']
/** 兜底工厂地图的种子：六车工位任务可解 */
const FALLBACK_FACTORY_SEED = 20261203

function posKey(x: number, y: number) {
  return `${x},${y}`
}

function makeRng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0x100000000
  }
}

/** 通道以外的格子都是货架/设备 */
function complement(width: number, height: number, corridor: Set<string>): Cell[] {
  const cells: Cell[] = []
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!corridor.has(posKey(x, y))) cells.push({ x, y })
    }
  }
  return cells
}

/** 单通道货架网：横竖各几条 1 格宽的巷道，交叉处自然连通 */
function singleLaneAisles(
  width: number,
  height: number,
  aisleXs: number[],
  aisleYs: number[],
): Cell[] {
  const corridor = new Set<string>()
  for (const x of aisleXs) {
    for (let y = 0; y < height; y++) corridor.add(posKey(x, y))
  }
  for (const y of aisleYs) {
    for (let x = 0; x < width; x++) corridor.add(posKey(x, y))
  }
  return complement(width, height, corridor)
}

/** 上下两条 1 格宽通道，靠两条竖井连通：过井口要挑一个、还得排队 */
function twinShaftAisles(
  width: number,
  height: number,
  y0: number,
  y1: number,
  shaftXs: number[],
): Cell[] {
  const corridor = new Set<string>()
  for (let x = 0; x < width; x++) {
    corridor.add(posKey(x, y0))
    corridor.add(posKey(x, y1))
  }
  for (const shaftX of shaftXs) {
    for (let y = y0; y <= y1; y++) corridor.add(posKey(shaftX, y))
  }
  return complement(width, height, corridor)
}

function degreeOf(corridor: Set<string>, cell: Cell) {
  let degree = 0
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]
  for (const [dx, dy] of dirs) {
    if (corridor.has(posKey(cell.x + dx, cell.y + dy))) degree++
  }
  return degree
}

/**
 * 工厂单通道路网：一条主干道，主千道两侧长出若干支路，
 * 部分支路末端再横着分叉一层；每个叶子端头放一个工位。
 * 四台车各自从自己的工位出发，把货送到下一个工位（环状任务）。
 */
export function buildFactory(seed: number): Scenario | null {
  const rand = makeRng(seed)
  const width = 21
  const height = 13
  const midY = 6
  const corridor = new Set<string>()

  const dig = (x: number, y: number) => {
    if (x < 1 || y < 1 || x > width - 2 || y > height - 2) return false
    corridor.add(posKey(x, y))
    return true
  }

  for (let x = 1; x <= width - 2; x++) dig(x, midY)

  const slots = [2, 5, 8, 11, 14, 17]
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[slots[i], slots[j]] = [slots[j], slots[i]]
  }

  const tips: Cell[] = []

  for (const bx of slots) {
    const dir = rand() < 0.5 ? -1 : 1
    const len = 2 + Math.floor(rand() * 3)
    let tipY = midY
    for (let k = 1; k <= len; k++) {
      const y = midY + dir * k
      if (!dig(bx, y)) break
      tipY = y
    }
    if (tipY === midY) continue

    // 支路末端再横着分叉一层，分叉同样是 1 格宽；撞到已有通道就退化成一截直线
    const side = rand() < 0.5 ? -1 : 1
    const subLen = 2 + Math.floor(rand() * 2)
    const run: Cell[] = []
    for (let k = 1; k <= subLen; k++) {
      const x = bx + side * k
      if (x < 1 || x > width - 2) break
      if (corridor.has(posKey(x, tipY))) break
      run.push({ x, y: tipY })
    }

    if (run.length >= 2) {
      for (const cell of run) corridor.add(posKey(cell.x, cell.y))
      tips.push(run[run.length - 1])
    } else {
      tips.push({ x: bx, y: tipY })
    }
  }

  // 只保留真正的端头（度为 1）当工位，保证车停在工位上不会堵住别人
  const leaves = tips.filter((cell) => degreeOf(corridor, cell) === 1)
  if (leaves.length < 4) return null

  leaves.sort((a, b) => a.x - b.x || a.y - b.y)
  const stations: Station[] = leaves.map((cell, i) => ({
    id: `st-${i}`,
    label: STATION_LABELS[i] ?? String(i + 1),
    cell,
  }))

  const order = stations.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  // 工位多就多派几台车：至少 4 台，最多 6 台（正好用满配色和名字）
  const count = Math.min(6, leaves.length)
  const picked = order.slice(0, count)

  const agents: AgentSpec[] = picked.map((from, i) => {
    const to = picked[(i + 1) % picked.length]
    return {
      name: NAMES[i],
      color: COLORS[i],
      start: stations[from].cell,
      goal: stations[to].cell,
    }
  })

  return {
    id: `random-${seed}`,
    name: '工位搬运',
    blurb: `单通道工厂路网：一条主干道，两侧生出支路，支路末端还会再分叉；车只能在这条单通道上走。${count} 台车各自从工位取货，送到下一个工位，会车只能靠支路避让或原地等待。`,
    width,
    height,
    obstacles: complement(width, height, corridor),
    stations,
    agents,
  }
}

const factoryPreset = buildFactory(FALLBACK_FACTORY_SEED)

export const scenarios: Scenario[] = [
  {
    id: 'cross',
    name: '路口抢行',
    blurb:
      '四条纵巷、四条横巷织成十六个路口，每个交叉点都是十字路口；六台车同时横穿、竖穿、斜穿，谁先过、谁在哪个路口等，全得算。',
    width: 21,
    height: 15,
    obstacles: singleLaneAisles(21, 15, [2, 7, 12, 17], [2, 6, 10, 13]),
    agents: [
      { name: '甲', color: COLORS[0], start: { x: 2, y: 6 }, goal: { x: 17, y: 6 } },
      { name: '乙', color: COLORS[1], start: { x: 17, y: 6 }, goal: { x: 2, y: 6 } },
      { name: '丙', color: COLORS[2], start: { x: 7, y: 2 }, goal: { x: 7, y: 13 } },
      { name: '丁', color: COLORS[3], start: { x: 12, y: 13 }, goal: { x: 12, y: 2 } },
      { name: '戊', color: COLORS[4], start: { x: 2, y: 13 }, goal: { x: 17, y: 10 } },
      { name: '己', color: COLORS[5], start: { x: 17, y: 2 }, goal: { x: 2, y: 2 } },
    ],
  },
  {
    id: 'aisle',
    name: '单通道货架',
    blurb:
      '六条纵巷、四条横巷，全是 1 格宽，没有第二条车道；六台车在货架缝里对着开，错车只能靠路口让、或者退回上一个格子。',
    width: 21,
    height: 13,
    obstacles: singleLaneAisles(21, 13, [0, 4, 8, 12, 16, 20], [0, 4, 8, 12]),
    agents: [
      { name: '甲', color: COLORS[0], start: { x: 0, y: 4 }, goal: { x: 20, y: 4 } },
      { name: '乙', color: COLORS[1], start: { x: 20, y: 4 }, goal: { x: 0, y: 4 } },
      { name: '丙', color: COLORS[2], start: { x: 0, y: 8 }, goal: { x: 20, y: 8 } },
      { name: '丁', color: COLORS[3], start: { x: 20, y: 8 }, goal: { x: 0, y: 8 } },
      { name: '戊', color: COLORS[4], start: { x: 4, y: 0 }, goal: { x: 16, y: 12 } },
      { name: '己', color: COLORS[5], start: { x: 16, y: 12 }, goal: { x: 4, y: 0 } },
    ],
  },
  {
    id: 'gap',
    name: '双窄口会车',
    blurb:
      '上下两条 1 格宽通道只靠两个井口连通，井口一次只容得下一台车；六台车从两头往对面跑，得先挑一个井口，再排队钻过去。',
    width: 19,
    height: 9,
    obstacles: twinShaftAisles(19, 9, 1, 7, [5, 13]),
    agents: [
      { name: '甲', color: COLORS[0], start: { x: 1, y: 1 }, goal: { x: 17, y: 7 } },
      { name: '乙', color: COLORS[1], start: { x: 17, y: 1 }, goal: { x: 1, y: 7 } },
      { name: '丙', color: COLORS[2], start: { x: 1, y: 7 }, goal: { x: 17, y: 1 } },
      { name: '丁', color: COLORS[3], start: { x: 17, y: 7 }, goal: { x: 1, y: 1 } },
      { name: '戊', color: COLORS[4], start: { x: 9, y: 1 }, goal: { x: 5, y: 7 } },
      { name: '己', color: COLORS[5], start: { x: 9, y: 7 }, goal: { x: 13, y: 1 } },
    ],
  },
  ...(factoryPreset ? [{ ...factoryPreset, id: 'factory', name: '单通道工厂' }] : []),
]

/**
 * 随机四车 = 随机生成一张单通道工厂路网，并给四台车派「工位到工位」的搬运任务。
 * 生成出来若排不出无冲突路径（单通道会车失败），就换下一个种子，兜底用固定种子。
 */
export function randomScenario(seed = Date.now()): Scenario {
  for (let attempt = 0; attempt < 12; attempt++) {
    const candidate = buildFactory(seed + attempt * 7919)
    if (!candidate) continue
    if (planScenario(candidate).ok) return candidate
  }
  return buildFactory(FALLBACK_FACTORY_SEED) ?? buildFactory(20261116)!
}
