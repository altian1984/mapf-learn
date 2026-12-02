/* ------------------------------------------------------------------ *
 * 四向立库：示意图与动图
 * 全部用内联 SVG + CSS keyframes，不引第三方图表库，离线单文件也能播。
 * ------------------------------------------------------------------ */

const C = {
  ink: '#1a2421',
  muted: '#5a6b66',
  paper: '#f3f6f4',
  panel: '#e7eeea',
  line: '#c5d2cc',
  teal: '#0f3d3e',
  tealSoft: '#1f6a6b',
  coral: '#d97757',
}

const MONO = "'IBM Plex Mono', ui-monospace, monospace"
const SANS = "'IBM Plex Sans', system-ui, sans-serif"

/* ----------------------------- 1. 剖面全链路 ----------------------------- */

const LV_TOP = [60, 128, 196, 264]
const CELL_X = [250, 330, 410, 490, 570, 650]
/** 静态货位：让画面看起来像真的装了货 */
const STOCK: [number, number][] = [
  [0, 0], [2, 0], [4, 0],
  [1, 1], [3, 1], [4, 1],
  [0, 2], [2, 2], [3, 2],
  [1, 3], [4, 3], [5, 3],
]

export function ShuttleScene() {
  return (
    <div className="mt-3">
      <p className="px-1 font-mono text-[0.7rem] text-muted md:hidden">← 左右滑动看图 →</p>
      <div className="overflow-x-auto border border-line bg-white px-1 py-1.5 md:px-2">
        <svg
          viewBox="0 0 960 430"
          style={{ minWidth: 720 }}
          className="block w-full"
          role="img"
          aria-label="四向穿梭车立库剖面动图：入库线经检测门禁进入提升机，由四向车送到货位；出库时反向，经另一台提升机下到出库线"
        >
          <rect x="250" y="52" width="480" height="292" fill={C.panel} opacity="0.5" />
          {LV_TOP.map((top, j) => (
            <g key={`lv-${top}`}>
              {CELL_X.map((x) => (
                <rect
                  key={`cell-${x}-${top}`}
                  x={x}
                  y={top}
                  width="76"
                  height="64"
                  fill={C.paper}
                  stroke={C.line}
                  strokeWidth="1"
                />
              ))}
              {STOCK.filter(([, lv]) => lv === j).map(([col]) => (
                <rect
                  key={`stock-${col}-${j}`}
                  x={CELL_X[col] + 26}
                  y={top + 34}
                  width="24"
                  height="16"
                  fill={C.tealSoft}
                  opacity="0.28"
                />
              ))}
              <text x={CELL_X[0] + 5} y={top + 13} fontSize="9.8" fill={C.muted} fontFamily={MONO}>
                L{4 - j}
              </text>
              <line x1="250" y1={top + 64} x2="730" y2={top + 64} stroke={C.line} strokeWidth="2" />
            </g>
          ))}
          <text
            x="490"
            y="42"
            fontSize="11"
            fill={C.muted}
            fontFamily={MONO}
            textAnchor="middle"
          >
            货架 4 层 × 6 列 × 4 深（示意）
          </text>

          {/* 提升机井道 */}
          <rect x="190" y="44" width="52" height="300" fill={C.panel} stroke={C.line} />
          <line x1="199" y1="52" x2="199" y2="336" stroke={C.line} strokeDasharray="3 4" />
          <line x1="233" y1="52" x2="233" y2="336" stroke={C.line} strokeDasharray="3 4" />
          <text
            x="216"
            y="200"
            fontSize="10.6"
            fill={C.muted}
            fontFamily={MONO}
            textAnchor="middle"
            transform="rotate(-90 216 200)"
          >
            提升机 A · 入库
          </text>

          <rect x="738" y="44" width="52" height="300" fill={C.panel} stroke={C.line} />
          <line x1="747" y1="52" x2="747" y2="336" stroke={C.line} strokeDasharray="3 4" />
          <line x1="781" y1="52" x2="781" y2="336" stroke={C.line} strokeDasharray="3 4" />
          <text
            x="764"
            y="200"
            fontSize="10.6"
            fill={C.muted}
            fontFamily={MONO}
            textAnchor="middle"
            transform="rotate(-90 764 200)"
          >
            提升机 B · 出库
          </text>

          {/* 轿厢：A 上行，B 下行，相位错开 */}
          <g className="sh-anim sh-lift-a">
            <rect x="196" y="298" width="40" height="24" rx="2" fill={C.teal} />
            <rect x="204" y="288" width="24" height="12" fill={C.coral} />
          </g>
          <g className="sh-anim sh-lift-b">
            <rect x="744" y="72" width="40" height="24" rx="2" fill={C.teal} />
            <rect x="752" y="62" width="24" height="12" fill={C.coral} opacity="0.7" />
          </g>

          {/* 入库线 + 检测门禁 */}
          <rect x="24" y="350" width="166" height="26" fill={C.paper} stroke={C.line} />
          {Array.from({ length: 13 }).map((_, i) => (
            <line
              key={`belt-in-${i}`}
              x1={30 + i * 12}
              y1="352"
              x2={30 + i * 12}
              y2="374"
              stroke={C.line}
              opacity="0.6"
            />
          ))}
          <rect x="104" y="316" width="4" height="34" fill={C.tealSoft} />
          <rect x="130" y="316" width="4" height="34" fill={C.tealSoft} />
          <rect x="104" y="312" width="30" height="5" fill={C.tealSoft} />
          <text x="119" y="306" fontSize="10.2" textAnchor="middle" fill={C.muted} fontFamily={MONO}>
            称 / 码
          </text>
          <g className="sh-anim sh-crate-in">
            <rect x="36" y="332" width="26" height="18" fill={C.coral} />
          </g>

          {/* 出库线 */}
          <rect x="790" y="350" width="150" height="26" fill={C.paper} stroke={C.line} />
          {Array.from({ length: 12 }).map((_, i) => (
            <line
              key={`belt-out-${i}`}
              x1={796 + i * 12}
              y1="352"
              x2={796 + i * 12}
              y2="374"
              stroke={C.line}
              opacity="0.6"
            />
          ))}
          <g className="sh-anim sh-crate-out">
            <rect x="800" y="332" width="26" height="18" fill={C.coral} />
          </g>

          {/* 四向车：一进一出，各自带一托 */}
          <g className="sh-anim sh-move-r">
            <rect x="252" y="178" width="40" height="14" rx="2" fill={C.teal} />
            <g className="sh-anim sh-drop">
              <rect x="260" y="164" width="24" height="14" fill={C.coral} />
            </g>
          </g>
          <g className="sh-anim sh-move-l" style={{ animationDelay: '-6s' }}>
            <rect x="632" y="314" width="40" height="14" rx="2" fill={C.teal} />
            <rect x="640" y="300" width="24" height="14" fill={C.coral} />
          </g>

          <line x1="16" y1="382" x2="944" y2="382" stroke={C.line} strokeWidth="1.5" />
          <text x="24" y="404" fontSize="10.6" fill={C.muted} fontFamily={MONO}>
            ① 入库线 · 收货月台
          </text>
          <text x="936" y="404" fontSize="10.6" fill={C.muted} fontFamily={MONO} textAnchor="end">
            ⑥ 出库线 · 发货
          </text>
        </svg>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 px-1 font-mono text-[0.72rem] text-muted">
        {[
          ['①', '入库线'],
          ['②', '检测门禁'],
          ['③', '提升机'],
          ['④', '四向车'],
          ['⑤', '货位（4 深）'],
          ['⑥', '出库线'],
        ].map(([n, t]) => (
          <span key={t}>
            <span className="text-coral">{n}</span> {t}
          </span>
        ))}
      </div>
    </div>
  )
}

/* ----------------------------- 2. 出入库口：分 vs 合 ----------------------------- */

function LaneArrows({ y, dir }: { y: number; dir: 1 | -1 }) {
  const xs = [112, 186, 260, 334]
  return (
    <g opacity="0.45">
      {xs.map((x) => (
        <path
          key={`${y}-${x}`}
          d={dir === 1 ? `M${x} ${y - 6} l9 6 l-9 6` : `M${x + 9} ${y - 6} l-9 6 l9 6`}
          fill="none"
          stroke={C.ink}
          strokeWidth="1.4"
        />
      ))}
    </g>
  )
}

