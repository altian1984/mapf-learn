/**
 * 四向穿梭车演示的时间轴模型。
 *
 * 只做一件事：给定时刻 t，算出「车在哪、托盘在哪、哪个库位有货、当前在干什么」。
 * 全部是纯函数，没有副作用，也不依赖动画帧——所以暂停、拖动、单文件离线播放都稳。
 *
 * 库型（俯视一层，典型四向车库）：
 *
 *   r=0   ──────────── 提升机 ──────────   ← 电梯口横路（出入库主路）
 *         ███ ███ ███  │  ███ ███ ███      A 段（2 排，每排 10 深，左右进出）
 *         ███ ███ ███  │  ███ ███ ███
 *   r=3   ────────────── 中间横路 ────────
 *         ███ ███ ███  │  ███ ███ ███      B 段
 *         ███ ███ ███  │  ███ ███ ███
 *   r=6   ────────────── 中间横路 ────────
 *         ███ ███ ███  │  ███ ███ ███      C 段
 *         ███ ███ ███  │  ███ ███ ███
 *   r=9   ────────────── 底部横路 ────────
 *        c=0          c=11            c=22
 *
 * 结构：
 *  · 竖路三条：c=0（左边界）、c=11（中间主路，接电梯口）、c=22（右边界）
 *  · 横路四条：r=0（电梯口）、r=3、r=6、r=9
 *  · 储位区 2 列 × 3 段 = 6 大块，每块 10 深 × 2 排 = 20 个库位，全库 120 个
 *  · 每块的左右两侧都是竖路，所以货位只能「左右方向进出」——车沿竖路走到行口，
 *    再横着扎进去，扎多深就是第几个深度位。不会斜穿，也不会压别的托盘。
 */

export type Cell = { c: number; r: number }

/** 每块深度（左右方向的库位数） */
export const DEPTH = 10
/** 竖路所在列 */
export const AISLE_C = [0, 11, 22]
/** 横路所在行 */
export const CROSS_R = [0, 3, 6, 9]
export const TOTAL_C = 23
export const TOTAL_R = 10
/** 六排货架（3 段 × 2 排，中间用横路隔开） */
export const RACK_ROWS = [1, 2, 4, 5, 7, 8]
/** 货位列：中间主路两侧各 10 列 */
export const SLOT_COLS = [...Array.from({ length: DEPTH }, (_, i) => i + 1), ...Array.from({ length: DEPTH }, (_, i) => i + 12)]

/** 提升机 / 出入库口：坐在电梯口横路上，就在中间主路顶端 */
export const LIFT: Cell = { c: 11, r: 0 }

export type Block = {
  /** 段字母 A/B/C */
  band: string
  /** 左 / 右 */
  side: 'L' | 'R'
  /** 块号，如 A-L */
  id: string
  c0: number
  c1: number
  r0: number
  r1: number
  /** 段内第几段（0..2） */
  b: number
}

const BAND_ROWS: [number, number][] = [
  [1, 2],
  [4, 5],
  [7, 8],
]

export const BLOCKS: Block[] = BAND_ROWS.flatMap(([r0, r1], b) =>
  (
    [
      ['L', 1, 10],
      ['R', 12, 21],
    ] as const
  ).map(([side, c0, c1]) => ({
    band: 'ABC'[b],
    side,
    id: `${'ABC'[b]}-${side}`,
    c0,
    c1,
    r0,
    r1,
    b,
  })),
)

export const SLOT_TOTAL = SLOT_COLS.length * RACK_ROWS.length

export function isRoad(c: number, r: number) {
  return AISLE_C.includes(c) || CROSS_R.includes(r)
}

export function isSlot(c: number, r: number) {
  return !isRoad(c, r) && SLOT_COLS.includes(c) && RACK_ROWS.includes(r)
}

/** 深度位：从主路那一侧数第几个货位（1 最深靠主路，10 最靠外侧） */
export function depthOfCol(c: number) {
  return c <= DEPTH ? 11 - c : c - 11
}

