import {
  algorithms,
  compareRows,
  conflictNotes,
  designPrinciples,
  dsTable,
  mapfOverview,
  pathLockDag,
  rosCompareRows,
  rosKeyPoints,
  rosMigration,
  rosSplit,
  rosTalk,
  sysFlow,
  sysIntro,
  sysKpi,
  sysLayerIntro,
  sysLayers,
  sysRules,
  sysStages,
  sysTalk,
  talkTrack,
  vdaIntro,
  vdaMapf,
  vdaMapfNote,
  vdaMechanics,
  vdaOrder,
  vdaScope,
  vdaState,
  vdaTalk,
  vdaTopicNote,
  vdaTopics,
  vdaUpdate,
} from './data/algorithms'

type Props = {
  onBack: () => void
}

export default function PrintDoc({ onBack }: Props) {
  return (
    <div className="print-root min-h-screen bg-[#f7f5f0] text-[#1c1a16]">
      <div className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#d9d2c5] bg-[#f7f5f0]/95 px-4 py-3 backdrop-blur md:px-8">
        <button
          type="button"
          onClick={onBack}
          className="font-mono text-sm text-[#3d5c57] hover:underline"
        >
          ← 返回速查
        </button>
        <div className="flex items-center gap-2">
          <span className="hidden text-sm text-[#6b6458] sm:inline">
            建议：纵向 A4 · 背景图形关闭
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="bg-[#1f4f4a] px-4 py-2 font-mono text-sm text-[#f7f5f0]"
          >
            打印 / 存 PDF
          </button>
        </div>
      </div>

      <article className="print-sheet mx-auto max-w-[210mm] px-5 py-8 md:px-10 md:py-12">
        <header className="border-b-2 border-[#1f4f4a] pb-6">
          <p className="font-mono text-[11px] tracking-[0.2em] text-[#3d5c57] uppercase">
            MAPF Notes
          </p>
          <h1 className="mt-2 font-display text-4xl leading-tight font-medium tracking-tight text-[#1f4f4a] md:text-5xl">
            多智能体路径规划
            <br />
            算法讲义
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[#4a453c]">
            覆盖 MAPF、Dijkstra、A*、时空 A*、SIPP、CBS、ECBS、LaCAM*、ADG（动作依赖图）、匈牙利、拍卖、GA，以及执行层的路径锁定与窗口下发，
            最后补一节 ROS 1 / ROS 2 的中间件差异与迁移清单、一节系统设计（仿真、可视化、回放、KPI、架构五段闭环），以及 VDA 5050 通信契约（头部有个「它是接口不是交通管制」的边界说明）。
            按「原理 → 步骤 → 关键数据结构 → 怎么答」组织，每条附设计关键点，适合打印复习。
          </p>
        </header>

        <section className="print-block mt-8">
          <h2 className="font-display text-2xl text-[#1f4f4a]">0. 先背总框架</h2>
          <ol className="mt-3 space-y-2">
            {talkTrack.map((line, i) => (
              <li key={line} className="flex gap-3 text-[14px] leading-relaxed">
                <span className="font-mono text-[#c45c3e]">{String(i + 1).padStart(2, '0')}</span>
                <span>{line}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="print-block mt-10 break-inside-avoid">
          <h2 className="font-display text-2xl text-[#1f4f4a]">1. {mapfOverview.title}</h2>
          <p className="mt-1 font-mono text-xs text-[#6b6458]">{mapfOverview.alias}</p>
          <p className="mt-3 text-[14.5px] leading-relaxed">{mapfOverview.definition}</p>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div className="border border-[#d9d2c5] bg-white/60 p-3">
              <h3 className="font-mono text-[11px] tracking-wider text-[#6b6458] uppercase">
                输入
              </h3>
              <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed">
                {mapfOverview.inputs.map((x) => (
                  <li key={x}>· {x}</li>
                ))}
              </ul>
            </div>
            <div className="border border-[#d9d2c5] bg-white/60 p-3">
              <h3 className="font-mono text-[11px] tracking-wider text-[#6b6458] uppercase">
                目标
              </h3>
              <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed">
                {mapfOverview.goals.map((x) => (
                  <li key={x}>· {x}</li>
                ))}
              </ul>
            </div>
            <div className="border border-[#d9d2c5] bg-white/60 p-3">
              <h3 className="font-mono text-[11px] tracking-wider text-[#6b6458] uppercase">
                难点
              </h3>
              <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed">
                {mapfOverview.hardParts.map((x) => (
                  <li key={x}>· {x}</li>
                ))}
              </ul>
            </div>
          </div>

          <p className="mt-4 border-l-2 border-[#c45c3e] pl-3 text-[14px] leading-relaxed">
            <span className="font-medium text-[#1f4f4a]">工程流水线：</span>
            {mapfOverview.pipeline}
          </p>

          <div className="mt-4">
            <h3 className="font-mono text-[11px] tracking-wider text-[#6b6458] uppercase">
              怎么开场
            </h3>
            <ul className="mt-2 space-y-1.5 text-[13.5px] leading-relaxed">
              {mapfOverview.interview.map((x) => (
                <li key={x}>· {x}</li>
              ))}
            </ul>
          </div>

          <div className="mt-5">
            <h3 className="font-mono text-[11px] tracking-wider text-[#6b6458] uppercase">
              两类冲突（必背）
            </h3>
            <div className="mt-2 space-y-2">
              {conflictNotes.map((c) => (
                <p key={c.name} className="text-[13.5px] leading-relaxed">
                  <span className="font-medium text-[#1f4f4a]">{c.name}：</span>
                  {c.detail}
                </p>
              ))}
            </div>
          </div>
        </section>

        <section className="print-block mt-10">
          <h2 className="font-display text-2xl text-[#1f4f4a]">2. 算法详解</h2>
          <p className="mt-2 text-[13.5px] text-[#6b6458]">
            每条按「一句话 → 基本原理 → 步骤 → 数据结构 → 优缺点 → 答法」展开。
          </p>

          <div className="mt-6 space-y-8">
            {algorithms.map((algo, idx) => (
              <section
                key={algo.id}
                className="print-algo break-inside-avoid border-t border-[#d9d2c5] pt-5"
              >
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-mono text-sm text-[#c45c3e]">
                    2.{idx + 1}
                  </span>
                  <h3 className="font-display text-[1.45rem] text-[#1f4f4a]">{algo.name}</h3>
                  {algo.alias ? (
                    <span className="font-mono text-[11px] text-[#6b6458]">{algo.alias}</span>
                  ) : null}
                  <span className="rounded-sm bg-[#e7eeea] px-1.5 py-0.5 font-mono text-[10px] tracking-wide text-[#3d5c57]">
                    {algo.category}
                  </span>
                </div>

                <p className="mt-2 text-[14.5px] leading-relaxed font-medium">{algo.oneLiner}</p>

                <div className="mt-3">
                  <h4 className="font-mono text-[11px] tracking-wider text-[#6b6458] uppercase">
                    基本原理
                  </h4>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#2a2722]">
                    {algo.principle}
                  </p>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#4a453c]">{algo.idea}</p>
                </div>

                <div className="mt-3 grid gap-4 md:grid-cols-2">
                  <div>
                    <h4 className="font-mono text-[11px] tracking-wider text-[#6b6458] uppercase">
                      步骤
                    </h4>
                    <ol className="mt-1.5 space-y-1">
                      {algo.steps.map((s, i) => (
                        <li key={s} className="flex gap-2 text-[12.5px] leading-relaxed">
                          <span className="font-mono text-[#c45c3e]">{i + 1}.</span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <h4 className="font-mono text-[11px] tracking-wider text-[#6b6458] uppercase">
                        优点 / 局限
                      </h4>
                      <p className="mt-1.5 text-[12.5px] leading-relaxed">
                        <span className="text-[#1f4f4a]">优：</span>
                        {algo.strengths.join('；')}
                      </p>
                      <p className="mt-1 text-[12.5px] leading-relaxed">
                        <span className="text-[#1f4f4a]">限：</span>
                        {algo.weaknesses.join('；')}
                      </p>
                    </div>
                    {algo.complexity ? (
                      <p className="font-mono text-[11px] text-[#6b6458]">
                        复杂度：{algo.complexity}
                      </p>
                    ) : null}
                  </div>
                </div>

                {algo.structures?.length ? (
                  <div className="mt-3 border border-[#d9d2c5] bg-white/50 px-3 py-2.5">
                    <h4 className="font-mono text-[11px] tracking-wider text-[#6b6458] uppercase">
                      关键数据结构
                    </h4>
                    <dl className="mt-1.5 space-y-1.5">
                      {algo.structures.map((item) => (
                        <div key={item.name} className="text-[12.5px] leading-relaxed">
                          <dt className="inline font-mono font-medium text-[#1f4f4a]">
                            {item.name}：
                          </dt>
                          <dd className="inline text-[#2a2722]">{item.note}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ) : null}

                {algo.design?.length ? (
                  <div className="mt-3">
                    <h4 className="font-mono text-[11px] tracking-wider text-[#6b6458] uppercase">
                      设计关键点
                    </h4>
                    <ul className="mt-1.5 space-y-1">
                      {algo.design.map((item) => (
                        <li key={item} className="text-[12.5px] leading-relaxed">
                          · {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div className="mt-3 bg-[#efeae1] px-3 py-2.5">
                  <h4 className="font-mono text-[11px] tracking-wider text-[#6b6458] uppercase">
                    怎么答
                  </h4>
                  <ul className="mt-1.5 space-y-1">
                    {algo.interview.map((q) => (
                      <li key={q} className="text-[12.5px] leading-relaxed">
                        · {q}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[12px] leading-relaxed text-[#4a453c]">
                    <span className="font-medium">对比定位：</span>
                    {algo.compare}
                  </p>
                </div>
              </section>
            ))}
          </div>
        </section>

        <section className="print-block mt-10">
          <h2 className="font-display text-2xl text-[#1f4f4a]">3. {pathLockDag.title}</h2>
          <p className="mt-3 text-[14.5px] leading-relaxed font-medium">{pathLockDag.oneLiner}</p>
          <p className="mt-2 text-[13.5px] leading-relaxed">{pathLockDag.why}</p>

          <div className="mt-4 break-inside-avoid">
            <h3 className="font-mono text-[11px] tracking-wider text-[#6b6458] uppercase">
              基本原理
            </h3>
            <ol className="mt-2 space-y-1.5">
              {pathLockDag.principle.map((line, i) => (
                <li key={line} className="flex gap-2 text-[13px] leading-relaxed">
                  <span className="font-mono text-[#c45c3e]">{i + 1}.</span>
                  <span>{line}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-4 break-inside-avoid">
            <h3 className="font-mono text-[11px] tracking-wider text-[#6b6458] uppercase">
              每台车能走什么
            </h3>
            <ul className="mt-2 space-y-1.5">
              {pathLockDag.whatEachCarCanDo.map((line) => (
                <li key={line} className="text-[13px] leading-relaxed">
                  · {line}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="break-inside-avoid">
              <h3 className="font-mono text-[11px] tracking-wider text-[#6b6458] uppercase">
                执行步骤
              </h3>
              <ol className="mt-2 space-y-1">
                {pathLockDag.steps.map((line, i) => (
                  <li key={line} className="flex gap-2 text-[12.5px] leading-relaxed">
                    <span className="font-mono text-[#c45c3e]">{i + 1}.</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="break-inside-avoid">
              <h3 className="font-mono text-[11px] tracking-wider text-[#6b6458] uppercase">
                常见坑
              </h3>
              <ul className="mt-2 space-y-1.5">
                {pathLockDag.pitfalls.map((line) => (
                  <li key={line} className="text-[12.5px] leading-relaxed">
                    · {line}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-4 break-inside-avoid bg-[#efeae1] px-3 py-2.5">
            <h3 className="font-mono text-[11px] tracking-wider text-[#6b6458] uppercase">
              怎么答
            </h3>
            <ul className="mt-1.5 space-y-1">
              {pathLockDag.interview.map((line) => (
                <li key={line} className="text-[12.5px] leading-relaxed">
                  · {line}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="print-block mt-10 break-inside-avoid">
          <h2 className="font-display text-2xl text-[#1f4f4a]">4. 场景选型表</h2>
          <table className="mt-4 w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="bg-[#1f4f4a] text-[#f7f5f0]">
                <th className="border border-[#1f4f4a] px-3 py-2 font-mono text-[11px] font-medium tracking-wider">
                  场景
                </th>
                <th className="border border-[#1f4f4a] px-3 py-2 font-mono text-[11px] font-medium tracking-wider">
                  优先选择
                </th>
              </tr>
            </thead>
            <tbody>
              {compareRows.map((row, i) => (
                <tr key={row.scene} className={i % 2 === 0 ? 'bg-white' : 'bg-[#efeae1]/70'}>
                  <td className="border border-[#d9d2c5] px-3 py-2 align-top">{row.scene}</td>
                  <td className="border border-[#d9d2c5] px-3 py-2 align-top text-[#1f4f4a]">
                    {row.pick}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="print-block print-flow mt-10">
          <h2 className="font-display text-2xl text-[#1f4f4a]">5. 算法设计的关键点</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-[#4a453c]">
            骨架都是「弹出键最小 → 松弛邻居 → 入队」，差别几乎都落在这八个决策上。
          </p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {designPrinciples.map((item, i) => (
              <div
                key={item.title}
                className="break-inside-avoid border border-[#d9d2c5] bg-white/50 px-3 py-2.5"
              >
                <h3 className="text-[13.5px] font-medium text-[#1f4f4a]">
                  {i + 1}. {item.title}
                </h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#2a2722]">{item.body}</p>
                <p className="mt-1.5 font-mono text-[10.5px] tracking-wide text-[#6b6458]">
                  {item.usedIn.join(' · ')}
                </p>
              </div>
            ))}
          </div>

          <h3 className="mt-5 font-display text-xl text-[#1f4f4a]">数据结构选型</h3>
          <table className="mt-3 w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="bg-[#1f4f4a] text-[#f7f5f0]">
                <th className="border border-[#1f4f4a] px-2.5 py-1.5 font-mono text-[10.5px] font-medium tracking-wider">
                  需求
                </th>
                <th className="border border-[#1f4f4a] px-2.5 py-1.5 font-mono text-[10.5px] font-medium tracking-wider">
                  选什么
                </th>
                <th className="border border-[#1f4f4a] px-2.5 py-1.5 font-mono text-[10.5px] font-medium tracking-wider">
                  代价
                </th>
                <th className="border border-[#1f4f4a] px-2.5 py-1.5 font-mono text-[10.5px] font-medium tracking-wider">
                  典型场景
                </th>
              </tr>
            </thead>
            <tbody>
              {dsTable.map((row, i) => (
                <tr key={row.need} className={i % 2 === 0 ? 'bg-white' : 'bg-[#efeae1]/70'}>
                  <td className="border border-[#d9d2c5] px-2.5 py-1.5 align-top">{row.need}</td>
                  <td className="border border-[#d9d2c5] px-2.5 py-1.5 align-top font-mono text-[11px] text-[#1f4f4a]">
                    {row.pick}
                  </td>
                  <td className="border border-[#d9d2c5] px-2.5 py-1.5 align-top text-[#4a453c]">
                    {row.cost}
                  </td>
                  <td className="border border-[#d9d2c5] px-2.5 py-1.5 align-top">{row.where}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="print-block mt-10 break-inside-avoid">
          <h2 className="font-display text-2xl text-[#1f4f4a]">6. 易混对比（临场）</h2>
          <ul className="mt-3 space-y-2 text-[13.5px] leading-relaxed">
            <li>
              <span className="font-medium text-[#1f4f4a]">Dijkstra vs A*：</span>
              有无启发；A* 在可采纳启发下仍最优。
            </li>
            <li>
              <span className="font-medium text-[#1f4f4a]">A* vs 时空 A*：</span>
              状态是否含时间、能否等待、能否避开动态占用。
            </li>
            <li>
              <span className="font-medium text-[#1f4f4a]">时空 A* vs SIPP：</span>
              逐时刻展开 vs 安全区间压缩；SIPP 通常状态更少。
            </li>
            <li>
              <span className="font-medium text-[#1f4f4a]">CBS vs ECBS：</span>
              最优 vs 有界次优；ECBS 用 focal 换速度。
            </li>
            <li>
              <span className="font-medium text-[#1f4f4a]">CBS vs LaCAM*：</span>
              冲突树分支 vs 配置空间快速推进；规模大偏后者。
            </li>
            <li>
              <span className="font-medium text-[#1f4f4a]">匈牙利 vs 拍卖：</span>
              集中式最优匹配 vs 分布式/在线近似分配。
            </li>
            <li>
              <span className="font-medium text-[#1f4f4a]">EBS 叫法：</span>
              口语多指 ECBS；不确定时反问对方是否指 Enhanced CBS。
            </li>
            <li>
              <span className="font-medium text-[#1f4f4a]">整条路径 vs 锁定窗口：</span>
              规划可以给出全程；执行只授予 DAG 上无环的那一段，明确每台车此刻能走的格子。
            </li>
          </ul>
        </section>

        <section className="print-block print-flow mt-10">
          <h2 className="font-display text-2xl text-[#1f4f4a]">7. {rosSplit.title}</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-[#4a453c]">{rosSplit.lead}</p>

          <table className="mt-3 w-full border-collapse text-left text-[11.5px]">
            <thead>
              <tr className="bg-[#1f4f4a] text-[#f7f5f0]">
                {['维度', 'ROS 1', 'ROS 2', '为什么关键'].map((h) => (
                  <th
                    key={h}
                    className="border border-[#1f4f4a] px-2 py-1.5 font-mono text-[10px] font-medium tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rosCompareRows.map((row, i) => (
                <tr key={row.dim} className={i % 2 === 0 ? 'bg-white' : 'bg-[#efeae1]/70'}>
                  <td className="border border-[#d9d2c5] px-2 py-1.5 align-top font-medium whitespace-nowrap text-[#1f4f4a]">
                    {row.dim}
                  </td>
                  <td className="border border-[#d9d2c5] px-2 py-1.5 align-top text-[#2a2722]">
                    {row.ros1}
                  </td>
                  <td className="border border-[#d9d2c5] px-2 py-1.5 align-top text-[#2a2722]">
                    {row.ros2}
                  </td>
                  <td className="border border-[#d9d2c5] px-2 py-1.5 align-top text-[#4a453c]">
                    {row.why}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {rosKeyPoints.map((item, i) => (
              <div
                key={item.title}
                className="break-inside-avoid border border-[#d9d2c5] bg-white/50 px-3 py-2.5"
              >
                <h3 className="text-[13px] font-medium text-[#1f4f4a]">
                  {i + 1}. {item.title}
                </h3>
                <p className="mt-1 text-[12px] leading-relaxed text-[#2a2722]">{item.body}</p>
                <p className="mt-1 font-mono text-[10px] tracking-wide text-[#6b6458]">
                  {item.hint}
                </p>
              </div>
            ))}
          </div>

          <h3 className="mt-5 font-display text-xl text-[#1f4f4a]">迁移对照</h3>
          <ul className="mt-2 grid gap-x-6 gap-y-1 text-[12px] leading-relaxed md:grid-cols-2">
            {rosMigration.map((item) => (
              <li key={item.from}>
                <span className="font-mono text-[11px] text-[#6b6458] line-through decoration-[#b5563f]/40">
                  {item.from}
                </span>
                <span className="mx-1 text-[#b5563f]">→</span>
                <span className="font-mono text-[11px] text-[#1f4f4a]">{item.to}</span>
                <span className="text-[#4a453c]"> · {item.note}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4 border-l-2 border-[#b5563f]/70 pl-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#6b6458]">
              口述句式
            </p>
            <ul className="mt-1 space-y-1">
              {rosTalk.map((line) => (
                <li key={line} className="text-[12.5px] leading-relaxed text-[#2a2722]">
                  · {line}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="print-block print-flow mt-10">
          <h2 className="font-display text-2xl text-[#1f4f4a]">8. {sysIntro.title}</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-[#4a453c]">{sysIntro.lead}</p>

          <ul className="mt-3 grid gap-1 text-[12px] leading-relaxed md:grid-cols-5">
            {sysIntro.loop.map((s) => (
              <li key={s.step} className="border border-[#d9d2c5] bg-white/60 px-2 py-1.5">
                <span className="font-mono text-[10px] text-[#b5563f]">{s.step}</span>
                <span className="ml-1 font-medium text-[#1f4f4a]">{s.name}</span>
                <span className="block text-[11px] text-[#6b6458]">{s.out}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12px] leading-relaxed text-[#4a453c]">
            <span className="font-medium text-[#1f4f4a]">{sysFlow.title}：</span>
            产生（任务 / 决策 / 执行 / 告警，带 trace_id）→ 落盘 + 广播 → 四路消费（可视化 · 告警 · KPI · 回放）。
            {sysFlow.why}
          </p>

          {sysStages.map((s, i) => (
            <div key={s.id} className="print-block mt-4 break-inside-avoid">
              <h3 className="text-[13.5px] font-medium text-[#1f4f4a]">
                {i + 1}. {s.title}
                <span className="ml-2 font-mono text-[10px] tracking-wide text-[#6b6458]">
                  {s.stage}
                </span>
              </h3>
              <p className="mt-1 text-[12px] leading-relaxed text-[#2a2722]">
                <span className="font-medium text-[#1f4f4a]">要解决</span> · {s.goal}
              </p>
              <p className="text-[12px] leading-relaxed text-[#6b6458]">
                <span className="font-medium text-[#b5563f]">不做会</span> · {s.pain}
              </p>
              <ul className="mt-1 space-y-0.5">
                {s.body.map((line) => (
                  <li key={line} className="text-[12px] leading-relaxed text-[#2a2722]">
                    · {line}
                  </li>
                ))}
              </ul>
              <p className="mt-1 font-mono text-[10.5px] leading-relaxed text-[#1f4f4a]">
                {s.deliver}
              </p>
            </div>
          ))}

          <div className="print-block mt-4 break-inside-avoid">
            <h3 className="text-[13.5px] font-medium text-[#1f4f4a]">架构落地：三层挡在内核外面</h3>
            <p className="mt-1 text-[12px] leading-relaxed text-[#4a453c]">{sysLayerIntro.lead}</p>
            {sysLayers.map((layer) => (
              <div key={layer.id} className="mt-2.5">
                <p className="text-[12.5px] font-medium text-[#1f4f4a]">
                  {layer.no}. {layer.title}
                </p>
                <p className="text-[11.5px] leading-relaxed text-[#4a453c]">{layer.oneLiner}</p>
                <ul className="mt-0.5 space-y-0.5">
                  {layer.points.map((line) => (
                    <li key={line} className="text-[11.5px] leading-relaxed text-[#2a2722]">
                      · {line}
                    </li>
                  ))}
                </ul>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#b5563f]">
                  边界 · {layer.guard}
                </p>
                <p className="font-mono text-[10.5px] leading-relaxed text-[#1f4f4a]">
                  {layer.metric}
                </p>
              </div>
            ))}
            <p className="mt-2.5 text-[11.5px] font-medium text-[#1f4f4a]">四条不能破的边界</p>
            <ul className="mt-0.5 grid gap-x-6 gap-y-0.5 text-[11.5px] leading-relaxed md:grid-cols-2">
              {sysRules.map((r) => (
                <li key={r} className="text-[#2a2722]">
                  · {r}
                </li>
              ))}
            </ul>
          </div>

          <h3 className="mt-5 font-display text-xl text-[#1f4f4a]">指标 → 该动哪里</h3>
          <table className="mt-2 w-full border-collapse text-left text-[11px]">
            <thead>
              <tr className="bg-[#1f4f4a] text-[#f7f5f0]">
                {['指标', '怎么算', '红灯信号', '该动哪里'].map((h) => (
                  <th
                    key={h}
                    className="border border-[#1f4f4a] px-2 py-1 font-mono text-[9.5px] font-medium tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sysKpi.map((row, i) => (
                <tr key={row.name} className={i % 2 === 0 ? 'bg-white' : 'bg-[#efeae1]/70'}>
                  <td className="border border-[#d9d2c5] px-2 py-1 align-top font-medium whitespace-nowrap text-[#1f4f4a]">
                    {row.name}
                  </td>
                  <td className="border border-[#d9d2c5] px-2 py-1 align-top text-[#2a2722]">
                    {row.def}
                  </td>
                  <td className="border border-[#d9d2c5] px-2 py-1 align-top text-[#b5563f]">
                    {row.signal}
                  </td>
                  <td className="border border-[#d9d2c5] px-2 py-1 align-top text-[#4a453c]">
                    {row.action}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 border-l-2 border-[#b5563f]/70 pl-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#6b6458]">
              口述句式
            </p>
            <ul className="mt-1 space-y-1">
              {sysTalk.map((line) => (
                <li key={line} className="text-[12.5px] leading-relaxed text-[#2a2722]">
                  · {line}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="print-block print-flow mt-10">
          <h2 className="font-display text-2xl text-[#1f4f4a]">9. {vdaIntro.title}</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-[#4a453c]">{vdaIntro.lead}</p>

          <div className="mt-2 grid gap-2 md:grid-cols-2">
            <div className="border border-[#d9d2c5] bg-white/60 px-3 py-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1f4f4a]">
                它规定
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-[#2a2722]">
                {vdaScope.does.map((s) => s.replace(/：.*$/, '')).join(' · ')}
              </p>
            </div>
            <div className="border border-[#d9d2c5] bg-white/60 px-3 py-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#b5563f]">
                它不管
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-[#2a2722]">
                {vdaScope.doesNot.map((s) => s.replace(/：.*$/, '')).join(' · ')}
              </p>
            </div>
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#4a453c]">{vdaScope.note}</p>

          <table className="mt-3 w-full border-collapse text-left text-[11px]">
            <thead>
              <tr className="bg-[#1f4f4a] text-[#f7f5f0]">
                {['主题', '方向', '要求', '用来做什么'].map((h) => (
                  <th
                    key={h}
                    className="border border-[#1f4f4a] px-2 py-1 font-mono text-[9.5px] font-medium tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {vdaTopics.map((row, i) => (
                <tr key={row.name} className={i % 2 === 0 ? 'bg-white' : 'bg-[#efeae1]/70'}>
                  <td className="border border-[#d9d2c5] px-2 py-1 align-top font-mono whitespace-nowrap text-[#1f4f4a]">
                    {row.name}
                  </td>
                  <td className="border border-[#d9d2c5] px-2 py-1 align-top whitespace-nowrap text-[#2a2722]">
                    {row.dir}
                  </td>
                  <td className="border border-[#d9d2c5] px-2 py-1 align-top whitespace-nowrap text-[#b5563f]">
                    {row.must}
                  </td>
                  <td className="border border-[#d9d2c5] px-2 py-1 align-top text-[#4a453c]">
                    {row.use}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1.5 font-mono text-[10.5px] leading-relaxed text-[#1f4f4a]">
            {vdaTopicNote.pattern} · {vdaTopicNote.qos}
          </p>

          <h3 className="mt-4 text-[13px] font-medium text-[#1f4f4a]">订单：base 与 horizon</h3>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[#2a2722]">
            {vdaOrder.lead}
          </p>
          <ul className="mt-1 space-y-0.5">
            {vdaOrder.baseHorizon.map((b) => (
              <li key={b.tag} className="text-[11.5px] leading-relaxed text-[#2a2722]">
                <span className="font-mono text-[11px] text-[#b5563f]">{b.tag}</span> · {b.text}
              </li>
            ))}
          </ul>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[#4a453c]">{vdaOrder.why}</p>

          <h3 className="mt-3 text-[13px] font-medium text-[#1f4f4a]">改单的四条硬规则</h3>
          <ol className="mt-1 space-y-0.5">
            {vdaUpdate.map((u, i) => (
              <li key={u.step} className="text-[11.5px] leading-relaxed text-[#2a2722]">
                <span className="font-mono text-[10.5px] text-[#6b6458]">
                  {String(i + 1).padStart(2, '0')}
                </span>{' '}
                <span className="font-medium text-[#1f4f4a]">{u.step}</span>：{u.text}
              </li>
            ))}
          </ol>

          <h3 className="mt-3 text-[13px] font-medium text-[#1f4f4a]">state 与三个机制</h3>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[#2a2722]">{vdaState.lead}</p>
          <p className="text-[11.5px] leading-relaxed text-[#4a453c]">{vdaState.note}</p>
          <ul className="mt-1 space-y-0.5">
            {vdaMechanics.map((m) => (
              <li key={m.title} className="text-[11.5px] leading-relaxed text-[#2a2722]">
                <span className="font-medium text-[#1f4f4a]">{m.title}：</span>
                {m.body}
              </li>
            ))}
          </ul>

          <h3 className="mt-3 text-[13px] font-medium text-[#1f4f4a]">和 MAPF 怎么接上</h3>
          <ul className="mt-1 space-y-0.5">
            {vdaMapf.map((m) => (
              <li key={m.step} className="text-[11.5px] leading-relaxed text-[#2a2722]">
                <span className="font-medium text-[#1f4f4a]">{m.step}</span> · {m.text}
              </li>
            ))}
          </ul>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[#4a453c]">{vdaMapfNote}</p>

          <div className="mt-3 border-l-2 border-[#b5563f]/70 pl-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#6b6458]">
              口述句式
            </p>
            <ul className="mt-1 space-y-1">
              {vdaTalk.map((line) => (
                <li key={line} className="text-[12.5px] leading-relaxed text-[#2a2722]">
                  · {line}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <footer className="mt-12 border-t border-[#d9d2c5] pt-4 text-[11px] leading-relaxed text-[#6b6458]">
          打印提示：浏览器选择「另存为 PDF」可得到电子版；勾选背景图形可保留浅色块，不勾选更省墨。
          内容侧重口头表述，不等于论文级完备证明。
        </footer>
      </article>
    </div>
  )
}
