/**
 * 多车四页的单步数据：CBS / ECBS / LaCAM / ADG。
 *
 * 这四页共用的图是「同一条瓶颈 M2」，但数据维护的抓手不一样：
 * CBS/ECBS 维护约束树，LaCAM 维护配置链，ADG 维护入度数组。
 */
import { eid } from './map'
import type { Lab, LabCell, LabItem, LabStep } from './labTypes'

const c1Path = ['L2', 'M2', 'R2']
const c2Path = ['R2', 'M2', 'L2']
const c2Lower = ['R2', 'R3', 'M3', 'M2', 'L2']

const pathIds = (p: string[]) => p.slice(0, -1).map((id, k) => eid(id, p[k + 1]))
const cell = (text: string, tone: LabCell['tone'] = 'plain'): LabCell => ({ text, tone })

const chips = (a: string, b: string) => [
  { at: a, text: '车1', tone: 'teal' as const, pos: 'above' as const },
  { at: b, text: '车2', tone: 'coral' as const, pos: 'above' as const },
]

/* ────────────────────────── CBS ────────────────────────── */
function cbs(): LabStep[] {
  const paths = (c2: string, path: string, tone: 'teal' | 'coral'): LabItem[] => [
    { tag: '车1', text: 'L2–M2–R2', right: '5+5 = 10 秒', tone: 'teal' },
    { tag: '车2', text: path, right: c2, tone },
  ]
  return [
    {
      tag: '根节点',
      title: '两车各走最短路，代价 20，但都要在 5~10 用 M2',
      note: '约束树只做一件事：发现冲突 → 拆成两支。根节点自己就带冲突，所以它永远不是答案 —— 这是初学实现最常忘的一步。',
      map: {
        labels: { M2: '冲突 [5,10)' },
        path: c1Path,
        hot: pathIds(c2Path),
        cur: 'M2',
        chips: chips('L2', 'R2'),
      },
      panels: [
        {
          title: 'CT · 优先队列（按 cost）',
          hint: '弹出 cost 最小的节点，先检查它有没有冲突',
          items: [{ tag: '#0', text: '根 · cost 20', sub: '1 处冲突 · 待展开', right: '有冲突', tone: 'coral' }],
        },
        { title: '两条路径', hint: '低层各自算最短路，先不管对方', items: paths('10 秒', 'R2–M2–L2', 'coral') },
      ],
      cols: ['约束', '代价', '状态'],
      rows: [
        { label: '根', cells: [cell('—'), cell('20'), cell('OPEN', 'ok')] },
        { label: 'A', cells: [cell('—', 'dim'), cell('—', 'dim'), cell('未生成', 'dim')] },
        { label: 'B', cells: [cell('—', 'dim'), cell('—', 'dim'), cell('未生成', 'dim')] },
      ],
      moves: ['冲突：M2 @ [5, 10)'],
    },
    {
      tag: '拆两支',
      title: '禁车1 用 M2 / 禁车2 用 M2，低层各自重算最短路',
      note: '任何可行解必然落在这两支之一 —— 这就是 CBS 完备性的全部来源。注意「禁谁」不是二选一，是两支都要生成。',
      map: {
        labels: { M2: '冲突源' },
        path: c1Path,
        hot: pathIds(c2Path),
        cur: 'M2',
        chips: chips('L2', 'R2'),
      },
      panels: [
        {
          title: 'CT · 优先队列',
          hint: '根出队后不再需要，两支按 cost 排',
          items: [
            { tag: '#0', text: 'B · 禁车2 用 M2', right: '27', tone: 'coral', sub: '车1 10 + 车2 绕下边 17' },
            { tag: '#1', text: 'A · 禁车1 用 M2', right: '28', tone: 'teal', sub: '车1 绕上边 18 + 车2 10' },
          ],
        },
        { title: '两条路径', hint: 'A 让车1 上绕、B 让车2 下绕', items: paths('10 秒', 'R2–M2–L2', 'coral') },
      ],
      cols: ['约束', '代价', '状态'],
      rows: [
        { label: '根', cells: [cell('—', 'dim'), cell('20', 'dim'), cell('已展开', 'dim')] },
        { label: 'A', cells: [cell('车1 ✕ M2'), cell('28'), cell('OPEN', 'ok')] },
        { label: 'B', cells: [cell('车2 ✕ M2'), cell('27', 'hot'), cell('OPEN', 'ok')] },
      ],
      moves: ['root → A(28)', 'root → B(27)'],
    },
    {
      tag: '弹出 27',
      title: 'B 先出：车2 改走 R2–R3–M3–M2–L2，17 秒',
      note: '低层只被加了一条约束，最短路由 10 变 17 —— 抬价 7 秒换掉一个冲突。注意这里只改了车2 的路径，车1 仍是 10 秒，因为另一支的约束与它无关。',
      map: {
        labels: { M2: '只剩车1' },
        path: c1Path,
        hot: pathIds(c2Lower),
        chips: chips('L2', 'R3'),
      },
      panels: [
        {
          title: 'CT · 优先队列',
          hint: '弹出 cost 27，检查冲突',
          items: [
            { tag: '✓', text: 'B · cost 27', right: '无冲突', tone: 'teal', sub: '车1 L2–M2–R2 10 秒 / 车2 下绕 17 秒' },
            { tag: '#0', text: 'A · cost 28', right: 'OPEN', tone: 'ink', sub: '车1 上绕 18 + 车2 10' },
          ],
        },
        { title: '两条路径', hint: 'B 的约束只作用在车2 身上', items: paths('17 秒', 'R2–R3–M3–M2–L2', 'coral') },
        {
          title: '数据结构 · CT 节点存什么',
          hint: '整个搜索只有一棵树，没有 dist/prev 表',
          items: [
            { tag: '节点', text: '{ constraints, cost, paths }', sub: '约束 = 父节点的约束 + 本条「某车某时不在某格」', tone: 'ink' },
            { tag: 'OPEN', text: '优先队列，按 cost（下界）排', sub: '弹出最小值；0 冲突的最小 cost 就是最优', tone: 'teal' },
            { tag: '路径', text: '每个车一条，存在节点里', sub: '回溯沿 parent 拼约束，不必重跑底层搜索', tone: 'muted' },
          ],
        },
      ],
      cols: ['约束', '代价', '状态'],
      rows: [
        { label: '根', cells: [cell('—', 'dim'), cell('20', 'dim'), cell('已展开', 'dim')] },
        { label: 'A', cells: [cell('车1 ✕ M2'), cell('28'), cell('OPEN', 'ok')] },
        { label: 'B', cells: [cell('车2 ✕ M2'), cell('27', 'ok'), cell('已弹出', 'ok')] },
      ],
      moves: ['车2：10 → 17 秒'],
      result: { label: '返回', text: '27 · 车1 10 秒 + 车2 17 秒', right: 'CT 只拆 2 支' },
    },
    {
      tag: '收尾',
      title: '27 是当前下界，A 的 28 已经不可能更好',
      note: 'OPEN 里最小的是 28，比已找到的 27 还大 —— 这时候才可以停。如果 A 是 26，就必须继续展开它，哪怕它冲突更多。',
      map: {
        labels: { M2: '车1 独用' },
        path: c1Path,
        hot: pathIds(c2Lower),
        closed: ['M2'],
        chips: chips('R2', 'L2'),
      },
      panels: [
        {
          title: 'CT · 收尾',
          hint: 'OPEN 里最小的 28 > 27，搜索可以停',
          items: [
            { tag: '✓', text: 'B · 27', right: '答案', tone: 'teal' },
            { tag: '#0', text: 'A · 28', right: '剪掉', tone: 'muted', strike: true, sub: '下界都比答案大，展开也没用' },
          ],
        },
      ],
      cols: ['约束', '代价', '状态'],
      rows: [
        { label: '根', cells: [cell('—', 'dim'), cell('20', 'dim'), cell('已展开', 'dim')] },
        { label: 'A', cells: [cell('车1 ✕ M2', 'dim'), cell('28', 'dim'), cell('剪掉', 'dim')] },
        { label: 'B', cells: [cell('车2 ✕ M2'), cell('27', 'ok'), cell('答案', 'ok')] },
      ],
      moves: [],
      result: { label: '结果', text: '车1 L2–M2–R2 · 车2 R2–R3–M3–M2–L2', right: '20 → 27' },
    },
  ]
}

