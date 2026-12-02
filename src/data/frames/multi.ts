import { panel, tok, type Edge, type Reel, type Tok } from './kit'
import { allNodes, chip, eid, mapEdges, mapHead, node, pathEdges } from './map'

const P = { x: 500, y: 14, w: 388, h: 348 }
const H = 376

const c1Path = ['L2', 'M2', 'R2']
const c2Path = ['R2', 'M2', 'L2']
const c2Lower = ['R2', 'R3', 'M3', 'M2', 'L2']

const p1 = () => pathEdges(c1Path).map((id) => ({ id, tone: 'teal' as const }))
const p2 = () => pathEdges(c2Path).map((id) => ({ id, tone: 'coral' as const, dashed: true }))

/* ────────────────────────── CBS ────────────────────────── */
function cbsReel(): Reel {
  const ct = (
    id: string,
    x: number,
    y: number,
    w: number,
    text: string,
    sub: string,
    tone: 'white' | 'teal' | 'coral' | 'muted',
  ): Tok => tok({ id, x, y, w, h: 46, text, sub, tone, align: 'left', fs: 11.2, subFs: 9.4 })

  const base = [
    ...mapHead('两车在这张图上只有 M2 一个交点'),
    ...allNodes(),
    ...panel(P.x, P.y, P.w, P.h, '约束树 · CT', '一个冲突拆两支，禁谁用哪个资源'),
  ]

  return {
    h: H,
    base,
    edges: mapEdges(),
    frames: [
      {
        cap: '根节点：两车各走最短路，代价 10 + 10 = 20，但都要在 t=5~10 用 M2。',
        sub: '冲突检出：顶点冲突 M2，时间重了 [5,10)',
        tr: 1,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'M2' ? 'coral' : 'white', sub: id === 'M2' ? '冲突' : undefined })),
          chip('c1', node('L2'), '车1', 'teal', { dx: -14 }),
          chip('c2', node('R2'), '车2', 'coral', { dx: 14 }),
          ct('ct-root', 556, 46, 280, '根 · cost 20', '冲突 M2 @ [5,10)', 'coral'),
          tok({ id: 'openLb', x: P.x + 16, y: 300, w: 200, h: 14, kind: 'text', text: 'OPEN：根 20', tone: 'muted', fs: 9, align: 'left' }),
        ],
        edges: [...p1(), ...p2()],
      },
      {
        cap: '拆两支：禁车1 用 M2、禁车2 用 M2，低层各自重算最短路。',
        sub: '任何可行解必然落在这两支之一 —— 这就是完备性的来源',
        tr: 2,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'M2' ? 'coral' : 'white' })),
          chip('c1', node('L2'), '车1', 'teal', { dx: -14 }),
          chip('c2', node('R2'), '车2', 'coral', { dx: 14 }),
          ct('ct-root', 556, 40, 280, '根 · cost 20', '冲突 M2 @ [5,10)', 'muted'),
          ct('ct-a', 512, 118, 176, '禁车1 用 M2', '车1 绕上边 → 28', 'teal'),
          ct('ct-b', 700, 118, 176, '禁车2 用 M2', '车2 绕下边 → 27', 'coral'),
          tok({ id: 'openLb', x: P.x + 16, y: 300, w: 300, h: 14, kind: 'text', text: 'OPEN：28(A) · 27(B)', tone: 'muted', fs: 9, align: 'left' }),
        ],
        edges: [...p1(), ...p2()],
      },
      {
        cap: '弹出 27(B)：车2 改走 R2–R3–M3–M2–L2，17 秒；车1 仍 10 秒。',
        sub: '低层只被加了一条约束，最短路由 10 变成 17 —— 抬价 7 秒，换掉一个冲突',
        tr: 3,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'M2' ? 'dark' : 'white' })),
          chip('c1', node('L2'), '车1', 'teal', { dx: -14 }),
          chip('c2', node('R3'), '车2', 'coral', { dx: 14 }),
          ct('ct-root', 556, 40, 280, '根 · cost 20', '冲突 M2 @ [5,10)', 'muted'),
          ct('ct-a', 512, 118, 176, '禁车1 用 M2', 'cost 28 · 还在 OPEN', 'white'),
          ct('ct-b', 700, 118, 176, '禁车2 用 M2', 'cost 27 · 已弹出', 'teal'),
          tok({ id: 'openLb', x: P.x + 16, y: 300, w: 300, h: 14, kind: 'text', text: 'OPEN：28(A)', tone: 'muted', fs: 9, align: 'left' }),
        ],
        edges: [
          ...pathEdges(c2Lower).map((id) => ({ id, tone: 'coral' as const })),
          ...p1().map((e) => ({ ...e, dim: true })),
        ],
      },
      {
        cap: '冲突检测通过（M2 只剩车1 用 5~10），返回 cost 27。',
        sub: '注意：弹出 20 的那个节点是没意义的，它自己就带冲突 —— 初学实现最常忘的一步',
        tr: 4,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'M2' ? 'dark' : 'white' })),
          chip('c1', node('R2'), '车1', 'teal', { dx: 14 }),
          chip('c2', node('L2'), '车2', 'coral', { dx: -14 }),
          ct('ct-root', 556, 40, 280, '根 · cost 20', '冲突 M2 @ [5,10)', 'muted'),
          ct('ct-a', 512, 118, 176, '禁车1 用 M2', 'cost 28', 'white'),
          ct('ct-b', 700, 118, 176, '禁车2 用 M2', 'cost 27 ✓ 无冲突', 'teal'),
          tok({ id: 'done', x: 512, y: 182, w: 364, h: 32, text: '返回 27 · 车1 10 秒 + 车2 17 秒', tone: 'teal', solid: true, align: 'left', fs: 10 }),
          tok({ id: 'bd1', x: 512, y: 230, w: 364, h: 16, kind: 'text', text: '车1  L2–M2–R2  ·  5+5 = 10 秒', tone: 'muted', fs: 9.6, align: 'left' }),
          tok({ id: 'bd2', x: 512, y: 252, w: 364, h: 16, kind: 'text', text: '车2  R2–R3–M3–M2–L2  ·  3+6+3+5 = 17 秒', tone: 'muted', fs: 9.6, align: 'left' }),
          tok({ id: 'bd3', x: 512, y: 282, w: 364, h: 16, kind: 'text', text: 'CT 只拆出 2 支，低层各重算 1 次', tone: 'muted', fs: 9.6, align: 'left' }),
        ],
        edges: [...p1(), ...pathEdges(c2Lower).map((id) => ({ id, tone: 'coral' as const }))],
      },
    ],
  }
}

