import {
  algorithms,
  compareRows,
  conflictNotes,
  mapfOverview,
  pathLockDag,
  talkTrack,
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
            Interview Notes · MAPF
          </p>
          <h1 className="mt-2 font-display text-4xl leading-tight font-medium tracking-tight text-[#1f4f4a] md:text-5xl">
            多智能体路径规划
            <br />
            算法面试讲义
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[#4a453c]">
            覆盖 MAPF、Dijkstra、A*、时空 A*、SIPP、CBS、ECBS、LaCAM*、匈牙利、拍卖、GA，以及执行层的路径锁定与 DAG。
            按「原理 → 步骤 → 面试怎么答」组织，适合打印复习。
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
              面试怎么开场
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
            每条按「一句话 → 基本原理 → 步骤 → 优缺点 → 面试答法」展开。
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

                <div className="mt-3 bg-[#efeae1] px-3 py-2.5">
                  <h4 className="font-mono text-[11px] tracking-wider text-[#6b6458] uppercase">
                    面试怎么答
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
              面试怎么答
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

        <section className="print-block mt-10 break-inside-avoid">
          <h2 className="font-display text-2xl text-[#1f4f4a]">5. 易混对比（临场）</h2>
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
              口语多指 ECBS；不确定时反问面试官是否指 Enhanced CBS。
            </li>
            <li>
              <span className="font-medium text-[#1f4f4a]">整条路径 vs 锁定窗口：</span>
              规划可以给出全程；执行只授予 DAG 上无环的那一段，明确每台车此刻能走的格子。
            </li>
          </ul>
        </section>

        <footer className="mt-12 border-t border-[#d9d2c5] pt-4 text-[11px] leading-relaxed text-[#6b6458]">
          打印提示：浏览器选择「另存为 PDF」可得到电子版；勾选背景图形可保留浅色块，不勾选更省墨。
          内容侧重面试口述，不等于论文级完备证明。
        </footer>
      </article>
    </div>
  )
}
