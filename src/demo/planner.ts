export type Cell = { x: number; y: number }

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

function spaceTimeAStar(
  width: number,
  height: number,
  blocked: Uint8Array,
  start: Cell,
  goal: Cell,
  reserved: Set<string>,
  edges: Set<string>,
  maxT: number,
): { path: Cell[] | null; expanded: number } {
  type Node = { x: number; y: number; t: number; g: number; f: number; p: number }
  const nodes: Node[] = []
  const best = new Map<string, number>()
  const open = new MinHeap<number>((i, j) =>
    nodes[i].f === nodes[j].f ? nodes[i].g > nodes[j].g : nodes[i].f < nodes[j].f,
  )

  const push = (x: number, y: number, t: number, g: number, p: number) => {
    const k = cellKey(x, y, t)
    const prev = best.get(k)
    if (prev !== undefined && prev <= g) return
    best.set(k, g)
    const idx = nodes.length
    nodes.push({ x, y, t, g, f: g + manhattan({ x, y }, goal), p })
    open.push(idx)
  }

  if (reserved.has(cellKey(start.x, start.y, 0))) return { path: null, expanded: 0 }
  push(start.x, start.y, 0, 0, -1)

  let expanded = 0
  while (open.size > 0) {
    const idx = open.pop()!
    const cur = nodes[idx]
    const k = cellKey(cur.x, cur.y, cur.t)
    if (best.get(k) !== cur.g) continue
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
      push(nx, ny, nt, cur.g + 1, idx)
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
  maxT: number,
): PlanResult | null {
  const blocked = new Uint8Array(scenario.width * scenario.height)
  for (const o of scenario.obstacles) blocked[o.y * scenario.width + o.x] = 1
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
      reserved,
      edges,
      maxT,
    )
    expanded += n
    if (!path) return null
    occupy(path, reserved, edges, maxT)
    paths[idx] = path
    const waits = countWaits(path)
    const extra = path.length - 1 - manhattan(agent.start, agent.goal)
    const note =
      order.indexOf(idx) === 0
        ? '先规划，走自己的最短路'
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

export function planScenario(scenario: Scenario): PlanResult {
  const longest = Math.max(
    ...scenario.agents.map((a) => manhattan(a.start, a.goal)),
    1,
  )
  const maxT = Math.min(90, Math.max(28, longest * scenario.agents.length + 12))
  const orders = ordersToTry(scenario)

  let best: PlanResult | null = null
  for (const order of orders) {
    const result = planOrder(scenario, order, maxT)
    if (!result) continue
    best = result
    break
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

function shelves(width: number, height: number, cols: number[], rows: number[]): Cell[] {
  const cells: Cell[] = []
  for (const x of cols) {
    for (const y of rows) {
      if (x >= 0 && y >= 0 && x < width && y < height) cells.push({ x, y })
    }
  }
  return cells
}

export const scenarios: Scenario[] = [
  {
    id: 'cross',
    name: '四车对穿',
    blurb: '空地上两两对向，后规划的车必须等待或绕行。',
    width: 13,
    height: 11,
    obstacles: [],
    agents: [
      { name: '甲', color: COLORS[0], start: { x: 1, y: 5 }, goal: { x: 11, y: 5 } },
      { name: '乙', color: COLORS[1], start: { x: 11, y: 5 }, goal: { x: 1, y: 5 } },
      { name: '丙', color: COLORS[2], start: { x: 6, y: 1 }, goal: { x: 6, y: 9 } },
      { name: '丁', color: COLORS[3], start: { x: 6, y: 9 }, goal: { x: 6, y: 1 } },
    ],
  },
  {
    id: 'aisle',
    name: '货架巷道',
    blurb: '货架把路切成巷道，车只能沿通道错车。',
    width: 16,
    height: 11,
    obstacles: shelves(
      16,
      11,
      [2, 3, 6, 7, 10, 11],
      [1, 2, 3, 7, 8, 9],
    ),
    agents: [
      { name: '甲', color: COLORS[0], start: { x: 1, y: 5 }, goal: { x: 14, y: 5 } },
      { name: '乙', color: COLORS[1], start: { x: 14, y: 5 }, goal: { x: 1, y: 5 } },
      { name: '丙', color: COLORS[2], start: { x: 1, y: 0 }, goal: { x: 14, y: 10 } },
      { name: '丁', color: COLORS[3], start: { x: 14, y: 0 }, goal: { x: 1, y: 10 } },
      { name: '戊', color: COLORS[4], start: { x: 4, y: 10 }, goal: { x: 8, y: 0 } },
    ],
  },
  {
    id: 'gap',
    name: '窄口会车',
    blurb: '上下两条通道只靠一个窄口连通，车要排队通过。',
    width: 15,
    height: 7,
    obstacles: [
      ...shelves(15, 7, [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14], [3]),
      ...shelves(15, 7, [0, 14], [1, 2, 4, 5]),
    ],
    agents: [
      { name: '甲', color: COLORS[0], start: { x: 1, y: 1 }, goal: { x: 13, y: 5 } },
      { name: '乙', color: COLORS[1], start: { x: 13, y: 1 }, goal: { x: 1, y: 5 } },
      { name: '丙', color: COLORS[2], start: { x: 1, y: 5 }, goal: { x: 13, y: 1 } },
      { name: '丁', color: COLORS[3], start: { x: 13, y: 5 }, goal: { x: 1, y: 1 } },
    ],
  },
]

export function randomScenario(seed = Date.now()): Scenario {
  const width = 14
  const height = 10
  const obstacles = shelves(width, height, [3, 4, 8, 9], [2, 3, 6, 7])
  const blocked = new Set(obstacles.map((c) => `${c.x},${c.y}`))
  const free: Cell[] = []
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!blocked.has(`${x},${y}`)) free.push({ x, y })
    }
  }
  let s = seed >>> 0
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0x100000000
  }
  const pick = (taken: Set<string>) => {
    const pool = free.filter((c) => !taken.has(`${c.x},${c.y}`))
    return pool[Math.floor(rand() * pool.length)]
  }
  const taken = new Set<string>()
  const agents: AgentSpec[] = []
  for (let i = 0; i < 4; i++) {
    const start = pick(taken)
    taken.add(`${start.x},${start.y}`)
    const goal = pick(taken)
    taken.add(`${goal.x},${goal.y}`)
    agents.push({
      name: ['甲', '乙', '丙', '丁'][i],
      color: COLORS[i],
      start,
      goal,
    })
  }
  return {
    id: `random-${seed}`,
    name: '随机四车',
    blurb: '随机起点和终点，规划器自己找一组不冲突的顺序。',
    width,
    height,
    obstacles,
    agents,
  }
}
