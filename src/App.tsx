import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  algorithms,
  categories,
  compareRows,
  designPrinciples,
  dsTable,
  mapfOverview,
  pathLockDag,
  rosCompareRows,
  rosKeyPoints,
  rosMigration,
  rosPitfalls,
  rosSplit,
  rosTalk,
  sysFlow,
  sysIntro,
  sysKpi,
  sysLayers,
  sysLayerIntro,
  sysChannels,
  sysPitfalls,
  sysRules,
  sysStages,
  sysTalk,
  talkTrack,
  vdaFactsheet,
  vdaIntro,
  vdaMapf,
  vdaMapfNote,
  vdaMechanics,
  vdaMinimal,
  vdaOrder,
  vdaPitfalls,
  vdaScope,
  vdaState,
  vdaTalk,
  vdaTopicNote,
  vdaTopics,
  vdaUpdate,
  vdaV3,
  vdaV3Note,
  type Algo,
  type Category,
} from './data/algorithms'
import { algoCore } from './data/algoCore'
import AlgoPlayer from './components/AlgoPlayer'
import DataLab from './components/DataLab'
import { frameForTrace, hasReel } from './data/frames'
import { getLab } from './data/frames/lab'
import Demo from './demo/Demo'
import ShuttleView from './components/ShuttleView'
import PrintDoc from './PrintDoc'
import { loadOffline } from './share'

type Filter = '全部' | Category
type Tab = 'overview' | 'algo' | 'design' | 'scene' | 'ros' | 'system' | 'vda' | 'shuttle'
type View = 'guide' | 'print' | 'demo'

const TABS: { id: Tab; label: string; hint: string }[] = [
  { id: 'overview', label: '问题总览', hint: '定义 · 冲突 · 执行层' },
  { id: 'algo', label: '算法速查', hint: '点开看详解' },
  { id: 'design', label: '设计要点', hint: '状态 · 启发 · 去重' },
  { id: 'scene', label: '场景选型', hint: '按场景选算法' },
  { id: 'ros', label: 'ROS 落地', hint: 'ROS1 → ROS2' },
  { id: 'system', label: '系统设计', hint: '仿真 · 回放 · KPI' },
  { id: 'vda', label: 'VDA 5050', hint: '调度 ↔ 车' },
  { id: 'shuttle', label: '四向立库', hint: '场景 · 方案 · 设计 · 算法' },
]

function getViewFromHash(): View {
  if (window.location.hash.startsWith('#print')) return 'print'
  if (window.location.hash.startsWith('#demo')) return 'demo'
  return 'guide'
}

function getTabFromHash(): Tab {
  if (window.location.hash.startsWith('#algo')) return 'algo'
  if (window.location.hash.startsWith('#design')) return 'design'
  if (window.location.hash.startsWith('#scene')) return 'scene'
  if (window.location.hash.startsWith('#ros')) return 'ros'
  if (window.location.hash.startsWith('#system')) return 'system'
  if (window.location.hash.startsWith('#vda')) return 'vda'
  if (window.location.hash.startsWith('#shuttle')) return 'shuttle'
  return 'overview'
}

/** 统一的分区分块容器：头部固定，内容区自己滚动 */
function Panel({
  kicker,
  title,
  children,
  className = '',
  bodyClassName = '',
}: {
  kicker: string
  title: string
  children: React.ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section
      className={`flex min-h-0 flex-col border border-line bg-panel/45 ${className}`}
    >
      <header className="shrink-0 border-b border-line/70 px-4 py-3 md:px-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-soft">
          {kicker}
        </p>
        <h2 className="mt-1 font-display text-lg text-teal md:text-xl">{title}</h2>
      </header>
      <div
        className={`min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-5 ${bodyClassName}`}
      >
        {children}
      </div>
    </section>
  )
}

function MiniList({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="mt-4">
      <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
        {label}
      </h3>
      <ul className="mt-1.5 space-y-1">
        {items.map((item) => (
          <li key={item} className="text-[0.86rem] leading-relaxed text-ink/85">
            · {item}
          </li>
        ))}
      </ul>
    </div>
  )
}

