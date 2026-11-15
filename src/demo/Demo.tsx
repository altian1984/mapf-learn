import { useEffect, useMemo, useState } from 'react'
import {
  planScenario,
  randomScenario,
  scenarios,
  type Cell,
  type PlanResult,
  type Scenario,
} from './planner'

type Props = { onBack: () => void }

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

export default function Demo({ onBack }: Props) {
  const [scenarioId, setScenarioId] = useState(scenarios[0].id)
  const [custom, setCustom] = useState<Scenario | null>(null)
  const scenario = custom ?? scenarios.find((s) => s.id === scenarioId) ?? scenarios[0]
  const plan = useMemo(() => planScenario(scenario), [scenario])
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [showLock, setShowLock] = useState(true)
  const [seenScenario, setSeenScenario] = useState(scenario.id)
  if (seenScenario !== scenario.id) {
    setSeenScenario(scenario.id)
    setTime(0)
    setPlaying(true)
  }
  const clock = Number.isFinite(time) ? Math.min(Math.max(time, 0), plan.makespan) : 0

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

  const pickPreset = (id: string) => {
    setCustom(null)
    setScenarioId(id)
  }

  const randomize = () => {
    let next = randomScenario()
    let result = planScenario(next)
    for (let i = 0; i < 12 && !result.ok; i++) {
      next = randomScenario(Date.now() + i * 97)
      result = planScenario(next)
    }
    if (result.ok) setCustom(next)
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 md:px-8">
        <div>
          <p className="font-mono text-[11px] tracking-[0.18em] text-teal-soft uppercase">
            Prioritized space-time A*
          </p>
          <h1 className="font-display text-2xl text-teal md:text-3xl">几台车同时上路</h1>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="font-mono text-sm text-teal-soft hover:underline"
        >
          ← 返回速查
        </button>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_280px] md:px-8">
        <section>
          <p className="max-w-2xl text-sm leading-relaxed text-muted">{scenario.blurb}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {scenarios.map((item) => {
              const active = !custom && item.id === scenario.id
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
                custom ? 'bg-teal text-paper' : 'bg-sand text-teal-soft'
              }`}
            >
              随机四车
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

        <aside className="space-y-4">
          <div className="border border-line bg-panel/60 p-4">
            <h2 className="font-mono text-[11px] tracking-wider text-muted uppercase">这次规划</h2>
            {plan.ok ? (
              <p className="mt-2 text-sm leading-relaxed">
                按优先级逐车做时空 A*。先走的车占住 (格子, 时刻)，后走的车绕开。
                总代价 {plan.soc}，最晚到达 {plan.makespan}。
              </p>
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
                      {arrived ? '已到达' : pos?.waiting ? '等待' : '行驶'}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-muted">
                    ({agent.start.x},{agent.start.y}) → ({agent.goal.x},{agent.goal.y})
                    {step ? ` · ${step.length} 步` : ''}
                  </p>
                  {step ? <p className="mt-1 text-xs leading-relaxed text-ink/80">{step.note}</p> : null}
                </li>
              )
            })}
          </ul>
        </aside>
      </div>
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
    <div className="mt-4 border border-line bg-[#dfe8e2] p-3">
      <div
        className="relative mx-auto"
        style={{ width: 'min(100%, 720px)', aspectRatio: `${width} / ${height}` }}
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
                style={{ boxShadow: 'inset 0 0 0 1px rgba(15,61,62,0.08)' }}
              />
            )
          })}
        </div>

        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox={`0 0 ${width} ${height}`}
        >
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
        虚线是规划路径，圆圈是终点。勾选锁定时，高亮的是这台车接下来允许走的 3 格。
      </p>
    </div>
  )
}
