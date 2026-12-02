import { useEffect, useMemo, useState } from 'react'
import {
  planScenario,
  randomScenario,
  scenarios,
  type Cell,
  type PlanResult,
  type Scenario,
} from './planner'
import { injectBeforeBodyEnd, loadOffline } from '../share'
import ShuttleDemo from './ShuttleDemo'
import RecordButton from './RecordButton'
import { mapfPainter } from './film'

type Props = { onBack: () => void }
type DemoMode = 'mapf' | 'shuttle'

/** 演示单文件（mapf-demo.html）里注入的标记：播完自动循环 */
const LOOP_MODE =
  typeof window !== 'undefined' &&
  Boolean((window as unknown as { __MAPF_DEMO_LOOP__?: boolean }).__MAPF_DEMO_LOOP__)

/** 单文件演示版所在路径，与 plugins/single-file-share.ts 的 DEMO_PATH 保持一致 */
const DEMO_PATH = '/mapf-demo.html'

/** 分享出去时把当前场景写进文件，靠启动脚本里这段标记来定位 */
type DemoWindow = {
  __MAPF_DEMO_LOOP__?: boolean
  __MAPF_DEMO_SCENARIO__?: Scenario | null
}

/** 演示单文件里内嵌的场景（没有则为 null） */
const EMBEDDED_SCENARIO =
  typeof window === 'undefined'
    ? null
    : ((window as unknown as DemoWindow).__MAPF_DEMO_SCENARIO__ ?? null)

function sample(path: Cell[] | undefined, time: number) {
  const fallback = { x: 0, y: 0 }
  if (!path || path.length === 0) {
    return { a: fallback, b: fallback, t0: 0, frac: 0, last: 0 }
  }
  const safeTime = Number.isFinite(time) ? Math.max(0, time) : 0
  const last = path.length - 1
  const t0 = Math.min(Math.floor(safeTime), last)
  const t1 = Math.min(t0 + 1, last)
  return {
    a: path[t0] ?? path[0] ?? fallback,
    b: path[t1] ?? path[t0] ?? path[0] ?? fallback,
    t0,
    frac: safeTime - Math.floor(safeTime),
    last,
  }
}

function at(path: Cell[] | undefined, time: number): { x: number; y: number; waiting: boolean } {
  const { a, b, t0, frac, last } = sample(path, time)
  return {
    x: a.x + (b.x - a.x) * frac,
    y: a.y + (b.y - a.y) * frac,
    waiting: a.x === b.x && a.y === b.y && t0 < last,
  }
}

function pose(path: Cell[] | undefined, time: number) {
  const { a, b } = sample(path, time)
  const dx = b.x - a.x
  const dy = b.y - a.y
  return dx === 0 && dy === 0 ? 0 : (Math.atan2(dy, dx) * 180) / Math.PI
}

function stationLabelAt(scenario: Scenario, cell: Cell) {
  return scenario.stations?.find((s) => s.cell.x === cell.x && s.cell.y === cell.y)?.label
}