/** 库位编号：块号 + 深度两位，例如 B-R-07（B 段右块，第 7 个深度位） */
export function slotLabel(c: number, r: number) {
  const b = BLOCKS.find((k) => c >= k.c0 && c <= k.c1 && r >= k.r0 && r <= k.r1)
  return `${b ? b.id : '?-?'}-${String(depthOfCol(c)).padStart(2, '0')}`
}

/** 某个库位归属哪一块，给文案用 */
export function blockOf(c: number, r: number) {
  return BLOCKS.find((k) => c >= k.c0 && c <= k.c1 && r >= k.r0 && r <= k.r1) ?? null
}

export function keyOf(c: number, r: number) {
  return `${c},${r}`
}

export type JobKind = 'out' | 'in'

export type JobSpec = {
  id: string
  kind: JobKind
  c: number
  r: number
  pallet: string
}

export const JOBS: JobSpec[] = [
  { id: 'T-1041', kind: 'in', c: 3, r: 1, pallet: 'PLT-9025' },
  { id: 'T-1042', kind: 'out', c: 17, r: 2, pallet: 'PLT-8842' },
  { id: 'T-1043', kind: 'in', c: 14, r: 4, pallet: 'PLT-9031' },
  { id: 'T-1044', kind: 'out', c: 6, r: 7, pallet: 'PLT-7719' },
  { id: 'T-1045', kind: 'in', c: 20, r: 8, pallet: 'PLT-9044' },
]

/** 初始占用：确定性伪随机，八成满，跟真实现场一个观感 */
function fill(c: number, r: number) {
  let h = (c * 73856093) ^ (r * 19349663)
  h = (h ^ (h >>> 13)) * 1274126177
  return ((h ^ (h >>> 16)) >>> 0) % 100 < 82
}

const INITIAL: Set<string> = new Set(
  SLOT_COLS.flatMap((c) => RACK_ROWS.flatMap((r) => (fill(c, r) ? [keyOf(c, r)] : []))),
)
// 出库源位必须有货、入库目标位必须空着——否则演示就自相矛盾了
for (const job of JOBS) {
  const k = keyOf(job.c, job.r)
  if (job.kind === 'out') INITIAL.add(k)
  else INITIAL.delete(k)
}

/** 动作时长（秒）。一格 ≈ 0.13 s，看着比真实节拍快，但比例是对的 */
export const CELL_SEC = 0.13
const LIFT_SEC = 0.7
const DROP_SEC = 0.7
const FEED_SEC = 0.9
const SEND_SEC = 0.9

/* ── 路网 ─────────────────────────────────────────────────────────
 * 节点 = 路格 / 货位格；边 = 真实能走的一步。
 *  · 竖路上可以上下，也可以横向拐进货位或横路
 *  · 横路上可以左右，但只有和竖路交叉时才允许上下（否则就是从横路翻进货架）
 *  · 货位之间只能横着走（左右进出），不能竖着串门
 * 所以最短路必然是「竖路走一段 → 横向扎进去几格」，结构上不可能穿货架。
 */
function inside(p: Cell) {
  return p.c >= 0 && p.c < TOTAL_C && p.r >= 0 && p.r < TOTAL_R
}

function neighbours(p: Cell): Cell[] {
  const { c, r } = p
  const out: Cell[] = []
  const vertical = AISLE_C.includes(c)

  if (isRoad(c, r)) {
    out.push({ c: c - 1, r }, { c: c + 1, r })
    if (vertical) out.push({ c, r: r - 1 }, { c, r: r + 1 })
  } else if (isSlot(c, r)) {
    // 左右进出：同排横向可以走，一步都不许上下
    out.push({ c: c - 1, r }, { c: c + 1, r })
  }

  return out.filter(inside).filter((q) => isRoad(q.c, q.r) || isSlot(q.c, q.r))
}