/* ────────────────────────── ECBS ────────────────────────── */
function ecbs(): LabStep[] {
  return [
    {
      tag: '根入队',
      title: '根 20 进 OPEN；子节点 28 与 30 都 ≤ 30，全部进 FOCAL',
      note: '阈值 = w × 最优下界 = 1.5 × 20 = 30。OPEN 只保证「不比最优差 w 倍」，FOCAL 在里面挑最可能一次解掉的。',
      map: {
        labels: { M2: '冲突' },
        path: c1Path,
        hot: pathIds(c2Path),
        cur: 'M2',
        chips: chips('L2', 'R2'),
      },
      panels: [
        {
          title: 'OPEN · 按下界 cost 排',
          hint: '它只负责「不许超出 w 倍」',
          items: [{ tag: '#0', text: '根 · cost 20', sub: '2 处冲突 · 下界', right: 'OPEN', tone: 'teal' }],
        },
        {
          title: 'FOCAL · 按冲突数排',
          hint: '阈值 30 以内的节点才有资格进来',
          items: [
            { tag: '#0', text: 'B · 车1 等一步', sub: 'cost 30 · 1 处冲突', right: '30', tone: 'coral' },
            { tag: '#1', text: 'A · 禁车1 用 M2', sub: 'cost 28 · 5 处冲突', right: '28', tone: 'ink' },
          ],
        },
      ],
      cols: ['代价', '冲突', 'FOCAL'],
      rows: [
        { label: '根', cells: [cell('20'), cell('2', 'hot'), cell('✓ 30 以内', 'ok')] },
        { label: 'A', cells: [cell('28'), cell('5'), cell('✓ 30 以内', 'ok')] },
        { label: 'B', cells: [cell('30'), cell('1', 'ok'), cell('✓ 30 以内', 'ok')] },
      ],
      moves: ['阈值 = 1.5 × 20 = 30'],
    },
    {
      tag: '弹出 30',
      title: 'FOCAL 先弹 30：贵 2 秒，但只剩 1 处冲突',
      note: '纯 CBS 会先弹 28，而它有 5 处冲突，要再拆两三层才收敛。ECBS 快的钱就花在这里：用 2 秒换掉 4 处冲突。',
      map: {
        labels: { M2: '冲突 1 处' },
        path: c1Path,
        hot: pathIds(c2Path),
        chips: chips('L2', 'R2'),
      },
      panels: [
        {
          title: 'OPEN · 按下界',
          hint: '弹的不是它，是 FOCAL 里的',
          items: [{ tag: '#0', text: '根 · 20', right: '已展开', tone: 'muted', strike: true }],
        },
        {
          title: 'FOCAL · 按冲突数',
          hint: '冲突最少的先出，代价够低就行',
          items: [
            { tag: '#0', text: 'B · cost 30', right: '1 处 ← 弹它', tone: 'teal', sub: '车1 在 M2 等一步' },
            { tag: '#1', text: 'A · cost 28', right: '5 处', tone: 'ink' },
          ],
        },
      ],
      cols: ['代价', '冲突', 'FOCAL'],
      rows: [
        { label: '根', cells: [cell('20', 'dim'), cell('2', 'dim'), cell('已展开', 'dim')] },
        { label: 'A', cells: [cell('28'), cell('5'), cell('✓ 30 以内', 'ok')] },
        { label: 'B', cells: [cell('30', 'hot'), cell('1', 'hot'), cell('✓ 30 以内', 'ok')] },
      ],
      moves: ['FOCAL 选出 B（1 处冲突）'],
    },
    {
      tag: '一次展开',
      title: '展开 30 这条：车1 在 M2 等一步，冲突全消失',
      note: '没有拆第二层约束 —— 一次展平就拿到可行解。这就是 FOCAL 想要的效果：不追最优代价，追「少走几步就收」。',
      map: {
        labels: { M2: '车1 等着过' },
        closed: ['M2'],
        path: c1Path,
        hot: pathIds(c2Path),
        chips: chips('M2', 'L2'),
      },
      panels: [
        {
          title: 'OPEN · 按下界',
          hint: '根的 20 已经弹过',
          items: [{ tag: '#0', text: '根 · 20', right: '已展开', tone: 'muted', strike: true }],
        },
        {
          title: 'FOCAL · 按冲突数',
          hint: '0 冲突 = 可以交了',
          items: [
            { tag: '✓', text: 'B · cost 30', right: '0 处', tone: 'teal', sub: '车1 晚 5 秒出发，M2 不再重叠' },
            { tag: '#0', text: 'A · cost 28', right: '5 处', tone: 'muted', strike: true },
          ],
        },
      ],
      cols: ['代价', '冲突', 'FOCAL'],
      rows: [
        { label: '根', cells: [cell('20', 'dim'), cell('2', 'dim'), cell('已展开', 'dim')] },
        { label: 'A', cells: [cell('28', 'dim'), cell('5', 'dim'), cell('还在 FOCAL', 'dim')] },
        { label: 'B', cells: [cell('30', 'ok'), cell('0', 'ok'), cell('可交付', 'ok')] },
      ],
      moves: ['冲突 1 → 0'],
    },
    {
      tag: '返回',
      title: '返回 30；1.5 × 20 = 30，界刚好用满',
      note: 'w 是相对「最优解 OPT」的倍数，不是「比初始解好 w 倍」—— 这句答错，整段理解就错了。要更优就把 w 调回 1，退化回 CBS。',
      map: {
        labels: { M2: '车1 晚 5 秒' },
        closed: ['M2'],
        path: c1Path,
        hot: pathIds(c2Path),
        chips: chips('M2', 'L2'),
      },
      panels: [
        {
          title: '结果',
          hint: '代价与界的对比',
          items: [
            { tag: '解', text: 'cost 30', right: '0 冲突', tone: 'teal' },
            { tag: '界', text: 'w × OPT = 1.5 × 20', right: '30', tone: 'teal' },
            { tag: 'A', text: 'cost 28', right: '差 2 秒但有 5 处冲突', tone: 'muted' },
          ],
        },
        {
          title: '数据结构 · 两个队列',
          hint: '同一批 CT 节点，同时挂在两个容器里',
          items: [
            { tag: 'OPEN', text: '按 cost 下界的优先队列', sub: '下界最小的先弹，保证不漏最优', tone: 'teal' },
            { tag: 'FOCAL', text: 'OPEN 中 cost ≤ w × 下界的子集', sub: '再按冲突数排 —— 贵一点但更快能交', tone: 'coral' },
            { tag: '节点', text: '{ constraints, cost, 冲突数 }', sub: '两个队列只是两份索引，节点本体只有一份', tone: 'ink' },
          ],
        },
      ],
      cols: ['代价', '冲突', 'FOCAL'],
      rows: [
        { label: '根', cells: [cell('20', 'dim'), cell('2', 'dim'), cell('已展开', 'dim')] },
        { label: 'A', cells: [cell('28', 'dim'), cell('5', 'dim'), cell('放弃', 'dim')] },
        { label: 'B', cells: [cell('30', 'ok'), cell('0', 'ok'), cell('答案', 'ok')] },
      ],
      result: { label: '返回', text: 'cost 30 ≤ 1.5 × 20', right: '比 CBS 少拆 2 层' },
    },
  ]
}