export default function Demo({ onBack }: Props) {
  const [mode, setMode] = useState<DemoMode>(() => {
    const wanted = window.location.hash.split('/')[1]
    if (wanted === 'shuttle') return 'shuttle'
    const injected = (window as unknown as { __MAPF_DEMO_MODE__?: string }).__MAPF_DEMO_MODE__
    return injected === 'shuttle' ? 'shuttle' : 'mapf'
  })
  const [scenarioId, setScenarioId] = useState(() => {
    const wanted = window.location.hash.split('/')[1]
    return (
      scenarios.find((s) => s.id === wanted)?.id ??
      scenarios.find((s) => s.id === 'factory')?.id ??
      scenarios[0].id
    )
  })
  const [custom, setCustom] = useState<Scenario | null>(EMBEDDED_SCENARIO)
  const scenario = custom ?? scenarios.find((s) => s.id === scenarioId) ?? scenarios[0]
  const plan = useMemo(() => planScenario(scenario), [scenario])
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1.2)
  const [showLock, setShowLock] = useState(false)
  const [share, setShare] = useState<'idle' | 'working'>('idle')
  const [shareNote, setShareNote] = useState('')
  const [seenScenario, setSeenScenario] = useState(scenario.id)
  if (seenScenario !== scenario.id) {
    setSeenScenario(scenario.id)
    setTime(0)
    setPlaying(true)
  }
  const clock = Number.isFinite(time) ? Math.min(Math.max(time, 0), plan.makespan) : 0
  // 录屏：同一份规划，另画一份到 canvas 上（1.6 倍速导出，文件不至于太长）
  const painter = useMemo(() => mapfPainter(scenario, plan), [scenario, plan])
  const filmName = `MAPF演示-${scenario.name.replace(/[\\/:*?"<>|]/g, '')}`

  useEffect(() => {
    if (!playing || !plan.ok) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      setTime((current) => {
        const next = current + dt * speed
        if (next >= plan.makespan) {
          setPlaying(false)
          return plan.makespan
        }
        return next
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, plan.makespan, plan.ok, speed])

  const replay = () => {
    setTime(0)
    setPlaying(true)
  }

  // 演示单文件：跑完停一会儿自动重播，像看板一样一直转
  useEffect(() => {
    if (!LOOP_MODE || playing || !plan.ok || time < plan.makespan) return
    const timer = setTimeout(() => {
      setTime(0)
      setPlaying(true)
    }, 1600)
    return () => clearTimeout(timer)
  }, [plan.ok, plan.makespan, playing, time])

  async function shareDemo() {
    if (share === 'working') return
    setShare('working')
    setShareNote('正在打包单文件…')
    try {
      let html = await loadOffline(DEMO_PATH)
      // 把「当前看的这张图」写进文件，对方打开就是同一个演示。
      // 文件里可能已经有启动脚本（演示变体 / 之前分享过的副本），也可能没有（速查单文件），分两种处理。
      const boot =
        '<script>window.__MAPF_DEMO_LOOP__=true;' +
        `window.__MAPF_DEMO_MODE__=${JSON.stringify(mode)};` +
        `window.__MAPF_DEMO_SCENARIO__=${JSON.stringify(scenario)};` +
        `if(!window.location.hash||window.location.hash==='#'){window.location.hash='${mode === 'shuttle' ? '#demo/shuttle' : '#demo'}'}</script>`
      const mark = '__MAPF_DEMO_LOOP__=true'
      // 只在文件末尾这一段里找启动脚本：bundle 出现在文件前部，避免误伤打包代码
      const tailStart = Math.max(0, html.length - 40_000)
      const at = html.indexOf(mark, tailStart)
      const open = at >= 0 ? html.lastIndexOf('<script>', at) : -1
      const close = at >= 0 ? html.indexOf('</script>', at) : -1
      if (at >= 0 && open >= tailStart && close > at) {
        html = html.slice(0, open) + boot + html.slice(close + '</script>'.length)
      } else {
        html = injectBeforeBodyEnd(html, boot)
      }
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      const safeName = scenario.name.replace(/[\\/:*?"<>|]/g, '')
      link.download = mode === 'shuttle' ? '四向穿梭车演示.html' : `MAPF演示-${safeName}.html`
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1500)
      setShare('idle')
      setShareNote(
        `已下载 ${Math.round(blob.size / 1024)} kB 单文件 · 对方双击打开就自动演示，不用联网`,
      )
    } catch {
      setShare('idle')
      setShareNote('生成失败：请先跑一次 npm run build，再重新点分享')
    }
  }

  const pickPreset = (id: string) => {
    setCustom(null)
    setScenarioId(id)
  }

  const randomize = () => {
    // 生成器内部已经用规划器验证过可解，这里直接用
    setCustom(randomScenario())
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 md:px-8">
        <div>
          <p className="font-mono text-[11px] tracking-[0.18em] text-teal-soft uppercase">
            {mode === 'shuttle' ? 'Four-way shuttle · 顶升式' : 'Prioritized space-time A*'}
          </p>
          <h1 className="font-display text-2xl text-teal md:text-3xl">
            {mode === 'shuttle' ? '一托货怎么进出' : '几台车同时上路'}
          </h1>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={shareDemo}
              disabled={share === 'working'}
              className="bg-teal px-3 py-1.5 font-mono text-xs tracking-wide text-paper transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {share === 'working' ? '打包中…' : '分享演示页'}
            </button>
            <button
              type="button"
              onClick={onBack}
              className="font-mono text-sm text-teal-soft hover:underline"
            >
              ← 返回速查
            </button>
          </div>
          {shareNote ? (
            <p className="max-w-[26rem] text-right font-mono text-[11px] leading-relaxed text-muted">
              {shareNote}
            </p>
          ) : null}
        </div>
      </header>

      <div className="border-b border-line bg-white/50">
        <div className="mx-auto flex max-w-6xl gap-1 px-4 md:px-8">
          {[
            { id: 'mapf' as const, label: '多车路径规划', sub: '谁先走、谁让谁' },
            { id: 'shuttle' as const, label: '四向穿梭车', sub: '一托货怎么进出' },
          ].map((tab) => {
            const active = mode === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`-mb-px border-b-2 px-3 py-2.5 text-left transition-colors ${
                  active ? 'border-coral text-teal' : 'border-transparent text-muted hover:text-teal'
                }`}
              >
                <span className="block text-[13.5px] leading-none">{tab.label}</span>
                <span className="mt-1 block font-mono text-[10px] leading-none opacity-70">{tab.sub}</span>
              </button>
            )
          })}
        </div>
      </div>

      {mode === 'shuttle' ? (
        <ShuttleDemo loop={LOOP_MODE} />
      ) : (
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_280px] md:px-8">
        <section className="min-w-0">
          <p className="max-w-2xl text-sm leading-relaxed text-muted">{scenario.blurb}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {scenarios.map((item) => {
              const active = item.id === scenario.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => pickPreset(item.id)}
                  className={`px-3 py-1.5 font-mono text-xs ${
                    active ? 'bg-teal text-paper' : 'bg-sand text-teal-soft'
                  }`}
                >
                  {item.name}
                </button>
              )
            })}
            <button
              type="button"
              onClick={randomize}
              className={`px-3 py-1.5 font-mono text-xs ${
                scenario.id.startsWith('random-') ? 'bg-teal text-paper' : 'bg-sand text-teal-soft'
              }`}
            >
              随机地图
            </button>
          </div>

          <MapView scenario={scenario} plan={plan} time={clock} showLock={showLock} />

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (time >= plan.makespan) replay()
                else setPlaying((v) => !v)
              }}
              className="bg-teal px-4 py-2 font-mono text-sm text-paper"
            >
              {!plan.ok ? '规划失败' : time >= plan.makespan ? '再跑一次' : playing ? '暂停' : '播放'}
            </button>
            <button
              type="button"
              onClick={replay}
              className="border border-line px-3 py-2 font-mono text-sm text-teal-soft"
            >
              回到起点
            </button>
            <RecordButton
              paint={painter}
              duration={plan.makespan}
              speed={1.6}
              fileName={filmName}
              disabled={!plan.ok}
              onStart={() => setPlaying(false)}
            />
            <label className="flex items-center gap-2 font-mono text-xs text-muted">
              速度
              <input
                type="range"
                min={0.4}
                max={2.4}
                step={0.2}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
              />
              {speed.toFixed(1)}×
            </label>
            <label className="flex items-center gap-2 font-mono text-xs text-muted">
              <input
                type="checkbox"
                checked={showLock}
                onChange={(e) => setShowLock(e.target.checked)}
              />
              锁定接下来 3 步
            </label>
          </div>

          <label className="mt-3 block">
            <span className="font-mono text-[11px] text-muted">
              时刻 {clock.toFixed(1)} / {plan.makespan}
            </span>
            <input
              className="mt-1 w-full accent-teal"
              type="range"
              min={0}
              max={Math.max(plan.makespan, 1)}
              step={0.05}
              value={clock}
              onChange={(e) => {
                setPlaying(false)
                setTime(Number(e.target.value))
              }}
            />
          </label>
        </section>

        <aside className="min-w-0 space-y-4">
          <div className="border border-line bg-panel/60 p-4">
            <h2 className="font-mono text-[11px] tracking-wider text-muted uppercase">这次规划</h2>
            {plan.ok ? (
              <>
                <p className="mt-2 text-sm leading-relaxed">
                  按优先级逐车做时空 A*：先走的车占住 (格子, 时刻)，后走的车避开。
                  到达时间一样时先挑不用倒车的走法，能等就不倒车；真要退让，
                  也提前退到旁边空位等着，不顶着对方车头再闪。
                  各规划顺序都试一遍，挑最不折腾的一组。
                </p>
                <p className="mt-2 font-mono text-xs text-muted">
                  总代价 {plan.soc}，最晚到达 {plan.makespan}。
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm leading-relaxed">
                这一组起点终点在当前时限内没排出无冲突路径。换一个场景，或再随机一次。
              </p>
            )}
          </div>

          <ul className="space-y-2">
            {scenario.agents.map((agent, i) => {
              const step = plan.log.find((item) => item.name === agent.name)
              const route = plan.paths[i]
              const pos = plan.ok && route?.length ? at(route, clock) : null
              const arrived = Boolean(step && clock >= step.length)
              const from = stationLabelAt(scenario, agent.start)
              const to = stationLabelAt(scenario, agent.goal)
              return (
                <li key={agent.name} className="border border-line bg-paper px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm">
                      <i
                        className="inline-block h-2.5 w-2.5 rounded-full"
                        style={{ background: agent.color }}
                      />
                      车{agent.name}
                    </span>
                    <span className="font-mono text-[11px] text-muted">
                      {arrived ? '已送达' : pos?.waiting ? '等待避让' : '搬运中'}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-muted">
                    {from && to
                      ? `工位 ${from} → 工位 ${to}`
                      : `(${agent.start.x},${agent.start.y}) → (${agent.goal.x},${agent.goal.y})`}
                    {step ? ` · ${step.length} 步` : ''}
                  </p>
                  {step ? <p className="mt-1 text-xs leading-relaxed text-ink/80">{step.note}</p> : null}
                </li>
              )
            })}
          </ul>
        </aside>
      </div>
      )}
    </div>
  )
}