/* ────────────────────────── ECBS ────────────────────────── */
function ecbsReel(): Reel {
  const row = (
    id: string,
    y: number,
    text: string,
    conflict: number,
    tone: 'white' | 'teal' | 'coral' | 'muted',
  ): Tok =>
    tok({
      id,
      x: P.x + 16,
      y,
      w: 356,
      h: 46,
      text,
      sub: `${conflict} 处冲突`,
      tone,
      align: 'left',
      fs: 11,
      subFs: 9.4,
    })

  const base = [
    ...mapHead('同一棵树，只是出队顺序换成「代价够低 + 冲突少」'),
    ...allNodes(),
    ...panel(P.x, P.y, P.w, P.h, 'OPEN 守下界 · FOCAL 守速度', 'w = 1.5，阈值 = 1.5 × 20 = 30'),
  ]

  return {
    h: H,
    base,
    edges: mapEdges(),
    frames: [
      {
        cap: '根 20 进 OPEN；子节点 28 与 30 都 ≤ 30，全部进 FOCAL。',
        sub: 'OPEN 只保证「不超过 w 倍最优」，FOCAL 在里面挑最可能一次解掉的',
        tr: 1,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'M2' ? 'coral' : 'white', sub: id === 'M2' ? '冲突' : undefined })),
          chip('c1', node('L2'), '车1', 'teal', { dx: -14 }),
          chip('c2', node('R2'), '车2', 'coral', { dx: 14 }),
          tok({ id: 'openH', x: P.x + 16, y: 46, w: 356, h: 14, kind: 'text', text: 'OPEN · 按代价排', tone: 'muted', fs: 10, align: 'left' }),
          row('o20', 64, '根 · cost 20', 2, 'teal'),
          tok({ id: 'focalH', x: P.x + 16, y: 128, w: 356, h: 14, kind: 'text', text: 'FOCAL · 阈值 30 以内，按冲突数', tone: 'coral', fs: 10, align: 'left' }),
          row('f28', 150, '禁车1 · cost 28', 5, 'white'),
          row('f30', 202, '车1 等一步 · cost 30', 1, 'coral'),
        ],
        edges: [...p1(), ...p2()],
      },
      {
        cap: 'FOCAL 先弹 30 那条：它贵 2 秒，但只剩 1 处冲突。',
        sub: '纯 CBS 会先弹 28（5 处冲突），再拆两三层才收敛 —— 快的钱就花在这',
        tr: 2,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'M2' ? 'coral' : 'white' })),
          chip('c1', node('L2'), '车1', 'teal', { dx: -14 }),
          chip('c2', node('R2'), '车2', 'coral', { dx: 14 }),
          tok({ id: 'openH', x: P.x + 16, y: 46, w: 356, h: 14, kind: 'text', text: 'OPEN · 按代价排', tone: 'muted', fs: 10, align: 'left' }),
          row('o20', 64, '根 · cost 20', 2, 'muted'),
          tok({ id: 'focalH', x: P.x + 16, y: 128, w: 356, h: 14, kind: 'text', text: 'FOCAL · 按冲突数', tone: 'coral', fs: 10, align: 'left' }),
          row('f28', 150, '禁车1 · cost 28', 5, 'white'),
          row('f30', 202, '车1 等一步 · cost 30 ← 弹它', 1, 'teal'),
        ],
        edges: [...p1(), ...p2()],
      },
      {
        cap: '展开 30 这条：车1 在 M2 等到空闲再走，冲突全部消失。',
        sub: '没有拆第二层约束 —— 一次展开就拿到可行解，这正是 FOCAL 想要的效果',
        tr: 3,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'M2' ? 'dark' : 'white' })),
          chip('c1', node('M2'), '车1', 'teal', { dx: -14 }),
          chip('c2', node('L2'), '车2', 'coral', { dx: 14 }),
          tok({ id: 'openH', x: P.x + 16, y: 46, w: 356, h: 14, kind: 'text', text: 'OPEN · 按代价排', tone: 'muted', fs: 10, align: 'left' }),
          row('o20', 64, '根 · cost 20', 2, 'muted'),
          tok({ id: 'focalH', x: P.x + 16, y: 128, w: 356, h: 14, kind: 'text', text: 'FOCAL · 按冲突数', tone: 'coral', fs: 10, align: 'left' }),
          row('f28', 150, '禁车1 · cost 28', 5, 'muted'),
          row('f30', 202, '车1 等一步 · cost 30 ✓', 0, 'teal'),
        ],
        edges: [...p1(), ...p2()],
      },
      {
        cap: '返回 30；而 w×OPT = 1.5×20 = 30，界刚好用满。',
        sub: 'w 是相对「最优解 OPT」的，不是「比初始解好 w 倍」—— 这句答错，整段理解就错了',
        tr: 4,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'M2' ? 'dark' : 'white' })),
          chip('c1', node('M2'), '车1', 'teal', { dx: -14 }),
          chip('c2', node('L2'), '车2', 'coral', { dx: 14 }),
          tok({ id: 'openH', x: P.x + 16, y: 46, w: 356, h: 14, kind: 'text', text: 'OPEN · 按代价排', tone: 'muted', fs: 10, align: 'left' }),
          row('o20', 64, '根 · cost 20', 2, 'muted'),
          tok({ id: 'focalH', x: P.x + 16, y: 128, w: 356, h: 14, kind: 'text', text: 'FOCAL · 按冲突数', tone: 'coral', fs: 10, align: 'left' }),
          row('f28', 150, '禁车1 · cost 28', 5, 'muted'),
          row('f30', 202, '车1 等一步 · cost 30 ✓', 0, 'teal'),
          tok({ id: 'done', x: P.x + 16, y: 268, w: 356, h: 32, text: '返回 30 ≤ 1.5 × 20', tone: 'teal', solid: true, align: 'left', fs: 10.5 }),
        ],
        edges: [...p1(), ...p2()],
      },
    ],
  }
}