/* ────────────────────────── LaCAM ────────────────────────── */
function lacam(): LabStep[] {
  const cfg = (name: string, text: string, tone: LabItem['tone'], right?: string): LabItem => ({
    tag: name,
    text,
    right,
    tone,
  })

  return [
    {
      tag: 'C0',
      title: 'C0 = [车1:L2, 车2:M2]，两车都想进对方所在的位置',
      note: '配置 = 所有车位置的一张快照。一步推进 = 给每台车各派一个动作；单步互换不合法（顶点冲突），所以不能直接交换。',
      map: {
        closed: ['L2', 'M2'],
        chips: [
          { at: 'L2', text: '车1 →', tone: 'teal', pos: 'above' },
          { at: 'M2', text: '→ 车2', tone: 'coral', pos: 'above' },
        ],
      },
      panels: [
        {
          title: '配置链 · 只有一个节点',
          hint: '每个配置 = 全车队的一张快照',
          items: [cfg('C0', '车1 L2 · 车2 M2', 'coral', '初始')],
        },
      ],
      cols: ['C0', 'C1', 'C2'],
      rows: [
        { label: '车1', cells: [cell('L2', 'ok'), cell('—', 'dim'), cell('—', 'dim')] },
        { label: '车2', cells: [cell('M2', 'hot'), cell('—', 'dim'), cell('—', 'dim')] },
      ],
      moves: ['C0'],
    },
    {
      tag: 'PIBT',
      title: '一步推进：车1 退到 L1，车2 进 L2 ⇒ C1',
      note: '不是分叉搜索，是「规则 + 优先级」直接算出一个后继，每步 O(n)。优先级高的先挑；被占了就让位给更急的那台。',
      map: {
        closed: ['L1', 'L2'],
        chips: [
          { at: 'L1', text: '车1', tone: 'teal', pos: 'above' },
          { at: 'L2', text: '车2', tone: 'coral', pos: 'above' },
        ],
        path: ['L1', 'L2'],
      },
      panels: [
        {
          title: '配置链',
          hint: '一条链，没有树',
          items: [cfg('C0', '车1 L2 · 车2 M2', 'muted', '已过'), cfg('C1', '车1 L1 · 车2 L2', 'teal', '当前')],
        },
      ],
      cols: ['C0', 'C1', 'C2'],
      rows: [
        { label: '车1', cells: [cell('L2', 'dim'), cell('L1', 'ok'), cell('—', 'dim')] },
        { label: '车2', cells: [cell('M2', 'dim'), cell('L2', 'ok'), cell('—', 'dim')] },
      ],
      moves: ['车1 L2 → L1', '车2 M2 → L2'],
    },
    {
      tag: 'C2',
      title: '再推一步：车1 回 L2，车2 进 L3 ⇒ 交叉完成',
      note: '两车交叉完成，没有一次冲突。真正的「卡住」是双方都想进对方格、且都没有退路 —— 那时才补约束、换顺序重试。',
      map: {
        closed: ['L2', 'L3'],
        chips: [
          { at: 'L2', text: '车1', tone: 'teal', pos: 'above' },
          { at: 'L3', text: '车2', tone: 'coral', pos: 'above' },
        ],
      },
      panels: [
        {
          title: '配置链',
          hint: '链上每一步都是一整队车的状态',
          items: [
            cfg('C0', '车1 L2 · 车2 M2', 'muted'),
            cfg('C1', '车1 L1 · 车2 L2', 'muted'),
            cfg('C2', '车1 L2 · 车2 L3', 'teal', '当前'),
          ],
        },
      ],
      cols: ['C0', 'C1', 'C2'],
      rows: [
        { label: '车1', cells: [cell('L2', 'dim'), cell('L1', 'dim'), cell('L2', 'ok')] },
        { label: '车2', cells: [cell('M2', 'dim'), cell('L2', 'dim'), cell('L3', 'ok')] },
      ],
      moves: ['车1 L1 → L2', '车2 L2 → L3'],
    },
    {
      tag: '去重',
      title: '配置哈希去重，否则同一张快照会被反复展开',
      note: 'LaCAM 只保证「有解就能找到」；保证「越跑越好、极限最优」的是 LaCAM*。这两个混着讲，是这类题最容易被追问穿的地方。',
      map: {
        closed: ['L2', 'L3'],
        dim: ['L1', 'M2'],
        chips: [
          { at: 'L2', text: '车1', tone: 'teal', pos: 'above' },
          { at: 'L3', text: '车2', tone: 'coral', pos: 'above' },
        ],
      },
      panels: [
        {
          title: '已访问配置集',
          hint: '哈希表登记每个配置的指纹',
          items: [
            cfg('C0', '车1 L2 · 车2 M2', 'muted', '已访问'),
            cfg('C1', '车1 L1 · 车2 L2', 'muted', '已访问'),
            cfg('C2', '车1 L2 · 车2 L3', 'teal', '当前'),
            { tag: 'C3', text: '车1 L1 · 车2 L2', right: '= C1', tone: 'coral', strike: true, sub: '重复配置，直接丢掉' },
          ],
        },
        {
          title: '数据结构 · 配置链',
          hint: 'LaCAM 的「路径」不是 prev 指针，是一条快照链',
          items: [
            { tag: '配置', text: '{ 车1: L2, 车2: M2 }', sub: '整队车同一秒的位置快照，一个配置 = 一个状态', tone: 'ink' },
            { tag: '链', text: 'C0 → C1 → C2 …', sub: '每个配置记住父配置；回溯就是倒着读这条链', tone: 'teal' },
            { tag: '哈希集', text: 'Set<配置指纹>', sub: '只用来判重，不参与回溯', tone: 'muted' },
          ],
        },
      ],
      cols: ['C0', 'C1', 'C2', 'C3'],
      rows: [
        { label: '车1', cells: [cell('L2', 'dim'), cell('L1', 'dim'), cell('L2', 'ok'), cell('L1', 'dim')] },
        { label: '车2', cells: [cell('M2', 'dim'), cell('L2', 'dim'), cell('L3', 'ok'), cell('L2', 'dim')] },
        { label: '去重', cells: [cell('新', 'ok'), cell('新', 'ok'), cell('新', 'ok'), cell('重复', 'hot')] },
      ],
      moves: ['C3 命中 C1，剪掉'],
    },
  ]
}

