export type Category =
  | '单智能体搜索'
  | '多智能体规划'
  | '任务分配'
  | '元启发式'

export type Algo = {
  id: string
  name: string
  alias?: string
  category: Category
  oneLiner: string
  idea: string
  steps: string[]
  strengths: string[]
  weaknesses: string[]
  interview: string[]
  compare: string
  complexity?: string
}

export const categories: Category[] = [
  '单智能体搜索',
  '多智能体规划',
  '任务分配',
  '元启发式',
]

export const algorithms: Algo[] = [
  {
    id: 'dijkstra',
    name: 'Dijkstra',
    category: '单智能体搜索',
    oneLiner: '从起点向外层层扩散，保证先扩展到的点一定是最短路。',
    idea: '把图当作均匀代价网络：每次从优先队列取出当前已知代价最小的节点扩展，直到目标。可看作 A* 在启发函数 h≡0 时的特例。',
    steps: [
      '初始化：起点距离 0，其余 ∞，放入优先队列',
      '弹出距离最小节点 u，标记已确定',
      '松弛所有邻居：若 dist[u]+w < dist[v]，更新并入队',
      '目标出队时即可返回最短路',
    ],
    strengths: ['正确、完备；边权非负时最优', '实现成熟，面试官好追问细节'],
    weaknesses: ['无启发，搜索空间大', '动态障碍 / 时间维扩展后更慢'],
    interview: [
      '和 BFS：BFS 是边权全为 1 的 Dijkstra',
      '和 A*：A* = Dijkstra + 启发 h；h 可采纳则仍最优',
      '负权边：不能用，要用 Bellman-Ford',
    ],
    compare: '单智能体基线；MAPF 里常作底层单车规划，但纯 Dijkstra 很少直接做多车。',
    complexity: '二元堆约 O((V+E) log V)',
  },
  {
    id: 'astar',
    name: 'A*',
    category: '单智能体搜索',
    oneLiner: '在 Dijkstra 上加启发：优先扩展「看起来更靠近目标」的节点。',
    idea: '评价函数 f(n)=g(n)+h(n)。g 是已走路程，h 是到目标的估计。启发越好，扩展节点越少。',
    steps: [
      '选可采纳启发（网格常用曼哈顿 / 欧氏距离）',
      'OPEN 按 f 排序；CLOSED 记已扩展',
      '弹出 f 最小节点；若是目标则回溯路径',
      '扩展邻居，更新 g / parent，必要时重开',
    ],
    strengths: ['h 可采纳 ⇒ 最优', '实践中远快于 Dijkstra', '几乎所有 MAPF 底层都用它'],
    weaknesses: ['坏启发 ≈ Dijkstra', '状态含时间/约束后状态空间爆炸', '多车直接联合 A* 维数灾难'],
    interview: [
      '可采纳：h(n) ≤ 真实代价；一致：h(n) ≤ c(n,n′)+h(n′)',
      '为何多车不用联合 A*：状态是所有车位置的笛卡尔积，指数爆炸',
      'Weighted A*：f=g+w·h，换次优换速度',
    ],
    compare: '单车标准答案；CBS / SIPP / LaCAM 的底层几乎都是带约束的 A* 变体。',
    complexity: '取决于启发与图；最坏仍指数级',
  },
  {
    id: 'sipp',
    name: 'SIPP',
    alias: 'Safe Interval Path Planning',
    category: '单智能体搜索',
    oneLiner: '把时间轴切成「安全区间」，在区间上搜路，专治动态障碍。',
    idea: '障碍物占用某些时空格。对每个格子，把时间线分成若干可通行的安全区间；状态变成 (位置, 区间)，而不是每个离散时刻一个状态，从而大幅压缩时间维。',
    steps: [
      '根据已知动态障碍，为每个格子算安全区间',
      '状态 = (cell, safe-interval)',
      '在区间内尽量早到达、尽量晚离开',
      '用类似 A* 在区间图上搜索',
    ],
    strengths: ['动态障碍下比时空 A* 更紧凑', '常作 CBS / 优先级规划的底层', '可自然处理等待'],
    weaknesses: ['依赖障碍时间表已知', '区间很多时仍贵', '本身不解决多车冲突协商'],
    interview: [
      '对比时空 A*：后者把每个 (x,y,t) 当状态；SIPP 用区间压缩 t',
      '和 CBS：SIPP 规划单车；CBS 在高层协调多车冲突',
      '面试加分：提到 safe interval 与 earliest arrival',
    ],
    compare: '「带时间的单车规划器」；常嵌进 CBS/ECBS/优先级方法。',
  },
  {
    id: 'cbs',
    name: 'CBS',
    alias: 'Conflict-Based Search',
    category: '多智能体规划',
    oneLiner: '先各自最短路，撞了再加约束拆分——两层搜索解决多车冲突。',
    idea: '高层是约束树 CT：每个节点 = 一组对智能体的时空约束 + 各自路径。低层：在约束下用 A*/SIPP 给单车重规划。发现冲突就分裂成两个子节点，分别禁止其中一辆车占用冲突点。',
    steps: [
      '根节点：无约束，各车独立最短路',
      '模拟执行，找最早冲突（点冲突 / 边冲突）',
      '对冲突双方各建一个子节点，加否定约束',
      '低层重规划；高层按路径总代价选节点',
      '无冲突 ⇒ 返回解（标准 CBS 最优）',
    ],
    strengths: ['最优（总和 / 常见目标下）', '结构清晰，面试超高频', '可插许多增强（ICBS、ECBS…）'],
    weaknesses: ['高冲突密度时 CT 爆炸', '低层调用次数多', '大规模仓储存算吃力'],
    interview: [
      '点冲突 vs 边冲突怎么约束，一定要能画出来',
      '高层代价：SOC（各车代价和）或 makespan',
      '为何最优：类似分支定界，先扩展代价小的 CT 节点',
    ],
    compare: '多车最优派的「教科书算法」；ECBS 用它换速度，LaCAM 走另一条快速完备路线。',
  },
  {
    id: 'ecbs',
    name: 'ECBS',
    alias: 'Enhanced CBS / 口语常说 EBS',
    category: '多智能体规划',
    oneLiner: '给 CBS 加次优界 w：允许解稍差，换数量级加速。',
    idea: '低层用 focal search（在 f ≤ w·fmin 的集合里挑冲突少的）；高层也维护 focal，保证最终解代价 ≤ w·最优。面试里你说的 EBS，多数指 ECBS；再往上还有 EECBS（显式估计）。',
    steps: [
      '选定次优因子 w（如 1.1、1.5）',
      '低层：bounded suboptimal 单车搜索',
      '高层：按代价下界 + focal 启发式选节点',
      '输出解满足 cost ≤ w · OPT',
    ],
    strengths: ['工业可用速度', '仍有理论次优保证', '冲突多时远好于 CBS'],
    weaknesses: ['非最优', 'w 要调', '极端拥堵仍可能慢'],
    interview: [
      '一句话：Bounded-suboptimal CBS',
      'focal search：OPEN 按 f，FOCAL 在阈值内按其他启发',
      '和 CBS：w=1 退化为 CBS 思路；w↑ 更快更糙',
    ],
    compare: '仓库 AGV 面试常答「先 ECBS/EECBS，要最优再 CBS」。',
  },
  {
    id: 'lacam',
    name: 'LaCAM*',
    alias: 'Lazy Constraints Addition Search',
    category: '多智能体规划',
    oneLiner: '快速生成可行配置序列，再逐步 refinement 逼近最优。',
    idea: '在联合配置空间搜：用 PIBT 一类规则快速给「下一步谁往哪走」；约束懒惰添加。LaCAM 求可行解极快；LaCAM* 持续改进直至最优（时间允许时）。',
    steps: [
      '维护配置（所有车位置）的搜索树',
      '用快速规则生成后继配置',
      '遇卡死再补约束 / 换顺序',
      'LaCAM*：继续迭代降低代价',
    ],
    strengths: ['大规模实例极快', '完备（可找到解）', 'LaCAM* 可收敛到最优'],
    weaknesses: ['实现与调参门槛高于「讲清 CBS」', '面试需说清和 PIBT 的关系', '文献较新，表述要准确'],
    interview: [
      '定位：anytime / 快速 MAPF，不是经典两层 CBS',
      'LaCAM vs LaCAM*：前者快速可行，后者可持续优化',
      '对比 CBS：CBS 分支冲突；LaCAM 在配置空间用规则推进',
    ],
    compare: '近年竞赛与论文热门；和 CBS 族互补：一个好讲最优，一个好讲规模。',
  },
  {
    id: 'hungarian',
    name: '匈牙利算法',
    alias: 'Hungarian / Kuhn–Munkres',
    category: '任务分配',
    oneLiner: '二分图最小代价完美匹配：车 ↔ 任务一对一最优分配。',
    idea: '代价矩阵 C[i][j]=车 i 去任务 j 的代价。通过画盖、调整顶标，找增广路，得到总和最小的一对一匹配。MAPF 里常作「先分配、再路径」的前半段。',
    steps: [
      '建代价矩阵（常用到目标的距离）',
      '初始化顶标，找相等子图',
      '找增广路扩大匹配',
      '否则调整顶标，重复直到完美匹配',
    ],
    strengths: ['分配最优、确定性', 'O(n³) 可接受的中小规模', '和路径规划解耦清晰'],
    weaknesses: ['只解决分配，不解决行驶冲突', '动态任务要重跑', '大规模有更快近似'],
    interview: [
      '输入输出：n×n 代价矩阵 → 排列',
      '和拍卖：匈牙利集中式最优；拍卖更分布式/在线',
      '流水线：匈牙利分配 → A*/CBS 规划路径',
    ],
    compare: '任务分配标准最优解；路径层仍要 CBS/优先级/LaCAM。',
    complexity: '经典实现 O(n³)',
  },
  {
    id: 'auction',
    name: '拍卖算法',
    alias: 'Auction Algorithm',
    category: '任务分配',
    oneLiner: '车给任务「出价」，价高者得，迭代到近似最优匹配。',
    idea: '每个任务有价格。智能体选「收益−价格」最大的任务出价；价格上升抑制哄抢。可分布式，适合动态、局部通信场景。',
    steps: [
      '初始化任务价格',
      '未分配者对最想要的任务出价',
      '价高者占据，被挤掉的重新拍',
      '价格只增不减，直到都分配完',
    ],
    strengths: ['易并行 / 分布式', '动态任务友好', '实现直觉强'],
    weaknesses: ['一般是近似最优', '步长/ε 影响质量与轮数', '仍不处理路径冲突'],
    interview: [
      '和匈牙利：集中最优 vs 分布式近似',
      'ε-互补松弛：ε↓ 更优更慢',
      '多车系统：拍卖定任务，MAPF 定路径',
    ],
    compare: '在线调度、多机器人任务市场常用；和匈牙利同一问题不同解法。',
  },
  {
    id: 'ga',
    name: '遗传算法',
    alias: 'GA / Genetic Algorithm',
    category: '元启发式',
    oneLiner: '把路径或分配编码成「染色体」，交叉变异，优胜劣汰。',
    idea: '不保证最优。适合目标杂、约束多、经典精确法太慢的场景：顺序优化、任务组合、带复杂代价的调度。MAPF 里多作分配/优先级优化，少作完整时空最优规划。',
    steps: [
      '编码：任务顺序、优先级、路径片段等',
      '初始化种群，算适应度（代价、冲突、超时）',
      '选择 → 交叉 → 变异',
      '迭代直到代数/收敛；输出当前最优个体',
    ],
    strengths: ['黑盒目标也能用', '易加业务约束', '可并行评估'],
    weaknesses: ['无最优保证', '调参敏感', '面试要诚实说清适用边界'],
    interview: [
      '何时用：精确法超时、目标非标准',
      '和 CBS：GA 是启发式搜索；CBS 有最优/次优理论',
      '编码例子：优先级排列 → 再跑优先级规划',
    ],
    compare: '工程里常「GA/拍卖做分配 + CBS/优先级做路径」，而不是单靠 GA 解完整 MAPF。',
  },
]