/** 最短路：竖路上下 + 横路横移 + 扎进货位 */
export function route(from: Cell, to: Cell): Cell[] {
  const start = keyOf(from.c, from.r)
  const goal = keyOf(to.c, to.r)
  if (start === goal) return [{ ...from }]

  const prev = new Map<string, string>()
  const seen = new Set([start])
  const queue: Cell[] = [{ ...from }]

  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head]
    const curKey = keyOf(cur.c, cur.r)
    for (const nb of neighbours(cur)) {
      const k = keyOf(nb.c, nb.r)
      if (seen.has(k)) continue
      seen.add(k)
      prev.set(k, curKey)
      if (k === goal) {
        const path: Cell[] = [nb]
        let back = curKey
        while (back !== start) {
          const [bc, br] = back.split(',').map(Number)
          path.push({ c: bc, r: br })
          back = prev.get(back) ?? start
        }
        path.push({ ...from })
        return path.reverse()
      }
      queue.push(nb)
    }
  }
  return [{ ...from }]
}

/** 这趟路有没有走横路换列（给文案用） */
function usedCross(path: Cell[]) {
  return path.some((p) => CROSS_R.includes(p.r) && p.r !== 0)
}

/** 这趟路扎进去多深（给文案用） */
function depthOf(path: Cell[]) {
  let d = 0
  for (const p of path) if (isSlot(p.c, p.r)) d = Math.max(d, depthOfCol(p.c))
  return d
}

export type StepKind = 'move' | 'lift' | 'drop' | 'feed' | 'send'

export type Step = {
  job: number
  kind: StepKind
  t0: number
  t1: number
  /** move 才有：含起点的整条格子序列 */
  path: Cell[] | null
  at: Cell
  phase: string
  detail: string
  /** 进入这一步之前，全程累计已走格数 */
  cellsBefore: number
}

export type JobRun = {
  spec: JobSpec
  t0: number
  t1: number
  slot: Cell
  pickupAt: Cell
  placeAt: Cell
  liftStart: number
  liftEnd: number
  dropEnd: number
  feedStart: number | null
  sendStart: number | null
  cells: number
  viaCross: boolean
  depth: number
}

export type Timeline = {
  steps: Step[]
  runs: JobRun[]
  events: { t: number; key: string; add: boolean }[]
  total: number
}

