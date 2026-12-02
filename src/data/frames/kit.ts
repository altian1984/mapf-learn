/**
 * 动图的「帧」模型。
 *
 * 关键约定：同一个元素在每一帧里都用同一个 id。
 * 这样渲染层可以把 DOM 节点复用下来，只更新位置/颜色——
 * 于是「从堆顶弹出去」这种动作能真的平移过去，而不是切一张图。
 *
 * 一块画面 = base（不变的底板：棋盘、面板框、标题）+ dyn（每帧变化的部分）。
 * base 只写一次，帧里只写「这一帧它长什么样」。
 */

export type Tone = 'ink' | 'teal' | 'coral' | 'sand' | 'muted' | 'dark' | 'white'

export type Tok = {
  id: string
  x: number
  y: number
  w?: number
  h?: number
  kind?: 'box' | 'text' | 'bar' | 'dot' | 'chip' | 'node'
  text?: string
  sub?: string
  tag?: string
  tone?: Tone
  solid?: boolean
  dim?: boolean
  plain?: boolean
  dash?: boolean
  fs?: number
  subFs?: number
  align?: 'center' | 'left'
  r?: number
  prog?: number
  bold?: boolean
  strike?: boolean
}

export type Pt = { x: number; y: number }

export type Edge = {
  id: string
  a: string | Pt
  b: string | Pt
  label?: string
  tone?: Tone
  dashed?: boolean
  dim?: boolean
  pad?: number
  arrow?: boolean
  labelDx?: number
  labelDy?: number
}

/** 帧里的变化项：只需要写「和底板不一样的地方」 */
export type Dyn = Partial<Tok> & { id: string }

/** 某一帧对边的临时改动（高亮 / 变灰 / 换标签） */
export type EdgePatch = { id: string; tone?: Tone; label?: string; dim?: boolean; dashed?: boolean }

export type Frame = {
  /** 这一帧在干什么（一行） */
  cap: string
  /** 结果 / 为什么（一行，可省） */
  sub?: string
  /** 对应「手算一遍」的第几步（1 起） */
  tr?: number
  dyn: Dyn[]
  /** 这一帧要改的边 */
  edges?: EdgePatch[]
  /** 这一帧要换掉的上层边（面板里的点线图） */
  overEdges?: Edge[]
}

export type Reel = {
  h: number
  base: Tok[]
  edges?: Edge[]
  /** 画在节点之上：面板里自带的点线图（会被面板底色盖住，所以单独一层） */
  overEdges?: Edge[]
  frames: Frame[]
}

const DEFAULTS: Partial<Tok> = {
  w: 46,
  h: 30,
  kind: 'box',
  tone: 'white',
  align: 'center',
  fs: 11.5,
  subFs: 9,
}

export function tok(t: Tok): Tok {
  return { ...DEFAULTS, ...t } as Tok
}

/** 底板 + 本帧变化，按 id 合并 */
export function merge(base: Tok[], dyn: Dyn[]): Tok[] {
  const m = new Map<string, Tok>()
  for (const t of base) m.set(t.id, t)
  for (const t of dyn) {
    const old = m.get(t.id)
    m.set(t.id, old ? { ...old, ...t } : ({ ...DEFAULTS, ...t } as Tok))
  }
  return [...m.values()]
}

/** 面板外框 + 标题（统一视觉） */
export function panel(x: number, y: number, w: number, h: number, title: string, hint?: string): Tok[] {
  return [
    tok({ id: `pn-${title}`, x, y, w, h, plain: true, tone: 'muted' }),
    tok({ id: `pn-${title}-t`, x: x + 12, y: y + 9, w: w - 24, h: 13, kind: 'text', text: title, tone: 'muted', fs: 10, bold: true, align: 'left' }),
    ...(hint
      ? [tok({ id: `pn-${title}-h`, x: x + 12, y: y + h - 20, w: w - 24, h: 12, kind: 'text', text: hint, tone: 'muted', fs: 9.2, align: 'left' })]
      : []),
  ]
}

/** 一列竖排条目（堆数组、OPEN 表、配置链……） */
export function col(
  x: number,
  y: number,
  w: number,
  step: number,
  items: { id: string; text: string; sub?: string; tone?: Tone; dim?: boolean; solid?: boolean; tag?: string; strike?: boolean }[],
  h = 26,
): Tok[] {
  return items.map((it, i) =>
    tok({ id: it.id, x, y: y + i * step, w, h, text: it.text, sub: it.sub, tone: it.tone ?? 'white', dim: it.dim, solid: it.solid, tag: it.tag, strike: it.strike, align: 'left' }),
  )
}

/** 棋盘格子 */
export function cell(
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  o: Partial<Tok> = {},
): Tok {
  return tok({ id, x, y, w, h, ...o })
}