/* ────────────────────────── LaCAM ────────────────────────── */
function lacamReel(): Reel {
  const cfg = (
    id: string,
    y: number,
    text: string,
    sub: string,
    tone: 'white' | 'teal' | 'coral' | 'muted',
  ): Tok => tok({ id, x: P.x + 16, y, w: 356, h: 48, text, sub, tone, align: 'left', fs: 11.2, subFs: 9.4 })

  const base = [
    ...mapHead('配置 = 所有车位置的一张快照；一步推进 = 给每台车各派一个动作'),
    ...allNodes(),
    ...panel(P.x, P.y, P.w, P.h, '搜索的是「配置链」，不是「冲突树」', '每个配置 = 全车队的一张快照'),
  ]

  return {
    h: H,
    base,
    edges: mapEdges(),
    frames: [
      {
        cap: 'C0 = [车1:L2, 车2:M2]，两车都想进对方所在的位置。',
        sub: '单步互换不合法（顶点冲突），所以不能直接交换',
        tr: 1,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'L2' || id === 'M2' ? 'teal' : 'white' })),
          chip('c1', node('L2'), '车1 →', 'teal', { dx: -16 }),
          chip('c2', node('M2'), '→ 车2', 'coral', { dx: 16 }),
          cfg('c-0', 48, 'C0', '车1 L2 · 车2 M2', 'coral'),
          tok({ id: 'note', x: P.x + 16, y: 214, w: 356, h: 14, kind: 'text', text: '推进规则：按优先级，每车挑一个邻格', tone: 'muted', fs: 10, align: 'left' }),
        ],
      },
      {
        cap: 'PIBT 一步：车1 让位退到 L1，车2 进 L2 ⇒ C1 = [L1, L2]。',
        sub: '不是分叉搜索，是「规则 + 优先级」直接算出一个后继 —— 每步 O(n)',
        tr: 2,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'L1' || id === 'L2' ? 'teal' : 'white' })),
          chip('c1', node('L1'), '车1', 'teal', { dx: -16 }),
          chip('c2', node('L2'), '车2', 'coral', { dx: 14 }),
          cfg('c-0', 48, 'C0', '车1 L2 · 车2 M2', 'muted'),
          cfg('c-1', 104, 'C1', '车1 L1 · 车2 L2', 'teal'),
        ],
        edges: [{ id: eid('L2', 'L1'), tone: 'teal' }, { id: eid('M2', 'L2'), tone: 'coral' }],
      },
      {
        cap: '再推一步：车1 回 L2，车2 进 L3 ⇒ C2；两车交叉完成，没有一次冲突。',
        sub: '真正的「卡住」是双方都想进对方格、且都没有退路 —— 那时才补约束、换顺序重试',
        tr: 3,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'L2' || id === 'L3' ? 'dark' : 'white' })),
          chip('c1', node('L2'), '车1', 'teal', { dx: -16 }),
          chip('c2', node('L3'), '车2', 'coral', { dx: 14 }),
          cfg('c-0', 48, 'C0', '车1 L2 · 车2 M2', 'muted'),
          cfg('c-1', 104, 'C1', '车1 L1 · 车2 L2', 'muted'),
          cfg('c-2', 160, 'C2', '车1 L2 · 车2 L3', 'teal'),
          tok({ id: 'note', x: P.x + 16, y: 222, w: 356, h: 14, kind: 'text', text: '卡住时：把「谁先走」换一种枚举顺序，而不是剪枝', tone: 'coral', fs: 10, align: 'left' }),
        ],
        edges: [{ id: eid('L1', 'L2'), tone: 'teal' }, { id: eid('L2', 'L3'), tone: 'coral' }],
      },
      {
        cap: 'LaCAM 只保证「有解就能找到」；保证「越跑越好、极限最优」的是 LaCAM*。',
        sub: '这两个混着讲，是这类题最容易被追问穿的地方',
        tr: 4,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'L2' || id === 'L3' ? 'dark' : 'white' })),
          chip('c1', node('L2'), '车1', 'teal', { dx: -16 }),
          chip('c2', node('L3'), '车2', 'coral', { dx: 14 }),
          cfg('c-0', 48, 'C0', '车1 L2 · 车2 M2', 'muted'),
          cfg('c-1', 104, 'C1', '车1 L1 · 车2 L2', 'muted'),
          cfg('c-2', 160, 'C2', '车1 L2 · 车2 L3', 'teal'),
          tok({ id: 'note', x: P.x + 16, y: 232, w: 356, h: 52, text: '配置哈希去重，否则同一张快照会被反复展开', tone: 'white', dash: true, align: 'left', fs: 10.5 }),
        ],
      },
    ],
  }
}

