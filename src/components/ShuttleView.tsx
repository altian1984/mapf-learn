import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  algoMap,
  algoNames,
  algoPick,
  algoSolve,
  bench,
  challenges,
  conveyor,
  deadlock,
  dense,
  ioTable,
  layout,
  lift,
  liftOwnership,
  liftSignals,
  msgModel,
  ports,
  sceneTraits,
  shuttleIntro,
  shuttleKpi,
  shuttleLayers,
  shuttlePains,
  shuttlePitfalls,
  shuttleSections,
  shuttleTalk,
  slotting,
  taskOpt,
  weigh,
} from '../data/shuttle'
import {
  AlgoFlow,
  ArchStack,
  BlockReloc,
  BottleneckChart,
  LayoutPlan,
  LiftTimeline,
  PortsCompare,
  ShuttleScene,
  SlotDepth,
  TaskFlow,
} from './ShuttleFigures'

type SectionId = (typeof shuttleSections)[number]['id']

/** 面试手册是独立单页（public/shuttle-interview.html）：
 *  dev / 构建后都在站点根目录；file:// 离线打开时解析到同目录的副本。 */
const INTERVIEW_HREF =
  typeof window === 'undefined'
    ? './shuttle-interview.html'
    : new URL('shuttle-interview.html', window.location.href).toString()

/** 侧栏 / 页尾 通用的入口卡片 */
function InterviewLink({ variant }: { variant: 'side' | 'end' }) {
  if (variant === 'side') {
    return (
      <a
        href={INTERVIEW_HREF}
        target="_blank"
        rel="noreferrer"
        className="group block border border-teal/35 bg-teal-soft/45 px-3 py-2.5 transition-colors hover:border-teal/60 hover:bg-teal-soft"
      >
        <span className="flex items-baseline justify-between font-mono text-[0.68rem] uppercase tracking-[0.16em] text-teal">
          面试手册
          <span className="transition-transform group-hover:translate-x-0.5">↗</span>
        </span>
        <span className="mt-1 block font-display text-[0.98rem] leading-snug text-ink/85">
          真实项目痛点与解法
        </span>
        <span className="mt-1 block font-mono text-[0.68rem] leading-relaxed text-muted">
          14 张卡 · 追问链 · 成绩单
        </span>
      </a>
    )
  }
  return (
    <a
      href={INTERVIEW_HREF}
      target="_blank"
      rel="noreferrer"
      className="mt-9 flex items-center justify-between gap-4 border border-teal/35 bg-teal-soft/45 px-4 py-3.5 transition-colors hover:border-teal/60 hover:bg-teal-soft"
    >
      <span className="min-w-0">
        <span className="block font-display text-[1.06rem] leading-snug text-teal">
          面试手册：真实项目里会怎么坏
        </span>
        <span className="mt-1 block font-mono text-[0.72rem] leading-relaxed text-muted">
          这一页讲「应该怎么设计」，那一页讲「坏了怎么修、修完怎么证明」· 另开一页
        </span>
      </span>
      <span className="shrink-0 font-mono text-[0.82rem] text-teal">打开 ↗</span>
    </a>
  )
}

/* ----------------------------- 基础块 ----------------------------- */