export function PortsCompare() {
  return (
    <div className="mt-3 grid gap-3 md:grid-cols-2">
      <div className="overflow-x-auto border border-teal/25 bg-white px-3 py-2.5">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <p className="font-display text-[0.96rem] text-teal">双线：两条单向线并行</p>
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.16em] text-teal-soft">
            默认
          </span>
        </div>
        <svg viewBox="0 0 420 170" className="mt-1.5 block w-full" role="img" aria-label="入库与出库分成两条单向线，各走各的方向，互不影响">
          <text x="18" y="36" fontSize="10.6" fill={C.muted} fontFamily={MONO}>
            入库线 →
          </text>
          <rect x="18" y="44" width="384" height="34" fill={C.panel} stroke={C.line} />
          <LaneArrows y={61} dir={1} />
          <g className="sh-anim sh-p-in-move">
            <rect x="28" y="50" width="26" height="22" fill={C.coral} />
          </g>

          <text x="18" y="106" fontSize="10.6" fill={C.muted} fontFamily={MONO}>
            ← 出库线
          </text>
          <rect x="18" y="114" width="384" height="34" fill={C.panel} stroke={C.line} />
          <LaneArrows y={131} dir={-1} />
          <g className="sh-anim sh-p-out-move">
            <rect x="366" y="120" width="26" height="22" fill={C.tealSoft} opacity="0.8" />
          </g>
        </svg>
        <p className="mt-1 text-[0.82rem] leading-relaxed text-muted">
          两个方向各占一条线，永远不需要换向，也就没有「清管」损失。
        </p>
      </div>

      <div className="overflow-x-auto border border-coral/30 bg-coral/[0.05] px-3 py-2.5">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <p className="font-display text-[0.96rem] text-teal">合口：一条线分时反向</p>
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.16em] text-coral">
            有条件
          </span>
        </div>
        <svg viewBox="0 0 420 170" className="mt-1.5 block w-full" role="img" aria-label="一条线体先入后出：入库货走到底，清空段内后方向反转，再做下一波出库">
          <text x="18" y="44" fontSize="10.6" fill={C.muted} fontFamily={MONO}>
            单线双向 · 同一时刻只能一个方向
          </text>
          <rect x="18" y="58" width="384" height="38" fill={C.panel} stroke={C.line} />
          <g className="sh-anim sh-flip-r">
            <LaneArrows y={77} dir={1} />
          </g>
          <g className="sh-anim sh-flip-l">
            <LaneArrows y={77} dir={-1} />
          </g>
          <g className="sh-anim sh-p-right">
            <rect x="28" y="66" width="26" height="22" fill={C.coral} />
          </g>
          <g className="sh-anim sh-p-left">
            <rect x="360" y="66" width="26" height="22" fill={C.tealSoft} opacity="0.85" />
          </g>
          <g className="sh-anim sh-flip-r">
            <text x="18" y="122" fontSize="10.6" fill={C.coral} fontFamily={MONO}>
              方向锁：入库中 → 允许进
            </text>
          </g>
          <g className="sh-anim sh-flip-l">
            <text x="18" y="122" fontSize="10.6" fill={C.tealSoft} fontFamily={MONO}>
              方向锁：出库中 ← 段内已清空
            </text>
          </g>
          <text x="18" y="146" fontSize="10.2" fill={C.muted} fontFamily={MONO}>
            换向 = 清空段内货物 + 换锁，一次 30~120 秒
          </text>
        </svg>
        <p className="mt-1 text-[0.82rem] leading-relaxed text-muted">
          可以合，但必须有方向锁、段内无货确认、换向延时；否则货会被倒着送回去。
        </p>
      </div>
    </div>
  )
}

/* ----------------------------- 3. 倒库动图 ----------------------------- */

export function BlockReloc() {
  const slots = [40, 130, 220, 310]
  return (
    <div className="mt-3 overflow-x-auto border border-line bg-white px-2 py-2">
      <svg
        viewBox="0 0 430 200"
        style={{ maxWidth: 620 }}
        className="mx-auto block w-full"
        role="img"
        aria-label="倒库动图：目标位前的两托障碍物先被挪到临时位，目标托才能取出"
      >
        <text x="40" y="36" fontSize="10.6" fill={C.muted} fontFamily={MONO}>
          临时位（浅位，要算二次阻塞）
        </text>
        {[40, 220].map((x) => (
          <rect
            key={`spare-${x}`}
            x={x}
            y="48"
            width="70"
            height="44"
            fill={C.panel}
            fillOpacity="0.5"
            stroke={C.muted}
            strokeDasharray="4 4"
          />
        ))}

        {slots.map((x, i) => (
          <g key={`slot-${x}`}>
            <rect x={x} y="118" width="70" height="44" fill={C.panel} stroke={C.line} />
            <text x={x + 35} y="178" fontSize="9.8" fill={C.muted} fontFamily={MONO} textAnchor="middle">
              D{i + 1}
            </text>
          </g>
        ))}

        {/* 目标位 */}
        <rect x="310" y="118" width="70" height="44" fill="none" stroke={C.coral} strokeWidth="1.6" strokeDasharray="5 3" />
        <text x="345" y="112" fontSize="10.2" fill={C.coral} fontFamily={MONO} textAnchor="middle">
          目标
        </text>

        {/* 障碍物 1、2 与目标，按顺序挪 */}
        <g className="sh-anim sh-b1">
          <rect x="45" y="124" width="60" height="32" fill={C.tealSoft} />
          <text x="75" y="145" fontSize="9.8" fill={C.paper} fontFamily={MONO} textAnchor="middle">
            障碍 1
          </text>
        </g>
        <g className="sh-anim sh-b2">
          <rect x="135" y="124" width="60" height="32" fill={C.tealSoft} />
          <text x="165" y="145" fontSize="9.8" fill={C.paper} fontFamily={MONO} textAnchor="middle">
            障碍 2
          </text>
        </g>
        <g className="sh-anim sh-tgt">
          <rect x="315" y="124" width="60" height="32" fill={C.coral} />
          <text x="345" y="145" fontSize="9.8" fill={C.paper} fontFamily={MONO} textAnchor="middle">
            目标托
          </text>
        </g>

        {/* 出库方向 */}
        <path d="M300 190 L286 190 M292 185 l-8 5 l8 5" fill="none" stroke={C.muted} strokeWidth="1.2" />
        <text x="306" y="193" fontSize="10.2" fill={C.muted} fontFamily={MONO}>
          往出库口
        </text>
      </svg>
      <p className="mt-1 px-1 font-mono text-[0.72rem] text-muted">
        顺序：挪 D1 → 挪 D2 → 取目标。目标前面的每一托，都是一次额外的取放往返。
      </p>
    </div>
  )
}

/* ----------------------------- 4. 提升机时间窗 ----------------------------- */

const GX0 = 110
const PPS = 52

function Bar({
  from,
  to,
  y,
  fill,
  label,
  hatched = false,
  opacity = 1,
}: {
  from: number
  to: number
  y: number
  fill: string
  label?: string
  hatched?: boolean
  opacity?: number
}) {
  const x = GX0 + from * PPS
  const w = Math.max(6, (to - from) * PPS)
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height="20" fill={fill} opacity={hatched ? 0.35 : 0.92} />
      {hatched ? (
        <rect
          x={x}
          y={y}
          width={w}
          height="20"
          fill="none"
          stroke={fill}
          strokeDasharray="3 3"
          opacity="0.7"
        />
      ) : null}
      {label ? (
        <text x={x + 4} y={y + 14} fontSize="9.8" fill={hatched ? C.muted : C.paper} fontFamily={MONO}>
          {label}
        </text>
      ) : null}
    </g>
  )
}

export function LiftTimeline() {
  return (
    <div className="mt-3">
      <p className="px-1 font-mono text-[0.7rem] text-muted md:hidden">← 左右滑动看图 →</p>
      <div className="overflow-x-auto border border-line bg-white px-2 py-2">
      <svg
        viewBox="0 0 700 214"
        style={{ minWidth: 560 }}
        className="block w-full"
        role="img"
        aria-label="提升机排程时间窗：三台车争抢一台容量为 1 的提升机，车 C 等待超时后被回滚"
      >
        {[0, 2, 4, 6, 8, 10].map((s) => (
          <g key={`grid-${s}`}>
            <line
              x1={GX0 + s * PPS}
              y1="52"
              x2={GX0 + s * PPS}
              y2="176"
              stroke={C.line}
              opacity="0.55"
            />
            <text
              x={GX0 + s * PPS}
              y="192"
              fontSize="9.8"
              fill={C.muted}
              fontFamily={MONO}
              textAnchor="middle"
            >
              {s}s
            </text>
          </g>
        ))}
        <text x="12" y="66" fontSize="10.6" fill={C.muted} fontFamily={MONO}>
          车 A
        </text>
        <text x="12" y="106" fontSize="10.6" fill={C.muted} fontFamily={MONO}>
          车 B
        </text>
        <text x="12" y="146" fontSize="10.6" fill={C.muted} fontFamily={MONO}>
          车 C
        </text>

        <Bar from={0} to={1.5} y={52} fill={C.coral} label="到口·进入" />
        <Bar from={1.5} to={3.5} y={52} fill={C.teal} label="梯载行" />
        <Bar from={3.5} to={4.2} y={52} fill={C.coral} label="驶出" />

        <Bar from={0.5} to={3.6} y={92} fill={C.tealSoft} hatched label="等 3.1s" />
        <Bar from={3.6} to={4.2} y={92} fill={C.coral} />
        <Bar from={4.2} to={6.4} y={92} fill={C.teal} label="梯载行" />
        <Bar from={6.4} to={7.1} y={92} fill={C.coral} />

        <Bar from={1} to={6.6} y={132} fill={C.tealSoft} hatched label="等 5.6s" />
        <Bar from={6.6} to={7.4} y={132} fill={C.coral} label="超时回滚" />

        <line x1={GX0} y1="46" x2={GX0} y2="176" stroke={C.ink} strokeWidth="1" />
        <text x={GX0} y="40" fontSize="9.8" fill={C.muted} fontFamily={MONO}>
          t = 0
        </text>
        <g className="sh-anim sh-head">
          <line x1={GX0} y1="46" x2={GX0} y2="176" stroke={C.coral} strokeWidth="1.4" />
          <circle cx={GX0} cy="46" r="3" fill={C.coral} />
        </g>
      </svg>
      <p className="mt-1 px-1 font-mono text-[0.72rem] leading-relaxed text-muted">
        车 C 等了 5.6 秒还没轮到 → 触发回滚，把名额让给队首。占着号不来，比晚到更贵。
      </p>
      </div>
    </div>
  )
}