export function buildTimeline(): Timeline {
  const steps: Step[] = []
  const runs: JobRun[] = []
  const events: Timeline['events'] = []
  let t = 0
  let cellsBefore = 0
  /** 车在电梯口待命 */
  let pos: Cell = { ...LIFT }

  JOBS.forEach((spec, idx) => {
    const slot: Cell = { c: spec.c, r: spec.r }
    const pickupAt = spec.kind === 'out' ? slot : LIFT
    const placeAt = spec.kind === 'out' ? LIFT : slot
    const t0 = t
    let cells = 0
    let feedStart: number | null = null
    let sendStart: number | null = null

    // 空车先到位，提升机再把托盘送下来，然后才顶升——顺序反了现场就是撞托盘
    const goPickup = route(pos, pickupAt)
    if (goPickup.length > 1) {
      const n = goPickup.length - 1
      steps.push({
        job: idx,
        kind: 'move',
        t0: t,
        t1: t + n * CELL_SEC,
        path: goPickup,
        at: pickupAt,
        phase: '空车行驶',
        detail:
          spec.kind === 'out'
            ? `沿主路去 ${slotLabel(spec.c, spec.r)}（第 ${depthOf(goPickup)} 深）`
            : '回电梯口接货',
        cellsBefore,
      })
      t += n * CELL_SEC
      cellsBefore += n
      cells += n
    }

    if (spec.kind === 'in') {
      feedStart = t
      steps.push({
        job: idx,
        kind: 'feed',
        t0: t,
        t1: t + FEED_SEC,
        path: null,
        at: { ...LIFT },
        phase: '等提升机',
        detail: '轿厢到位，托盘落到交接位',
        cellsBefore,
      })
      t += FEED_SEC
    }
    const liftAt = t
    steps.push({
      job: idx,
      kind: 'lift',
      t0: liftAt,
      t1: liftAt + LIFT_SEC,
      path: null,
      at: pickupAt,
      phase: '顶升取货',
      detail: '顶升 20 mm，托盘离架',
      cellsBefore,
    })
    const liftEnd = liftAt + LIFT_SEC
    t = liftEnd
    // 出库：货在车上了，库位当场转空——账要跟着动作走
    if (spec.kind === 'out') events.push({ t, key: keyOf(slot.c, slot.r), add: false })

    const goPlace = route(pickupAt, placeAt)
    if (goPlace.length > 1) {
      const n = goPlace.length - 1
      steps.push({
        job: idx,
        kind: 'move',
        t0: t,
        t1: t + n * CELL_SEC,
        path: goPlace,
        at: placeAt,
        phase: '载货搬运',
        detail:
          spec.kind === 'out'
            ? '沿主路回电梯口'
            : `扎进 ${slotLabel(spec.c, spec.r)}，第 ${depthOf(goPlace)} 深`,
        cellsBefore,
      })
      t += n * CELL_SEC
      cellsBefore += n
      cells += n
    }

    steps.push({
      job: idx,
      kind: 'drop',
      t0: t,
      t1: t + DROP_SEC,
      path: null,
      at: placeAt,
      phase: spec.kind === 'out' ? '交提升机' : '顶升放货',
      detail: spec.kind === 'out' ? '降到交接位，轿厢接走' : '落到货位横梁，车退出',
      cellsBefore,
    })
    const dropEnd = t + DROP_SEC
    t = dropEnd
    if (spec.kind === 'in') events.push({ t, key: keyOf(slot.c, slot.r), add: true })

    if (spec.kind === 'out') {
      sendStart = t
      steps.push({
        job: idx,
        kind: 'send',
        t0: t,
        t1: t + SEND_SEC,
        path: null,
        at: LIFT,
        phase: '提升机提升',
        detail: '轿厢带货上行，车空闲',
        cellsBefore,
      })
      t += SEND_SEC
    }

    runs.push({
      spec,
      t0,
      t1: t,
      slot,
      pickupAt,
      placeAt,
      liftStart: liftAt,
      liftEnd,
      dropEnd,
      feedStart,
      sendStart,
      cells,
      viaCross: usedCross([...goPickup, ...goPlace]),
      depth: Math.max(depthOf(goPickup), depthOf(goPlace)),
    })
    pos = placeAt
  })

  return { steps, runs, events, total: t }
}

function clamp(v: number, lo: number, hi: number) {
  return v < lo ? lo : v > hi ? hi : v
}

function smooth(p: number) {
  const v = clamp(p, 0, 1)
  return v * v * (3 - 2 * v)
}

type Point = { c: number; r: number; angle: number }

/** 匀速走格子：四向车不加减速磨蹭，停下来就是停 */
function pointOnPath(path: Cell[], p: number): Point {
  const last = path.length - 1
  if (last <= 0) return { c: path[0]?.c ?? 0, r: path[0]?.r ?? 0, angle: 0 }
  const at = clamp(p, 0, 1) * last
  const i = Math.min(Math.floor(at), last - 1)
  const f = at - i
  const a = path[i]
  const b = path[i + 1] ?? a
  return {
    c: a.c + (b.c - a.c) * f,
    r: a.r + (b.r - a.r) * f,
    angle: (Math.atan2(b.r - a.r, b.c - a.c) * 180) / Math.PI,
  }
}

function headingBefore(steps: Step[], si: number): number {
  for (let i = si; i >= 0; i--) {
    const s = steps[i]
    if (s.kind === 'move' && s.path && s.path.length > 1) {
      const a = s.path[s.path.length - 2]
      const b = s.path[s.path.length - 1]
      return (Math.atan2(b.r - a.r, b.c - a.c) * 180) / Math.PI
    }
  }
  return 0
}