export const compareRows = [
  {
    scene: '单车静态最短路',
    pick: 'A*（启发好）/ Dijkstra（无启发或教学）',
  },
  {
    scene: '单车 + 已知动态障碍',
    pick: 'SIPP',
  },
  {
    scene: '多车要最优、规模中等',
    pick: 'CBS（可加 ICBS 等）',
  },
  {
    scene: '多车要快、可接受次优',
    pick: 'ECBS / EECBS',
  },
  {
    scene: '多车大规模、先求可行再优化',
    pick: 'LaCAM / LaCAM*',
  },
  {
    scene: '车↔任务一对一最优分配',
    pick: '匈牙利',
  },
  {
    scene: '分布式 / 在线任务分配',
    pick: '拍卖算法',
  },
  {
    scene: '目标复杂、精确法吃力',
    pick: 'GA 等元启发式（常只做分配或优先级）',
  },
]

export const talkTrack = [
  '先分层：任务分配（匈牙利/拍卖/GA）→ 路径规划（A*/SIPP）→ 多车协调（CBS/ECBS/LaCAM*）。',
  '单车：Dijkstra ⊂ A*；有动态障碍上 SIPP。',
  '多车：联合 A* 不可行 → CBS 两层最优；要速度用 ECBS；要规模用 LaCAM*。',
  '冲突两类必答：vertex conflict（同时同格）与 edge conflict（对向互换）。',
  '落地句式：「我们用拍卖/匈牙利派单，ECBS 规划，拥堵热点再局部重规划。」',
]