/* ────────────────────────── ADG ────────────────────────── */
function adg(): LabStep[] {
  const act = (id: string, indeg: number, tone: LabItem['tone'], note?: string): LabItem => ({
    tag: id,
    text: `in = ${indeg}`,
    tone,
    sub: note,
  })

  return [
    {
      tag: '拆动作',
      title: '两条路径拆成「一步一动作」：四个动作，入度都是 0',
      note: '动作是图上的点，「谁必须等谁」才是图上的边。入度 0 = 现在就能发；这就是「边」的语义。',
      map: null,
      panels: [
        {
          title: 'ADG · 动作与入度',
          hint: '入度 0 = 现在就能发',
          items: [act('1a', 0, 'teal', '车1 第一步'), act('1b', 0, 'ink', '车1 第二步'), act('2a', 0, 'ink', '车2 第一步'), act('2b', 0, 'ink', '车2 第二步')],
        },
        {
          title: 'Kahn 队列',
          hint: '先全部倒进去',
          items: [{ text: '1a 1b 2a 2b', right: '4 个', tone: 'teal' }],
        },
      ],
      cols: ['1a', '1b', '2a', '2b'],
      rows: [{ label: '入度', cells: [cell('0', 'ok'), cell('0', 'ok'), cell('0', 'ok'), cell('0', 'ok')] }],
      moves: ['4 个动作 · 0 条边'],
    },
    {
      tag: '同车链',
      title: '同一台车的动作必须按序：1a→1b、2a→2b',
      note: '入度 +1 就是「这个动作多了一个前置条件」。同车链不会成环，因为它天然是时间顺序。',
      map: null,
      panels: [
        {
          title: 'ADG · 加两条同车边',
          hint: '1b 与 2b 的入度各 +1',
          items: [act('1a', 0, 'teal'), act('1b', 1, 'teal', '等 1a'), act('2a', 0, 'ink'), act('2b', 1, 'ink', '等 2a')],
        },
        {
          title: 'Kahn 队列',
          hint: '入度 0 的只剩两个',
          items: [{ text: '1a 2a', right: '2 个', tone: 'teal' }],
        },
      ],
      cols: ['1a', '1b', '2a', '2b'],
      rows: [{ label: '入度', cells: [cell('0', 'ok'), cell('1', 'hot'), cell('0', 'ok'), cell('1', 'hot')] }],
      moves: ['1b 0 → 1', '2b 0 → 1'],
    },
    {
      tag: '争用边',
      title: '车2 进 M2 前车1 必须离开，反过来还要 2a→1a',
      note: '这两条边不是「执行顺序偏好」，是物理互斥：M2 只能待一台车。加边的同时，四个动作的入度全变成 1。',
      map: null,
      panels: [
        {
          title: 'ADG · 加两条争用边',
          hint: '四个动作全部 locked',
          items: [act('1a', 1, 'coral', '等 2a'), act('1b', 1, 'coral', '等 1a'), act('2a', 1, 'coral', '等 1b'), act('2b', 1, 'coral', '等 2a')],
        },
        {
          title: 'Kahn 队列',
          hint: '空 —— 一个都发不出去',
          items: [{ text: '空', right: '0 个', tone: 'coral' }],
        },
      ],
      cols: ['1a', '1b', '2a', '2b'],
      rows: [{ label: '入度', cells: [cell('1', 'hot'), cell('1', 'hot'), cell('1', 'hot'), cell('1', 'hot')] }],
      moves: ['1a 0 → 1', '2a 0 → 1'],
    },
    {
      tag: '环 = 死锁',
      title: '跑拓扑排序：一个入度 0 的都没有，队列一进去就是空的',
      note: '这不是「顺序没排好」，是这两条路径本身矛盾：1a→1b→2a→1a 成环，必须改计划。ADG 的价值是把死锁在建图时就查出来，而不是发下去撞了再回滚。',
      map: null,
      panels: [
        {
          title: '环',
          hint: '拓扑排序剩下的就是这个环',
          items: [{ text: '1a → 1b → 2a → 1a', right: '成环', tone: 'coral', dash: true }],
        },
        {
          title: '处置',
          hint: '环出现时只有两条路',
          items: [
            { text: '改路径：让一台车绕行', tone: 'teal' },
            { text: '改时间：加等待边，拆环', tone: 'ink' },
            { text: '什么都不做 → 发下去就是死锁', tone: 'coral' },
          ],
        },
        {
          title: '数据结构 · 图 + 入度',
          hint: 'ADG 没有 OPEN/CLOSED，只有两张表',
          items: [
            { tag: '图', text: '邻接表 Map<动作, 后继[]>', sub: '节点 = 一步动作，边 = 先后约束', tone: 'ink' },
            { tag: '入度', text: '入度[] × 动作数', sub: '每加一条边，后继的入度 +1', tone: 'teal' },
            { tag: '队列', text: 'FIFO（Kahn）', sub: '入度归 0 就进队；队空而还有剩余 = 有环', tone: 'coral' },
          ],
        },
      ],
      cols: ['1a', '1b', '2a', '2b'],
      rows: [{ label: '入度', cells: [cell('1', 'hot'), cell('1', 'hot'), cell('1', 'hot'), cell('1', 'hot')] }],
      result: { label: '结论', text: '环 = 死锁，建图时就能查出来', right: '拒发' },
    },
  ]
}

export const cbsLab: Lab = {
  id: 'cbs',
  label: '约束树 · 单步数据',
  intro: '看 CT 里每一行长什么样、什么时候能剪：代价与冲突数各记一列，弹出顺序一目了然。',
  steps: cbs().map((st) => ({ ...st, legend: [] })),
}

export const ecbsLab: Lab = {
  id: 'ecbs',
  label: 'OPEN 与 FOCAL · 单步数据',
  intro: '两个队列分开看：OPEN 守下界，FOCAL 按冲突数挑人，阈值 30 是算出来的。',
  steps: ecbs().map((st) => ({ ...st, legend: [] })),
}

export const lacamLab: Lab = {
  id: 'lacam',
  label: '配置链 · 单步数据',
  intro: '每一步都是一整队车的位置快照：看配置怎么推进、重复配置怎么被哈希表挡掉。',
  steps: lacam().map((st) => ({ ...st, legend: [] })),
}

export const adgLab: Lab = {
  id: 'adg',
  label: '入度数组 · 单步数据',
  intro: '动作图没有地图可画，看的是入度：每加一条边，谁的前置条件多了一个。',
  steps: adg(),
}