/* ----------------------------- 5. 瓶颈曲线 ----------------------------- */

export function BottleneckChart() {
  const px = (n: number) => 70 + ((n - 2) / 16) * 540
  const py = (v: number) => 200 - v * 0.8
  const twoLifts: [number, number][] = [
    [2, 30], [4, 58], [6, 80], [8, 96], [10, 104], [12, 107], [14, 108], [18, 108],
  ]
  const fourLifts: [number, number][] = [
    [2, 42], [4, 80], [6, 114], [8, 144], [10, 168], [12, 186], [14, 197], [18, 202],
  ]
  const path = (pts: [number, number][]) =>
    pts.map(([n, v], i) => `${i === 0 ? 'M' : 'L'}${px(n).toFixed(1)} ${py(v).toFixed(1)}`).join(' ')

  return (
    <div className="mt-3">
      <p className="px-1 font-mono text-[0.7rem] text-muted md:hidden">← 左右滑动看图 →</p>
      <div className="overflow-x-auto border border-line bg-white px-2 py-2">
      <svg
        viewBox="0 0 660 240"
        style={{ minWidth: 520 }}
        className="block w-full"
        role="img"
        aria-label="瓶颈曲线：车数增加时吞吐先升后平，上限由提升机台数决定"
      >
        {[0, 50, 100, 150, 200].map((v) => (
          <g key={`y-${v}`}>
            <line x1="70" y1={py(v)} x2="610" y2={py(v)} stroke={C.line} opacity="0.5" />
            <text x="62" y={py(v) + 3} fontSize="9.8" fill={C.muted} fontFamily={MONO} textAnchor="end">
              {v}
            </text>
          </g>
        ))}
        {[4, 8, 12, 16].map((n) => (
          <text key={`x-${n}`} x={px(n)} y="218" fontSize="9.8" fill={C.muted} fontFamily={MONO} textAnchor="middle">
            {n}
          </text>
        ))}
        <text x="340" y="234" fontSize="10.2" fill={C.muted} fontFamily={MONO} textAnchor="middle">
          穿梭车数量（台）
        </text>
        <text x="14" y="120" fontSize="9.8" fill={C.muted} fontFamily={MONO} transform="rotate(-90 14 120)" textAnchor="middle">
          托/时
        </text>

        <path d={path(fourLifts)} fill="none" stroke={C.tealSoft} strokeWidth="1.6" strokeDasharray="6 4" />
        <path d={path(twoLifts)} fill="none" stroke={C.coral} strokeWidth="2" />

        <line x1="70" y1={py(108)} x2="610" y2={py(108)} stroke={C.teal} strokeDasharray="2 4" opacity="0.6" />
        <text x="606" y={py(108) + 22} fontSize="9.8" fill={C.teal} fontFamily={MONO} textAnchor="end">
          2 台梯的上限 ≈ 108 托/时
        </text>
        <text x={px(12)} y={py(160)} fontSize="10.2" fill={C.tealSoft} fontFamily={MONO}>
          4 台梯 · 上限翻倍
        </text>
        <text x={px(9.6)} y={py(62)} fontSize="10.2" fill={C.coral} fontFamily={MONO}>
          到这里再加车，只是互相堵
        </text>
        <line x1={px(8)} y1="46" x2={px(8)} y2="200" stroke={C.coral} strokeDasharray="3 3" opacity="0.5" />
        <text x={px(8) + 5} y="44" fontSize="9.8" fill={C.coral} fontFamily={MONO}>
          拐点
        </text>
      </svg>
      <p className="mt-1 px-1 font-mono text-[0.72rem] leading-relaxed text-muted">
        示意图：再多的车也只能把提升机喂饱。先加梯，再加车；顺序反了，钱花在排队上。
      </p>
      </div>
    </div>
  )
}

/* ----------------------------- 6. 平面布置（真实项目） ----------------------------- */

/** 6 条巷道的中心线 */
const LANE_C = [246, 328, 410, 492, 574, 656]
const RACK_X0 = 170
const RACK_W = 70
const RACK_STEP = 82

/** 7 排货架（沿 X 排开） */
const RACKS = Array.from({ length: 7 }, (_, i) => RACK_X0 + i * RACK_STEP)

/** 货架分 3 段，中间两条横向通道：四向车在这里换巷道 */
const RACK_SEG: Array<[number, number]> = [
  [104, 194],
  [217, 307],
  [330, 420],
]
const CROSS_SEG: Array<[number, number]> = [
  [194, 217],
  [307, 330],
]

const LIFT_Y = 424
const PLAT_Y = 474
const OUT_Y = 486
const IN_Y = 512

/** 一段输送线：底板 + 流向箭头 */
function Conv({
  x,
  y,
  w,
  h,
  dir = 'e',
  color = C.tealSoft,
}: {
  x: number
  y: number
  w: number
  h: number
  dir?: 'e' | 'w' | 'n' | 's'
  color?: string
}) {
  const horiz = dir === 'e' || dir === 'w'
  const len = horiz ? w : h
  const n = Math.max(1, Math.floor(len / 46))
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={C.paper} stroke={color} strokeWidth="1.1" />
      {Array.from({ length: n }).map((_, i) => {
        const t = (i + 0.5) * (len / n)
        if (horiz) {
          const cx = x + t
          const s = dir === 'e' ? 1 : -1
          return (
            <path
              key={i}
              d={`M${cx - 3 * s} ${y + 4} L${cx + 3 * s} ${y + h / 2} L${cx - 3 * s} ${y + h - 4}`}
              fill="none"
              stroke={color}
              strokeWidth="1.2"
              opacity="0.8"
            />
          )
        }
        const cy = y + t
        const s = dir === 's' ? 1 : -1
        return (
          <path
            key={i}
            d={`M${x + 4} ${cy - 3 * s} L${x + w / 2} ${cy + 3 * s} L${x + w - 4} ${cy - 3 * s}`}
            fill="none"
            stroke={color}
            strokeWidth="1.2"
            opacity="0.8"
          />
        )
      })}
    </g>
  )
}

/** 托盘垛 */
function Stack({ x, y, cols = 3, rows = 3 }: { x: number; y: number; cols?: number; rows?: number }) {
  return (
    <g>
      {Array.from({ length: rows }).map((_, r) =>
        Array.from({ length: cols }).map((__, c) => (
          <rect
            key={`${r}-${c}`}
            x={x + c * 12}
            y={y + r * 12}
            width="10"
            height="10"
            fill={C.tealSoft}
            fillOpacity="0.22"
            stroke={C.tealSoft}
            strokeWidth="0.5"
          />
        )),
      )}
    </g>
  )
}