function OverviewView() {
  return (
    <div className="h-full lg:overflow-hidden">
      <div className="mx-auto grid h-full max-w-[92rem] gap-4 px-4 py-5 md:px-8 lg:grid-cols-3">
        <Panel kicker="01 · What" title={mapfOverview.title}>
          <p className="text-[0.92rem] leading-relaxed text-ink/90">
            {mapfOverview.definition}
          </p>
          <p className="mt-3 border-l-2 border-coral/60 pl-3 text-[0.86rem] leading-relaxed text-muted">
            {mapfOverview.pipeline}
          </p>
          <MiniList label="输入" items={mapfOverview.inputs} />
          <MiniList label="优化目标" items={mapfOverview.goals} />
          <MiniList label="难在哪" items={mapfOverview.hardParts} />
        </Panel>

        <Panel kicker="02 · Execution" title={pathLockDag.title}>
          <p className="text-[0.92rem] leading-relaxed text-ink/90">
            {pathLockDag.oneLiner}
          </p>
          <p className="mt-3 text-[0.86rem] leading-relaxed text-muted">
            {pathLockDag.why}
          </p>
          <MiniList label="每台车此刻能走哪" items={pathLockDag.whatEachCarCanDo} />
          <div className="mt-4">
            <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
              关键做法
            </h3>
            <ol className="mt-1.5 space-y-2">
              {pathLockDag.principle.map((line, i) => (
                <li key={line} className="flex gap-2.5 text-[0.86rem] leading-relaxed">
                  <span className="font-mono text-[0.7rem] text-coral">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ol>
          </div>
        </Panel>

        <Panel kicker="03 · Talk track" title="30 秒总框架">
          <ul className="space-y-3">
            {talkTrack.map((line, i) => (
              <li key={line} className="flex gap-3 text-[0.88rem] leading-relaxed">
                <span className="font-mono text-[0.7rem] text-coral">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 border-t border-line/70 pt-3 text-[0.8rem] leading-relaxed text-muted">
            EBS 在口语里通常指 ECBS（Enhanced CBS）。要纸质/PDF 时点右上角「打印讲义」。
          </p>
        </Panel>
      </div>
    </div>
  )
}

function SectionLabel({
  no,
  children,
  aside,
}: {
  no?: string
  children: React.ReactNode
  aside?: string
}) {
  return (
    <div className="mb-2.5 flex items-baseline gap-2.5">
      {no ? <span className="font-mono text-[9px] tracking-[0.18em] text-muted/45">{no}</span> : null}
      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">{children}</span>
      <span className="h-px flex-1 bg-line/60" />
      {aside ? <span className="font-mono text-[9px] text-muted/65">{aside}</span> : null}
    </div>
  )
}

/** 下半部分（手册区）的小标题：比编号段低一级 */
function Sub({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <div className="mb-2 flex items-baseline gap-2">
      <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-teal-soft">{children}</h3>
      {hint ? <span className="font-mono text-[9px] text-muted/70">{hint}</span> : null}
      <span className="h-px flex-1 bg-line/45" />
    </div>
  )
}

function AlgoDetail({
  algo,
  reduceMotion,
  inCard = false,
  onPick,
}: {
  algo: Algo
  reduceMotion: boolean | null
  inCard?: boolean
  onPick?: (id: string) => void
}) {
  const core = algoCore[algo.id]
  const lab = getLab(algo.id)
  const idx = algorithms.findIndex((a) => a.id === algo.id)
  const prev = idx > 0 ? algorithms[idx - 1] : null
  const next = idx >= 0 && idx < algorithms.length - 1 ? algorithms[idx + 1] : null

  const [hot, setHot] = useState<number | null>(null)
  const [seek, setSeek] = useState<{ n: number; k: number } | null>(null)
  const onTrace = useCallback((tr: number | null) => setHot(tr), [])

  // 换算法时把「当前高亮的步骤」和「待跳转的帧」清掉
  const [prevId, setPrevId] = useState(algo.id)
  if (prevId !== algo.id) {
    setPrevId(algo.id)
    setHot(null)
    setSeek(null)
  }

  return (
    <motion.article
      key={algo.id}
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
      className={
        inCard ? 'w-full px-4 pb-8 pt-4' : 'mx-auto w-full max-w-5xl px-4 py-5 md:px-8 md:py-7'
      }
    >
      <header className={inCard ? '' : 'border-b border-line/60 pb-5'}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-teal-soft">
            {algo.category}
            {inCard && algo.alias ? ` · ${algo.alias}` : ''}
          </p>
          {algo.complexity ? (
            <span className="font-mono text-[9.5px] tracking-wide text-muted/75">{algo.complexity}</span>
          ) : null}
        </div>
        {inCard ? null : (
          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="font-display text-3xl font-medium tracking-tight text-teal md:text-[2.4rem]">
              {algo.name}
            </h2>
            {algo.alias ? <span className="font-mono text-xs text-muted">{algo.alias}</span> : null}
          </div>
        )}
        <p
          className={
            inCard
              ? 'mt-2 text-[0.92rem] leading-[1.75] text-ink/90'
              : 'mt-2.5 max-w-[62ch] text-[1rem] leading-[1.8] text-ink/90'
          }
        >
          {algo.oneLiner}
        </p>
      </header>

      {core ? (
        <>
          <section className="mt-6">
            <SectionLabel no="01">一句话本质</SectionLabel>
            <p className="border-l-2 border-coral bg-sand/25 py-3 pl-4 pr-4 font-display text-[1.03rem] leading-[1.78] text-teal md:text-[1.08rem]">
              {core.essence}
            </p>
          </section>

          <section className="mt-5">
            <SectionLabel no="02">为什么它能成立</SectionLabel>
            <ol className="space-y-2.5">
              {core.why.map((par, i) => (
                <li key={par} className="flex gap-3">
                  <span className="mt-[6px] shrink-0 font-mono text-[9px] tracking-widest text-coral/70">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <p className="max-w-[70ch] text-[0.9rem] leading-[1.9] text-ink/85">{par}</p>
                </li>
              ))}
            </ol>
          </section>

          {hasReel(algo.id) ? (
            <section className="mt-6">
              <SectionLabel no="03" aside="▶ 自动播放 · 可逐步看">
                计算过程 · 逐帧
              </SectionLabel>
              <AlgoPlayer
                id={algo.id}
                reduce={Boolean(reduceMotion)}
                seek={seek?.n ?? null}
                seekKey={seek?.k}
                onTrace={onTrace}
              />
              {lab ? (
                <div className="mt-5 border-t border-line/50 pt-4">
                  <div className="mb-2 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                    <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-teal-soft">
                      {lab.label}
                    </p>
                    <p className="text-[0.82rem] leading-relaxed text-muted/80">{lab.intro}</p>
                  </div>
                  <DataLab key={algo.id} id={algo.id} reduce={Boolean(reduceMotion)} />
                  {lab.extra?.map((x, xi) => (
                    <div key={x.id} className="mt-6 border-t border-dashed border-line/60 pt-4">
                      <div className="mb-2 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-coral/80">
                          附 {xi + 1}/{lab.extra!.length} · {x.label}
                        </p>
                        <p className="text-[0.82rem] leading-relaxed text-muted/80">{x.intro}</p>
                      </div>
                      <DataLab key={x.id} id={x.id} reduce={Boolean(reduceMotion)} useUrlStep={false} />
                    </div>
                  ))}
                </div>
              ) : null}
            </section>
          ) : null}

          <section className="mt-6">
            <SectionLabel no="04" aside="点一行 → 跳到那一帧">
              手算一遍
            </SectionLabel>
            <ol className="grid gap-2 md:grid-cols-2">
              {core.trace.map((line, i) => {
                const on = hot === i + 1
                return (
                  <li key={line} className="h-full">
                    <button
                      type="button"
                      onClick={() => setSeek({ n: frameForTrace(algo.id, i + 1), k: Date.now() })}
                      className={`flex h-full w-full gap-2.5 border-l-2 px-2.5 py-2 text-left transition-colors ${
                        on
                          ? 'border-coral bg-coral/10'
                          : 'border-line/70 hover:border-teal-soft hover:bg-panel/50'
                      }`}
                    >
                      <span
                        className={`mt-[3px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full font-mono text-[9px] transition-colors ${
                          on ? 'bg-coral text-white' : 'bg-coral/12 text-coral'
                        }`}
                      >
                        {i + 1}
                      </span>
                      <span className="text-[0.87rem] leading-[1.78] text-ink/90">{line}</span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </section>

          <section className="mt-5 border-l-2 border-coral bg-paper/60 px-4 py-3">
            <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-coral">
              成败点 · 最容易错的一处
            </span>
            <p className="mt-1.5 max-w-[74ch] text-[0.89rem] leading-[1.85] text-ink/90">{core.pivot}</p>
          </section>
        </>
      ) : null}

      <div className="mt-7 grid gap-x-9 gap-y-7 border-t border-line/60 pt-6 md:grid-cols-[1.08fr_1fr]">
        <div className="space-y-6">
          <section>
            <Sub>基本原理</Sub>
            <p className="max-w-[66ch] text-[0.89rem] leading-[1.9] text-ink/85">{algo.principle}</p>
          </section>
          <section>
            <Sub hint={`${algo.steps.length} 步`}>怎么走一遍</Sub>
            <ol className="space-y-2">
              {algo.steps.map((step) => (
                <li key={step} className="flex gap-2.5">
                  <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-teal-soft/55" />
                  <span className="text-[0.88rem] leading-[1.8] text-ink/88">{step}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="space-y-6">
          {algo.structures?.length ? (
            <section className="border border-line/70 bg-sand/20 px-3.5 py-3">
              <Sub hint="对应动画右侧面板">关键数据结构</Sub>
              <dl className="space-y-2.5">
                {algo.structures.map((item) => (
                  <div key={item.name}>
                    <dt className="font-mono text-[0.76rem] text-teal-soft">{item.name}</dt>
                    <dd className="mt-0.5 text-[0.83rem] leading-[1.72] text-ink/80">{item.note}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {algo.design?.length ? (
            <section>
              <Sub>程序设计关键点</Sub>
              <ul className="space-y-1.5">
                {algo.design.map((item) => (
                  <li
                    key={item}
                    className="border-l border-line/80 pl-2.5 text-[0.86rem] leading-[1.78] text-ink/88"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {core ? (
            <section className="border border-dashed border-teal/30 px-3.5 py-3">
              <Sub hint="先写什么 · 拿什么对拍">落地顺序</Sub>
              <ol className="space-y-2">
                {core.impl.map((item, i) => (
                  <li key={item} className="flex gap-2.5">
                    <span className="mt-[2px] shrink-0 font-mono text-[9px] text-muted/80">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="text-[0.85rem] leading-[1.75] text-ink/85">{item}</span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>
      </div>

      <div className="mt-7 border-t border-line/60 pt-5">
        <SectionLabel>取舍与表达</SectionLabel>
        <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 md:gap-7">
          <section>
            <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-teal-soft">优点</h3>
            <ul className="mt-1.5 space-y-1 text-[0.86rem] leading-[1.75] text-ink/88">
              {algo.strengths.map((s) => (
                <li key={s}>· {s}</li>
              ))}
            </ul>
          </section>
          <section>
            <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-coral">局限</h3>
            <ul className="mt-1.5 space-y-1 text-[0.86rem] leading-[1.75] text-ink/88">
              {algo.weaknesses.map((s) => (
                <li key={s}>· {s}</li>
              ))}
            </ul>
          </section>
          <section className="bg-paper/70 px-3.5 py-3 ring-1 ring-line/60 sm:col-span-2 md:col-span-1">
            <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">怎么答</h3>
            <ul className="mt-2 space-y-2">
              {algo.interview.map((item) => (
                <li
                  key={item}
                  className="border-l-2 border-coral/70 pl-2.5 text-[0.85rem] leading-[1.75] text-ink/90"
                >
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </div>
        <p className="mt-4 max-w-[80ch] text-[0.86rem] leading-[1.85] text-muted">
          <span className="font-medium text-teal-soft">对比定位：</span>
          {algo.compare}
        </p>
      </div>

      {onPick && !inCard ? (
        <nav className="mt-7 grid gap-2 border-t border-line/60 pt-4 sm:grid-cols-2">
          {prev ? (
            <button
              type="button"
              onClick={() => onPick(prev.id)}
              className="group flex flex-col items-start gap-0.5 border border-line/70 px-3.5 py-2.5 text-left transition-colors hover:border-teal-soft hover:bg-panel/60"
            >
              <span className="font-mono text-[9.5px] tracking-[0.14em] text-muted">← 上一个</span>
              <span className="text-[0.9rem] text-ink group-hover:text-teal">{prev.name}</span>
            </button>
          ) : (
            <span />
          )}
          {next ? (
            <button
              type="button"
              onClick={() => onPick(next.id)}
              className="group flex flex-col items-end gap-0.5 border border-line/70 px-3.5 py-2.5 text-right transition-colors hover:border-teal-soft hover:bg-panel/60 sm:col-start-2"
            >
              <span className="font-mono text-[9.5px] tracking-[0.14em] text-muted">下一个 →</span>
              <span className="text-[0.9rem] text-ink group-hover:text-teal">{next.name}</span>
            </button>
          ) : null}
        </nav>
      ) : null}
    </motion.article>
  )
}

function AlgoView() {
  const reduceMotion = useReducedMotion()
  const [filter, setFilter] = useState<Filter>('全部')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string>(() => {
    const wanted = window.location.hash.split('/')[1]
    return algorithms.some((a) => a.id === wanted) ? wanted : 'space-time-astar'
  })
  // 手机端手风琴：同时只展开一条，null 表示全部收起
  const [openId, setOpenId] = useState<string | null>(() => {
    const wanted = window.location.hash.split('/')[1]
    return algorithms.some((a) => a.id === wanted) ? wanted : null
  })

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return algorithms.filter((a) => {
      if (filter !== '全部' && a.category !== filter) return false
      if (!q) return true
      const hay =
        `${a.name} ${a.alias ?? ''} ${a.oneLiner} ${a.principle} ${a.category} ` +
        `${(a.structures ?? []).map((s) => `${s.name} ${s.note}`).join(' ')} ` +
        `${(a.design ?? []).join(' ')}`
      return hay.toLowerCase().includes(q)
    })
  }, [filter, query])

  const selected =
    visible.find((a) => a.id === selectedId) ?? visible[0] ?? null

  // 筛选后如果展开的那条被过滤掉，就用 null 兜住，不留副作用
  const openAlgo = openId && visible.some((a) => a.id === openId) ? openId : null

  const writeHash = (id: string) => {
    try {
      window.history.replaceState(null, '', `#algo/${id}`)
    } catch {
      // file:// 下个别浏览器禁止 replaceState，忽略即可
    }
  }

  const toggleCard = (id: string) => {
    const next = openAlgo === id ? null : id
    setOpenId(next)
    setSelectedId(id)
    if (!next) return
    writeHash(id)
    // 展开后把卡片头部顶到吸顶筛选栏下面，免得内容长在屏幕外
    window.setTimeout(() => {
      document
        .getElementById(`algo-card-${id}`)
        ?.scrollIntoView({
          behavior: reduceMotion ? 'auto' : 'smooth',
          block: 'start',
        })
    }, 60)
  }

  // 换算法时详情回到顶部；入场动画结束后再归位一次，避免被滚动锚定挤偏
  const detailRef = useRef<HTMLElement | null>(null)
  useEffect(() => {
    const el = detailRef.current
    if (!el) return
    el.scrollTop = 0
    const t1 = window.setTimeout(() => {
      el.scrollTop = 0
    }, 120)
    const t2 = window.setTimeout(() => {
      el.scrollTop = 0
    }, 420)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [selected?.id])

  const filters: Filter[] = ['全部', ...categories]

  return (
    <div className="md:flex md:h-full md:flex-row md:overflow-hidden">
      <aside className="md:flex md:w-[15rem] md:shrink-0 md:flex-col md:border-r md:border-line/70 md:bg-paper/55 xl:w-[16rem]">
        <div className="sticky top-0 z-20 space-y-2.5 border-b border-line/60 bg-paper/95 px-4 pb-3 pt-3 backdrop-blur-sm md:static md:z-auto md:bg-transparent md:backdrop-blur-none">
          <label className="relative block">
            <span className="sr-only">搜索算法</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索算法…"
              className="w-full border border-line bg-paper px-3 py-2.5 font-mono text-[16px] leading-tight outline-none placeholder:text-muted/70 focus:border-teal-soft md:py-2 md:text-[0.78rem]"
            />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {filters.map((f) => {
              const active = filter === f
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 font-mono text-[0.72rem] tracking-wide transition-colors md:px-2.5 md:py-1 md:text-[0.7rem] ${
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
        </div>

        <div className="hidden md:flex md:min-h-0 md:flex-1 md:flex-col md:overflow-y-auto md:pb-4 md:pt-1">
          {visible.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-muted">没有匹配的算法</p>
          ) : (
            categories.map((cat) => {
              const items = visible.filter((a) => a.category === cat)
              if (items.length === 0) return null
              return (
                <div key={cat}>
                  <p className="px-4 pb-1 pt-3 font-mono text-[9px] uppercase tracking-[0.16em] text-muted/60">
                    {cat}
                  </p>
                  {items.map((algo) => {
                    const active = selected?.id === algo.id
                    return (
                      <button
                        key={algo.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(algo.id)
                          writeHash(algo.id)
                        }}
                        aria-current={active}
                        className={`flex w-full items-baseline gap-2 px-4 py-1.5 text-left transition-colors md:border-l-2 ${
                          active
                            ? 'bg-panel font-medium text-teal md:border-coral'
                            : 'border-transparent text-ink/80 hover:bg-sand/60'
                        }`}
                      >
                        <span className="min-w-0 flex-1 text-[0.88rem] leading-snug">
                          {algo.name}
                        </span>
                        <span
                          className={`shrink-0 font-mono text-[0.62rem] font-normal tracking-wide ${
                            active ? 'text-teal-soft' : 'text-muted/80'
                          }`}
                        >
                          {algo.tag}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )
            })
          )}
        </div>
      </aside>

      <div className="md:hidden">
        <p className="px-4 pb-1 pt-3 font-mono text-[0.68rem] tracking-wide text-muted">
          点开一条看详解，再点一次收起
        </p>
        {visible.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted">没有匹配的算法</p>
        ) : (
          visible.map((algo) => {
            const open = openAlgo === algo.id
            return (
              <div
                key={algo.id}
                id={`algo-card-${algo.id}`}
                className={`scroll-mt-32 border-b border-line/70 ${
                  open ? 'bg-panel/40' : ''
                }`}
                style={{
                  borderLeft: open ? '3px solid #d97757' : '3px solid transparent',
                }}
              >
                <button
                  type="button"
                  onClick={() => toggleCard(algo.id)}
                  aria-expanded={open}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-sand/50"
                >
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block font-display text-[1.05rem] font-medium ${
                        open ? 'text-teal' : 'text-ink'
                      }`}
                    >
                      {algo.name}
                    </span>
                    <span className="mt-0.5 block font-mono text-[0.68rem] tracking-wide text-muted">
                      {algo.tag}
                    </span>
                  </span>
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      open ? 'border-teal bg-teal text-paper' : 'border-line text-muted'
                    }`}
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 12 12"
                      fill="none"
                      aria-hidden="true"
                      className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                    >
                      <path
                        d="M2.5 4.5L6 8L9.5 4.5"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {open ? (
                    <motion.div
                      key="body"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-line/60 bg-paper">
                        <AlgoDetail algo={algo} reduceMotion={true} inCard />
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            )
          })
        )}
      </div>

      <section
        ref={detailRef}
        className="hidden min-w-0 flex-1 [overflow-anchor:none] md:block md:min-h-0 md:overflow-y-auto"
      >
        {selected ? (
          <AlgoDetail
            algo={selected}
            reduceMotion={reduceMotion}
            onPick={(id) => {
              setSelectedId(id)
              writeHash(id)
            }}
          />
        ) : (
          <p className="px-6 py-16 text-center text-sm text-muted">
            没有匹配的算法，换个关键词或分类试试。
          </p>
        )}
      </section>
    </div>
  )
}

function DesignView() {
  return (
    <div className="h-full md:overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 py-5 md:px-8 md:py-7">
        <h2 className="font-display text-2xl text-teal md:text-3xl">算法设计的关键点</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          这些算法的骨架是同一个：弹出键最小的节点 → 松弛邻居 → 入队。差别几乎都落在下面八个设计决策上，
          能把这些讲清楚，比多背一个算法有用。
        </p>

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {designPrinciples.map((item, i) => (
            <section
              key={item.title}
              className="flex flex-col border border-line bg-panel/40 px-4 py-3.5"
            >
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-[0.7rem] text-coral">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="font-display text-[1.02rem] font-medium text-teal">
                  {item.title}
                </h3>
              </div>
              <p className="mt-1.5 flex-1 text-[0.86rem] leading-relaxed text-ink/90">
                {item.body}
              </p>
              <p className="mt-2.5 font-mono text-[0.64rem] tracking-wide text-muted">
                {item.usedIn.join(' · ')}
              </p>
            </section>
          ))}
        </div>

        <h3 className="mt-8 font-display text-xl text-teal">数据结构选型速查</h3>
        <p className="mt-1.5 text-sm text-muted">
          同一个算法，容器选错就是另一个数量级。下面这张表按「你要什么」查就行。
        </p>

        <div className="mt-4 overflow-x-auto border border-line">
          <table className="w-full min-w-[38rem] text-left text-[0.82rem]">
            <thead className="bg-teal text-paper">
              <tr>
                {['需求', '选什么', '代价', '典型场景'].map((h) => (
                  <th
                    key={h}
                    className="px-3.5 py-2.5 font-mono text-[0.68rem] font-medium tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dsTable.map((row, i) => (
                <tr key={row.need} className={i % 2 === 0 ? 'bg-paper/80' : 'bg-panel/50'}>
                  <td className="border-t border-line px-3.5 py-2.5 align-top">{row.need}</td>
                  <td className="border-t border-line px-3.5 py-2.5 align-top font-mono text-[0.78rem] text-teal-soft">
                    {row.pick}
                  </td>
                  <td className="border-t border-line px-3.5 py-2.5 align-top text-muted">
                    {row.cost}
                  </td>
                  <td className="border-t border-line px-3.5 py-2.5 align-top">{row.where}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 border-l-2 border-coral/70 pl-3 text-[0.84rem] leading-relaxed text-muted">
          一句话：<span className="text-ink/85">算法决定复杂度量级，数据结构决定常数；量级不够可以换算法，常数不行就只能重写。</span>
        </p>
      </div>
    </div>
  )
}

function SceneView() {
  return (
    <div className="h-full md:overflow-y-auto">
      <div className="mx-auto max-w-4xl px-4 py-5 md:px-8 md:py-7">
        <h2 className="font-display text-2xl text-teal md:text-3xl">场景选算法</h2>
        <p className="mt-2 text-sm text-muted">
          被问「你会怎么选」时，用这张表作答比背定义更有用。
        </p>
        <div className="mt-5 overflow-hidden border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-teal text-paper">
              <tr>
                <th className="w-[38%] px-4 py-3 font-mono text-[0.7rem] font-medium tracking-wider">
                  场景
                </th>
                <th className="px-4 py-3 font-mono text-[0.7rem] font-medium tracking-wider">
                  优先选择
                </th>
              </tr>
            </thead>
            <tbody>
              {compareRows.map((row, i) => (
                <tr key={row.scene} className={i % 2 === 0 ? 'bg-paper/80' : 'bg-panel/50'}>
                  <td className="border-t border-line px-4 py-2.5 align-top">{row.scene}</td>
                  <td className="border-t border-line px-4 py-2.5 align-top text-teal-soft">
                    {row.pick}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-muted">
          落地句式：「拍卖/匈牙利派单 → ECBS + 时空 A*/SIPP 规划 → 编译 ADG，按依赖下发执行」。
        </p>
      </div>
    </div>
  )
}

function RosView() {
  return (
    <div className="h-full md:overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 py-5 md:px-8 md:py-7">
        <h2 className="font-display text-2xl text-teal md:text-3xl">{rosSplit.title}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{rosSplit.lead}</p>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {rosSplit.oneLiners.map((item) => (
            <div key={item.tag} className="border border-line bg-panel/40 px-4 py-3">
              <p className="font-mono text-[0.64rem] uppercase tracking-[0.18em] text-coral">
                {item.tag}
              </p>
              <p className="mt-1.5 text-[0.88rem] leading-relaxed text-ink/90">{item.body}</p>
            </div>
          ))}
        </div>

        <h3 className="mt-8 font-display text-xl text-teal">同一件事，两边怎么做</h3>
        <p className="mt-1.5 text-sm text-muted">
          按维度横向看差异，最后一列是「为什么这条会咬到你」。
          <span className="md:hidden"> 表格可左右滑动。</span>
        </p>

        <div className="mt-4 overflow-x-auto border border-line">
          <table className="w-full min-w-[54rem] text-left text-[0.8rem]">
            <thead className="bg-teal text-paper">
              <tr>
                {['维度', 'ROS 1', 'ROS 2', '为什么关键'].map((h) => (
                  <th
                    key={h}
                    className="px-3.5 py-2.5 font-mono text-[0.66rem] font-medium tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rosCompareRows.map((row, i) => (
                <tr key={row.dim} className={i % 2 === 0 ? 'bg-paper/80' : 'bg-panel/50'}>
                  <td className="border-t border-line px-3.5 py-2.5 align-top font-medium whitespace-nowrap text-teal">
                    {row.dim}
                  </td>
                  <td className="border-t border-line px-3.5 py-2.5 align-top text-ink/85">
                    {row.ros1}
                  </td>
                  <td className="border-t border-line px-3.5 py-2.5 align-top text-ink/85">
                    {row.ros2}
                  </td>
                  <td className="border-t border-line px-3.5 py-2.5 align-top text-muted">
                    {row.why}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="mt-8 font-display text-xl text-teal">必须能讲清的六个点</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {rosKeyPoints.map((item, i) => (
            <section
              key={item.title}
              className="flex flex-col border border-line bg-panel/40 px-4 py-3.5"
            >
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-[0.68rem] text-coral">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h4 className="font-display text-[1rem] font-medium text-teal">{item.title}</h4>
              </div>
              <p className="mt-1.5 flex-1 text-[0.85rem] leading-relaxed text-ink/90">
                {item.body}
              </p>
              <p className="mt-2.5 font-mono text-[0.62rem] tracking-wide text-muted">
                {item.hint}
              </p>
            </section>
          ))}
        </div>

        <h3 className="mt-8 font-display text-xl text-teal">从 ROS 1 搬到 ROS 2：改什么</h3>
        <div className="mt-3 divide-y divide-line border border-line">
          {rosMigration.map((item, i) => (
            <div
              key={item.from}
              className={`grid gap-1 px-4 py-3 md:grid-cols-[auto_1fr_1fr] md:items-baseline md:gap-3 ${
                i % 2 === 0 ? 'bg-paper/70' : 'bg-panel/40'
              }`}
            >
              <div className="flex items-baseline gap-2 md:w-[15rem]">
                <span className="font-mono text-[0.66rem] text-coral">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="font-mono text-[0.76rem] text-muted line-through decoration-coral/40">
                  {item.from}
                </span>
              </div>
              <p className="font-mono text-[0.76rem] text-teal">→ {item.to}</p>
              <p className="text-[0.8rem] leading-relaxed text-muted">{item.note}</p>
            </div>
          ))}
        </div>

        <h3 className="mt-8 font-display text-xl text-teal">容易踩的坑</h3>
        <ul className="mt-3 space-y-1.5">
          {rosPitfalls.map((item) => (
            <li key={item} className="text-[0.86rem] leading-relaxed text-ink/85">
              · {item}
            </li>
          ))}
        </ul>

        <div className="mt-6 border-l-2 border-coral/70 pl-3">
          <p className="font-mono text-[0.62rem] uppercase tracking-[0.18em] text-muted">
            口述句式
          </p>
          <ul className="mt-1.5 space-y-1">
            {rosTalk.map((line) => (
              <li key={line} className="text-[0.86rem] leading-relaxed text-ink/90">
                · {line}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

function SystemView() {
  return (
    <div className="h-full md:overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 py-5 md:px-8 md:py-7">
        <h2 className="font-display text-2xl text-balance text-teal md:text-3xl">{sysIntro.title}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{sysIntro.lead}</p>

        <h3 className="mt-7 font-display text-xl text-teal">一条闭环，五段路</h3>
        <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-5">
          {sysIntro.loop.map((s) => (
            <div key={s.step} className="border border-line bg-panel/40 px-3 py-2.5">
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-[0.62rem] text-coral">{s.step}</span>
                <span className="font-mono text-[0.58rem] tracking-wide text-muted">{s.when}</span>
              </div>
              <p className="mt-1 font-display text-[0.98rem] text-teal">{s.name}</p>
              <p className="mt-0.5 text-[0.74rem] leading-relaxed text-ink/70">{s.out}</p>
            </div>
          ))}
        </div>
        <p className="mt-2.5 text-xs leading-relaxed text-muted">{sysIntro.loopNote}</p>

        <h3 className="mt-8 font-display text-xl text-teal">{sysFlow.title}</h3>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">{sysFlow.lead}</p>
        <div className="mt-3 grid gap-2 md:grid-cols-3">
          {sysFlow.chain.map((item) => (
            <div key={item.tag} className="border border-line bg-paper/60 px-3.5 py-3">
              <p className="font-mono text-[0.62rem] uppercase tracking-[0.16em] text-coral">
                {item.tag}
              </p>
              <p className="mt-1.5 text-[0.83rem] leading-relaxed text-ink/85">{item.text}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 border-l-2 border-coral/70 pl-3 text-[0.84rem] leading-relaxed text-ink/85">
          {sysFlow.why}
        </p>

        <h3 className="mt-8 font-display text-xl text-teal">五段分别解决什么</h3>
        <div className="mt-3 space-y-3">
          {sysStages.map((s, i) => (
            <section key={s.id} className="border border-line bg-paper/60">
              <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line/70 px-4 py-2.5">
                <span className="font-mono text-[0.66rem] text-coral">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="font-mono text-[0.6rem] uppercase tracking-[0.16em] text-muted">
                  {s.stage}
                </span>
                <h4 className="font-display text-[1.05rem] font-medium text-teal">{s.title}</h4>
              </header>
              <div className="px-4 py-3">
                <p className="text-[0.86rem] leading-relaxed text-ink/90">
                  <span className="font-mono text-[0.64rem] tracking-wide text-teal-soft">
                    要解决 ·
                  </span>{' '}
                  {s.goal}
                </p>
                <p className="mt-1.5 text-[0.83rem] leading-relaxed text-muted">
                  <span className="font-mono text-[0.64rem] tracking-wide text-coral/80">
                    不做会 ·
                  </span>{' '}
                  {s.pain}
                </p>
                <ul className="mt-2.5 space-y-1.5">
                  {s.body.map((line) => (
                    <li key={line} className="text-[0.85rem] leading-relaxed text-ink/85">
                      · {line}
                    </li>
                  ))}
                </ul>
                <div className="mt-3 grid gap-1.5 border-t border-line/60 pt-2.5 md:grid-cols-2">
                  <p className="font-mono text-[0.66rem] leading-relaxed text-teal-soft">
                    {s.deliver}
                  </p>
                  <p className="text-[0.78rem] leading-relaxed text-muted">{s.hook}</p>
                </div>
              </div>
            </section>
          ))}
        </div>

        <h3 className="mt-9 font-display text-xl text-teal">{sysLayerIntro.title}</h3>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">{sysLayerIntro.lead}</p>
        <p className="mt-1.5 max-w-3xl border-l-2 border-teal-soft/40 pl-3 text-[0.8rem] leading-relaxed text-muted">
          {sysLayerIntro.note}
        </p>

        <div className="mt-4 space-y-3">
          {sysLayers.map((layer) => (
            <section key={layer.id} className="border border-line bg-panel/40">
              <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line/70 px-4 py-2.5">
                <span className="flex h-[1.15rem] w-[1.15rem] shrink-0 items-center justify-center border border-coral/60 font-mono text-[0.62rem] text-coral">
                  {layer.no}
                </span>
                <h4 className="font-display text-[1.02rem] font-medium text-teal">{layer.title}</h4>
              </header>
              <div className="px-4 py-3">
                <p className="text-[0.85rem] leading-relaxed text-ink/85">{layer.oneLiner}</p>
                <ul className="mt-2.5 space-y-1.5">
                  {layer.points.map((line) => (
                    <li key={line} className="text-[0.85rem] leading-relaxed text-ink/85">
                      · {line}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 border-l-2 border-coral/60 pl-2.5 text-[0.8rem] leading-relaxed text-ink/80">
                  <span className="font-mono text-[0.62rem] tracking-wide text-coral/80">边界 · </span>
                  {layer.guard}
                </p>
                <p className="mt-2 font-mono text-[0.66rem] leading-relaxed text-teal-soft">
                  {layer.metric}
                </p>
                {layer.case ? (
                  <p className="mt-1.5 text-[0.74rem] leading-relaxed text-muted">{layer.case}</p>
                ) : null}
              </div>
            </section>
          ))}
        </div>

        <h3 className="mt-8 font-display text-xl text-teal">通道怎么选</h3>
        <p className="mt-1.5 text-sm text-muted">
          不同流量特征用不同承载，别用一套方案打通所有场景。
          <span className="md:hidden"> 表格可左右滑动。</span>
        </p>
        <div className="mt-3 overflow-x-auto border border-line">
          <table className="w-full min-w-[40rem] text-left text-[0.8rem]">
            <thead className="bg-teal text-paper">
              <tr>
                {['场景', '承载方式', '为什么'].map((h) => (
                  <th
                    key={h}
                    className="px-3.5 py-2.5 font-mono text-[0.64rem] font-medium tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sysChannels.map((row, i) => (
                <tr key={row.scene} className={i % 2 === 0 ? 'bg-paper/80' : 'bg-panel/50'}>
                  <td className="border-t border-line px-3.5 py-2.5 align-top text-ink/85">
                    {row.scene}
                  </td>
                  <td className="border-t border-line px-3.5 py-2.5 align-top font-mono whitespace-nowrap text-teal">
                    {row.way}
                  </td>
                  <td className="border-t border-line px-3.5 py-2.5 align-top text-muted">
                    {row.why}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="mt-8 font-display text-xl text-teal">四条不能破的边界</h3>
        <ol className="mt-3 divide-y divide-line border border-line">
          {sysRules.map((rule, i) => (
            <li
              key={rule}
              className={`flex items-baseline gap-3 px-4 py-2.5 ${
                i % 2 === 0 ? 'bg-paper/70' : 'bg-panel/40'
              }`}
            >
              <span className="font-mono text-[0.66rem] text-coral">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="text-[0.85rem] leading-relaxed text-ink/85">{rule}</span>
            </li>
          ))}
        </ol>

        <h3 className="mt-8 font-display text-xl text-teal">指标 → 该动哪里</h3>
        <p className="mt-1.5 text-sm text-muted">
          这张表是「数据驱动」和「拍脑袋」的分界线：每个指标都必须能反推出一个具体动作。
          <span className="md:hidden"> 表格可左右滑动。</span>
        </p>
        <div className="mt-3 overflow-x-auto border border-line">
          <table className="w-full min-w-[48rem] text-left text-[0.8rem]">
            <thead className="bg-teal text-paper">
              <tr>
                {['指标', '怎么算', '红灯信号', '该动哪里'].map((h) => (
                  <th
                    key={h}
                    className="px-3.5 py-2.5 font-mono text-[0.64rem] font-medium tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sysKpi.map((row, i) => (
                <tr key={row.name} className={i % 2 === 0 ? 'bg-paper/80' : 'bg-panel/50'}>
                  <td className="border-t border-line px-3.5 py-2.5 align-top font-medium whitespace-nowrap text-teal">
                    {row.name}
                  </td>
                  <td className="border-t border-line px-3.5 py-2.5 align-top text-ink/80">
                    {row.def}
                  </td>
                  <td className="border-t border-line px-3.5 py-2.5 align-top text-coral/90">
                    {row.signal}
                  </td>
                  <td className="border-t border-line px-3.5 py-2.5 align-top text-muted">
                    {row.action}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="mt-8 font-display text-xl text-teal">容易塌的地方</h3>
        <ul className="mt-3 space-y-1.5">
          {sysPitfalls.map((item) => (
            <li key={item} className="text-[0.86rem] leading-relaxed text-ink/85">
              · {item}
            </li>
          ))}
        </ul>

        <div className="mt-6 border-l-2 border-coral/70 pl-3">
          <p className="font-mono text-[0.62rem] uppercase tracking-[0.18em] text-muted">
            口述句式
          </p>
          <ul className="mt-1.5 space-y-1">
            {sysTalk.map((line) => (
              <li key={line} className="text-[0.86rem] leading-relaxed text-ink/90">
                · {line}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

function VdaView() {
  return (
    <div className="h-full md:overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 py-5 md:px-8 md:py-7">
        <h2 className="font-display text-2xl text-balance text-teal md:text-3xl">{vdaIntro.title}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{vdaIntro.lead}</p>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {vdaIntro.stats.map((s) => (
            <div key={s.k} className="border border-line bg-panel/40 px-3 py-2.5">
              <p className="font-mono text-[1.05rem] leading-none text-coral">{s.k}</p>
              <p className="mt-1.5 text-[0.74rem] leading-relaxed text-muted">{s.v}</p>
            </div>
          ))}
        </div>

        <h3 className="mt-8 font-display text-xl text-teal">先把边界划清：它管什么，不管什么</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <div className="border border-teal/25 bg-teal/[0.04] px-4 py-3">
            <p className="font-mono text-[0.62rem] uppercase tracking-[0.18em] text-teal">
              它规定
            </p>
            <ul className="mt-2 space-y-1.5">
              {vdaScope.does.map((item) => (
                <li key={item} className="text-[0.84rem] leading-relaxed text-ink/85">
                  · {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="border border-coral/30 bg-coral/[0.04] px-4 py-3">
            <p className="font-mono text-[0.62rem] uppercase tracking-[0.18em] text-coral">
              它不管
            </p>
            <ul className="mt-2 space-y-1.5">
              {vdaScope.doesNot.map((item) => (
                <li key={item} className="text-[0.84rem] leading-relaxed text-ink/85">
                  · {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mt-3 border-l-2 border-coral/70 pl-3 text-[0.84rem] leading-relaxed text-ink/85">
          {vdaScope.note}
        </p>

        <h3 className="mt-8 font-display text-xl text-teal">八个主题，五个必选</h3>
        <p className="mt-1.5 text-sm text-muted">
          消息全部走 MQTT，主题名固定；可选主题只有双方都实现才有意义。
          <span className="md:hidden"> 表格可左右滑动。</span>
        </p>
        <div className="mt-3 overflow-x-auto border border-line">
          <table className="w-full min-w-[42rem] text-left text-[0.8rem]">
            <thead className="bg-teal text-paper">
              <tr>
                {['主题', '方向', '要求', '用来做什么'].map((h) => (
                  <th
                    key={h}
                    className="px-3.5 py-2.5 font-mono text-[0.64rem] font-medium tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {vdaTopics.map((row, i) => (
                <tr key={row.name} className={i % 2 === 0 ? 'bg-paper/80' : 'bg-panel/50'}>
                  <td className="border-t border-line px-3.5 py-2.5 align-top font-mono whitespace-nowrap text-teal">
                    {row.name}
                  </td>
                  <td className="border-t border-line px-3.5 py-2.5 align-top whitespace-nowrap text-ink/75">
                    {row.dir}
                  </td>
                  <td className="border-t border-line px-3.5 py-2.5 align-top whitespace-nowrap font-mono text-[0.7rem] text-coral/90">
                    {row.must}
                  </td>
                  <td className="border-t border-line px-3.5 py-2.5 align-top text-ink/85">
                    {row.use}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          <div className="border border-line bg-paper/60 px-3.5 py-2.5">
            <p className="font-mono text-[0.62rem] uppercase tracking-[0.16em] text-muted">
              topic 长什么样
            </p>
            <p className="mt-1 font-mono text-[0.78rem] text-teal">{vdaTopicNote.pattern}</p>
            <p className="mt-1.5 text-[0.78rem] leading-relaxed text-muted">
              {vdaTopicNote.patternNote}
            </p>
          </div>
          <div className="border border-line bg-paper/60 px-3.5 py-2.5">
            <p className="font-mono text-[0.62rem] uppercase tracking-[0.16em] text-muted">
              QoS 不是越高越好
            </p>
            <p className="mt-1.5 text-[0.78rem] leading-relaxed text-ink/85">{vdaTopicNote.qos}</p>
          </div>
        </div>

        <h3 className="mt-8 font-display text-xl text-teal">订单解剖：一张图，两种身份</h3>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">{vdaOrder.lead}</p>
        <div className="mt-3 grid gap-px border border-line bg-line/50 md:grid-cols-2">
          {vdaOrder.elements.map((el) => (
            <div key={el.name} className="bg-paper px-4 py-2.5">
              <p className="font-mono text-[0.72rem] text-teal">{el.name}</p>
              <p className="mt-0.5 text-[0.8rem] leading-relaxed text-muted">{el.why}</p>
            </div>
          ))}
        </div>

        <div className="mt-3 grid gap-2 md:grid-cols-2">
          {vdaOrder.baseHorizon.map((item) => (
            <div key={item.tag} className="border border-line bg-panel/40 px-3.5 py-2.5">
              <p className="font-mono text-[0.66rem] uppercase tracking-[0.18em] text-coral">
                {item.tag} · released
              </p>
              <p className="mt-1.5 text-[0.82rem] leading-relaxed text-ink/85">{item.text}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 border-l-2 border-teal-soft/50 pl-3 text-[0.84rem] leading-relaxed text-ink/85">
          {vdaOrder.why}
        </p>

        <h3 className="mt-8 font-display text-xl text-teal">改单的四条硬规则</h3>
        <p className="mt-1.5 text-sm text-muted">
          订单是「扩展」不是「替换」，这一节是联调最容易翻车的地方。
        </p>
        <ol className="mt-3 divide-y divide-line border border-line">
          {vdaUpdate.map((item, i) => (
            <li
              key={item.step}
              className={`flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-2.5 ${
                i % 2 === 0 ? 'bg-paper/70' : 'bg-panel/40'
              }`}
            >
              <span className="font-mono text-[0.66rem] text-coral">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="font-display text-[0.88rem] text-teal md:w-[8.5rem] md:shrink-0">
                {item.step}
              </span>
              <span className="basis-full text-[0.83rem] leading-relaxed text-ink/85 md:flex-1 md:basis-0">
                {item.text}
              </span>
            </li>
          ))}
        </ol>

        <h3 className="mt-8 font-display text-xl text-teal">车怎么回话：state 里有什么</h3>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">{vdaState.lead}</p>
        <div className="mt-3 divide-y divide-line border border-line">
          {vdaState.fields.map((f) => (
            <div key={f.name} className="grid gap-1 px-4 py-2 md:grid-cols-[19rem_1fr] md:gap-3">
              <p className="font-mono text-[0.72rem] leading-relaxed text-teal">{f.name}</p>
              <p className="text-[0.8rem] leading-relaxed text-muted">{f.why}</p>
            </div>
          ))}
        </div>
        <p className="mt-2.5 border-l-2 border-coral/70 pl-3 text-[0.82rem] leading-relaxed text-ink/85">
          {vdaState.note}
        </p>

        <h3 className="mt-8 font-display text-xl text-teal">三个必须记住的机制</h3>
        <div className="mt-3 space-y-3">
          {vdaMechanics.map((m, i) => (
            <section key={m.title} className="border border-line bg-panel/40">
              <header className="flex items-baseline gap-2 border-b border-line/70 px-4 py-2.5">
                <span className="font-mono text-[0.66rem] text-coral">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h4 className="font-display text-[1rem] font-medium text-teal">{m.title}</h4>
              </header>
              <div className="px-4 py-3">
                <p className="text-[0.84rem] leading-relaxed text-ink/85">{m.body}</p>
                <p className="mt-2 font-mono text-[0.64rem] leading-relaxed text-muted">{m.hint}</p>
              </div>
            </section>
          ))}
        </div>

        <h3 className="mt-8 font-display text-xl text-teal">factsheet：能力靠声明，不靠猜</h3>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">{vdaFactsheet.lead}</p>
        <ul className="mt-2.5 space-y-1.5">
          {vdaFactsheet.points.map((p) => (
            <li key={p} className="text-[0.85rem] leading-relaxed text-ink/85">
              · {p}
            </li>
          ))}
        </ul>

        <h3 className="mt-8 font-display text-xl text-teal">3.0 相对 2.x 变了什么</h3>
        <div className="mt-3 divide-y divide-line border border-line">
          {vdaV3.map((item, i) => (
            <div
              key={item.item}
              className={`grid gap-1 px-4 py-2.5 md:grid-cols-[11rem_1fr] md:gap-3 ${
                i % 2 === 0 ? 'bg-paper/70' : 'bg-panel/40'
              }`}
            >
              <p className="font-display text-[0.86rem] text-teal">{item.item}</p>
              <p className="text-[0.81rem] leading-relaxed text-muted">{item.detail}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 border-l-2 border-coral/70 pl-3 text-[0.84rem] leading-relaxed text-ink/85">
          {vdaV3Note}
        </p>

        <h3 className="mt-8 font-display text-xl text-teal">和 MAPF 怎么接上</h3>
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          {vdaMapf.map((m, i) => (
            <div key={m.step} className="border border-line bg-paper/60 px-3.5 py-2.5">
              <p className="font-mono text-[0.62rem] text-coral">
                {String(i + 1).padStart(2, '0')} · {m.step}
              </p>
              <p className="mt-1 text-[0.81rem] leading-relaxed text-ink/85">{m.text}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 border-l-2 border-teal-soft/50 pl-3 text-[0.84rem] leading-relaxed text-ink/85">
          {vdaMapfNote}
        </p>

        <h3 className="mt-8 font-display text-xl text-teal">落地最容易踩的八条</h3>
        <ul className="mt-3 space-y-1.5">
          {vdaPitfalls.map((item) => (
            <li key={item} className="text-[0.85rem] leading-relaxed text-ink/85">
              · {item}
            </li>
          ))}
        </ul>

        <h3 className="mt-8 font-display text-xl text-teal">最小可用实现清单</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <div className="border border-line bg-panel/40 px-4 py-3">
            <p className="font-mono text-[0.62rem] uppercase tracking-[0.18em] text-teal">
              主控 / 调度侧
            </p>
            <ul className="mt-2 space-y-1.5">
              {vdaMinimal.control.map((item) => (
                <li key={item} className="text-[0.8rem] leading-relaxed text-ink/85">
                  · {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="border border-line bg-panel/40 px-4 py-3">
            <p className="font-mono text-[0.62rem] uppercase tracking-[0.18em] text-teal">
              车端 / 客户端
            </p>
            <ul className="mt-2 space-y-1.5">
              {vdaMinimal.robot.map((item) => (
                <li key={item} className="text-[0.8rem] leading-relaxed text-ink/85">
                  · {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-6 border-l-2 border-coral/70 pl-3">
          <p className="font-mono text-[0.62rem] uppercase tracking-[0.18em] text-muted">
            口述句式
          </p>
          <ul className="mt-1.5 space-y-1">
            {vdaTalk.map((line) => (
              <li key={line} className="text-[0.86rem] leading-relaxed text-ink/90">
                · {line}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

function GuideView({
  onOpenPrint,
  onOpenDemo,
}: {
  onOpenPrint: () => void
  onOpenDemo: () => void
}) {
  const [tab, setTab] = useState<Tab>(() =>
    typeof window === 'undefined' ? 'overview' : getTabFromHash(),
  )
  const [share, setShare] = useState<'idle' | 'working' | 'error'>('idle')
  const [shareNote, setShareNote] = useState('')
  const navRef = useRef<HTMLElement>(null)

  // 七个 tab 在窄屏放不下一屏，选中项滑出视口时把它带回来（只影响横向滚动）
  useEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const el = nav.querySelector<HTMLElement>(`[data-tab="${tab}"]`)
    if (!el) return
    const navRect = nav.getBoundingClientRect()
    const elRect = el.getBoundingClientRect()
    if (elRect.left < navRect.left) {
      nav.scrollLeft -= navRect.left - elRect.left + 12
    } else if (elRect.right > navRect.right) {
      nav.scrollLeft += elRect.right - navRect.right + 12
    }
  }, [tab])

  async function shareToPhone() {
    if (share === 'working') return
    setShare('working')
    setShareNote('正在打包单文件…')
    try {
      const html = await loadOffline('mapf-offline.html')
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'MAPF算法速查.html'
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1500)
      setShare('idle')
      const size = blob.size / 1024
      setShareNote(
        `已下载 ${size > 1024 ? `${(size / 1024).toFixed(1)} MB` : `${Math.round(size)} kB`} 单文件 · 发到手机用浏览器打开即可，断网可用`,
      )
      setTimeout(() => setShareNote(''), 6000)
    } catch {
      setShare('error')
      setShareNote('生成失败：请在 dev / build 产物里点分享（离线单文件请用浏览器「另存为」）')
      setTimeout(() => {
        setShare('idle')
        setShareNote('')
      }, 6000)
    }
  }

  const switchTab = (next: Tab) => {
    setTab(next)
    window.location.hash = next === 'overview' ? '' : next
  }

  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash
      if (h === '#demo' || h === '#print') return
      setTab(getTabFromHash())
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  return (
    <div className="flex min-h-[100dvh] flex-col md:h-[100dvh] md:overflow-hidden">
      <header className="shrink-0 border-b border-line/70 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[92rem] flex-wrap items-center gap-x-4 gap-y-2 px-4 pt-3 md:px-8">
          <div className="flex items-baseline gap-3">
            <h1 className="font-display text-lg tracking-tight text-teal md:text-[1.35rem]">
              MAPF 算法速查
            </h1>
            <span className="hidden font-mono text-[0.62rem] uppercase tracking-[0.22em] text-teal-soft sm:inline">
              Multi-Agent Path Finding
            </span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenDemo}
              className="bg-coral px-3 py-2 font-mono text-[0.75rem] tracking-wide text-paper transition-opacity hover:opacity-90 md:py-1.5 md:text-[0.72rem]"
            >
              看几台车跑起来 →
            </button>
            <button
              type="button"
              onClick={shareToPhone}
              disabled={share === 'working'}
              className="border border-teal bg-teal px-3 py-2 font-mono text-[0.75rem] tracking-wide text-paper transition-opacity hover:opacity-90 disabled:opacity-60 md:py-1.5 md:text-[0.72rem]"
            >
              {share === 'working' ? '打包中…' : '分享到手机'}
            </button>
            <button
              type="button"
              onClick={onOpenPrint}
              className="border border-teal/30 px-3 py-2 font-mono text-[0.75rem] tracking-wide text-teal transition-colors hover:bg-teal hover:text-paper md:py-1.5 md:text-[0.72rem]"
            >
              打印讲义
            </button>
          </div>
          {shareNote ? (
            <p
              className={`w-full pb-1 text-right font-mono text-[0.66rem] ${
                share === 'error' ? 'text-coral' : 'text-teal-soft'
              }`}
            >
              {shareNote}
            </p>
          ) : null}
        </div>

        <nav
          ref={navRef}
          role="tablist"
          className="mx-auto mt-2 flex w-full max-w-[92rem] gap-1 overflow-x-auto px-4 md:px-8"
        >
          {TABS.map((t) => {
            const active = tab === t.id
            return (
              <button
                key={t.id}
                type="button"
                data-tab={t.id}
                onClick={() => switchTab(t.id)}
                aria-selected={active}
                role="tab"
                className={`relative shrink-0 px-2 pb-2.5 pt-1.5 text-left transition-colors md:px-3 ${
                  active ? 'text-teal' : 'text-muted hover:text-teal-soft'
                }`}
              >
                <span className="block font-display text-[0.95rem] font-medium md:text-base">
                  {t.label}
                </span>
                <span className="mt-0.5 hidden font-mono text-[0.6rem] uppercase tracking-[0.14em] text-muted/90 sm:block">
                  {t.hint}
                </span>
                {active ? (
                  <motion.span
                    layoutId="tab-underline"
                    className="absolute inset-x-0 -bottom-px h-[2px] bg-coral"
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  />
                ) : null}
              </button>
            )
          })}
        </nav>
      </header>

      <main className="min-h-0 flex-1">
        {tab === 'overview' ? <OverviewView /> : null}
        {tab === 'algo' ? <AlgoView /> : null}
        {tab === 'design' ? <DesignView /> : null}
        {tab === 'scene' ? <SceneView /> : null}
        {tab === 'ros' ? <RosView /> : null}
        {tab === 'system' ? <SystemView /> : null}
        {tab === 'vda' ? <VdaView /> : null}
        {tab === 'shuttle' ? <ShuttleView /> : null}
      </main>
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
