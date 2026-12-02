import { useEffect, useMemo, useState } from 'react'
import {
  AISLE_C,
  BLOCKS,
  CROSS_R,
  DEPTH,
  LIFT,
  RACK_ROWS,
  SLOT_COLS,
  SLOT_TOTAL,
  TOTAL_C,
  TOTAL_R,
  blockOf,
  buildTimeline,
  frameAt,
  slotLabel,
  type Frame,
} from './shuttleSim'
import RecordButton from './RecordButton'
import { shuttlePainter } from './film'

const CELL_W = 100 / TOTAL_C
const CELL_H = 100 / TOTAL_R

/** 格子坐标 → 百分比定位；c/r 可以是小数（车在格与格之间） */
function cellStyle(c: number, r: number) {
  return {
    left: `${c * CELL_W}%`,
    top: `${r * CELL_H}%`,
    width: `${CELL_W}%`,
    height: `${CELL_H}%`,
  }
}

const SLOTS = SLOT_COLS.flatMap((c) => RACK_ROWS.map((r) => ({ c, r })))

export default function ShuttleDemo({ loop }: { loop: boolean }) {
  const timeline = useMemo(() => buildTimeline(), [])
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1.3)
  const [showRail, setShowRail] = useState(true)
  const [showTrail, setShowTrail] = useState(true)

  const clock = Math.min(Math.max(time, 0), timeline.total)
  // 录屏用的画布：同一个时间轴，另画一份到 canvas 上
  const painter = useMemo(
    () => shuttlePainter(timeline, { rail: showRail, trail: showTrail }),
    [timeline, showRail, showTrail],
  )

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      setTime((current) => {
        const next = current + dt * speed
        if (next >= timeline.total) {
          setPlaying(false)
          return timeline.total
        }
        return next
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed, timeline.total])

  // 演示单文件：跑完歇一下自己接着跑，像现场看板
  useEffect(() => {
    if (!loop || playing || time < timeline.total) return
    const timer = setTimeout(() => {
      setTime(0)
      setPlaying(true)
    }, 1500)
    return () => clearTimeout(timer)
  }, [loop, playing, time, timeline.total])

  const frame = frameAt(timeline, clock)
  const { run, step } = frame
  const targetSlot = slotLabel(run.slot.c, run.slot.r)
  const targetBlock = blockOf(run.slot.c, run.slot.r)
  const lifting = step.kind === 'lift' || step.kind === 'drop'

  const replay = () => {
    setTime(0)
    setPlaying(true)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-8">
      <p className="max-w-3xl text-[14.5px] leading-relaxed text-muted">
        一条主路从电梯口直插到底，<span className="text-ink">主路两侧全是货架</span>：左边一块、右边一块，
        横向再用两条横路切成上中下三段，一共 <span className="text-ink">6 个大块</span>，每块两侧都能进出、
        最深扎 10 个货位。车沿主路走，到行口横着扎进去，扎多深就是第几个位置——路只有 3 竖 4 横，
        剩下的面积全给了货位。
      </p>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_272px]">
        <section className="min-w-0">
          <div className="border border-line bg-white p-3 md:p-4">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-mono text-[11px] tracking-[0.14em] text-muted uppercase">
                单层俯视 · 6 大块 × {DEPTH} 深 × 2 排 = {SLOT_TOTAL} 个库位
              </h2>
              <div className="flex flex-wrap items-center gap-3 font-mono text-[10.5px] text-muted">
                <Legend className="bg-teal-soft" label="有货" />
                <Legend className="border border-line bg-white" label="空位" />
                <Legend className="bg-[#dbe7e1]" label="主路" />
                <Legend className="bg-[#e2ece7]" label="支路" />
                <Legend className="bg-coral" label="车" />
                <Legend className="bg-[#0f3d3e]" label="提升机" />
              </div>
            </div>

            <p className="mb-1.5 text-right font-mono text-[10px] text-muted sm:hidden">
              ← 库区可以左右滑动 →
            </p>
            <div className="overflow-x-auto">
              <div style={{ minWidth: 760 }}>
                <RackView frame={frame} showRail={showRail} showTrail={showTrail} lifting={lifting} />
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11.5px] text-muted">
              <span className="text-ink">SC-01 · {step.phase}</span>
              <span>{step.detail}</span>
              <span className="ml-auto">已走 {frame.cellsDone} 格</span>
              <span>任务 {run.spec.id}</span>
            </div>
            <div className="mt-1.5 h-[3px] w-full bg-line/50">
              <div className="h-full bg-coral" style={{ width: `${Math.round(frame.jobProgress * 100)}%` }} />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={() => {
                if (clock >= timeline.total) replay()
                else setPlaying((v) => !v)
              }}
              className="bg-teal px-4 py-1.5 font-mono text-[13px] text-paper"
            >
              {clock >= timeline.total ? '再跑一遍' : playing ? '暂停' : '播放'}
            </button>
            <button
              type="button"
              onClick={replay}
              className="border border-line px-3 py-1.5 font-mono text-[13px] text-teal-soft"
            >
              回到起点
            </button>
            <RecordButton
              paint={painter}
              duration={timeline.total}
              fileName="四向穿梭车演示"
              onStart={() => setPlaying(false)}
            />
            <label className="flex items-center gap-2 font-mono text-[12px] text-muted">
              速度
              <input
                type="range"
                min={0.5}
                max={2.6}
                step={0.1}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-24 accent-teal"
              />
              {speed.toFixed(1)}×
            </label>
            <label className="flex items-center gap-1.5 font-mono text-[12px] text-muted">
              <input type="checkbox" checked={showRail} onChange={(e) => setShowRail(e.target.checked)} />
              轨道
            </label>
            <label className="flex items-center gap-1.5 font-mono text-[12px] text-muted">
              <input type="checkbox" checked={showTrail} onChange={(e) => setShowTrail(e.target.checked)} />
              本趟路径
            </label>
          </div>

          <label className="mt-2.5 block">
            <span className="font-mono text-[11px] text-muted">
              时刻 {clock.toFixed(1)} / {timeline.total.toFixed(1)} s · 第 {frame.jobIndex + 1} 单
            </span>
            <input
              type="range"
              min={0}
              max={timeline.total}
              step={0.05}
              value={clock}
              onChange={(e) => {
                setPlaying(false)
                setTime(Number(e.target.value))
              }}
              className="mt-1 w-full accent-coral"
            />
          </label>
        </section>

        <aside className="min-w-0 space-y-3">
          <div className="border border-line bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-mono text-[10.5px] tracking-[0.14em] text-muted uppercase">当前任务</h2>
              <span
                className={`px-1.5 py-0.5 font-mono text-[10.5px] ${
                  run.spec.kind === 'out' ? 'bg-coral/15 text-coral' : 'bg-teal/10 text-teal'
                }`}
              >
                {run.spec.kind === 'out' ? '出库' : '入库'}
              </span>
            </div>
            <p className="mt-1 font-mono text-[15px] text-ink">{run.spec.id}</p>
            <dl className="mt-2 space-y-1 text-[12.5px]">
              <Row k="库位" v={targetSlot} />
              <Row k="托盘" v={run.spec.pallet} />
              <Row k="块位" v={targetBlock ? `${targetBlock.id} 块 · 第 ${run.depth} 深` : '—'} />
              <Row k="路线" v={run.spec.kind === 'out' ? `${targetSlot} → 提升机` : `提升机 → ${targetSlot}`} />
            </dl>
            <p className="mt-2.5 border-t border-line/60 pt-2 text-[12.5px] leading-snug text-muted">
              <span className="text-ink">{step.phase}</span> · {step.detail}
            </p>
          </div>

          <div className="border border-line bg-white p-3.5">
            <h2 className="font-mono text-[10.5px] tracking-[0.14em] text-muted uppercase">任务队列</h2>
            <ul className="mt-2 space-y-1">
              {timeline.runs.map((item, i) => {
                const state = clock >= item.t1 ? 'done' : clock >= item.t0 ? 'now' : 'next'
                return (
                  <li
                    key={item.spec.id}
                    className={`flex items-center gap-2 border-l-2 py-1 pl-2 ${
                      state === 'now' ? 'border-coral bg-coral/5' : 'border-line/60'
                    }`}
                  >
                    <span
                      className={`font-mono text-[10px] ${item.spec.kind === 'out' ? 'text-coral' : 'text-teal-soft'}`}
                    >
                      {item.spec.kind === 'out' ? '出' : '入'}
                    </span>
                    <span className="font-mono text-[11.5px] text-ink">{slotLabel(item.slot.c, item.slot.r)}</span>
                    <span className="ml-auto font-mono text-[10.5px] text-muted">
                      {state === 'done' ? '完成' : state === 'now' ? '执行中' : `第 ${i + 1} 单`}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="border border-line bg-white p-3.5">
            <h2 className="font-mono text-[10.5px] tracking-[0.14em] text-muted uppercase">这一层的数</h2>
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2.5">
              <Stat n={`${frame.occupied.size}`} unit={`/${SLOT_TOTAL}`} l="有货库位" />
              <Stat n={`${Math.round((frame.occupied.size / SLOT_TOTAL) * 100)}`} unit="%" l="库位利用率" />
              <Stat n={`${frame.outDone}`} unit="托" l="已出库" />
              <Stat n={`${frame.inDone}`} unit="托" l="已入库" />
            </div>
            <p className="mt-2.5 border-t border-line/60 pt-2 text-[11.5px] leading-relaxed text-muted">
              出库把库位转空、入库把库位填上，账随动作走——这是「盘得上」的前提。
            </p>
          </div>
        </aside>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          {
            k: '主路两侧全是货架',
            v: '一条主路从电梯口直通到底，左右各挂一块 10 深的货架，横向两条横路再切成 3 段。全场只有 3 竖 4 横，路占不到三成。',
          },
          {
            k: '左右进出，扎多深是第几深',
            v: '每块的左右两侧都是竖路，车到行口横着扎进去：扎 1 格是第 1 深，扎 10 格是第 10 深。取货不穿别人的货位。',
          },
          {
            k: '瓶颈不在车',
            v: '换层只能过提升机（轿厢容量 1，一次启停 10~30 s，单台 45~60 托/时），所以先算提升机节拍，再决定投几台车。',
          },
        ].map((item) => (
          <div key={item.k} className="border border-line bg-white px-3.5 py-3">
            <p className="font-mono text-[10.5px] tracking-wide text-coral uppercase">{item.k}</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{item.v}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <i className={`inline-block h-2.5 w-2.5 rounded-[1px] ${className}`} />
      {label}
    </span>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="w-9 shrink-0 text-muted">{k}</dt>
      <dd className="min-w-0 font-mono text-[12.5px] text-ink">{v}</dd>
    </div>
  )
}

function Stat({ n, unit, l }: { n: string; unit: string; l: string }) {
  return (
    <div>
      <p className="font-display text-[21px] leading-none text-teal">
        {n}
        <span className="ml-0.5 font-mono text-[10.5px] text-muted">{unit}</span>
      </p>
      <p className="mt-1 text-[11px] leading-none text-muted">{l}</p>
    </div>
  )
}

function RackView({
  frame,
  showRail,
  showTrail,
  lifting,
}: {
  frame: Frame
  showRail: boolean
  showTrail: boolean
  lifting: boolean
}) {
  const { shuttle, pallet, run } = frame
  const target = run.slot
  const trail = frame.step.kind === 'move' ? frame.step.path : null

  /** 顶升/下降时托盘在车上，货位上那份要藏起来，否则一托货画两遍 */
  const hideKey = pallet && pallet.lift > 0.04 ? `${Math.round(pallet.c)},${Math.round(pallet.r)}` : null

  return (
    <div className="flex gap-1.5">
      <BandAxis />
      <div className="relative min-w-0 flex-1 pt-4">
        <LiftTag />
        <div
          data-rack
          className="relative overflow-hidden border border-line bg-white"
          style={{ aspectRatio: `${TOTAL_C} / ${TOTAL_R}` }}
        >
          {/* 6 大块货架底：白块 = 货架，灰绿带 = 路 */}
          {BLOCKS.map((b) => (
            <div
              key={b.id}
              className="absolute bg-white"
              style={{
                left: `${b.c0 * CELL_W}%`,
                width: `${(b.c1 - b.c0 + 1) * CELL_W}%`,
                top: `${b.r0 * CELL_H}%`,
                height: `${(b.r1 - b.r0 + 1) * CELL_H}%`,
                boxShadow: 'inset 0 0 0 1px rgba(15,61,62,0.16)',
              }}
            />
          ))}

          {/* 横路 */}
          {CROSS_R.map((r) => (
            <div
              key={`cross-${r}`}
              className="absolute bg-[#e2ece7]"
              style={{ left: 0, width: '100%', top: `${r * CELL_H}%`, height: `${CELL_H}%` }}
            >
              {showRail && r !== 0 ? (
                <span className="absolute inset-x-0 top-1/2 border-t border-dashed border-teal/20" />
              ) : null}
            </div>
          ))}

          {/* 竖路（主路稍深） */}
          {AISLE_C.map((c) => (
            <div
              key={`aisle-${c}`}
              className={`absolute ${c === LIFT.c ? 'bg-[#d8e6df]' : 'bg-[#e2ece7]'}`}
              style={{ left: `${c * CELL_W}%`, width: `${CELL_W}%`, top: 0, height: '100%' }}
            >
              {showRail ? (
                <span className="absolute inset-y-0 left-1/2 border-l border-dashed border-teal/20" />
              ) : null}
            </div>
          ))}

          {/* 块号：贴在每块左上角上方的横路里，压不到货 */}
          {BLOCKS.map((b) => (
            <span
              key={`tag-${b.id}`}
              className="pointer-events-none absolute font-mono text-[8.5px] leading-none tracking-[0.12em] text-teal/60"
              style={{
                left: `${b.c0 * CELL_W}%`,
                top: `${b.r0 * CELL_H}%`,
                transform: 'translate(2px, -105%)',
              }}
            >
              {b.id}
            </span>
          ))}

          {/* 提升机 / 出入库口：主路顶端的交接位 */}
          <div className="absolute" style={cellStyle(LIFT.c, LIFT.r)}>
            <div className="absolute inset-[6%] flex items-center justify-center bg-[#0f3d3e] shadow-[0_0_0_1px_#fff]">
              <span className="text-[13px] leading-none text-paper">↑</span>
            </div>
          </div>

          {/* 本趟路径：画在货下面，货压住路径才自然 */}
          {showTrail && trail && trail.length > 1 ? (
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox={`0 0 ${TOTAL_C} ${TOTAL_R}`}
              preserveAspectRatio="none"
            >
              <polyline
                points={trail.map((p) => `${p.c + 0.5},${p.r + 0.5}`).join(' ')}
                fill="none"
                stroke="#d97757"
                strokeWidth={0.045}
                strokeDasharray="0.15 0.13"
                opacity={0.8}
              />
            </svg>
          ) : null}

          {SLOTS.map(({ c, r }) => {
            const key = `${c},${r}`
            const isTarget = c === target.c && r === target.r
            const filled = frame.occupied.has(key) && hideKey !== key
            // 车在货位里时，把这一格的货「透视」掉一点——车是从货位底下穿过去的
            const under = Math.min(1, Math.max(0, 1 - Math.max(Math.abs(shuttle.c - c), Math.abs(shuttle.r - r))))
            return (
              <div key={key} className="absolute" style={cellStyle(c, r)}>
                {filled ? (
                  <div
                    className="absolute inset-[4%] rounded-[1px] bg-teal-soft shadow-[inset_0_0_0_1px_rgba(243,246,244,0.3)]"
                    style={{ opacity: 1 - 0.8 * under }}
                  />
                ) : under < 0.5 ? (
                  <div className="absolute inset-[4%] bg-[#f6faf8] shadow-[inset_0_0_0_1px_rgba(15,61,62,0.1)]" />
                ) : null}
                {isTarget ? (
                  <>
                    <span className="absolute left-[3%] top-[3%] h-[24%] w-[24%] border-l-2 border-t-2 border-coral" />
                    <span className="absolute right-[3%] top-[3%] h-[24%] w-[24%] border-r-2 border-t-2 border-coral" />
                    <span className="absolute bottom-[3%] left-[3%] h-[24%] w-[24%] border-b-2 border-l-2 border-coral" />
                    <span className="absolute bottom-[3%] right-[3%] h-[24%] w-[24%] border-b-2 border-r-2 border-coral" />
                    <span className="absolute left-1/2 top-[-2px] -translate-x-1/2 -translate-y-full whitespace-nowrap bg-coral px-1 py-[1px] font-mono text-[8px] leading-none text-white">
                      {slotLabel(c, r)}
                    </span>
                  </>
                ) : null}
              </div>
            )
          })}

          {/* 车：托盘在它上面，所以先画车、后画托盘 */}
          <div className="pointer-events-none absolute" style={cellStyle(shuttle.c, shuttle.r)}>
            <div className="flex h-full w-full items-center justify-center">
              <div
                className="relative flex items-center justify-center rounded-[18%] bg-coral"
                style={{
                  width: '72%',
                  height: '72%',
                  transform: `rotate(${shuttle.angle}deg)`,
                  boxShadow: `0 0 0 1.5px #fff, 0 2px 7px rgba(15,61,62,0.38)${
                    lifting ? ', 0 0 0 5px rgba(217,119,87,0.3)' : ''
                  }`,
                }}
              >
                <span className="block h-[30%] w-[30%] rotate-45 border-r-2 border-t-2 border-white/90" />
                <span className="absolute left-[8%] top-[8%] h-[13%] w-[13%] rounded-full bg-[#a4532f]/70" />
                <span className="absolute right-[8%] top-[8%] h-[13%] w-[13%] rounded-full bg-[#a4532f]/70" />
                <span className="absolute bottom-[8%] left-[8%] h-[13%] w-[13%] rounded-full bg-[#a4532f]/70" />
                <span className="absolute bottom-[8%] right-[8%] h-[13%] w-[13%] rounded-full bg-[#a4532f]/70" />
              </div>
            </div>
          </div>

          {/* 托盘：在货架上时由库位表示，这里只画「在车上 / 交接位」的那一段 */}
          {pallet ? (
            <div className="pointer-events-none absolute" style={cellStyle(pallet.c, pallet.r)}>
              <div className="flex h-full w-full items-center justify-center">
                <div
                  className="rounded-[1px] bg-teal"
                  style={{
                    width: `${40 - pallet.lift * 8}%`,
                    height: `${40 - pallet.lift * 8}%`,
                    opacity: pallet.fade,
                    transform: `translateY(${-13 * pallet.lift}%)`,
                    boxShadow: `0 0 0 1px rgba(243,246,244,0.45), 0 ${2 + 8 * pallet.lift}px ${
                      5 + 9 * pallet.lift
                    }px rgba(15,61,62,0.32)`,
                  }}
                >
                  <div className="flex h-full items-stretch justify-evenly px-[14%]">
                    <span className="w-[9%] bg-paper/25" />
                    <span className="w-[9%] bg-paper/25" />
                    <span className="w-[9%] bg-paper/25" />
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

/** 电梯口标签：贴在库区上沿、主路正上方 */
function LiftTag() {
  return (
    <div
      className="pointer-events-none absolute top-0 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap"
      style={{ left: `${(LIFT.c + 0.5) * CELL_W}%` }}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-coral" />
      <span className="text-[10.5px] leading-none text-coral">提升机 · 出入库口</span>
    </div>
  )
}

/** 左侧段标尺：A / B / C 三段，各占两排 */
function BandAxis() {
  return (
    <div className="relative w-[15px] shrink-0" style={{ marginTop: 16 }}>
      {(['A', 'B', 'C'] as const).map((band, i) => {
        const [r0, r1] = [
          [1, 2],
          [4, 5],
          [7, 8],
        ][i]
        return (
          <div
            key={band}
            className="absolute flex w-full items-center justify-center"
            style={{
              top: `${(r0 / TOTAL_R) * 100}%`,
              height: `${((r1 - r0 + 1) / TOTAL_R) * 100}%`,
            }}
          >
            <span className="font-mono text-[9.5px] text-muted/70">{band}</span>
          </div>
        )
      })}
    </div>
  )
}