export function LayoutPlan() {
  /** 两条主线在井道站台处断开（站台是移载位，线从它两侧过） */
  const segs = (from: number, to: number) => {
    const out: Array<[number, number]> = []
    let cur = from + (LANE_C[0] - 11 > from ? 0 : 0)
    for (const c of LANE_C) {
      const h0 = c - 11
      if (h0 - cur > 10) out.push([cur, h0])
      cur = c + 11
    }
    if (to - cur > 10) out.push([cur, to])
    return out
  }

  return (
    <div className="mt-3">
      <p className="px-1 font-mono text-[0.7rem] text-muted md:hidden">← 左右滑动看图 →</p>
      <div className="overflow-x-auto border border-line bg-white px-1 py-1.5 md:px-2">
        <svg
          viewBox="0 0 1000 760"
          style={{ minWidth: 940 }}
          className="block w-full"
          role="img"
          aria-label="四向立库平面布置图：收货与发货月台都在南侧同一条边，六台提升机集中在南端头，入库线与出库线平行两条，货架分三段、中间留两条横向通道供四向车换巷道，东侧是出库缓存、分拣与发货暂存"
        >
          <defs>
            <pattern id="shRack" width="10" height="10" patternUnits="userSpaceOnUse">
              <rect width="10" height="10" fill={C.panel} />
              <rect
                x="0.4"
                y="0.4"
                width="9.2"
                height="9.2"
                fill="#d5e2db"
                stroke="#a9bdb5"
                strokeWidth="0.5"
              />
            </pattern>
            <pattern id="shLoad" width="50" height="50" patternUnits="userSpaceOnUse">
              <rect x="10" y="0" width="10" height="30" fill={C.tealSoft} opacity="0.13" />
              <rect x="0" y="30" width="30" height="10" fill={C.tealSoft} opacity="0.13" />
              <rect x="40" y="40" width="10" height="10" fill={C.tealSoft} opacity="0.13" />
            </pattern>
          </defs>

          {/* 标题栏 */}
          <text x="56" y="30" fontSize="14.5" fill={C.teal} fontFamily="'Fraunces', serif">
            智能物流中心（一期）· 立库平面布置
          </text>
          <text x="56" y="48" fontSize="9.8" fill={C.muted} fontFamily={MONO}>
            120.0 × 60.0 m　｜　7 排货架 · 6 巷道　｜　6 台提升机集中南端　｜　20 层 × 6 巷 × 2 侧 × 100 深 ≈ 2.4 万托位
          </text>
          <line x1="56" y1="56" x2="600" y2="56" stroke={C.line} strokeWidth="1" />

          {/* 指北针 */}
          <g transform="translate(952 30)">
            <circle r="10" fill="none" stroke={C.line} />
            <path d="M0 6 L0 -5" stroke={C.teal} strokeWidth="1.2" />
            <path d="M-3.5 -1 L0 -7 L3.5 -1" fill="none" stroke={C.teal} strokeWidth="1.2" />
            <text y="22" fontSize="8.6" fill={C.muted} fontFamily={MONO} textAnchor="middle">
              N
            </text>
          </g>

          {/* 建筑 */}
          <rect x="56" y="88" width="888" height="552" fill="#f8fbf9" stroke={C.teal} strokeWidth="1.6" />

          {/* 柱网 */}
          {Array.from({ length: 12 }).map((_, i) => (
            <line
              key={`cx-${i}`}
              x1={56 + ((i + 1) * 888) / 13}
              y1="88"
              x2={56 + ((i + 1) * 888) / 13}
              y2="640"
              stroke={C.line}
              strokeWidth="0.6"
              opacity="0.22"
            />
          ))}
          {Array.from({ length: 7 }).map((_, i) => (
            <line
              key={`cy-${i}`}
              x1="56"
              y1={88 + ((i + 1) * 552) / 8}
              x2="944"
              y2={88 + ((i + 1) * 552) / 8}
              stroke={C.line}
              strokeWidth="0.6"
              opacity="0.22"
            />
          ))}

          {/* 货架：7 排 × 3 段 */}
          {RACK_SEG.map(([y0, y1]) =>
            RACKS.map((x) => (
              <g key={`rack-${x}-${y0}`}>
                <rect
                  x={x}
                  y={y0}
                  width={RACK_W}
                  height={y1 - y0}
                  fill="url(#shRack)"
                  stroke={C.muted}
                  strokeWidth="0.8"
                />
                <rect x={x} y={y0} width={RACK_W} height={y1 - y0} fill="url(#shLoad)" />
              </g>
            )),
          )}

          {/* 巷道（白底，虚线中轴） */}
          {LANE_C.map((c) => (
            <g key={`lane-${c}`}>
              <rect x={c - 6} y="104" width="12" height="316" fill="#fff" />
              <line
                x1={c}
                y1="112"
                x2={c}
                y2="412"
                stroke={C.muted}
                strokeDasharray="4 7"
                strokeWidth="0.7"
                opacity="0.45"
              />
            </g>
          ))}

          {/* 横向通道 */}
          {CROSS_SEG.map(([y0, y1], i) => (
            <g key={`cross-${y0}`}>
              <rect x="170" y={y0} width="562" height={y1 - y0} fill="#fff" stroke={C.coral} strokeWidth="0.9" strokeDasharray="5 3" opacity="0.9" />
              <line
                x1="300"
                y1={(y0 + y1) / 2}
                x2="726"
                y2={(y0 + y1) / 2}
                stroke={C.muted}
                strokeDasharray="3 6"
                strokeWidth="0.7"
                opacity="0.55"
              />
              {i === 0 ? (
                <text x="176" y={y0 + 15} fontSize="9" fill={C.coral} fontFamily={MONO}>
                  横向通道 3.0 m · 四向车在这里换巷道
                </text>
              ) : (
                <text x="176" y={y0 + 15} fontSize="9" fill={C.coral} fontFamily={MONO}>
                  横向通道 3.0 m
                </text>
              )}
            </g>
          ))}

          {/* 四向车：巷道内往返 + 横向通道换巷 */}
          <g className="sh-lane-v">
            <rect x="405" y="110" width="10" height="7" rx="1" fill={C.teal} />
          </g>
          <g className="sh-lane-h">
            <rect x="180" y="201" width="10" height="7" rx="1" fill={C.teal} />
          </g>
          <rect x="241" y="330" width="10" height="7" rx="1" fill={C.teal} opacity="0.8" />
          <rect x="651" y="140" width="10" height="7" rx="1" fill={C.teal} opacity="0.8" />

          {/* 防火卷帘：沿第二条横向通道 */}

          <line
            x1="170"
            y1="330"
            x2="732"
            y2="330"
            stroke={C.coral}
            strokeWidth="1.2"
            strokeDasharray="8 5"
            opacity="0.8"
          />
          <rect x="642" y="317" width="90" height="12" fill="#fff" />
          <text x="728" y="326" fontSize="8.6" fill={C.coral} fontFamily={MONO} textAnchor="end">
            防火卷帘（常开）
          </text>

          {/* 提升机 6 台：全部集中在南端头 */}
          {LANE_C.map((c) => (
            <g key={`lift-${c}`}>
              <rect x={c - 12} y={LIFT_Y - 2} width="24" height="54" fill="none" stroke={C.teal} strokeWidth="0.8" opacity="0.55" />
              <rect x={c - 8} y={LIFT_Y + 2} width="16" height="46" fill={C.teal} />
              <text x={c} y={LIFT_Y + 30} fontSize="9.2" fill={C.paper} fontFamily={MONO} textAnchor="middle">
                梯
              </text>
              <line x1={c} y1={LIFT_Y} x2={c} y2="420" stroke={C.teal} strokeWidth="1" opacity="0.45" />
            </g>
          ))}

          {/* 井道口站台：跨在两条线之间，移载切换 */}
          {LANE_C.map((c) => (
            <g key={`plat-${c}`}>
              <rect x={c - 12} y={PLAT_Y} width="24" height="60" fill={C.tealSoft} fillOpacity="0.14" stroke={C.teal} strokeWidth="0.9" />
              <path
                d={`M${c - 3} 526 L${c - 3} 482 M${c + 3} 482 L${c + 3} 526`}
                stroke={C.tealSoft}
                strokeWidth="1"
              />
              <path d={`M${c - 6} 487 l3 -5 l3 5`} fill="none" stroke={C.teal} strokeWidth="1" />
              <path d={`M${c} 521 l3 5 l3 -5`} fill="none" stroke={C.coral} strokeWidth="1" />
            </g>
          ))}

          {/* 出库线（内）*/}
          {segs(170, 744).map(([a, b]) => (
            <Conv key={`out-${a}`} x={a} y={OUT_Y} w={b - a} h={16} dir="e" color={C.coral} />
          ))}
          <rect x="172" y={OUT_Y - 12} width="48" height="11" fill="#fff" />
          <text x="176" y={OUT_Y - 3} fontSize="9" fill={C.coral} fontFamily={MONO}>
            出库线→
          </text>

          {/* 入库线（外）*/}
          {segs(170, 732).map(([a, b]) => (
            <Conv key={`in-${a}`} x={a} y={IN_Y} w={b - a} h={16} dir="e" color={C.teal} />
          ))}
          <rect x="172" y={IN_Y - 12} width="48" height="11" fill="#fff" />
          <text x="176" y={IN_Y - 3} fontSize="9" fill={C.teal} fontFamily={MONO}>
            入库线→
          </text>

          {/* 检测出口 → 入库线 */}
          <path d="M392 556 L392 531" stroke={C.teal} strokeWidth="1.2" />
          <path d="M388 535 l4 -6 l4 6" fill="none" stroke={C.teal} strokeWidth="1.2" />
          <text x="398" y="548" fontSize="8.2" fill={C.teal} fontFamily={MONO}>
            上导
          </text>

          {/* 出库线往北接缓存 */}
          <Conv x={736} y={252} w={16} h={234} dir="n" color={C.coral} />

          {/* 西侧条带 */}
          <rect x="62" y="96" width="102" height="46" fill={C.panel} stroke={C.line} />
          <text x="113" y="123" fontSize="9.2" fill={C.ink} fontFamily={MONO} textAnchor="middle">
            中控室
          </text>
          <rect x="62" y="146" width="102" height="46" fill={C.panel} stroke={C.line} />
          <text x="113" y="173" fontSize="9.2" fill={C.ink} fontFamily={MONO} textAnchor="middle">
            配电 / 消防
          </text>

          <rect x="62" y="196" width="102" height="90" fill={C.panel} fillOpacity="0.5" stroke={C.line} />
          <text x="113" y="232" fontSize="9.2" fill={C.ink} fontFamily={MONO} textAnchor="middle">
            维修 / 标定
          </text>
          <text x="113" y="246" fontSize="8.6" fill={C.muted} fontFamily={MONO} textAnchor="middle">
            2 工位
          </text>

          <rect x="62" y="290" width="102" height="106" fill="#fff" stroke={C.line} />
          <text x="113" y="306" fontSize="9.2" fill={C.ink} fontFamily={MONO} textAnchor="middle">
            充电位 8
          </text>
          {Array.from({ length: 8 }).map((_, i) => (
            <rect
              key={`chg-${i}`}
              x={70 + (i % 2) * 48}
              y={314 + Math.floor(i / 2) * 19}
              width="40"
              height="15"
              fill={C.panel}
              stroke={C.tealSoft}
              strokeWidth="0.7"
            />
          ))}

          <rect x="62" y="400" width="102" height="70" fill={C.panel} fillOpacity="0.4" stroke={C.line} strokeDasharray="4 4" />
          <text x="113" y="438" fontSize="9.2" fill={C.muted} fontFamily={MONO} textAnchor="middle">
            备件
          </text>

          <rect x="62" y="474" width="102" height="82" fill="#fff" stroke={C.line} strokeDasharray="3 3" />
          <text x="113" y="492" fontSize="9.2" fill={C.muted} fontFamily={MONO} textAnchor="middle">
            空托盘
          </text>
          {[0, 1, 2, 3].map((i) => (
            <rect
              key={`ept-${i}`}
              x={70 + (i % 2) * 48}
              y={500 + Math.floor(i / 2) * 22}
              width="40"
              height="16"
              fill="#fff"
              stroke={C.line}
              strokeWidth="0.7"
            />
          ))}

          {/* 南侧：收货暂存 / 检测门禁 / 异常 */}
          <rect x="74" y="560" width="158" height="68" fill="#fff" stroke={C.line} />
          <text x="80" y="576" fontSize="9.8" fill={C.teal} fontFamily={MONO}>
            ① 收货暂存
          </text>
          <text x="80" y="588" fontSize="8.6" fill={C.muted} fontFamily={MONO}>
            ≥ 2 h 到货量
          </text>
          <Stack x={82} y={596} cols={4} rows={2} />
          <Stack x={140} y={596} cols={4} rows={2} />

          <rect x="236" y="560" width="164" height="68" fill="#fff" stroke={C.tealSoft} strokeDasharray="3 2" />
          <text x="242" y="576" fontSize="9.8" fill={C.teal} fontFamily={MONO}>
            ② 检测门禁
          </text>
          {[
            { x: 246, t: '读码' },
            { x: 298, t: '称重' },
            { x: 350, t: '尺寸' },
          ].map((g) => (
            <g key={g.t}>
              <rect x={g.x} y="586" width="38" height="34" fill={C.panel} stroke={C.tealSoft} strokeWidth="0.8" />
              <text x={g.x + 19} y="607" fontSize="8.6" fill={C.teal} fontFamily={MONO} textAnchor="middle">
                {g.t}
              </text>
            </g>
          ))}

          <rect x="406" y="560" width="86" height="68" fill="#fff" stroke={C.coral} strokeDasharray="4 3" />
          <text x="449" y="590" fontSize="9.2" fill={C.coral} fontFamily={MONO} textAnchor="middle">
            ⑦ 异常
          </text>
          <text x="449" y="603" fontSize="8.6" fill={C.coral} fontFamily={MONO} textAnchor="middle">
            复核 / 退回
          </text>
          <path d="M404 594 H398" stroke={C.coral} strokeWidth="1" strokeDasharray="3 2" />

          {/* 东侧：出库缓存 / 分拣 / 发货暂存 */}
          <rect x="740" y="100" width="102" height="152" fill="#fff" stroke={C.line} />
          <text x="746" y="116" fontSize="9.8" fill={C.teal} fontFamily={MONO}>
            ⑤ 出库缓存
          </text>
          <Stack x={748} y={128} cols={4} rows={3} />
          <Stack x={748} y={172} cols={4} rows={3} />
          <Stack x={748} y={216} cols={4} rows={2} />

          <rect x="848" y="100" width="92" height="152" fill="#fff" stroke={C.line} />
          <text x="854" y="116" fontSize="9.8" fill={C.teal} fontFamily={MONO}>
            分拣 / 复核
          </text>
          {[0, 1, 2].map((i) => (
            <g key={`sort-${i}`}>
              <rect x="854" y={128 + i * 40} width="80" height="24" fill={C.panel} stroke={C.line} />
              <line x1="854" y1={152 + i * 40} x2="874" y2={128 + i * 40} stroke={C.coral} strokeWidth="1" />
              <line x1="880" y1={152 + i * 40} x2="900" y2={128 + i * 40} stroke={C.coral} strokeWidth="1" />
              <line x1="906" y1={152 + i * 40} x2="926" y2={128 + i * 40} stroke={C.coral} strokeWidth="1" />
            </g>
          ))}

          <rect x="760" y="358" width="180" height="270" fill="#fff" stroke={C.line} />
          <text x="766" y="374" fontSize="9.8" fill={C.teal} fontFamily={MONO}>
            ⑥ 发货暂存
          </text>
          <text x="766" y="386" fontSize="8.6" fill={C.muted} fontFamily={MONO}>
            按车次分区
          </text>
          {[398, 448, 498, 548].map((y) => (
            <Stack key={`ship-${y}`} x={770} y={y} cols={6} rows={3} />
          ))}

          {/* 同端双线注释 */}
          <rect x="596" y="560" width="150" height="68" fill={C.teal} fillOpacity="0.06" stroke={C.teal} strokeWidth="0.8" />
          <text x="604" y="578" fontSize="9.2" fill={C.teal} fontFamily={MONO}>
            同端双线
          </text>
          <text x="604" y="592" fontSize="8.6" fill={C.ink} fontFamily={MONO}>
            出库在内、入库在外，
          </text>
          <text x="604" y="604" fontSize="8.6" fill={C.ink} fontFamily={MONO}>
            井道口移载切换，
          </text>
          <text x="604" y="616" fontSize="8.6" fill={C.ink} fontFamily={MONO}>
            两条流永不对向。
          </text>

          {/* 月台：都在南侧 */}
          {[80, 136, 192, 248, 304].map((x) => (
            <g key={`dk-in-${x}`}>
              <rect x={x} y="628" width="44" height="12" fill="#fff" stroke={C.line} />
              <rect x={x + 4} y="650" width="36" height="20" rx="2" fill={C.panel} stroke={C.muted} strokeWidth="0.7" />
              <circle cx={x + 12} cy="671" r="2.4" fill="none" stroke={C.muted} strokeWidth="0.7" />
              <circle cx={x + 32} cy="671" r="2.4" fill="none" stroke={C.muted} strokeWidth="0.7" />
            </g>
          ))}
          <text x="214" y="690" fontSize="9.2" fill={C.muted} fontFamily={MONO} textAnchor="middle">
            收货月台 5 门
          </text>

          {[770, 820, 870, 920].map((x) => (
            <g key={`dk-out-${x}`}>
              <rect x={x - 22} y="628" width="44" height="12" fill="#fff" stroke={C.line} />
              <rect x={x - 18} y="650" width="36" height="20" rx="2" fill={C.panel} stroke={C.muted} strokeWidth="0.7" />
              <circle cx={x - 10} cy="671" r="2.4" fill="none" stroke={C.muted} strokeWidth="0.7" />
              <circle cx={x + 10} cy="671" r="2.4" fill="none" stroke={C.muted} strokeWidth="0.7" />
            </g>
          ))}
          <text x="845" y="690" fontSize="9.2" fill={C.muted} fontFamily={MONO} textAnchor="middle">
            发货月台 4 门
          </text>

          {/* 总尺寸 */}
          <line x1="56" y1="706" x2="944" y2="706" stroke={C.muted} strokeWidth="0.8" />
          <path d="M56 701 v10 M944 701 v10" stroke={C.muted} strokeWidth="0.8" />
          <text x="500" y="700" fontSize="9.8" fill={C.muted} fontFamily={MONO} textAnchor="middle">
            120.0 m
          </text>

          {/* 图例 */}
          <g transform="translate(56 732)" fontFamily={MONO} fontSize="9" fill={C.muted}>
            <rect x="0" y="-8" width="11" height="9" fill={C.teal} />
            <text x="16" y="0">提升机</text>
            <rect x="62" y="-8" width="11" height="9" fill="url(#shRack)" stroke={C.line} strokeWidth="0.6" />
            <text x="78" y="0">货架</text>
            <rect x="118" y="-8" width="11" height="9" fill="#fff" stroke={C.line} strokeWidth="0.6" />
            <text x="134" y="0">巷道</text>
            <rect x="172" y="-8" width="11" height="9" fill="#fff" stroke={C.coral} strokeDasharray="3 2" />
            <text x="188" y="0">横向通道</text>
            <line x1="244" y1="-4" x2="264" y2="-4" stroke={C.teal} strokeWidth="2" />
            <text x="269" y="0">入库流</text>
            <line x1="312" y1="-4" x2="332" y2="-4" stroke={C.coral} strokeWidth="2" />
            <text x="337" y="0">出库流</text>
            <rect x="382" y="-8" width="9" height="7" fill={C.teal} />
            <text x="396" y="0">四向车</text>
          </g>

          {/* 比例尺 */}
          <g transform="translate(770 732)">
            <line x1="0" y1="-4" x2="74" y2="-4" stroke={C.muted} strokeWidth="1" />
            {[0, 37, 74].map((x) => (
              <path key={`sc-${x}`} d={`M${x} -9 v10`} stroke={C.muted} strokeWidth="0.8" />
            ))}
            <text x="0" y="10" fontSize="8.6" fill={C.muted} fontFamily={MONO}>
              0
            </text>
            <text x="37" y="10" fontSize="8.6" fill={C.muted} fontFamily={MONO} textAnchor="middle">
              10
            </text>
            <text x="74" y="10" fontSize="8.6" fill={C.muted} fontFamily={MONO} textAnchor="middle">
              20 m
            </text>
          </g>
        </svg>
      </div>
      <p className="mt-1.5 px-1 font-mono text-[0.72rem] leading-relaxed text-muted">
        月台、提升机、两条主线全在南侧：一条边进出，场外只排一条车道。货架分三段、中间两条横向通道——四向车能在通道里换巷道，一台车才不必绑死在一条巷里。
      </p>
    </div>
  )
}