export type Frame = {
  t: number
  jobIndex: number
  stepIndex: number
  step: Step
  run: JobRun
  stepProgress: number
  jobProgress: number
  shuttle: { c: number; r: number; angle: number; lift: number; carrying: boolean }
  pallet: { c: number; r: number; lift: number; fade: number } | null
  occupied: Set<string>
  outDone: number
  inDone: number
  cellsDone: number
  done: boolean
}

export function frameAt(tl: Timeline, rawT: number): Frame {
  const t = clamp(rawT, 0, tl.total)

  let si = tl.steps.length - 1
  for (let i = 0; i < tl.steps.length; i++) {
    if (t < tl.steps[i].t1) {
      si = i
      break
    }
  }
  const step = tl.steps[si]
  const run = tl.runs[step.job]
  const stepProgress = step.t1 > step.t0 ? clamp((t - step.t0) / (step.t1 - step.t0), 0, 1) : 1
  const jobProgress = run.t1 > run.t0 ? clamp((t - run.t0) / (run.t1 - run.t0), 0, 1) : 1

  const here: Point =
    step.kind === 'move' && step.path
      ? pointOnPath(step.path, stepProgress)
      : { c: step.at.c, r: step.at.r, angle: headingBefore(tl.steps, si) }

  const carrying = t >= run.liftEnd && t < run.dropEnd
  const lift =
    step.kind === 'lift' ? smooth(stepProgress) : step.kind === 'drop' ? 1 - smooth(stepProgress) : carrying ? 1 : 0

  // 托盘：只画「不在货架上」的那一段（车上 / 提升机交接位），货架上的由 occupied 负责
  let pallet: Frame['pallet'] = null
  if (run.spec.kind === 'out') {
    if (t >= run.liftStart && t < run.dropEnd) {
      pallet = { c: here.c, r: here.r, lift, fade: 1 }
    } else if (run.sendStart !== null && t >= run.sendStart && t < run.sendStart + SEND_SEC) {
      const q = clamp((t - run.sendStart) / SEND_SEC, 0, 1)
      pallet = { c: LIFT.c, r: LIFT.r - smooth(q) * 1.5, lift: 0, fade: q > 0.7 ? 1 - (q - 0.7) / 0.3 : 1 }
    }
  } else {
    const feedStart = run.feedStart
    if (feedStart !== null && t >= feedStart && t < run.liftStart) {
      if (t < feedStart + FEED_SEC) {
        const q = clamp((t - feedStart) / FEED_SEC, 0, 1)
        pallet = { c: LIFT.c, r: LIFT.r - (1 - smooth(q)) * 1.5, lift: 0, fade: 1 }
      } else {
        pallet = { c: LIFT.c, r: LIFT.r, lift: 0, fade: 1 }
      }
    } else if (t >= run.liftStart && t < run.dropEnd) {
      pallet = { c: here.c, r: here.r, lift, fade: 1 }
    }
  }

  const occupied = new Set(INITIAL)
  for (const ev of tl.events) {
    if (t >= ev.t) {
      if (ev.add) occupied.add(ev.key)
      else occupied.delete(ev.key)
    }
  }

  let outDone = 0
  let inDone = 0
  for (const r of tl.runs) {
    if (t >= r.dropEnd) {
      if (r.spec.kind === 'out') outDone += 1
      else inDone += 1
    }
  }

  const moved = step.kind === 'move' && step.path ? Math.floor(stepProgress * (step.path.length - 1)) : 0

  return {
    t,
    jobIndex: step.job,
    stepIndex: si,
    step,
    run,
    stepProgress,
    jobProgress,
    shuttle: { ...here, lift, carrying },
    pallet,
    occupied,
    outDone,
    inDone,
    cellsDone: step.cellsBefore + moved,
    done: rawT >= tl.total,
  }
}