/* ────────────────────────── ADG ────────────────────────── */
function adgReel(): Reel {
  const AN: Record<string, { x: number; y: number }> = {
    '1a': { x: 540, y: 78 },
    '1b': { x: 720, y: 78 },
    '2a': { x: 540, y: 198 },
    '2b': { x: 720, y: 198 },
  }
  const actEdges: Edge[] = [
    { id: 'd-1ab', a: { x: 580, y: 78 }, b: { x: 700, y: 78 }, arrow: true, pad: 20, tone: 'teal', label: '同车', labelDy: -10 },
    { id: 'd-2ab', a: { x: 580, y: 198 }, b: { x: 700, y: 198 }, arrow: true, pad: 20, tone: 'teal', label: '同车', labelDy: 14 },
    { id: 'd-1b2a', a: { x: 720, y: 112 }, b: { x: 540, y: 176 }, arrow: true, pad: 24, tone: 'coral', label: '争用 B', labelDx: 34 },
    { id: 'd-2a1a', a: { x: 540, y: 176 }, b: { x: 540, y: 112 }, arrow: true, pad: 24, tone: 'coral', label: '争用 B', labelDx: 48 },
  ]

  const an = (id: string, indeg: number, tone: 'white' | 'teal' | 'coral' | 'muted'): Tok =>
    tok({
      id: `an-${id}`,
      x: AN[id].x - 20,
      y: AN[id].y - 20,
      w: 40,
      h: 40,
      kind: 'node',
      text: id,
      sub: `in=${indeg}`,
      tone,
      fs: 11,
      bold: true,
    })

  const all4 = (o: Record<string, number>, tone: Record<string, 'white' | 'teal' | 'coral' | 'muted'>): Tok[] =>
    ['1a', '1b', '2a', '2b'].map((k) => an(k, o[k], tone[k] ?? 'white'))

  const base = [
    ...mapHead('左边是时间表，右边是把它编译成的「先后关系」'),
    ...allNodes(),
    ...panel(P.x, P.y, P.w, P.h, '动作依赖图 ADG · 动作是点，先后是边', '入度 0 = 现在就能发'),
  ]

  return {
    h: H,
    base,
    edges: mapEdges(),
    overEdges: actEdges,
    frames: [
      {
        cap: '把两条路径拆成「一步一动作」：四个动作，入度都是 0。',
        sub: '动作是图上的点；「谁必须等谁」才是图上的边',
        tr: 1,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'L2' || id === 'R2' ? 'teal' : 'white' })),
          chip('c1', node('L2'), '车1', 'teal', { dx: -14 }),
          chip('c2', node('R2'), '车2', 'coral', { dx: 14 }),
          ...all4({ '1a': 0, '1b': 0, '2a': 0, '2b': 0 }, {}),
          tok({ id: 'q', x: P.x + 16, y: 262, w: 356, h: 30, text: 'Kahn 队列：1a 1b 2a 2b', tone: 'teal', align: 'left', fs: 10.5 }),
        ],
        edges: mapEdges(),
      },
      {
        cap: '同车链：1a→1b、2a→2b —— 同一台车的动作必须按序。',
        sub: '入度 +1 就是「这个动作多了一个前置条件」',
        tr: 2,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'L2' || id === 'R2' ? 'teal' : 'white' })),
          chip('c1', node('L2'), '车1', 'teal', { dx: -14 }),
          chip('c2', node('R2'), '车2', 'coral', { dx: 14 }),
          ...all4({ '1a': 0, '1b': 1, '2a': 0, '2b': 1 }, { '1b': 'teal', '2b': 'teal' }),
          tok({ id: 'q', x: P.x + 16, y: 262, w: 356, h: 30, text: 'Kahn 队列：1a 2a', tone: 'teal', align: 'left', fs: 10.5 }),
        ],
        edges: mapEdges(),
      },
      {
        cap: '争用边：车2 进 M2 前车1 必须离开（1b→2a）；反过来还要 2a→1a。',
        sub: '这两条边不是「执行顺序偏好」，是物理上的互斥',
        tr: 3,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'M2' ? 'coral' : 'white', sub: id === 'M2' ? '争用' : undefined })),
          chip('c1', node('L2'), '车1', 'teal', { dx: -14 }),
          chip('c2', node('R2'), '车2', 'coral', { dx: 14 }),
          ...all4({ '1a': 1, '1b': 1, '2a': 1, '2b': 1 }, { '1a': 'coral', '1b': 'coral', '2a': 'coral', '2b': 'coral' }),
          tok({ id: 'q', x: P.x + 16, y: 262, w: 356, h: 30, text: 'Kahn 队列：空 · 4 个动作全卡住', tone: 'coral', align: 'left', fs: 10.5 }),
        ],
        edges: mapEdges(),
      },
      {
        cap: '跑拓扑排序：一个入度 0 的都没有 —— 队列一进去就是空的。',
        sub: '这不是「顺序没排好」，是这两条路径本身矛盾：必须改计划',
        tr: 4,
        dyn: [
          ...allNodes((id) => ({ tone: id === 'M2' ? 'coral' : 'white' })),
          chip('c1', node('L2'), '车1', 'teal', { dx: -14 }),
          chip('c2', node('R2'), '车2', 'coral', { dx: 14 }),
          ...all4({ '1a': 1, '1b': 1, '2a': 1, '2b': 1 }, { '1a': 'coral', '1b': 'coral', '2a': 'coral', '2b': 'muted' }),
          tok({ id: 'ring', x: P.x + 16, y: 240, w: 356, h: 30, text: '1a → 1b → 2a → 1a 成环 ⇒ 拒发', tone: 'coral', solid: true, fs: 10.5, align: 'left' }),
          tok({ id: 'q', x: P.x + 16, y: 284, w: 356, h: 22, text: '环 = 死锁，建图时就能查出来', tone: 'coral', align: 'left', fs: 9 }),
        ],
        overEdges: [
          { ...actEdges[0], tone: 'coral' },
          { ...actEdges[1], dim: true },
          { ...actEdges[2], tone: 'coral' },
          { ...actEdges[3], tone: 'coral' },
        ],
      },
    ],
  }
}

export const multiReels: Record<string, () => Reel> = {
  cbs: cbsReel,
  ecbs: ecbsReel,
  lacam: lacamReel,
  adg: adgReel,
}