/* ----------------------------- 7. 软件分层（容器视图） ----------------------------- */

const ARCH_ROWS = [
  {
    no: 'L1',
    name: '业务层',
    iface: 'REST · JSON / MQTT',
    note: '客户既有系统 · 只读账、只下单',
    cards: [
      { n: 'WMS', d: '订单 · 库存账 · 波次' },
      { n: 'MES', d: '工单 · 工序 · 报工' },
      { n: 'ERP', d: '账务 · 结算' },
    ],
  },
  {
    no: 'L2',
    name: '编排层',
    iface: 'Task + Command',
    note: '换客户只改这一层',
    cards: [
      { n: '流程 DAG 引擎', d: '节点 · 条件 · 补偿' },
      { n: '波次与策略', d: '聚簇 · 优先级 · 截单' },
      { n: '异常与人工', d: '复核 · 强制完成' },
    ],
  },
  {
    no: 'L3',
    name: '调度内核',
    core: true,
    iface: 'VirtualDevice',
    note: '全局唯一的有状态决策核心',
    cards: [
      { n: '任务分配', d: '拍卖 / 匈牙利' },
      { n: '倒库决策', d: '束搜索 + 打分' },
      { n: '提升机排程', d: '时间窗 + EDF' },
      { n: '层内路径', d: '时空 A* / SIPP' },
      { n: '死锁检测', d: 'wait-for 图' },
    ],
  },
  {
    no: 'L4',
    name: '设备抽象',
    iface: 'Adapter SPI',
    cards: [
      { n: '虚拟设备', d: '车 · 梯 · 线 · 称' },
      { n: '资源预约', d: '占用 · 释放 · 名额' },
      { n: '状态机', d: '六态 · 超时回滚' },
      { n: '命令幂等', d: 'key · 重发去重' },
    ],
  },
  {
    no: 'L5',
    name: '接入适配',
    iface: 'VDA5050 · Modbus · S7',
    cards: [
      { n: 'VDA5050', d: '穿梭车 / MQTT' },
      { n: 'Modbus TCP', d: '提升机 / 线体' },
      { n: 'S7 / OPC UA', d: 'PLC / 传感器' },
      { n: '自定义 TCP', d: '老设备兼容' },
    ],
  },
  {
    no: 'L6',
    name: '现场设备',
    cards: [
      { n: '穿梭车', d: '四向 · 载货' },
      { n: '提升机', d: '容量 1' },
      { n: '滚筒线', d: '单向' },
      { n: '称重', d: '质量闸门' },
      { n: '扫码', d: '条码 / 二维码' },
      { n: '急停', d: '硬线回路' },
    ],
  },
]

