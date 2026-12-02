import { useEffect, useMemo, useRef, useState } from 'react'
import { getReel } from '../data/frames'
import { merge, type Edge, type Reel, type Tok, type Tone } from '../data/frames/kit'

const MONO = "'IBM Plex Mono', ui-monospace, monospace"

const TONE: Record<Tone, { fill: string; stroke: string; text: string; sub: string }> = {
  white: { fill: '#ffffff', stroke: '#c5d2cc', text: '#1a2421', sub: '#4d6059' },
  ink: { fill: '#f3f6f4', stroke: '#1a2421', text: '#1a2421', sub: '#4d6059' },
  teal: { fill: '#eef4f1', stroke: '#1f6a6b', text: '#0f3d3e', sub: '#1f6a6b' },
  coral: { fill: '#fdf3ee', stroke: '#d97757', text: '#a8482a', sub: '#c2664a' },
  sand: { fill: '#eef2ef', stroke: '#c5d2cc', text: '#4d6059', sub: '#4d6059' },
  muted: { fill: '#fafbfa', stroke: '#dbe3df', text: '#7b8b84', sub: '#94a29c' },
  dark: { fill: '#0f3d3e', stroke: '#0f3d3e', text: '#ffffff', sub: '#a9ccc0' },
}

const EASE = 'cubic-bezier(.22,1,.36,1)'

function center(t: Tok) {
  return { x: t.x + (t.w ?? 46) / 2, y: t.y + (t.h ?? 30) / 2 }
}

function Token({ t, reduce }: { t: Tok; reduce: boolean }) {
  const c = TONE[t.tone ?? 'white']
  const w = t.w ?? 46
  const h = t.h ?? 30
  const solid = Boolean(t.solid)
  const fill = solid ? c.stroke : t.plain ? '#fbfcfb' : c.fill
  const stroke = t.plain ? '#eaf0ed' : c.stroke
  const fg = solid ? '#ffffff' : c.text
  const subFg = solid ? 'rgba(255,255,255,.72)' : c.sub
  const fs = t.fs ?? 11.5
  const subFs = t.subFs ?? 9
  const rx = t.kind === 'chip' || t.kind === 'dot' ? h / 2 : 4

  const inner = (() => {
    if (t.kind === 'text') {
      return (
        <text
          x={t.align === 'left' ? 0 : w / 2}
          y={h / 2}
          fontSize={fs}
          fontWeight={t.bold ? 600 : 400}
          fill={fg}
          textAnchor={t.align === 'left' ? 'start' : 'middle'}
          dominantBaseline="central"
          fontFamily={MONO}
          style={{ transition: `fill .3s` }}
        >
          {t.text}
          {t.sub ? <tspan fill={subFg} fontSize={subFs} dx={6}>{t.sub}</tspan> : null}
        </text>
      )
    }
    if (t.kind === 'node') {
      const r = t.r ?? Math.min(w, h) / 2
      // 小字永远画在圆外的白底上，不能用「深色节点」的浅色字
      const nodeSub = t.tone === 'dark' ? '#1f6a6b' : c.sub
      return (
        <g>
          <circle
            cx={w / 2}
            cy={h / 2}
            r={r}
            strokeDasharray={t.dash ? '4 3' : undefined}
            style={{
              fill,
              stroke,
              strokeWidth: solid ? 2 : 1.8,
              transition: `fill .34s ${EASE}, stroke .34s ${EASE}`,
            }}
          />
          <text
            x={w / 2}
            y={h / 2}
            fontSize={fs}
            fontWeight={600}
            fill={fg}
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily={MONO}
            style={{ transition: `fill .3s` }}
          >
            {t.text}
          </text>
          {t.sub ? (
            <text
              x={w / 2}
              y={h + 10}
              fontSize={subFs}
              fill={nodeSub}
              textAnchor="middle"
              dominantBaseline="middle"
              fontFamily={MONO}
              stroke="#ffffff"
              strokeWidth={5.5}
              strokeLinejoin="round"
              paintOrder="stroke"
              style={{ transition: `fill .3s` }}
            >
              {t.sub}
            </text>
          ) : null}
        </g>
      )
    }
    if (t.kind === 'dot') {
      return (
        <g>
          <circle cx={w / 2} cy={h / 2} r={t.r ?? Math.min(w, h) / 2} fill={c.stroke} />
          <text x={w / 2} y={h / 2} fontSize={fs} fill="#fff" textAnchor="middle" dominantBaseline="central" fontFamily={MONO} fontWeight={600}>
            {t.text}
          </text>
        </g>
      )
    }
    const hasSub = Boolean(t.sub)
    const tagW = t.tag ? 30 : 10
    return (
      <g>
        <rect
          width={w}
          height={h}
          rx={rx}
          ry={rx}
          style={{
            fill,
            stroke,
            strokeWidth: t.dash ? 1 : 1.1,
            strokeDasharray: t.dash ? '4 3' : undefined,
            transition: `fill .32s ${EASE}, stroke .32s ${EASE}`,
          }}
        />
        {t.tag ? (
          <text x={9} y={h / 2} fontSize={8.2} fill={subFg} dominantBaseline="central" fontFamily={MONO} opacity={0.75}>
            {t.tag}
          </text>
        ) : null}
        <text
          x={t.align === 'left' ? tagW : w / 2}
          y={hasSub ? h / 2 - 5.5 : h / 2}
          fontSize={fs}
          fontWeight={t.bold ? 600 : 400}
          fill={fg}
          textAnchor={t.align === 'left' ? 'start' : 'middle'}
          dominantBaseline="central"
          fontFamily={MONO}
          textDecoration={t.strike ? 'line-through' : undefined}
          style={{ transition: `fill .3s` }}
        >
          {t.text}
        </text>
        {hasSub ? (
          <text
            x={t.align === 'left' ? tagW : w / 2}
            y={h / 2 + 8}
            fontSize={subFs}
            fill={subFg}
            textAnchor={t.align === 'left' ? 'start' : 'middle'}
            dominantBaseline="central"
            fontFamily={MONO}
            style={{ transition: `fill .3s` }}
          >
            {t.sub}
          </text>
        ) : null}
      </g>
    )
  })()

  return (
    <g
      style={{
        transform: `translate(${t.x}px, ${t.y}px)`,
        transition: reduce ? 'none' : `transform .58s ${EASE}, opacity .4s ${EASE}`,
        opacity: t.dim ? 0.4 : 1,
      }}
    >
      {inner}
    </g>
  )
}