function DataTable({
  head,
  rows,
  minW = '46rem',
}: {
  head: string[]
  rows: string[][]
  minW?: string
}) {
  return (
    <div className="mt-3">
      <div className="overflow-x-auto border border-line">
        <table className="w-full text-left text-[0.92rem]" style={{ minWidth: minW }}>
          <thead className="bg-teal text-paper">
            <tr>
              {head.map((h) => (
                <th
                  key={h}
                  className="px-3.5 py-2 font-mono text-[0.72rem] font-medium tracking-wider whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((cells, i) => (
              <tr key={cells[0]} className={i % 2 === 0 ? 'bg-white' : 'bg-panel/55'}>
                {cells.map((cell, j) => (
                  <td
                    key={`${cells[0]}-${j}`}
                    className={`border-t border-line px-3.5 py-2 align-top leading-snug ${
                      j === 0 ? 'font-medium text-teal' : 'text-ink/85'
                    }`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 font-mono text-[0.70rem] text-muted md:hidden">← 表格可左右滑动 →</p>
    </div>
  )
}

/** 页头：编号 + 标题 + 一句话 */
function PageHead({ no, title, lead }: { no: string; title: string; lead: string }) {
  return (
    <header>
      <p className="font-mono text-[0.70rem] uppercase tracking-[0.22em] text-coral">{no} / 09</p>
      <h2 className="mt-1.5 font-display text-[1.5rem] leading-tight text-balance text-teal md:text-[1.78rem]">
        {title}
      </h2>
      <p className="mt-2 max-w-2xl text-[0.99rem] leading-relaxed text-muted">{lead}</p>
    </header>
  )
}

/** 问题 → 解法：每页的第一眼 */
function PS({ q, a, tag }: { q: string; a: string; tag?: string }) {
  return (
    <div className="mt-4 grid gap-px border border-line bg-line/70 md:grid-cols-[1fr_30px_1fr]">
      <div className="border-l-[3px] border-coral bg-coral/[0.13] px-3.5 py-2.5">
        <p className="font-mono text-[0.70rem] uppercase tracking-[0.18em] text-coral">问题</p>
        <p className="mt-1 text-[0.98rem] leading-snug text-ink">{q}</p>
      </div>
      <div className="hidden items-center justify-center bg-paper text-[0.92rem] text-muted md:flex">→</div>
      <div className="flex items-center justify-center bg-paper py-0.5 font-mono text-[0.80rem] text-muted md:hidden">
        ↓
      </div>
      <div className="border-l-[3px] border-teal bg-teal/[0.11] px-3.5 py-2.5">
        <p className="font-mono text-[0.70rem] uppercase tracking-[0.18em] text-teal">
          解法{tag ? ` · ${tag}` : ''}
        </p>
        <p className="mt-1 text-[0.98rem] leading-snug text-ink">{a}</p>
      </div>
    </div>
  )
}

/** 页内小标题 */
function Sub({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <div className="mt-7">
      <h3 className="font-display text-[1.05rem] text-teal">{title}</h3>
      {note ? <p className="mt-1 max-w-3xl text-[0.91rem] leading-relaxed text-muted">{note}</p> : null}
      {children}
    </div>
  )
}

function ChallengeCard({
  c,
  children,
}: {
  c: (typeof challenges)[number]
  children?: ReactNode
}) {
  return (
    <div className="mt-4 border border-line bg-white">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line/70 px-4 py-2">
        <span className="font-mono text-[0.76rem] text-coral">{c.no}</span>
        <span className="font-display text-[1rem] text-teal">{c.name}</span>
        <span className="border border-line px-1.5 py-0.5 font-mono text-[0.70rem] tracking-wide text-muted">
          {c.tag}
        </span>
      </div>
      <div className="px-4 py-3">
        <p className="border-l-2 border-coral/60 pl-2.5 text-[0.92rem] leading-relaxed text-ink/85">
          {c.essence}
        </p>
        {children}
        <p className="mt-3 flex flex-wrap items-baseline gap-x-2 border border-teal/25 bg-teal/[0.05] px-2.5 py-1.5">
          <span className="font-mono text-[0.70rem] uppercase tracking-[0.16em] text-teal-soft">解法</span>
          <span className="font-mono text-[0.80rem] leading-relaxed text-teal">{c.algo}</span>
        </p>
      </div>
    </div>
  )
}

/* ----------------------------- 01 场景 ----------------------------- */

function ScenePage() {
  return (
    <>
      <PageHead
        no="01"
        title="这是什么库，难在哪"
        lead="整托、高密度、要跨层——三个约束同时成立，才有后面所有麻烦。"
      />

      <PS
        q="同样面积，货要多放 3~5 倍"
        a="取消叉车通道，用「深度」换密度；代价是每一托都多了一个取货成本"
      />

      <div className="mt-4 grid grid-cols-3 gap-2">
        {shuttleIntro.stats.map((s) => (
          <div key={s.v} className="border border-line bg-panel/55 px-3 py-2.5">
            <p className="font-mono text-[1.05rem] leading-none text-coral">{s.k}</p>
            <p className="mt-1.5 text-[0.82rem] leading-snug text-balance text-muted">{s.v}</p>
          </div>
        ))}
      </div>

      <Sub
        title="一托货走完一圈，只有四处会排队"
        note="剖面把入库梯、出库梯分画在两侧，只为看清流向；实际项目里两台都收在同一端头（见 04 布局）。真正的排队点只有四个：门禁、提升机、巷道、出库口。"
      >
        <ShuttleScene />
      </Sub>

      <Sub title="五条约束，每条后面那句才是要改的设计">
        <div className="mt-2 grid gap-px border border-line bg-line/60 md:grid-cols-2">
          {sceneTraits.map((t) => (
            <div key={t.k} className="bg-paper px-3.5 py-2.5">
              <p className="font-display text-[1.03rem] text-teal">{t.k}</p>
              <p className="mt-1 text-[0.90rem] leading-snug text-ink/85">
                <span className="mr-1 font-mono text-[0.72rem] text-coral">所以</span>
                {t.so}
              </p>
            </div>
          ))}
          <div className="bg-teal/[0.06] px-3.5 py-2.5">
            <p className="font-display text-[1.03rem] text-teal">一句话</p>
            <p className="mt-1 text-[0.90rem] leading-snug text-ink/85">
              一台容量为 1 的电梯，带着一群车，在三维网格里抢道。
            </p>
          </div>
        </div>
      </Sub>
    </>
  )
}

/* ----------------------------- 02 业界方案 ----------------------------- */

function SolutionPage() {
  return (
    <>
      <PageHead no="02" title="五种方案的边界" lead="先按存储单位筛，再按峰值流量筛，最后才比品牌和价格。" />

      <PS
        q="选型时比参数表，越比越乱"
        a="三个问题依次砍：存什么单位 → 峰值多少 → 三年后翻不翻倍"
      />

      <DataTable head={bench.tableHead} rows={bench.tableRows} minW="42rem" />

      <Sub title="三个问题，砍到只剩一个方案">
        <div className="mt-2 grid gap-2 md:grid-cols-3">
          {bench.picks.map((p) => (
            <div key={p.q} className="border border-line bg-white px-3.5 py-2.5">
              <p className="font-display text-[1.00rem] text-teal">{p.q}</p>
              <p className="mt-1 text-[0.90rem] leading-snug text-ink/85">{p.a}</p>
            </div>
          ))}
        </div>
      </Sub>

      <Sub title="业界都在做的六件事" note="前三条决定结构，后三条决定运维。不是优化项，是能不能跑出设计产能的前提。">
        <div className="mt-2 grid gap-px border border-line bg-line/60 md:grid-cols-2">
          {bench.practice.map((p, i) => (
            <div key={p.k} className="bg-paper px-3.5 py-2.5">
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-[0.70rem] text-coral">{String(i + 1).padStart(2, '0')}</span>
                <p className="font-display text-[1.03rem] text-teal">{p.k}</p>
              </div>
              <p className="mt-1 text-[0.90rem] leading-snug text-ink/85">{p.how}</p>
            </div>
          ))}
        </div>
      </Sub>

      <p className="mt-4 border-l-2 border-teal/60 pl-3 text-[0.98rem] leading-relaxed text-ink/90">
        {bench.verdict}
      </p>
    </>
  )
}

/* ----------------------------- 03 难点 ----------------------------- */

function ChallengePage() {
  return (
    <>
      <PageHead no="03" title="四个真问题" lead="两个是算法问题，一个是架构问题，一个是算术问题。先分清，才不会一上来就写搜索。" />

      <PS
        q="出库慢，就加车、加人、加加班"
        a="先定位卡在哪：倒库、抢梯、五方不一致、还是配比算错了——四种病，四种药"
      />

      <div className="mt-3 flex flex-wrap gap-1.5">
        {shuttlePains.map((p, i) => (
          <span
            key={p.pain}
            className="border border-line bg-white px-2 py-1 font-mono text-[0.78rem] text-ink/75"
          >
            <span className="mr-1 text-coral">{String(i + 1).padStart(2, '0')}</span>
            {p.pain}
          </span>
        ))}
      </div>

      <ChallengeCard c={challenges[0]}>
        <BlockReloc />
      </ChallengeCard>

      <ChallengeCard c={challenges[1]}>
        <LiftTimeline />
      </ChallengeCard>

      <ChallengeCard c={challenges[3]} />

      <ChallengeCard c={challenges[4]}>
        <BottleneckChart />
      </ChallengeCard>
    </>
  )
}

/* ----------------------------- 04 布局 ----------------------------- */

const DECISIONS: Array<[string, string]> = [
  ['货架断几段', '每 30 m 一条横向通道，车能换巷'],
  ['梯放哪', '全部收在同一侧端头，一巷一台'],
  ['两条流怎么走', '同端双线：出库在内、入库在外'],
  ['异常往哪分流', '门禁下游、主线外侧，绝不进库'],
]

function LayoutPage() {
  return (
    <>
      <PageHead
        no="04"
        title="布局：把瓶颈先画在图上"
        lead="这不是示意图，是交付图：月台、横向通道、梯位、两条主线、异常分流，缺一样现场就得改土建。"
      />

      <PS
        q="库房两端各开一个口、货架一通到底"
        a="月台和提升机都收在同一侧端头；货架每 30 m 断一条横向通道，车才能换巷道"
        tag="同侧 · 横通"
      />

      <LayoutPlan />

      <div className="mt-4 grid gap-px border border-line bg-line/60 md:grid-cols-4">
        {DECISIONS.map(([k, v], i) => (
          <div key={k} className="bg-paper px-3 py-2.5">
            <p className="font-mono text-[0.70rem] text-coral">{String(i + 1).padStart(2, '0')}</p>
            <p className="mt-0.5 font-display text-[0.99rem] text-teal">{k}</p>
            <p className="mt-1 text-[0.88rem] leading-snug text-muted">{v}</p>
          </div>
        ))}
      </div>

      <Sub
        title="出入口：同一条边，两条线"
        note="不是「两个门离远一点」。同一端头前后各一条线，共用井道、各走各的方向；只有单线双向才需要换向，换向就得先清空段内。"
      >
        <PortsCompare />
        <div className="mt-2 grid gap-2 md:grid-cols-3">
          {ports.modes.map((m) => (
            <div
              key={m.mode}
              className={`border px-3 py-2.5 ${
                m.tag === '推荐' ? 'border-teal/30 bg-teal/[0.04]' : 'border-line bg-white'
              }`}
            >
              <div className="flex flex-wrap items-baseline gap-x-2">
                <p className="font-display text-[0.97rem] text-teal">{m.mode}</p>
                <span
                  className={`font-mono text-[0.70rem] uppercase tracking-[0.14em] ${
                    m.tag === '推荐' ? 'text-teal-soft' : 'text-coral'
                  }`}
                >
                  {m.tag}
                </span>
              </div>
              <p className="mt-1 text-[0.88rem] leading-snug text-ink/85">{m.how}</p>
            </div>
          ))}
        </div>
        <p className="mt-2.5 border border-teal/25 bg-teal/[0.04] px-3.5 py-2 text-[0.92rem] leading-relaxed text-ink/90">
          {ports.rule}
        </p>
      </Sub>

      <Sub title="七个参数，先把账算出来" note="提升机算错，后面加多少车都是白加；横向通道算少了，车就只是在自己那条巷里打转。">
        <div className="mt-2 grid gap-px border border-line bg-line/60 md:grid-cols-3">
          {layout.params.map((p, i) => (
            <div key={p.k} className={`bg-paper px-3 py-2 ${i === 6 ? 'md:col-span-2' : ''}`}>
              <p className="font-mono text-[0.70rem] uppercase tracking-[0.12em] text-muted">{p.k}</p>
              <p className="mt-0.5 font-mono text-[0.92rem] leading-snug text-teal">{p.v}</p>
            </div>
          ))}
        </div>
      </Sub>
    </>
  )
}

/* ----------------------------- 05 软件 ----------------------------- */

function SoftwarePage() {
  return (
    <>
      <PageHead
        no="05"
        title="软件：把「换设备」挡在内核之外"
        lead="内核只认「任务」和「事件」两个词。接一个新品牌的车，只写一个适配器。"
      />

      <PS
        q="一笔任务跨五个系统，出了问题查不到是谁的"
        a="一条事件流贯穿到底：命令向下、事件向上，全带同一个 traceId"
        tag="分层 + 时序"
      />

      <ArchStack />

      <Sub title="六层，每层只做一件事" note="判断标准：改这一层，会不会牵动上一层？会，就是漏了。">
        <div className="mt-2 divide-y divide-line border border-line">
          {shuttleLayers.map((l) => (
            <div key={l.no} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-3.5 py-1.5">
              <span className="w-5 font-mono text-[0.74rem] text-coral">{l.no}</span>
              <span className="font-display text-[0.98rem] text-teal md:w-[4.4rem] md:shrink-0">{l.name}</span>
              <span className="basis-full text-[0.91rem] leading-snug text-ink/85 md:flex-1 md:basis-0">
                {l.duty}
              </span>
              <span className="font-mono text-[0.72rem] text-muted">{l.api}</span>
            </div>
          ))}
        </div>
      </Sub>

      <Sub
        title="一托货的九条消息"
        note="从上往下就是时间顺序。真正要抢的只有一处：提升机名额——授予 6 秒内没 onboard，就要收回。"
      >
        <TaskFlow />
      </Sub>

      <Sub title="四张表，覆盖九成对接">
        <div className="mt-2 grid gap-px border border-line bg-line/60 md:grid-cols-2">
          {msgModel.map((m) => (
            <div key={m.name} className="bg-paper px-3.5 py-2.5">
              <p className="font-mono text-[0.82rem] text-coral">{m.name}</p>
              <p className="mt-0.5 font-mono text-[0.76rem] leading-snug break-words text-teal">{m.fields}</p>
              <p className="mt-1 text-[0.85rem] leading-snug text-muted">{m.why}</p>
            </div>
          ))}
        </div>
      </Sub>

      <Sub title="七类对象怎么接" note="联调的时间，八成花在信号语义没对齐上，不是协议不通。">
        <DataTable
          head={['对象', '协议', '关键字段', '最容易踩的坑']}
          rows={ioTable.map((r) => [r.obj, r.proto, r.key, r.note])}
          minW="50rem"
        />
      </Sub>
    </>
  )
}

/** 讲课式小节：编号 + 一句结论 */
function Key({ no, title, sub, children }: { no: string; title: string; sub?: string; children?: ReactNode }) {
  return (
    <section className="mt-10">
      <div className="flex items-baseline gap-2.5 border-t-2 border-teal/25 pt-2.5">
        <span className="font-mono text-[0.70rem] text-coral">{no}</span>
        <h3 className="font-display text-[1.08rem] leading-snug text-teal md:text-[1.16rem]">{title}</h3>
      </div>
      {sub ? <p className="mt-1 max-w-3xl text-[0.90rem] leading-relaxed text-muted">{sub}</p> : null}
      {children}
    </section>
  )
}

/** 数字条：三个数先把结论摆出来 */
function Stats({ items }: { items: { k: string; l: string }[] }) {
  return (
    <div className="mt-4 grid gap-px border border-line bg-line/60 sm:grid-cols-3">
      {items.map((s) => (
        <div key={s.l} className="bg-paper px-4 py-3">
          <p className="font-display text-[1.7rem] leading-none text-teal">{s.k}</p>
          <p className="mt-1.5 text-[0.84rem] leading-snug text-balance text-muted">{s.l}</p>
        </div>
      ))}
    </div>
  )
}

/* ----------------------------- 06 算法 ----------------------------- */

function AlgoPage() {
  return (
    <>
      <PageHead
        no="06"
        title="八个问题，一条链"
        lead="每个问题只留一个主算法，再加一条兜底规则；能离线算完的，不放到在线里抢毫秒。"
      />

      <PS
        q="一遇调度问题就想上搜索"
        a="先分离线还是在线：能提前算的提前算完，在线只留五个必须毫秒级拍板的决定"
        tag="8 问 · 1 条链"
      />

      <Stats
        items={[
          { k: '8', l: '个问题，对应 8 个主算法——不叠第二套' },
          { k: '5', l: '个必须毫秒级拍板的在线决定，其余全部离线' },
          { k: '2', l: '层死锁保证：结构预防 + 环检测回滚' },
        ]}
      />

      <Key
        no="01"
        title="整条链只走一遍：离线算清单，在线只拍板"
        sub="左边三件事可以慢慢算（1~60 s），右边五件事必须出解（5~50 ms）。中间只传一张提取清单，不传内部状态。"
      >
        <AlgoFlow />
      </Key>

      <Key no="02" title="选型先问三句，砍掉九成过度设计" sub="第一句答错，后面全是白做。">
        <div className="mt-2 grid gap-px border border-line bg-line/60 md:grid-cols-3">
          {algoPick.map((a, i) => (
            <div key={a.step} className="bg-paper px-4 py-3">
              <p className="font-display text-[1.5rem] leading-none text-coral/70">{String(i + 1).padStart(2, '0')}</p>
              <p className="mt-1.5 font-display text-[1.08rem] text-teal">{a.step}</p>
              <p className="mt-1 text-[0.88rem] leading-snug text-ink/85">{a.text}</p>
            </div>
          ))}
        </div>
      </Key>

      <Key
        no="03"
        title="八问八答：一个问题，一个主算法"
        sub="同一层里只允许一套算法拿主意；「为什么是它」这一列，是选型时唯一需要背下来的部分。"
      >
        <DataTable
          head={['#', '要回答的问题', '主算法', '为什么是它']}
          rows={algoSolve.map((a) => [a.no, a.q, a.algo, a.why])}
          minW="48rem"
        />
      </Key>

      <Key
        no="04"
        title="四个容易混的名字，各管一段"
        sub="选型时先分清「单车的 / 多车的 / 执行层的」，基本不会答错。"
      >
        <DataTable
          head={['名字', '解决哪个子问题', '什么时候才需要', '不用的后果']}
          rows={algoNames.map((a) => [a.name, a.q, a.when, a.cost])}
          minW="46rem"
        />
        <p className="mt-2 text-[0.88rem] leading-snug text-muted">
          一句话串起来：<span className="text-ink/85">SIPP 管单车</span>，<span className="text-ink/85">CBS/ECBS 管少车最优</span>，
          <span className="text-ink/85">LaCAM* 管多车可算</span>，<span className="text-ink/85">ADG 管算完之后怎么按依赖放行</span>——四者不互斥，是同一链条上的四段。
        </p>
      </Key>

      <Key no="05" title="死锁：一个环，两套机制" sub={deadlock.example}>
        <DataTable
          head={['策略', '做法', '代价', '用不用']}
          rows={deadlock.strategies.map((s) => [s.s, s.how, s.cost, s.use])}
          minW="42rem"
        />
        <div className="mt-2 grid gap-2 md:grid-cols-2">
          <p className="border-l-2 border-teal/70 pl-3 text-[0.89rem] leading-snug text-ink/85">{deadlock.ring}</p>
          <p className="border-l-2 border-coral/70 pl-3 text-[0.89rem] leading-snug text-ink/85">{deadlock.vsAdg}</p>
        </div>
      </Key>

      <Key no="06" title="落到四层，各自的主算法" sub="跨层只传「代价」和「约束」，不传内部状态。">
        <DataTable head={['决策层', '算法', '代价函数里必须有什么']} rows={algoMap.map((a) => [a.layer, a.algo, a.cost])} minW="40rem" />
      </Key>

      <div className="mt-9 border-l-[3px] border-teal bg-teal/[0.06] px-4 py-3.5">
        <p className="font-mono text-[0.70rem] uppercase tracking-[0.16em] text-teal">带走这一句</p>
        <p className="mt-1.5 font-display text-[1.05rem] leading-snug text-teal md:text-[1.18rem]">
          能离线算的，别放到在线里抢毫秒；在线只做五个决定，一个问题只留一个主算法。
        </p>
        <p className="mt-2 text-[0.90rem] leading-relaxed text-ink/80">
          落地句式：「拍卖 / 匈牙利派单 → ECBS + 时空 A*/SIPP 规划 → 编译 ADG，按依赖下发执行」。
        </p>
      </div>
    </>
  )
}

/* ----------------------------- 07 库位与波次 ----------------------------- */

function SlotPage() {
  return (
    <>
      <PageHead
        no="07"
        title="倒库率在入库那一刻定死"
        lead="倒库不是出库时才发生的事故，是入库时就埋下的账。出库端再聪明，也只能在既定布局里救火。"
      />

      <PS
        q="取一托，往往要先搬三托"
        a="入库就按出库频次分位：A 类放 depth 1~2，同波次放同巷道相邻深度，浅位先留空"
        tag="治本"
      />

      <Stats
        items={[
          { k: '0.2', l: '倒库率验收线（次/托）：每 5 托出库允许 1 次倒库' },
          { k: '80%', l: '出库行来自 20% 的 SKU——分位的全部依据' },
          { k: '3', l: '件入库要做对的事：分位 / 关联 / 深度优先' },
        ]}
      />

      <Key no="01" title="什么算「挡住」：深度就是取货成本" sub="货位不是二维坐标，是 zone-row-col-level-depth 五元组，深度直接决定这一托好不好取。">
        <SlotDepth />
        <p className="mt-2 border-l-2 border-coral/70 pl-3 text-[0.97rem] leading-relaxed text-ink/85">{dense.rule}</p>
      </Key>

      <Key no="02" title="一笔账：乱放 3.2，分位后 0.1" sub="同一批货、同样的车，只因为上架位置不同，倒库次数差 30 倍。">
        <div className="mt-2 grid gap-px border border-line bg-line/60 md:grid-cols-2">
          {[slotting.account.bad, slotting.account.good].map((a, i) => (
            <div key={a.t} className={i === 0 ? 'bg-coral/[0.05] px-4 py-3' : 'bg-teal/[0.06] px-4 py-3'}>
              <p className="font-mono text-[0.70rem] uppercase tracking-[0.14em] text-muted">{a.t}</p>
              <p className={`mt-1 font-display text-[2.1rem] leading-none ${i === 0 ? 'text-coral' : 'text-teal'}`}>{a.k}</p>
              <p className="mt-1.5 text-[0.86rem] leading-snug text-ink/85">{a.l}</p>
            </div>
          ))}
        </div>
      </Key>

      <Key
        no="03"
        title="入库三件事：为出库铺路"
        sub="三件事都在货还没上架时做完，成本几乎为零；等到出库再做，成本是搬一次货。"
      >
        <div className="mt-2 grid gap-px border border-line bg-line/60 md:grid-cols-3">
          {slotting.items.map((a, i) => (
            <div key={a.k} className="bg-paper px-4 py-3">
              <p className="font-display text-[1.5rem] leading-none text-coral/70">{String(i + 1).padStart(2, '0')}</p>
              <p className="mt-1.5 font-display text-[1.12rem] text-teal">{a.k}</p>
              <p className="mt-1 text-[0.88rem] leading-snug text-ink/85">{a.how}</p>
              <p className="mt-1.5 border-l-2 border-coral/60 pl-2 text-[0.84rem] leading-snug text-muted">不做：{a.ifNot}</p>
            </div>
          ))}
        </div>
      </Key>

      <Key
        no="04"
        title="出库侧：只能救火，但要救得便宜"
        sub="打分而不是搜索——现场要能解释「为什么这一托被挪到了这里」。"
      >
        <div className="mt-2 grid gap-px border border-line bg-line/60 md:grid-cols-2">
          {dense.score.map((s) => (
            <div key={s.f} className="bg-paper px-3.5 py-2.5">
              <p className="font-display text-[0.99rem] text-teal">{s.f}</p>
              <p className="mt-0.5 text-[0.88rem] leading-snug text-muted">{s.why}</p>
            </div>
          ))}
        </div>
      </Key>

      <Key no="05" title="现场十条：出库榨往返，入库铺路">
        <div className="mt-2 grid gap-2 md:grid-cols-2">
          {taskOpt.map((g) => (
            <div key={g.side} className="border border-line px-3.5 py-2.5">
              <p className="font-display text-[1.05rem] text-teal">{g.side}</p>
              <ul className="mt-1.5 space-y-1">
                {g.items.map((it) => (
                  <li key={it} className="text-[0.90rem] leading-snug text-ink/85">
                    · {it}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Key>

      <div className="mt-9 border-l-[3px] border-teal bg-teal/[0.06] px-4 py-3.5">
        <p className="font-mono text-[0.70rem] uppercase tracking-[0.16em] text-teal">带走这一句</p>
        <p className="mt-1.5 font-display text-[1.05rem] leading-snug text-teal md:text-[1.18rem]">{dense.insight}</p>
        <p className="mt-2 text-[0.90rem] leading-relaxed text-ink/80">{slotting.order}</p>
      </div>
    </>
  )
}

/* ----------------------------- 08 设备 ----------------------------- */

function DevicePage() {
  return (
    <>
      <PageHead
        no="08"
        title="三处最容易建模错的设备"
        lead="现场「车不动」「梯不动」的九成原因，不是协议不通，是这三处被当成了简单设备。"
      />

      <PS
        q="提升机当成响应式电梯：车一来就走"
        a="当成「容量 1 的电梯 + 门口两个车位」：先预约名额，车到了才占用，超时回滚"
      />

      <Sub title="提升机：六个状态，缺一个就死锁" note={lift.lead}>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {lift.states.map((s) => (
            <span
              key={s.s}
              className="border border-line bg-paper px-2 py-1 font-mono text-[0.76rem] text-teal"
              title={s.d}
            >
              {s.s}
            </span>
          ))}
        </div>

        <div className="mt-3 grid gap-2 md:grid-cols-[1.1fr_1fr]">
          <ol className="divide-y divide-line border border-line">
            {lift.steps.map((item, i) => (
              <li
                key={item.step}
                className={`flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 px-3.5 py-1.5 ${
                  i % 2 === 0 ? 'bg-white' : 'bg-panel/55'
                }`}
              >
                <span className="font-mono text-[0.70rem] text-coral">{String(i + 1).padStart(2, '0')}</span>
                <span className="font-display text-[0.94rem] text-teal md:w-[2.9rem] md:shrink-0">{item.step}</span>
                <span className="basis-full text-[0.89rem] leading-snug text-ink/85 md:flex-1 md:basis-0">
                  {item.text}
                </span>
              </li>
            ))}
          </ol>
          <div className="border border-coral/30 bg-coral/[0.04] px-3.5 py-2.5 md:self-start">
            <p className="font-mono text-[0.70rem] uppercase tracking-[0.16em] text-coral">四条不能松的约束</p>
            <ul className="mt-1.5 space-y-1.5">
              {lift.guards.map((g) => (
                <li key={g} className="text-[0.89rem] leading-snug text-ink/85">
                  · {g}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Sub>

      <Sub title="提升机归谁管：决策集成、执行独立" note={liftOwnership.lead}>
        <div className="mt-2 grid gap-px border border-line bg-line/60 md:grid-cols-3">
          {liftOwnership.parts.map((p) => (
            <div key={p.who} className="bg-paper px-3.5 py-2.5">
              <p className="font-mono text-[0.70rem] uppercase tracking-[0.14em] text-coral">{p.who}</p>
              <p className="mt-0.5 font-display text-[0.99rem] text-teal">{p.what}</p>
              <p className="mt-1 text-[0.88rem] leading-snug text-ink/85">{p.how}</p>
            </div>
          ))}
        </div>
        <div className="mt-2 border-l-2 border-coral/70 pl-3">
          <p className="font-mono text-[0.70rem] uppercase tracking-[0.16em] text-coral">为什么不塞进路径搜索</p>
          <ul className="mt-1 space-y-1">
            {liftOwnership.why.map((w) => (
              <li key={w} className="text-[0.89rem] leading-snug text-ink/85">
                · {w}
              </li>
            ))}
          </ul>
        </div>
      </Sub>

      <Sub title="提升机的八个离散信号" note="现场对着这张表逐个点一遍，握手就通了。">
        <DataTable head={['信号', '方向', '含义']} rows={liftSignals.map((s) => [s.sig, s.dir, s.use])} minW="34rem" />
      </Sub>

      <Sub title="线体与称重：两个最容易被当成「点」的设备">
        <div className="mt-2 grid gap-2 md:grid-cols-2">
          <div className="border border-line px-3.5 py-2.5">
            <p className="font-mono text-[0.70rem] uppercase tracking-[0.16em] text-teal">滚筒线 = 有方向的有限缓存</p>
            <p className="mt-1 text-[0.89rem] leading-snug text-muted">{conveyor.lead}</p>
            <ul className="mt-2 space-y-1">
              {conveyor.flow.map((f) => (
                <li key={f.tag} className="text-[0.88rem] leading-snug text-ink/85">
                  <span className="font-mono text-[0.76rem] text-coral">{f.tag}</span>
                  <span className="mx-1 text-muted">·</span>
                  {f.text}
                </li>
              ))}
            </ul>
          </div>
          <div className="border border-line px-3.5 py-2.5">
            <p className="font-mono text-[0.70rem] uppercase tracking-[0.16em] text-teal">称重 = 质量闸门</p>
            <ol className="mt-1.5 space-y-1">
              {weigh.steps.map((s, i) => (
                <li key={s} className="flex gap-2 text-[0.88rem] leading-snug text-ink/85">
                  <span className="font-mono text-[0.72rem] text-coral">{String(i + 1).padStart(2, '0')}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Sub>
    </>
  )
}

/* ----------------------------- 09 交付 ----------------------------- */

function AcceptPage() {
  return (
    <>
      <PageHead
        no="09"
        title="六个指标，八个坑"
        lead="验收不看功能清单，看这六个数字；上线后出问题，八成落在这八个坑里。"
      />

      <PS q="上线后说不清好坏，只能凭感觉评价" a="六个峰值指标写进合同；八个坑在图纸阶段就能避开" />

      <DataTable head={['指标', '怎么算', '目标值']} rows={shuttleKpi.map((k) => [k.name, k.def, k.target])} minW="36rem" />

      <Sub title="最容易塌的八个地方">
        <div className="mt-2 grid gap-1 md:grid-cols-2">
          {shuttlePitfalls.map((p, i) => (
            <div key={p} className="flex gap-2 border border-line bg-white px-3 py-1.5">
              <span className="font-mono text-[0.70rem] text-coral">{String(i + 1).padStart(2, '0')}</span>
              <span className="text-[0.89rem] leading-snug text-ink/85">{p}</span>
            </div>
          ))}
        </div>
      </Sub>

      <Sub title="四句话讲完这套方案">
        <ul className="mt-2 space-y-1.5 border-l-2 border-teal/50 pl-3">
          {shuttleTalk.map((line) => (
            <li key={line} className="text-[0.94rem] leading-relaxed text-ink/90">
              {line}
            </li>
          ))}
        </ul>
      </Sub>

      <InterviewLink variant="end" />
    </>
  )
}

/* ----------------------------- 翻页 ----------------------------- */

function PageNav({ sec, go }: { sec: SectionId; go: (id: SectionId) => void }) {
  const i = shuttleSections.findIndex((s) => s.id === sec)
  const prev = i > 0 ? shuttleSections[i - 1] : null
  const next = i >= 0 && i < shuttleSections.length - 1 ? shuttleSections[i + 1] : null

  return (
    <nav className="mt-10 grid grid-cols-2 gap-2 border-t border-line/70 pt-4">
      {prev ? (
        <button
          type="button"
          onClick={() => go(prev.id)}
          className="border border-line px-3 py-2.5 text-left transition-colors hover:bg-sand/50"
        >
          <span className="block font-mono text-[0.70rem] uppercase tracking-[0.16em] text-muted">
            ← 上一页
          </span>
          <span className="mt-0.5 block font-display text-[1.03rem] text-teal">
            {prev.no} {prev.label}
          </span>
        </button>
      ) : (
        <span />
      )}
      {next ? (
        <button
          type="button"
          onClick={() => go(next.id)}
          className="border border-line px-3 py-2.5 text-right transition-colors hover:bg-sand/50"
        >
          <span className="block font-mono text-[0.70rem] uppercase tracking-[0.16em] text-muted">
            下一页 →
          </span>
          <span className="mt-0.5 block font-display text-[1.03rem] text-teal">
            {next.no} {next.label}
          </span>
        </button>
      ) : (
        <span />
      )}
    </nav>
  )
}

/* ----------------------------- 主视图 ----------------------------- */

function readSection(): SectionId {
  const want = window.location.hash.split('/')[1]
  const hit = shuttleSections.find((s) => s.id === want)
  return (hit?.id ?? 'scene') as SectionId
}

export default function ShuttleView() {
  const [sec, setSec] = useState<SectionId>(() =>
    typeof window === 'undefined' ? 'scene' : readSection(),
  )
  const paneRef = useRef<HTMLDivElement>(null)
  const chipBoxRef = useRef<HTMLDivElement>(null)

  // 切页：右侧内容回到顶部；手机端整页回到顶部
  useEffect(() => {
    const pane = paneRef.current
    if (pane && pane.scrollHeight > pane.clientHeight + 4) {
      pane.scrollTop = 0
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
  }, [sec])

  // 窄屏目录：选中项滑出视口时把它带回来（只动横向）
  useEffect(() => {
    const box = chipBoxRef.current
    if (!box) return
    const el = box.querySelector<HTMLElement>(`[data-chip="${sec}"]`)
    if (!el) return
    const b = box.getBoundingClientRect()
    const e = el.getBoundingClientRect()
    if (e.left < b.left) box.scrollLeft -= b.left - e.left + 10
    else if (e.right > b.right) box.scrollLeft += e.right - b.right + 10
  }, [sec])

  // 浏览器前进/后退，或从外部带 #shuttle/xxx 进来
  useEffect(() => {
    const onHash = () => {
      if (!window.location.hash.startsWith('#shuttle')) return
      setSec(readSection())
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (id: SectionId) => {
    setSec(id)
    try {
      window.history.replaceState(null, '', `#shuttle/${id}`)
    } catch {
      // file:// 下个别浏览器禁止 replaceState，忽略即可
    }
  }

  const active = shuttleSections.find((s) => s.id === sec) ?? shuttleSections[0]

  return (
    <div className="md:flex md:h-full md:flex-row md:overflow-hidden">
      {/* 窄屏：横向目录，吸顶 */}
      <div className="sticky top-0 z-20 flex items-stretch border-b border-line/70 bg-paper/95 backdrop-blur-sm md:hidden">
        <div ref={chipBoxRef} className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-4 py-2.5">
          {shuttleSections.map((s) => {
            const on = s.id === sec
            return (
              <button
                key={s.id}
                type="button"
                data-chip={s.id}
                onClick={() => go(s.id)}
                aria-current={on ? 'page' : undefined}
                className={`shrink-0 px-2.5 py-1.5 font-mono text-[0.82rem] tracking-wide transition-colors ${
                  on ? 'bg-teal text-paper' : 'bg-sand/70 text-teal-soft'
                }`}
              >
                <span className={`mr-1 ${on ? 'text-paper/70' : 'text-muted'}`}>{s.no}</span>
                {s.label}
              </button>
            )
          })}
        </div>
        <a
          href={INTERVIEW_HREF}
          target="_blank"
          rel="noreferrer"
          className="flex shrink-0 items-center gap-1 border-l border-line/70 bg-teal-soft/60 px-3 font-mono text-[0.78rem] text-teal"
          title="另开一页：面试手册（真实项目痛点与解法）"
        >
          面试
          <span aria-hidden="true">↗</span>
        </a>
      </div>

      {/* 宽屏：左侧目录 */}
      <aside className="hidden md:flex md:w-[15rem] md:shrink-0 md:flex-col md:border-r md:border-line/70 md:bg-paper/55 xl:w-[16rem]">
        <div className="border-b border-line/60 px-4 py-3.5">
          <p className="font-mono text-[0.70rem] uppercase tracking-[0.2em] text-muted">Pallet Shuttle</p>
          <p className="mt-1 font-display text-[1rem] leading-snug text-teal">四向立库 · 完整方案</p>
        </div>
        <nav className="md:min-h-0 md:flex-1 md:overflow-y-auto md:py-2">
          {shuttleSections.map((s) => {
            const on = s.id === sec
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => go(s.id)}
                aria-current={on ? 'page' : undefined}
                className={`flex w-full items-baseline gap-2 px-4 py-2.5 text-left transition-colors md:border-l-2 ${
                  on ? 'bg-panel md:border-coral' : 'border-transparent hover:bg-sand/60'
                }`}
              >
                <span className={`font-mono text-[0.72rem] ${on ? 'text-coral' : 'text-muted/70'}`}>{s.no}</span>
                <span className="min-w-0 flex-1">
                  <span
                    className={`block font-display text-[1.05rem] ${
                      on ? 'font-medium text-teal' : 'text-ink/85'
                    }`}
                  >
                    {s.label}
                  </span>
                  <span className="mt-0.5 block font-mono text-[0.70rem] tracking-wide text-muted">{s.hint}</span>
                </span>
              </button>
            )
          })}
        </nav>
        <div className="border-t border-line/60 px-3 py-3">
          <InterviewLink variant="side" />
          <p className="mt-2.5 px-1 font-mono text-[0.68rem] leading-relaxed text-muted">
            09 页 · 场景 → 方案 → 设计 → 算法 → 交付
          </p>
        </div>
      </aside>

      {/* 右侧内容 */}
      <div ref={paneRef} className="min-w-0 flex-1 md:min-h-0 md:overflow-y-auto">
        <div
          className={`mx-auto px-4 pb-10 pt-5 md:px-8 md:py-7 ${
            sec === 'layout' || sec === 'software' || sec === 'algo' ? 'max-w-6xl' : 'max-w-5xl'
          }`}
        >
          <div key={sec} className="sh-page-in">
            {sec === 'scene' ? <ScenePage /> : null}
            {sec === 'solution' ? <SolutionPage /> : null}
            {sec === 'challenge' ? <ChallengePage /> : null}
            {sec === 'layout' ? <LayoutPage /> : null}
            {sec === 'software' ? <SoftwarePage /> : null}
            {sec === 'algo' ? <AlgoPage /> : null}
            {sec === 'slot' ? <SlotPage /> : null}
            {sec === 'device' ? <DevicePage /> : null}
            {sec === 'accept' ? <AcceptPage /> : null}
          </div>
          <PageNav sec={active.id as SectionId} go={go} />
        </div>
      </div>
    </div>
  )
}
