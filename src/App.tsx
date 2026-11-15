import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import {
  algorithms,
  categories,
  compareRows,
  mapfOverview,
  pathLockDag,
  talkTrack,
  type Algo,
  type Category,
} from './data/algorithms'
import Demo from './demo/Demo'
import PrintDoc from './PrintDoc'

type Filter = '全部' | Category
type View = 'guide' | 'print' | 'demo'

function getViewFromHash(): View {
  if (window.location.hash === '#print') return 'print'
  if (window.location.hash === '#demo') return 'demo'
  return 'guide'
}

function AlgoCard({
  algo,
  open,
  onToggle,
  reduceMotion,
}: {
  algo: Algo
  open: boolean
  onToggle: () => void
  reduceMotion: boolean | null
}) {
  return (
    <article
      id={algo.id}
      className="scroll-mt-28 border-b border-line/80 last:border-b-0"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="group flex w-full items-start gap-4 py-5 text-left transition-colors hover:bg-sand/40"
      >
        <span className="mt-1 font-mono text-xs tracking-wider text-teal-soft">
          {algo.category}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h3 className="font-display text-2xl font-medium tracking-tight text-teal md:text-[1.65rem]">
              {algo.name}
            </h3>
            {algo.alias ? (
              <span className="font-mono text-xs text-muted">{algo.alias}</span>
            ) : null}
          </div>
          <p className="mt-2 max-w-3xl text-[0.98rem] leading-relaxed text-ink/90">
            {algo.oneLiner}
          </p>
        </div>
        <span
          className={`mt-1 shrink-0 font-mono text-sm text-teal-soft transition-transform duration-300 ${
            open ? 'rotate-45' : ''
          }`}
          aria-hidden
        >
          +
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key="body"
            initial={reduceMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="grid gap-6 pb-8 pl-0 md:grid-cols-[1.2fr_1fr] md:pl-[7.5rem]">
              <div className="space-y-5">
                <section>
                  <h4 className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
                    基本原理
                  </h4>
                  <p className="mt-2 leading-relaxed text-ink/90">{algo.principle}</p>
                </section>
                <section>
                  <h4 className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
                    核心思想
                  </h4>
                  <p className="mt-2 leading-relaxed text-ink/90">{algo.idea}</p>
                </section>
                <section>
                  <h4 className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
                    怎么走一遍
                  </h4>
                  <ol className="mt-2 space-y-2">
                    {algo.steps.map((step, i) => (
                      <li key={step} className="flex gap-3 text-[0.95rem] leading-relaxed">
                        <span className="font-mono text-coral">{String(i + 1).padStart(2, '0')}</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </section>
              </div>

              <div className="space-y-5">
                <section className="bg-panel/70 px-4 py-4">
                  <h4 className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
                    面试怎么答
                  </h4>
                  <ul className="mt-3 space-y-2.5">
                    {algo.interview.map((item) => (
                      <li
                        key={item}
                        className="border-l-2 border-coral/70 pl-3 text-sm leading-relaxed text-ink/90"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>
                <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-1">
                  <section>
                    <h4 className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
                      优点
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-sm leading-relaxed">
                      {algo.strengths.map((s) => (
                        <li key={s}>· {s}</li>
                      ))}
                    </ul>
                  </section>
                  <section>
                    <h4 className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
                      局限
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-sm leading-relaxed">
                      {algo.weaknesses.map((s) => (
                        <li key={s}>· {s}</li>
                      ))}
                    </ul>
                  </section>
                </div>
                <p className="text-sm leading-relaxed text-muted">
                  <span className="font-medium text-teal-soft">对比定位：</span>
                  {algo.compare}
                  {algo.complexity ? (
                    <>
                      {' '}
                      <span className="font-mono text-xs">({algo.complexity})</span>
                    </>
                  ) : null}
                </p>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </article>
  )
}

function GuideView({
  onOpenPrint,
  onOpenDemo,
}: {
  onOpenPrint: () => void
  onOpenDemo: () => void
}) {
  const reduceMotion = useReducedMotion()
  const [filter, setFilter] = useState<Filter>('全部')
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>('space-time-astar')

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return algorithms.filter((a) => {
      if (filter !== '全部' && a.category !== filter) return false
      if (!q) return true
      const hay =
        `${a.name} ${a.alias ?? ''} ${a.oneLiner} ${a.principle} ${a.category}`.toLowerCase()
      return hay.includes(q)
    })
  }, [filter, query])

  const filters: Filter[] = ['全部', ...categories]

  return (
    <div className="relative mx-auto min-h-screen max-w-5xl px-4 pb-24 pt-8 md:px-8 md:pt-12">
      <header className="relative overflow-hidden pb-10 md:pb-14">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-teal-soft">
            Multi-Agent Path Finding
          </p>
          <h1 className="mt-3 max-w-xl font-display text-[2.6rem] leading-[1.05] font-medium tracking-tight text-teal md:text-6xl">
            MAPF 算法
            <br />
            面试速查
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted md:text-lg">
            含 MAPF 总览、时空 A*、CBS/ECBS、SIPP、LaCAM*、分配与 GA。可打开打印讲义直接存 PDF。
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onOpenDemo}
              className="bg-coral px-4 py-2.5 font-mono text-sm tracking-wide text-paper transition-opacity hover:opacity-90"
            >
              看几台车跑起来 →
            </button>
            <button
              type="button"
              onClick={onOpenPrint}
              className="bg-teal px-4 py-2.5 font-mono text-sm tracking-wide text-paper transition-colors hover:bg-teal-soft"
            >
              打开可打印讲义
            </button>
          </div>
        </motion.div>
      </header>

      <section className="mb-8 border border-line bg-panel/50 px-4 py-5 md:px-6">
        <h2 className="font-display text-xl text-teal">{mapfOverview.title}</h2>
        <p className="mt-3 text-sm leading-relaxed md:text-[0.95rem]">{mapfOverview.definition}</p>
        <p className="mt-3 text-sm leading-relaxed text-muted">{mapfOverview.pipeline}</p>
      </section>

      <section className="mb-8 border border-line bg-panel/50 px-4 py-5 md:px-6">
        <h2 className="font-display text-xl text-teal">{pathLockDag.title}</h2>
        <p className="mt-3 text-sm leading-relaxed md:text-[0.95rem]">{pathLockDag.oneLiner}</p>
        <ul className="mt-3 space-y-2">
          {pathLockDag.whatEachCarCanDo.map((line) => (
            <li key={line} className="text-sm leading-relaxed text-ink/90">
              · {line}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm leading-relaxed text-muted">{pathLockDag.interview[0]}</p>
      </section>

      <section className="mb-10 border border-line bg-panel/50 px-4 py-5 md:px-6">
        <h2 className="font-display text-xl text-teal">30 秒总框架</h2>
        <ul className="mt-4 space-y-3">
          {talkTrack.map((line, i) => (
            <li key={line} className="flex gap-3 text-sm leading-relaxed md:text-[0.95rem]">
              <span className="font-mono text-coral">{String(i + 1).padStart(2, '0')}</span>
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="sticky top-0 z-20 -mx-4 mb-2 border-b border-line/80 bg-paper/90 px-4 py-3 backdrop-blur-md md:-mx-8 md:px-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            {filters.map((f) => {
              const active = filter === f
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 font-mono text-xs tracking-wide transition-colors ${
                    active
                      ? 'bg-teal text-paper'
                      : 'bg-sand/80 text-teal-soft hover:bg-line/60'
                  }`}
                >
                  {f}
                </button>
              )
            })}
          </div>
          <label className="relative block md:w-64">
            <span className="sr-only">搜索算法</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索：时空 / cbs / 拍卖…"
              className="w-full border border-line bg-paper px-3 py-2 font-mono text-sm outline-none placeholder:text-muted/70 focus:border-teal-soft"
            />
          </label>
        </div>
      </div>

      <section className="border border-line bg-paper/60 px-4 md:px-6">
        {visible.length === 0 ? (
          <p className="py-12 text-center text-muted">没有匹配的算法，换个关键词试试。</p>
        ) : (
          visible.map((algo: Algo) => (
            <AlgoCard
              key={algo.id}
              algo={algo}
              open={openId === algo.id}
              onToggle={() => setOpenId((id) => (id === algo.id ? null : algo.id))}
              reduceMotion={reduceMotion}
            />
          ))
        )}
      </section>

      <section className="mt-12">
        <h2 className="font-display text-2xl text-teal md:text-3xl">场景选算法</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          面试被问「你会怎么选」时，用这张表作答比背定义更有用。
        </p>
        <div className="mt-6 overflow-x-auto border border-line">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead className="bg-teal text-paper">
              <tr>
                <th className="px-4 py-3 font-mono text-xs font-medium tracking-wider">场景</th>
                <th className="px-4 py-3 font-mono text-xs font-medium tracking-wider">
                  优先选择
                </th>
              </tr>
            </thead>
            <tbody>
              {compareRows.map((row, i) => (
                <tr key={row.scene} className={i % 2 === 0 ? 'bg-paper/80' : 'bg-panel/50'}>
                  <td className="border-t border-line px-4 py-3 align-top">{row.scene}</td>
                  <td className="border-t border-line px-4 py-3 align-top text-teal-soft">
                    {row.pick}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="mt-16 border-t border-line pt-6 text-xs text-muted">
        <p>
          EBS 在口语里通常指 ECBS（Enhanced CBS）。需要纸质/PDF 时，点上方「打开可打印讲义」。
        </p>
      </footer>
    </div>
  )
}

export default function App() {
  const [view, setView] = useState<View>(() =>
    typeof window === 'undefined' ? 'guide' : getViewFromHash(),
  )

  useEffect(() => {
    const onHash = () => setView(getViewFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const openPrint = () => {
    window.location.hash = 'print'
    setView('print')
  }

  const openGuide = () => {
    window.location.hash = ''
    setView('guide')
  }

  const openDemo = () => {
    window.location.hash = 'demo'
    setView('demo')
  }

  if (view === 'print') {
    return <PrintDoc onBack={openGuide} />
  }

  if (view === 'demo') {
    return <Demo onBack={openGuide} />
  }

  return <GuideView onOpenPrint={openPrint} onOpenDemo={openDemo} />
}