function EdgeLine({ e, byId }: { e: Edge; byId: Map<string, Tok> }) {
  const pa = typeof e.a === 'string' ? byId.get(e.a) : null
  const pb = typeof e.b === 'string' ? byId.get(e.b) : null
  const A = typeof e.a === 'string' ? (pa ? center(pa) : null) : e.a
  const B = typeof e.b === 'string' ? (pb ? center(pb) : null) : e.b
  if (!A || !B) return null
  const dx = B.x - A.x
  const dy = B.y - A.y
  const len = Math.hypot(dx, dy) || 1
  const ux = dx / len
  const uy = dy / len
  const pad = e.pad ?? 12
  const x1 = A.x + ux * pad
  const y1 = A.y + uy * pad
  const head = e.arrow === false ? 0 : 7
  const x2 = B.x - ux * (pad + head)
  const y2 = B.y - uy * (pad + head)
  const color = e.tone === 'coral' ? '#d97757' : e.tone === 'teal' ? '#1f6a6b' : e.tone === 'ink' ? '#4d6059' : '#94a29c'
  const steep = Math.abs(dy) > Math.abs(dx) * 1.5
  const mx = (x1 + x2) / 2 + (e.labelDx ?? (steep ? 13 : 0))
  const my = (y1 + y2) / 2 + (e.labelDy ?? 0)
  return (
    <g style={{ opacity: e.dim ? 0.35 : 1, transition: 'opacity .3s' }}>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth={1.2}
        strokeDasharray={e.dashed ? '4 3' : undefined}
        strokeLinecap="round"
      />
      {head ? (
        <path
          d={`M${x2 + ux * head} ${y2 + uy * head} L${x2 - uy * 3.6} ${y2 + ux * 3.6} L${x2 + uy * 3.6} ${y2 - ux * 3.6} Z`}
          fill={color}
          transform={`rotate(0 ${x2} ${y2})`}
        />
      ) : null}
      {e.label ? (
        <text
          x={mx}
          y={my}
          fontSize={11}
          fill={color}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily={MONO}
          stroke="#ffffff"
          strokeWidth={4.5}
          paintOrder="stroke"
        >
          {e.label}
        </text>
      ) : null}
    </g>
  )
}

function Stage({ reel, idx, reduce }: { reel: Reel; idx: number; reduce: boolean }) {
  const f = reel.frames[idx]
  const toks = useMemo(() => merge(reel.base, f.dyn), [reel, f])
  const byId = useMemo(() => new Map(toks.map((t) => [t.id, t])), [toks])
  const edges = useMemo(() => {
    if (!reel.edges) return []
    if (!f.edges?.length) return reel.edges
    const patch = new Map(f.edges.map((p) => [p.id, p]))
    return reel.edges.map((e) => {
      const p = patch.get(e.id)
      return p ? { ...e, ...p } : e
    })
  }, [reel, f])
  const over = f.overEdges ?? reel.overEdges
  return (
    <svg viewBox={`0 0 900 ${reel.h}`} className="block w-full" role="img" aria-label={f.cap}>
      {edges.map((e) => <EdgeLine key={e.id} e={e} byId={byId} />)}
      {toks.map((t) => (
        <Token key={t.id} t={t} reduce={reduce} />
      ))}
      {over?.map((e) => <EdgeLine key={e.id} e={e} byId={byId} />)}
    </svg>
  )
}