function MapView({
  scenario,
  plan,
  time,
  showLock,
}: {
  scenario: Scenario
  plan: PlanResult
  time: number
  showLock: boolean
}) {
  const { width, height } = scenario
  const obstacle = new Set(scenario.obstacles.map((c) => `${c.x},${c.y}`))

  return (
    <div className="mt-4 overflow-x-auto border border-line bg-[#dfe8e2] p-3">
      <div
        className="relative mx-auto"
        style={{ width: 'min(100%, 720px)', minWidth: 520, aspectRatio: `${width} / ${height}` }}
      >
        <div
          className="absolute inset-0 grid"
          style={{
            gridTemplateColumns: `repeat(${width}, 1fr)`,
            gridTemplateRows: `repeat(${height}, 1fr)`,
          }}
        >
          {Array.from({ length: width * height }, (_, i) => {
            const x = i % width
            const y = Math.floor(i / width)
            const blocked = obstacle.has(`${x},${y}`)
            return (
              <div
                key={`${x},${y}`}
                className={blocked ? 'bg-teal' : 'bg-[#f4f7f5]'}
                style={{
                  // 货架区也留出浅格线，一大片深色看着像黑板，有格线才像货位
                  boxShadow: blocked
                    ? 'inset 0 0 0 1px rgba(255,255,255,0.09)'
                    : 'inset 0 0 0 1px rgba(15,61,62,0.08)',
                }}
              />
            )
          })}
        </div>

        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox={`0 0 ${width} ${height}`}
        >
          {scenario.stations?.map((station) => (
            <g key={station.id}>
              <rect
                x={station.cell.x + 0.08}
                y={station.cell.y + 0.08}
                width={0.84}
                height={0.84}
                fill="#d97757"
                fillOpacity={0.16}
                stroke="#0f3d3e"
                strokeWidth={0.045}
                strokeDasharray="0.12 0.1"
                opacity={0.7}
              />
              <text
                x={station.cell.x + 0.5}
                y={station.cell.y + 0.5}
                fontSize={0.4}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#0f3d3e"
                opacity={0.45}
                fontFamily="ui-monospace, SFMono-Regular, monospace"
              >
                {station.label}
              </text>
            </g>
          ))}
          {plan.ok &&
            plan.paths.map((path, i) => (
              <polyline
                key={scenario.agents[i].name}
                points={path
                  .filter((c) => c && Number.isFinite(c.x) && Number.isFinite(c.y))
                  .map((c) => `${c.x + 0.5},${c.y + 0.5}`)
                  .join(' ')}
                fill="none"
                stroke={scenario.agents[i].color}
                strokeWidth={0.12}
                strokeDasharray="0.18 0.16"
                opacity={0.85}
              />
            ))}
          {scenario.agents.map((agent) => (
            <g key={`goal-${agent.name}`}>
              <circle
                cx={agent.goal.x + 0.5}
                cy={agent.goal.y + 0.5}
                r={0.28}
                fill="none"
                stroke={agent.color}
                strokeWidth={0.06}
              />
            </g>
          ))}
          {showLock &&
            plan.ok &&
            plan.paths.map((path, i) => {
              const start = Math.max(0, Math.min(Math.ceil(Number.isFinite(time) ? time : 0), path.length - 1))
              const cells = path.slice(start, start + 3).filter((c) => c && Number.isFinite(c.x))
              return cells.map((c, k) => (
                <rect
                  key={`${i}-${k}-${c.x}-${c.y}`}
                  x={c.x + 0.12}
                  y={c.y + 0.12}
                  width={0.76}
                  height={0.76}
                  fill={scenario.agents[i].color}
                  opacity={0.18 - k * 0.04}
                />
              ))
            })}
        </svg>

        {plan.ok &&
          scenario.agents.map((agent, i) => {
            const route = plan.paths[i]
            if (!route?.length) return null
            const pos = at(route, time)
            const angle = pose(route, time)
            return (
              <div
                key={agent.name}
                className="absolute flex items-center justify-center"
                style={{
                  left: `${(pos.x / width) * 100}%`,
                  top: `${(pos.y / height) * 100}%`,
                  width: `${100 / width}%`,
                  height: `${100 / height}%`,
                }}
              >
                <div
                  className="flex items-center justify-center rounded-[30%] text-[10px] font-medium text-white"
                  style={{
                    width: '68%',
                    height: '68%',
                    background: agent.color,
                    transform: `rotate(${angle}deg)`,
                  }}
                >
                  <span style={{ transform: `rotate(${-angle}deg)` }}>{agent.name}</span>
                </div>
              </div>
            )
          })}
      </div>
      <p className="mt-2 font-mono text-[11px] text-muted">
        虚线是规划路径，圆圈是终点，方框字母是工位。勾选锁定时，高亮的是这台车接下来允许走的 3 格。
      </p>
      <p className="mt-1 font-mono text-[11px] text-coral md:hidden">← 地图可以左右滑动 →</p>
    </div>
  )
}
