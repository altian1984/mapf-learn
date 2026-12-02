import { useEffect, useMemo, useState } from 'react'
import { EDGES, NODES, coordOf, eid, node, pathEdges } from '../data/frames/map'
import { getLab } from '../data/frames/lab'
import type { LabChip, LabItem, LabMap, LabPanel, LabStep } from '../data/frames/labTypes'

const R = 22
const MONO = "'IBM Plex Mono', ui-monospace, monospace"
const TEAL = '#1f6a6b'
const TEAL_D = '#0f3d3e'
const CORAL = '#d97757'
const INK = '#1a2421'

const toneText: Record<NonNullable<LabItem['tone']>, string> = {
  teal: 'text-teal',
  coral: 'text-coral',
  ink: 'text-ink/80',
  muted: 'text-muted/60',
}

/* ────────────────────────── 地图 ────────────────────────── */
function MapView({ m }: { m: LabMap }) {
  const open = new Set(m.open ?? [])
  const closed = new Set(m.closed ?? [])
  const hot = new Set(m.hot ?? [])
  const dim = new Set(m.dim ?? [])
  const pathSet = new Set(m.pathArcs ?? (m.path ? pathEdges(m.path) : []))
  const shown = new Set(m.only ?? NODES.map((n) => n.id))

  const pairKey = (a: string, b: string) => [a, b].sort().join('-')
  const lanePairs = new Set((m.lanes ?? []).map((l) => pairKey(l.a, l.b)))

  // 回溯出来的路径有方向：记下每条边走的方向，好在线上画个小箭头
  const arcDirs = new Map<string, { x: number; y: number }>()
  if (m.path) {
    for (let k = 0; k < m.path.length - 1; k++) {
      const A = node(m.path[k])
      const B = node(m.path[k + 1])
      const id = m.pathArcs?.[k] ?? eid(m.path[k], m.path[k + 1])
      arcDirs.set(id, { x: Math.sign(B.x - A.x), y: Math.sign(B.y - A.y) })
    }
  }

  /** 画一条通道：off 是垂直于线的偏移，用来把「同一对点的第二条线」并排画出来 */
  const arc = (o: { id: string; a: string; b: string; w: number; off: number; label?: string; own?: boolean }) => {
    const A = node(o.a)
    const B = node(o.b)
    const len = Math.hypot(B.x - A.x, B.y - A.y)
    const ux = (B.x - A.x) / len
    const uy = (B.y - A.y) / len
    const nx = -uy
    const ny = ux
    const pad = R + 4
    const sx = nx * o.off
    const sy = ny * o.off
    const vert = Math.abs(A.x - B.x) < 1
    const isPath = pathSet.has(o.id)
    const isHot = hot.has(o.id)
    // 只有这一步真正在说的边才标出编号，免得整张图被 a1…a12 塞满
    const showId = m.edgeIds && (isPath || isHot || o.own)
    const label = showId ? `${o.id}·${o.w}` : String(o.w)
    const lx = (A.x + B.x) / 2 + sx + (vert ? 10 : 0)
    const ly = (A.y + B.y) / 2 + sy + (vert ? 0 : -9)
    const dir = arcDirs.get(o.id)
    return (
      <g key={`arc-${o.id}`}>
        <line
          x1={A.x + ux * pad + sx}
          y1={A.y + uy * pad + sy}
          x2={B.x - ux * pad + sx}
          y2={B.y - uy * pad + sy}
          stroke={isPath ? TEAL : isHot ? CORAL : o.own ? '#a9bbb3' : '#c5d2cc'}
          strokeWidth={isPath ? 3 : isHot ? 2.2 : o.own ? 1.6 : 1.3}
          strokeLinecap="round"
          strokeDasharray={o.own ? '5 3' : undefined}
        />
        <text
          x={lx}
          y={ly}
          fontFamily={MONO}
          fontSize={9.5}
          textAnchor={vert ? 'start' : 'middle'}
          dominantBaseline="central"
          fill={isPath ? TEAL : isHot ? CORAL : '#94a29c'}
          stroke="#f3f6f4"
          strokeWidth={3}
          paintOrder="stroke"
        >
          {label}
        </text>
        {dir
          ? (() => {
              const cx = A.x + (B.x - A.x) * 0.38 + sx
              const cy = A.y + (B.y - A.y) * 0.38 + sy
              const tip = { x: cx + dir.x * 6, y: cy + dir.y * 6 }
              const l = { x: cx - dir.x * 5 - dir.y * 4.5, y: cy - dir.y * 5 + dir.x * 4.5 }
              const rr = { x: cx - dir.x * 5 + dir.y * 4.5, y: cy - dir.y * 5 - dir.x * 4.5 }
              return <path d={`M${tip.x} ${tip.y} L${l.x} ${l.y} L${rr.x} ${rr.y} Z`} fill={TEAL} stroke="#f3f6f4" strokeWidth={1} />
            })()
          : null}
      </g>
    )
  }

  return (
    <svg viewBox="0 0 500 382" className="w-full" role="img" aria-label="仓库点线地图">
      {m.only
        ? null
        : EDGES.map(([a, b, w]) => {
            if (!shown.has(a) || !shown.has(b)) return null
            const off = lanePairs.has(pairKey(a, b)) ? -9 : 0
            return arc({ id: eid(a, b), a, b, w, off })
          })}

      {(m.lanes ?? []).map((l) => {
        if (!shown.has(l.a) || !shown.has(l.b)) return null
        return arc({ id: l.id, a: l.a, b: l.b, w: l.w, off: 9, own: true })
      })}

      {m.cands?.map((c, k) => {
        const A = node(c.a)
        const B = node(c.b)
        const len = Math.hypot(B.x - A.x, B.y - A.y)
        const ux = (B.x - A.x) / len
        const uy = (B.y - A.y) / len
        const pad = R + 8
        const stroke = c.tone === 'teal' ? TEAL : c.tone === 'coral' ? CORAL : '#b3c0ba'
        const nx = -uy
        const ny = ux
        const t = c.t ?? 0.5
        const off = Math.abs(B.y - A.y) < 1 ? (k % 2 === 0 ? 12 : -12) : 0
        const mx = A.x + (B.x - A.x) * t + nx * off
        const my = A.y + (B.y - A.y) * t + ny * off
        return (
          <g key={`cand-${c.a}-${c.b}`}>
            <line
              x1={A.x + ux * pad}
              y1={A.y + uy * pad}
              x2={B.x - ux * pad}
              y2={B.y - uy * pad}
              stroke={stroke}
              strokeWidth={c.tone === 'muted' ? 1.2 : 2.2}
              strokeDasharray="4 4"
              strokeLinecap="round"
              opacity={c.tone === 'muted' ? 0.55 : 1}
            />
            {c.label ? (
              <text
                x={mx}
                y={my}
                fontFamily={MONO}
                fontSize={10.5}
                fontWeight={600}
                textAnchor="middle"
                dominantBaseline="central"
                fill={stroke}
                stroke="#f3f6f4"
                strokeWidth={4}
                paintOrder="stroke"
              >
                {c.label}
              </text>
            ) : null}
          </g>
        )
      })}

      {NODES.filter((n) => shown.has(n.id)).map((n) => {
        const isClosed = closed.has(n.id)
        const isOpen = open.has(n.id)
        const isCur = m.cur === n.id
        const isDead = m.dead === n.id
        const isDim = dim.has(n.id)
        const label = m.labels?.[n.id]
        return (
          <g key={n.id}>
            {isCur || isDead ? (
              <circle cx={n.x} cy={n.y} r={R + 5} fill="none" stroke={CORAL} strokeWidth={1.4} strokeDasharray={isDead ? '3 3' : undefined} />
            ) : null}
            <circle
              cx={n.x}
              cy={n.y}
              r={R}
              fill={isClosed ? TEAL_D : isOpen ? '#ffffff' : isDim ? '#f2f6f4' : '#f7faf8'}
              stroke={isClosed ? TEAL_D : isOpen ? TEAL : '#dbe3df'}
              strokeWidth={isClosed ? 0 : 1.4}
              opacity={isDim ? 0.75 : 1}
            />
            <text
              x={n.x}
              y={n.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily={MONO}
              fontSize={13}
              fontWeight={600}
              fill={isClosed ? '#ffffff' : isOpen ? INK : '#94a29c'}
            >
              {n.id}
            </text>
            {label ? (
              <text
                x={n.x + 10}
                y={n.y + R + 8}
                textAnchor="start"
                dominantBaseline="central"
                fontFamily={MONO}
                fontSize={11}
                fontWeight={600}
                fill={isClosed ? '#0f3d3e' : isOpen ? TEAL : '#6f8179'}
                stroke="#f3f6f4"
                strokeWidth={4}
                paintOrder="stroke"
              >
                {label}
              </text>
            ) : null}
            {m.coords ? (
              <text
                x={n.x + 12}
                y={n.y - R - (m.start === n.id || m.goal === n.id ? 24 : 8)}
                textAnchor="start"
                dominantBaseline="central"
                fontFamily={MONO}
                fontSize={9}
                fill={isClosed ? '#3c5c55' : '#8d9d96'}
                stroke="#f3f6f4"
                strokeWidth={3.5}
                paintOrder="stroke"
              >
                {coordOf(n.id)}
              </text>
            ) : null}
            {m.start === n.id || m.goal === n.id ? (
              <text
                x={n.x}
                y={n.y - R - 9}
                textAnchor="middle"
                fontSize={9}
                fill="#6f8179"
                stroke="#f3f6f4"
                strokeWidth={4}
                paintOrder="stroke"
              >
                {m.start === n.id ? '起点' : '目标'}
              </text>
            ) : null}
          </g>
        )
      })}

      {m.chips?.map((c: LabChip) => {
        const n = node(c.at)
        const dir = c.dir ?? 1
        const fs = c.dy && c.dy < -20 ? 9 : 9.5
        const w = c.text.length * fs * 0.72 + 12
        const raw = dir > 0 ? n.x + R + 7 : n.x - R - 7 - w
        const x = c.pos === 'above' ? n.x + 7 : Math.min(Math.max(raw, 3), 496 - w)
        const y = c.pos === 'above' ? n.y - R - 8 - 18 : n.y + (c.dy ?? 0) - 9
        const fill = c.tone === 'coral' ? CORAL : c.tone === 'ink' ? '#4d6059' : TEAL
        return (
          <g key={`chip-${c.at}-${c.text}`}>
            <rect x={x} y={y} width={w} height={18} rx={4} fill={fill} />
            <text
              x={x + w / 2}
              y={y + 9.5}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily={MONO}
              fontSize={fs}
              fontWeight={600}
              fill="#ffffff"
            >
              {c.text}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

/* ────────────────────────── 表格与面板 ────────────────────────── */
const cellClass: Record<string, string> = {
  hot: 'border-coral/70 bg-coral/10 font-medium text-coral',
  ok: 'border-teal-soft/50 bg-teal-soft/8 text-teal',
  dim: 'border-dashed border-line/60 text-muted/60',
  plain: 'border-line/60 bg-white/70 text-ink/85',
}

function Table({ step }: { step: LabStep }) {
  if (!step.cols?.length || !step.rows?.length) return null
  return (
    <div className="overflow-x-auto">
      <div
        className="grid min-w-[420px] gap-1"
        style={{ gridTemplateColumns: `46px repeat(${step.cols.length}, minmax(0,1fr))` }}
      >
        <div />
        {step.cols.map((c) => (
          <div key={`h-${c}`} className="truncate text-center font-mono text-[9px] text-muted/55">
            {c}
          </div>
        ))}
        {step.rows.map((r) => (
          <div key={`row-${r.label}`} className="contents">
            <div className="self-center truncate font-mono text-[9px] text-muted/55">{r.label}</div>
            {r.cells.map((c, k) => (
              <div
                key={`${r.label}-${k}`}
                className={`flex h-[30px] items-center justify-center rounded-[4px] border px-0.5 text-center font-mono text-[11px] leading-[1.15] transition-colors ${
                  cellClass[c.tone ?? 'plain']
                }`}
              >
                {c.text}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function Item({ it }: { it: LabItem }) {
  const tone = it.tone ?? 'ink'
  const box =
    tone === 'teal'
      ? 'border-teal-soft/50 bg-teal-soft/6'
      : tone === 'coral'
        ? 'border-coral/40 bg-coral/6'
        : tone === 'muted'
          ? 'border-line/40 bg-white/40'
          : 'border-line/50 bg-white/60'
  return (
    <li className={`flex items-start gap-2 rounded-[3px] border px-2 py-[4px] font-mono text-[10.5px] ${box} ${it.dash ? 'border-dashed' : ''}`}>
      {it.tag ? (
        <span className={`mt-[1px] w-9 shrink-0 text-[9px] ${tone === 'muted' ? 'text-muted/45' : 'text-muted/60'}`}>{it.tag}</span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className={`block break-words ${toneText[tone]} ${it.strike ? 'line-through opacity-60' : ''}`}>{it.text}</span>
        {it.sub ? <span className="mt-0.5 block text-[9px] leading-[1.45] text-muted/65">{it.sub}</span> : null}
      </span>
      {it.right ? (
        <span className={`shrink-0 text-[9.5px] ${it.badge ? 'rounded-[3px] bg-coral/10 px-1 text-coral' : 'text-muted/60'}`}>{it.right}</span>
      ) : null}
    </li>
  )
}

function Panel({ p }: { p: LabPanel }) {
  return (
    <div>
      <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-teal-soft">{p.title}</p>
      {p.hint ? <p className="mt-1 text-[10px] leading-relaxed text-muted/70">{p.hint}</p> : null}
      <ul className="mt-1.5 max-h-[320px] space-y-[3px] overflow-y-auto pr-0.5">
        {p.items.length === 0 ? (
          <li className="rounded-[3px] border border-dashed border-line/70 px-2 py-1 font-mono text-[10px] text-muted/50">
            {p.empty ?? '空'}
          </li>
        ) : (
          p.items.map((it, k) => <Item key={`${it.text}-${k}`} it={it} />)
        )}
      </ul>
    </div>
  )
}

const legendText: Record<string, { label: string; cls: string }> = {
  closed: { label: '已定稿', cls: 'h-2 w-2 rounded-full bg-teal' },
  open: { label: '在 OPEN 里', cls: 'h-2 w-2 rounded-full border border-teal-soft bg-white' },
  unseen: { label: '还没进过 OPEN', cls: 'h-2 w-2 rounded-full border border-line bg-[#f7faf8]' },
  cur: { label: '本步处理', cls: 'h-2 w-2 rounded-full border border-dashed border-coral' },
  car: { label: '车', cls: 'h-2 w-2 rounded-[2px] bg-teal' },
  task: { label: '任务', cls: 'h-2 w-2 rounded-[2px] bg-coral' },
  badge: { label: '角标 = 访问次序', cls: 'h-2 w-2 rounded-[2px] bg-coral' },
}

export default function DataLab({
  id,
  reduce = false,
  useUrlStep = true,
}: {
  id: string
  reduce?: boolean
  /** 同一页里有多块演示时，?step= 只认第一块，免得互相拽 */
  useUrlStep?: boolean
}) {
  const lab = useMemo(() => getLab(id), [id])
  const steps = lab?.steps ?? []
  const [i, setI] = useState(() => {
    if (!useUrlStep) return 0
    const v = Number(new URLSearchParams(window.location.search).get('step'))
    return Number.isFinite(v) && v >= 1 ? Math.min(v - 1, steps.length - 1) : 0
  })
  const [playing, setPlaying] = useState(false)
  const s = steps[i]
  const last = steps.length - 1
  const active = playing && i < last

  useEffect(() => {
    if (!active) return
    const t = window.setTimeout(() => setI((v) => Math.min(v + 1, last)), 1500)
    return () => window.clearTimeout(t)
  }, [active, i, last])

  if (!lab || !s) return null

  const tagClass =
    s.tagTone === 'coral'
      ? 'bg-coral/85'
      : s.tagTone === 'soft'
        ? 'bg-teal-soft'
        : 'bg-teal'

  const legendKeys = s.legend ?? (s.map?.only ? ['car', 'task'] : ['closed', 'open', 'unseen', 'cur'])
  const hasMap = Boolean(s.map)

  return (
    <div className="rounded-md border border-line/70 bg-white/55">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line/60 px-3 py-2">
        <span className={`rounded-[3px] px-1.5 py-[1px] font-mono text-[9px] tracking-wide text-white ${tagClass}`}>
          {s.tag}
        </span>
        <p className="text-[0.9rem] font-medium text-teal">{s.title}</p>
        <span className="ml-auto font-mono text-[9.5px] text-muted/70">
          {i + 1} / {steps.length}
        </span>
      </div>

      <div className={`grid gap-3 px-3 py-3 ${hasMap ? 'md:grid-cols-[1.12fr_1fr]' : 'md:grid-cols-2'}`}>
        {s.map ? (
          <div>
            <MapView m={s.map} />
            {legendKeys.length ? (
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[9.5px] text-muted/70">
                {legendKeys.map((k) => (
                  <span key={k} className="flex items-center gap-1">
                    <i className={legendText[k].cls} />
                    {legendText[k].label}
                  </span>
                ))}
              </div>
            ) : null}
            {s.map.caption ? <p className="mt-1 font-mono text-[9px] text-muted/55">{s.map.caption}</p> : null}
          </div>
        ) : null}

        <div
          className={
            hasMap
              ? 'min-w-0 space-y-3'
              : `grid min-w-0 gap-3 md:col-span-2 ${(s.panels?.length ?? 0) % 2 === 1 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`
          }
        >
          {s.panels?.map((p, k) => <Panel key={`${p.title}-${k}`} p={p} />)}
          {i < last ? (
            <div className="border-t border-dashed border-line/60 pt-2">
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted/55">下一步</p>
              <p className="mt-0.5 font-mono text-[10px] leading-[1.6] text-ink/70">{steps[i + 1].title}</p>
            </div>
          ) : null}
        </div>
      </div>

      <div className="border-t border-line/50 px-3 py-2.5">
          <Table step={s} />

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[9px] tracking-wide text-muted/55">本步改动</span>
            {s.moves?.length ? (
              s.moves.map((m) => (
                <span
                  key={m}
                  className="rounded-[3px] border border-coral/60 bg-coral/8 px-1.5 py-[1px] font-mono text-[9.5px] text-coral"
                >
                  {m}
                </span>
              ))
            ) : (
              <span className="font-mono text-[10px] text-muted/55">无 · 数据一格没动</span>
            )}
          </div>

          <p className="mt-1.5 text-[0.82rem] leading-[1.7] text-ink/75">{s.note}</p>

          {s.result ? (
            <div className="mt-2 flex flex-wrap items-center gap-2 rounded-[4px] bg-teal px-2.5 py-1.5 text-white">
              <span className="font-mono text-[9px] tracking-wide text-white/60">{s.result.label ?? '结果'}</span>
              <span className="font-mono text-[11.5px]">{s.result.text}</span>
              {s.result.right ? <span className="ml-auto font-mono text-[10.5px] text-white/85">{s.result.right}</span> : null}
            </div>
          ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-t border-line/60 px-3 py-2">
        <button
          type="button"
          onClick={() => {
            setPlaying(false)
            setI((v) => Math.max(0, v - 1))
          }}
          disabled={i === 0}
          className="rounded-[4px] border border-line/70 px-2.5 py-1 font-mono text-[10px] text-ink/75 transition-colors hover:border-teal-soft/60 hover:text-teal disabled:opacity-35"
        >
          ← 上一步
        </button>
        <button
          type="button"
          onClick={() => setI((v) => Math.min(last, v + 1))}
          disabled={i === last}
          className="rounded-[4px] bg-teal px-2.5 py-1 font-mono text-[10px] text-white transition-opacity hover:opacity-90 disabled:opacity-35"
        >
          下一步 →
        </button>
        <button
          type="button"
          onClick={() => {
            if (i === last) {
              setI(0)
              setPlaying(true)
              return
            }
            setPlaying((p) => !p)
          }}
          disabled={reduce}
          className="rounded-[4px] border border-line/70 px-2.5 py-1 font-mono text-[10px] text-ink/75 transition-colors hover:border-teal-soft/60 hover:text-teal disabled:opacity-35"
        >
          {active ? '暂停' : '自动播放'}
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaying(false)
            setI(0)
          }}
          className="rounded-[4px] px-2 py-1 font-mono text-[10px] text-muted/70 transition-colors hover:text-teal"
        >
          回到开头
        </button>

        <div className="ml-auto flex items-center gap-[3px]">
          {steps.map((st, k) => (
            <button
              key={k}
              type="button"
              title={st.title}
              onClick={() => {
                setPlaying(false)
                setI(k)
              }}
              className={`h-1.5 w-4 rounded-full transition-colors ${
                k === i ? (st.tagTone === 'coral' ? 'bg-coral' : 'bg-teal-soft') : k < i ? 'bg-teal-soft/35' : 'bg-line/60'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