export default function AlgoPlayer({
  id,
  reduce,
  seek,
  seekKey,
  onTrace,
}: {
  id: string
  reduce: boolean
  seek?: number | null
  seekKey?: number
  onTrace?: (tr: number | null) => void
}) {
  const reel = useMemo(() => getReel(id), [id])
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const boxRef = useRef<HTMLDivElement>(null)
  const startedFor = useRef<string | null>(null)

  const total = reel?.frames.length ?? 0

  // 换算法时重置（渲染期同步调整，比 effect 少一轮闪烁）
  const [prevId, setPrevId] = useState(id)
  const [prevSeek, setPrevSeek] = useState(seekKey ?? -1)
  if (prevId !== id) {
    setPrevId(id)
    setPrevSeek(seekKey ?? -1)
    setIdx(0)
    setPlaying(false)
  } else if (seek != null && (seekKey ?? 0) !== prevSeek) {
    setPrevSeek(seekKey ?? 0)
    setIdx(Math.min(seek, total - 1))
    setPlaying(false)
  }

  // 第一次进入视野时自动播一遍
  useEffect(() => {
    const el = boxRef.current
    if (!el || reduce || !reel) return
    const io = new IntersectionObserver(
      (es) => {
        if (es[0].isIntersecting) {
          if (startedFor.current !== id) {
            startedFor.current = id
            setIdx(0)
            setPlaying(true)
          }
        } else {
          setPlaying(false)
        }
      },
      { threshold: 0.45 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [reduce, reel, id])

  useEffect(() => {
    if (!playing || !reel || idx >= total - 1) return
    const t = setTimeout(() => {
      const next = Math.min(idx + 1, total - 1)
      setIdx(next)
      if (next >= total - 1) setPlaying(false)
    }, 1750 / speed)
    return () => clearTimeout(t)
  }, [playing, idx, speed, total, reel])

  useEffect(() => {
    onTrace?.(reel ? (reel.frames[idx]?.tr ?? null) : null)
  }, [idx, reel, onTrace])

  if (!reel) return null
  const f = reel.frames[idx]

  const go = (n: number) => {
    setPlaying(false)
    setIdx(Math.max(0, Math.min(n, total - 1)))
  }

  const toggle = () => {
    if (idx >= total - 1) {
      setIdx(0)
      setPlaying(true)
      return
    }
    setPlaying((p) => !p)
  }

  return (
    <div ref={boxRef} className="border border-line/70 bg-white">
      <div className="flex items-center gap-2 border-b border-line/60 px-3 py-2">
        <span className="h-1.5 w-1.5 rounded-full bg-coral" />
        <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted">逐帧 · 计算过程</span>
        <span className="ml-auto font-mono text-[10px] text-muted">
          <b className="text-ink">{String(idx + 1).padStart(2, '0')}</b>
          <span className="text-muted/60"> / {String(total).padStart(2, '0')}</span>
        </span>
      </div>

      <div className="overflow-x-auto px-2 pt-2">
        <div className="min-w-[600px] md:min-w-0">
          <Stage reel={reel} idx={idx} reduce={reduce} />
        </div>
      </div>
      <p className="px-3 pt-1 text-center font-mono text-[9px] tracking-wide text-muted/80 md:hidden">
        ← 左右滑动 · 右边是数据结构面板 →
      </p>

      <div className="border-t border-line/60 px-3 py-2.5 md:px-4">
        <p className="text-[0.9rem] leading-[1.65] text-ink">
          <span className="mr-2 font-mono text-[9.5px] tracking-[0.1em] text-coral">
            {String(idx + 1).padStart(2, '0')}
          </span>
          {f.cap}
        </p>
        {f.sub ? (
          <p className="mt-1 border-l border-coral/40 pl-2 text-[0.82rem] leading-[1.6] text-muted">{f.sub}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line/60 bg-panel/35 px-2 py-2 md:px-3">
        <button
          type="button"
          onClick={toggle}
          className="flex items-center gap-1.5 bg-teal px-2.5 py-1.5 font-mono text-[10px] tracking-wide text-paper transition-opacity hover:opacity-85"
        >
          {playing ? '❚❚ 暂停' : '▶ 播放'}
        </button>
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => go(idx - 1)}
            disabled={idx === 0}
            className="px-1.5 py-1 font-mono text-[12px] text-teal-soft disabled:opacity-25"
            aria-label="上一步"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => go(idx + 1)}
            disabled={idx === total - 1}
            className="px-1.5 py-1 font-mono text-[12px] text-teal-soft disabled:opacity-25"
            aria-label="下一步"
          >
            ›
          </button>
        </div>

        <div className="flex min-w-[120px] flex-1 items-center gap-[3px]">
          {reel.frames.map((fr, i) => (
            <button
              key={fr.cap}
              type="button"
              onClick={() => go(i)}
              aria-label={`第 ${i + 1} 步`}
              aria-current={i === idx}
              className={`h-[3px] flex-1 transition-all ${
                i === idx ? 'bg-coral' : i < idx ? 'bg-teal-soft/45' : 'bg-line/70'
              } hover:bg-coral/60`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => setSpeed((s) => (s === 1 ? 1.6 : s === 1.6 ? 0.7 : 1))}
          className="font-mono text-[10px] text-muted transition-colors hover:text-teal"
        >
          {speed}×
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaying(false)
            setIdx(0)
          }}
          className="font-mono text-[10px] text-muted transition-colors hover:text-teal"
        >
          ↺ 重来
        </button>
      </div>
    </div>
  )
}