const SIDE_BLOCKS = [
  {
    t: '可观测性',
    ls: ['traceId 贯穿单号 → 动作', '车效 / 梯等 / 倒库率', '事件回放定位谁先动'],
  },
  {
    t: '权限与审计',
    ls: ['权限到命令，不到页面', '改单 / 强制完成双人复核', '全量留痕，可导出对账'],
  },
  {
    t: '配置与规则',
    ls: ['规则版本化，可回滚', '参数按仓 / 按层覆盖', '灰度：先一条巷，再全库'],
  },
  {
    t: '故障演练',
    ls: ['断网：本地缓存续跑', '单梯故障：绕行改派', '每季一次全链路回滚'],
  },
]

const SLA = [
  { v: '2s', l: '发现死锁' },
  { v: '5s', l: '打断并恢复' },
  { v: '0.2', l: '倒库率上限' },
]

/** 分层容器视图：左侧层轴、中间组件卡片、层间契约、底部事件库与横切关注点 */
export function ArchStack() {
  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-0.5">
        <h3 className="font-display text-[1.02rem] leading-tight text-teal">
          四向立库调度系统 <span className="font-sans text-[0.94rem] text-muted">/ 容器视图</span>
        </h3>
        <p className="font-mono text-[0.7rem] tracking-[0.08em] text-muted">
          6 LAYERS · 1 CORE · 1 EVENT STORE · V1.0
        </p>
      </div>

      {/* 系统边界 */}
      <div className="mt-2 border border-line bg-white">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line/80 bg-panel/55 px-3.5 py-1.5">
          <p className="font-mono text-[0.7rem] tracking-[0.1em] text-muted">SYSTEM BOUNDARY · 调度系统边界</p>
          <p className="font-mono text-[0.7rem] text-muted/90">上层只谈任务，下层只谈命令</p>
        </div>

        {ARCH_ROWS.map((r, i) => {
          const core = Boolean(r.core)
          return (
            <div key={r.no}>
              <div className={`grid grid-cols-[5.4rem_minmax(0,1fr)] ${core ? 'bg-teal' : 'bg-[#f5f9f7]'}`}>
                {/* 左侧层轴 */}
                <div
                  className={`flex flex-col justify-center border-r px-2.5 py-2 ${
                    core ? 'border-white/15' : 'border-line/70'
                  }`}
                >
                  <span className={`font-mono text-[0.8rem] font-semibold leading-none tracking-wide ${core ? 'text-coral' : 'text-coral/90'}`}>
                    {r.no}
                  </span>
                  <span className={`mt-1 whitespace-nowrap text-[0.86rem] leading-none ${core ? 'text-paper' : 'text-teal'}`}>
                    {r.name}
                  </span>
                </div>

                {/* 组件卡片 */}
                <div className="flex flex-wrap items-stretch gap-1.5 px-2.5 py-2">
                  {r.cards.map((c) => (
                    <div
                      key={c.n}
                      className={`flex min-w-0 flex-1 basis-[6.8rem] flex-col justify-center border px-2 py-[0.32rem] max-w-[11rem] sm:basis-[8.2rem] sm:px-2.5 ${
                        core ? 'border-white/25 bg-white/[0.09]' : 'border-[#d6e2dc] bg-white'
                      }`}
                    >
                      <span className={`text-[0.86rem] font-medium leading-tight ${core ? 'text-paper' : 'text-ink'}`}>
                        {c.n}
                      </span>
                      <span className={`mt-[0.18rem] font-mono text-[0.7rem] leading-tight ${core ? 'text-paper/70' : 'text-muted'}`}>
                        {c.d}
                      </span>
                    </div>
                  ))}
                  {r.note ? (
                    <span
                      className={`ml-auto hidden self-center whitespace-nowrap pl-2 font-mono text-[0.7rem] lg:block ${
                        core ? 'text-paper/70' : 'text-muted/90'
                      }`}
                    >
                      ← {r.note}
                    </span>
                  ) : null}
                </div>
              </div>

              {/* 层间契约 */}
              {i < ARCH_ROWS.length - 1 ? (
                <div className="grid grid-cols-[5.4rem_minmax(0,1fr)]">
                  <div className="border-r border-line/70" />
                  <div className="flex items-center gap-1.5 px-2.5 py-[0.26rem]">
                    <span className="font-mono text-[0.8rem] leading-none text-teal-soft/70">↓</span>
                    <span className="font-mono text-[0.8rem] leading-none text-[#4f655e]">{r.iface}</span>
                  </div>
                </div>
              ) : null}
            </div>
          )
        })}

        {/* 事件带上行 */}
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-coral/30 bg-coral/[0.07] px-3.5 py-[0.42rem]">
          <span className="font-mono text-[0.78rem] font-medium text-coral">事件 · MQTT ↑</span>
          <span className="text-[0.9rem] leading-snug text-ink/85">
            每层都往上写一条：命令、状态、异常、人工干预，共用同一个 traceId
          </span>
        </div>
      </div>

      {/* Event Store */}
      <div className="mt-2 bg-teal px-3.5 py-2.5 text-paper">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="font-display text-[1.02rem] leading-none">Event Store</span>
          <span className="font-mono text-[0.7rem] leading-snug text-paper/60">
            eventId · traceId · ts · source · type · payload · version
          </span>
          <span className="ml-auto font-mono text-[0.7rem] leading-snug text-paper/60">写入：六层全部</span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="text-[0.9rem] leading-snug text-paper/90">
            只追加 —— 回放 / 重放 / 对账读的是同一份事实
          </span>
          <span className="ml-auto font-mono text-[0.7rem] leading-snug text-paper/60">
            消费：看板 / 对账 / 回放 / 告警
          </span>
        </div>
      </div>

      {/* 横切关注点 + 验收线 */}
      <div className="mt-2 grid gap-2 lg:grid-cols-[minmax(0,1fr)_15.5rem]">
        <div className="border border-line bg-white px-3.5 py-2.5">
          <p className="font-mono text-[0.7rem] tracking-[0.1em] text-muted">
            CROSS-CUTTING · 横切关注点（不占层，但每层都要）
          </p>
          <div className="mt-2 grid gap-x-5 gap-y-2.5 sm:grid-cols-2">
            {SIDE_BLOCKS.map((b) => (
              <div key={b.t}>
                <p className="flex items-baseline gap-1.5 text-[0.9rem] font-medium text-teal">
                  <span className="h-2.5 w-[2px] bg-coral" />
                  {b.t}
                </p>
                <ul className="mt-1 space-y-[0.1rem] pl-3">
                  {b.ls.map((l) => (
                    <li key={l} className="font-mono text-[0.7rem] leading-snug text-muted">
                      · {l}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="border border-line bg-white px-3.5 py-2.5">
          <p className="font-mono text-[0.7rem] tracking-[0.1em] text-muted">ACCEPTANCE · 验收线</p>
          <div className="mt-1.5 flex flex-wrap justify-between gap-x-3 gap-y-1.5 sm:gap-x-6 lg:flex-col lg:gap-2">
            {SLA.map((s) => (
              <div key={s.v} className="flex items-baseline gap-2">
                <span className="font-display text-[1.3rem] leading-none text-teal">{s.v}</span>
                <span className="text-[0.84rem] leading-none text-muted">{s.l}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 px-0.5 font-mono text-[0.7rem] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="font-mono text-teal-soft/70">↓</span> 层间契约（同步调用）
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0 w-4 border-t border-dashed border-coral" /> 事件（异步）
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 bg-teal" /> 核心 / 持久化
        </span>
      </div>
    </div>
  )
}

/* ----------------------------- 8. 任务时序 ----------------------------- */

const ACTORS = [
  { x: 140, name: 'WMS', sub: '订单 · 库存账' },
  { x: 390, name: '调度内核', sub: 'L3 · 分配 / 排程', core: true },
  { x: 640, name: '提升机', sub: 'VDA5050 / S7' },
  { x: 880, name: '四向车', sub: 'VDA5050' },
]

function Msg({
  from,
  to,
  y,
  idx,
  label,
  meta,
  color = C.ink,
  dash,
}: {
  from: number
  to: number
  y: number
  idx?: number
  label: string
  meta?: string
  color?: string
  dash?: boolean
}) {
  const dir = to > from ? 1 : -1
  const mid = (from + to) / 2
  return (
    <g>
      <line
        x1={from}
        y1={y}
        x2={to - dir * 8}
        y2={y}
        stroke={color}
        strokeWidth="1.15"
        strokeDasharray={dash ? '5 3' : undefined}
      />
      <path d={`M${to} ${y} l${-8 * dir} -3.6 l0 7.2 z`} fill={color} />
      <text x={mid} y={y - 17} fontSize="11" fill={color} fontFamily={MONO} textAnchor="middle">
        {idx ? `${idx}. ${label}` : label}
      </text>
      {meta ? (
        <text x={mid} y={y - 5} fontSize="9.4" fill={C.muted} fontFamily={MONO} textAnchor="middle">
          {meta}
        </text>
      ) : null}
    </g>
  )
}

export function TaskFlow() {
  return (
    <div className="mt-3">
      <p className="px-1 font-mono text-[0.7rem] text-muted md:hidden">← 左右滑动看图 →</p>
      <div className="overflow-x-auto border border-line bg-white px-1 py-1.5 md:px-2">
        <svg
          viewBox="0 0 1000 580"
          style={{ minWidth: 800 }}
          className="block w-full"
          role="img"
          aria-label="一托货的任务时序：WMS 下单，调度分配车与库位并下命令，四向车请求提升机名额，提升机授予并到位，车完成放货后回写事件，超时则回滚名额"
        >
          {/* sd 框 */}
          <rect x="18" y="8" width="964" height="556" fill="#ffffff" stroke={C.line} />
          <path d="M18 8 H98 L108 18 V26 H18 Z" fill={C.panel} stroke={C.line} />
          <text x="26" y="21" fontSize="9.2" fill={C.teal} fontFamily={MONO}>
            sd 一托货
          </text>

          {/* 生命线 */}
          {ACTORS.map((o) => (
            <line
              key={`life-${o.name}`}
              x1={o.x}
              y1="76"
              x2={o.x}
              y2="556"
              stroke="#cfdad4"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
          ))}

          {/* 激活条 */}
          {[
            { x: 390, y1: 116, y2: 440 },
            { x: 880, y1: 156, y2: 400 },
            { x: 640, y1: 318, y2: 358 },
          ].map((b) => (
            <rect
              key={`act-${b.x}`}
              x={b.x - 5}
              y={b.y1}
              width="10"
              height={b.y2 - b.y1}
              fill="#ffffff"
              stroke="#b9c8c1"
              strokeWidth="0.9"
            />
          ))}

          {/* 对象头 */}
          {ACTORS.map((o) => (
            <g key={o.name}>
              <rect
                x={o.x - 63}
                y="36"
                width="126"
                height="40"
                rx="2"
                fill={o.core ? C.teal : '#ffffff'}
                stroke={o.core ? C.teal : C.line}
              />
              <text
                x={o.x}
                y="56"
                fontSize="12"
                fill={o.core ? C.paper : C.ink}
                fontFamily={SANS}
                textAnchor="middle"
              >
                {o.name}
              </text>
              <text
                x={o.x}
                y="69"
                fontSize="9.8"
                fill={o.core ? 'rgba(243,246,244,0.8)' : C.muted}
                fontFamily={MONO}
                textAnchor="middle"
              >
                {o.sub}
              </text>
            </g>
          ))}

          <Msg from={140} to={390} y={118} idx={1} label="NewTask(托号, 目标库位)" meta="WMS 下单，立即返回受理" />
          <Msg
            from={390}
            to={880}
            y={158}
            idx={2}
            label="Command(taskId, route[])"
            meta="分配车 + 库位 + 路径，只放安全前缀"
            color={C.coral}
          />
          <Msg from={880} to={390} y={198} idx={3} label="Accepted + Pose" meta="车已在起点就位" color={C.teal} />
          <Msg from={880} to={390} y={238} idx={4} label="RequestLift(liftId, 层, 口)" meta="带 ETA；排队在内核，不在梯里" />
          <Msg
            from={390}
            to={880}
            y={278}
            idx={5}
            label="Grant(ticket, 6s)"
            meta="只锁名额；onboard 才算占用"
            color={C.teal}
          />
          <Msg from={880} to={640} y={318} idx={6} label="permit_in / onboard" meta="门开、车驶入、轿厢锁闭" />
          <Msg
            from={640}
            to={880}
            y={358}
            idx={7}
            label="in_position / permit_out"
            meta="到了目标层，开门、车驶出"
            color={C.teal}
          />
          <Msg from={880} to={390} y={398} idx={8} label="Done(库位, 位姿, 载荷)" meta="账实同源" color={C.teal} />
          <Msg from={390} to={140} y={438} idx={9} label="TaskDone + 库位账" meta="波次推进下一托" />

          {/* 超时：内核自己的规则 */}
          <path d="M396 470 h40 v18 h-34" fill="none" stroke={C.coral} strokeWidth="1.15" strokeDasharray="4 3" />
          <path d="M402 484 l-6 4 l6 4" fill="none" stroke={C.coral} strokeWidth="1.15" />
          <text x="446" y="478" fontSize="10.6" fill={C.coral} fontFamily={MONO}>
            Timeout → Revoke
          </text>
          <text x="446" y="491" fontSize="9.8" fill={C.muted} fontFamily={MONO}>
            6 s 内没 onboard，名额退回队首，重派
          </text>

          {/* 时间轴 */}
          <line x1="72" y1="542" x2="944" y2="542" stroke={C.line} strokeWidth="0.8" />
          <path d="M938 538.5 l8 3.5 l-8 3.5" fill="none" stroke={C.line} strokeWidth="0.8" />
          <text x="944" y="556" fontSize="9.2" fill={C.muted} fontFamily={MONO} textAnchor="end">
            时间（示意，非等比例）
          </text>
        </svg>
      </div>
      <p className="mt-1.5 px-1 font-mono text-[0.72rem] leading-relaxed text-muted">
        九条消息、一个 traceId。名额由内核发（4~5），设备只回 permit（6~7）；超时回滚是内核自己的规则——整条链上唯一会主动收回承诺的地方，只有提升机名额。
      </p>
    </div>
  )
}
/* ----------------------------- 8. 算法全链 ----------------------------- */

const OFFLINE = [
  { no: '01', q: '新货放哪个位', algo: 'ABC 分位 + 关联规则', tag: '决定八成倒库率' },
  { no: '02', q: '一单的货怎么聚', algo: '层次聚类 + 最近邻', tag: '少走四成的路' },
  { no: '03', q: '先取哪一托', algo: '最近邻 + 2-opt', tag: '单簇 < 15 托，可解释' },
]

const ONLINE = [
  { no: '04', q: '给哪台车', algo: '拍卖 / 匈牙利', tag: '含空驶与倒库' },
  { no: '05', q: '被挡住怎么办', algo: '打分 + 束搜索', tag: '不倒第二次' },
  { no: '06', q: '怎么走不撞', algo: '时空 A* + 预约表', tag: '先去冲突' },
  { no: '07', q: '谁先用梯', algo: '时间窗 + EDF', tag: '容量 1 单机' },
  { no: '08', q: '环上互等', algo: '资源图 + 环检测', tag: '2 秒发现 5 秒断' },
]

export function AlgoFlow() {
  return (
    <div className="mt-3">
      <p className="px-1 font-mono text-[0.7rem] text-muted md:hidden">← 左右滑动看图 →</p>
      <div className="overflow-x-auto border border-line bg-white px-1 py-1.5 md:px-2">
        <svg
          viewBox="0 0 1000 372"
          style={{ minWidth: 820 }}
          className="block w-full"
          role="img"
          aria-label="算法全链：离线段做库位分配、波次聚簇、取货排序，产出一张取货清单；在线段依次做派车、倒库、路径、抢梯、死锁处理，最后货到出库口"
        >
          {/* 输入 */}
          <text x="500" y="26" fontSize="9.8" fill={C.muted} fontFamily={MONO} textAnchor="middle">
            一车货到了：WMS 下发出库波次
          </text>
          <line x1="500" y1="32" x2="500" y2="50" stroke={C.muted} strokeWidth="0.9" />
          <path d="M496 46 l4 6 l4 -6" fill="none" stroke={C.muted} strokeWidth="0.9" />

          {/* 离线带 */}
          <rect x="60" y="56" width="880" height="96" fill={C.tealSoft} fillOpacity="0.07" stroke={C.tealSoft} strokeDasharray="4 3" />
          <rect x="60" y="56" width="54" height="96" fill={C.tealSoft} fillOpacity="0.16" />
          <text x="87" y="98" fontSize="10.2" fill={C.teal} fontFamily={MONO} textAnchor="middle">
            离线
          </text>
          <text x="87" y="112" fontSize="8.2" fill={C.muted} fontFamily={MONO} textAnchor="middle">
            1 ~ 60 s
          </text>
          {OFFLINE.map((a, i) => {
            const x = 124 + i * 274
            return (
              <g key={a.no}>
                <rect x={x} y="66" width="262" height="76" fill={C.paper} stroke={C.tealSoft} />
                <text x={x + 12} y="90" fontSize="10.6" fill={C.teal} fontFamily={MONO}>
                  {a.no}
                </text>
                <text x={x + 32} y="90" fontSize="10.2" fill={C.teal} fontFamily="'Fraunces', serif">
                  {a.q}
                </text>
                <text x={x + 12} y="110" fontSize="9.2" fill={C.ink} fontFamily={MONO}>
                  {a.algo}
                </text>
                <text x={x + 12} y="129" fontSize="8.6" fill={C.muted} fontFamily={MONO}>
                  {a.tag}
                </text>
              </g>
            )
          })}

          {/* 离线 → 在线 */}
          <line x1="500" y1="152" x2="500" y2="192" stroke={C.muted} strokeWidth="0.9" />
          <path d="M496 188 l4 6 l4 -6" fill="none" stroke={C.muted} strokeWidth="0.9" />
          <text x="512" y="176" fontSize="9" fill={C.muted} fontFamily={MONO}>
            一张取货清单：库位 + 顺序 + 车号
          </text>

          {/* 在线带 */}
          <rect x="60" y="200" width="880" height="102" fill={C.coral} fillOpacity="0.05" stroke={C.coral} strokeDasharray="4 3" opacity="0.9" />
          <rect x="60" y="200" width="54" height="102" fill={C.coral} fillOpacity="0.1" />
          <text x="87" y="244" fontSize="10.2" fill={C.coral} fontFamily={MONO} textAnchor="middle">
            在线
          </text>
          <text x="87" y="258" fontSize="8.2" fill={C.muted} fontFamily={MONO} textAnchor="middle">
            5 ~ 50 ms
          </text>
          {ONLINE.map((a, i) => {
            const x = 124 + i * 164
            return (
              <g key={a.no}>
                <rect x={x} y="210" width="154" height="82" fill={C.paper} stroke={C.coral} strokeOpacity="0.65" />
                <text x={x + 10} y="232" fontSize="9.8" fill={C.coral} fontFamily={MONO}>
                  {a.no}
                </text>
                <text x={x + 27} y="232" fontSize="9.2" fill={C.teal} fontFamily="'Fraunces', serif">
                  {a.q}
                </text>
                <text x={x + 10} y="254" fontSize="8.9" fill={C.ink} fontFamily={MONO}>
                  {a.algo}
                </text>
                <text x={x + 10} y="276" fontSize="8.2" fill={C.muted} fontFamily={MONO}>
                  {a.tag}
                </text>
              </g>
            )
          })}

          {/* 输出 */}
          <line x1="500" y1="302" x2="500" y2="330" stroke={C.muted} strokeWidth="0.9" />
          <path d="M496 326 l4 6 l4 -6" fill="none" stroke={C.muted} strokeWidth="0.9" />
          <text x="500" y="352" fontSize="9.8" fill={C.muted} fontFamily={MONO} textAnchor="middle">
            货到出库口，账已回写
          </text>
        </svg>
      </div>
      <p className="mt-1.5 px-1 font-mono text-[0.72rem] leading-relaxed text-muted">
        一条流水线只走一遍：能离线算的全部提前算完（①~③），在线只剩五个必须毫秒级拍板的决定（④~⑧）。规则够用就别上搜索。
      </p>
    </div>
  )
}

/* ----------------------------- 10. 巷道深度与阻挡 ----------------------------- */

const DEPTH_CELLS: { d: number; cls: 'A' | 'B' | 'C'; sku: string }[] = [
  { d: 1, cls: 'A', sku: 'SKU-1042' },
  { d: 2, cls: 'A', sku: 'SKU-1042' },
  { d: 3, cls: 'B', sku: 'SKU-2317' },
  { d: 4, cls: 'B', sku: 'SKU-2317' },
  { d: 5, cls: 'C', sku: 'SKU-8806' },
  { d: 6, cls: 'C', sku: 'SKU-8806' },
  { d: 7, cls: 'C', sku: 'SKU-8806' },
  { d: 8, cls: 'C', sku: 'SKU-8806' },
]

/** 一条巷道的深度剖面：为什么「挡住」= 倒库 */
export function SlotDepth() {
  const x0 = 128
  const w = 84
  const gap = 6
  const y = 92
  const h = 68
  const cx = (i: number) => x0 + i * (w + gap)

  return (
    <div className="mt-3">
      <p className="px-1 font-mono text-[0.7rem] text-muted md:hidden">← 左右滑动看图 →</p>
      <div className="overflow-x-auto border border-line bg-white px-1 py-1.5 md:px-2">
        <svg
          viewBox="0 0 900 252"
          style={{ minWidth: 760 }}
          className="block w-full"
          role="img"
          aria-label="一条巷道的深度剖面：depth 1 靠巷道口，depth 8 最里；A 类占 depth 1~2，C 类压在最深；要取 depth 7 的托，前面 4 托非空，必须先搬走"
        >
          <text x="36" y="24" fontSize="9.8" fill={C.muted} fontFamily={MONO}>
            同一条巷道 · 8 个深度位 · 每格一托
          </text>

          {/* 巷道口 */}
          <text x="36" y={y + 26} fontSize="9" fill={C.coral} fontFamily={MONO}>
            巷道口
          </text>
          <line x1="36" y1={y + 42} x2="112" y2={y + 42} stroke={C.coral} strokeWidth="1.1" />
          <path d={`M108 ${y + 38} l6 4 l-6 4`} fill="none" stroke={C.coral} strokeWidth="1.1" />
          <text x="36" y={y + 58} fontSize="8.2" fill={C.muted} fontFamily={MONO}>
            车从这里进
          </text>

          {/* 阻挡括号 */}
          <path
            d={`M${cx(2)} ${y - 14} v-10 H${cx(5) + w} v10`}
            fill="none"
            stroke={C.coral}
            strokeWidth="1"
            strokeDasharray="4 2.5"
          />
          <text x={cx(2) + 2} y={y - 30} fontSize="9.2" fill={C.coral} fontFamily={MONO}>
            前面 4 托非空：取 depth 7，得先搬走这 4 托
          </text>

          {/* 货位 */}
          {DEPTH_CELLS.map((c, i) => {
            const hot = c.cls === 'A'
            const target = c.d === 7
            return (
              <g key={c.d}>
                <rect
                  x={cx(i)}
                  y={y}
                  width={w}
                  height={h}
                  fill={hot ? C.tealSoft : C.paper}
                  fillOpacity={hot ? 0.14 : 1}
                  stroke={target ? C.coral : hot ? C.tealSoft : C.line}
                  strokeWidth={target ? 2.2 : 1}
                />
                <text
                  x={cx(i) + w / 2}
                  y={y + 26}
                  fontSize="13"
                  fill={hot ? C.teal : C.ink}
                  fontFamily="'Fraunces', serif"
                  textAnchor="middle"
                >
                  {c.cls}
                </text>
                <text x={cx(i) + w / 2} y={y + 45} fontSize="8.6" fill={C.muted} fontFamily={MONO} textAnchor="middle">
                  {c.sku}
                </text>
                <text x={cx(i) + w / 2} y={y + h - 8} fontSize="9" fill={C.muted} fontFamily={MONO} textAnchor="middle">
                  {c.d}
                </text>
              </g>
            )
          })}

          {/* 目标托 */}
          <line x1={cx(6) + w / 2} y1={y + h + 14} x2={cx(6) + w / 2} y2={y + h + 2} stroke={C.coral} strokeWidth="1.2" />
          <path d={`M${cx(6) + w / 2 - 4} ${y + h + 8} l4 -6 l4 6`} fill="none" stroke={C.coral} strokeWidth="1.2" />
          <text x={cx(6) + w / 2} y={y + h + 28} fontSize="9.2" fill={C.coral} fontFamily={MONO} textAnchor="middle">
            目标托
          </text>

          {/* 成本轴 */}
          <text x="36" y={y + h + 56} fontSize="8.6" fill={C.muted} fontFamily={MONO}>
            取货成本低 → 高
          </text>
          <line x1="112" y1={y + h + 53} x2={cx(7) + w} y2={y + h + 53} stroke={C.line} strokeWidth="1" strokeDasharray="3 3" />
          <text x={cx(7) + w} y={y + h + 56} fontSize="8.6" fill={C.muted} fontFamily={MONO} textAnchor="end">
            最深
          </text>

          <text x="36" y={y + h + 76} fontSize="9" fill={C.muted} fontFamily={MONO}>
            A 类占 depth 1~2（80% 的出库行在这里）；慢货压到最深，靠「先深后浅」装填，前面自然是空的
          </text>
        </svg>
      </div>
      <p className="mt-1.5 px-1 font-mono text-[0.72rem] leading-relaxed text-muted">
        可直取的唯一条件：目标位之前（depth 更小）全部为空。有一个非空，就要先搬走——这就是一次倒库。
      </p>
    </div>
  )
}
