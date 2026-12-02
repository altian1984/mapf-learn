/**
 * 把演示动画录成视频，方便下载下来发给别人、塞进 PPT。
 *
 * 不用系统录屏（getDisplayMedia）的三个理由：
 *  1. 要弹权限，还会连浏览器边框一起录进去；
 *  2. 只能按真实速度录，不能自动从头放到尾；
 *  3. 在 file:// 里打开的离线单文件里经常直接被拦。
 *
 * 这里的动画本来就是「给定 t 算出画面」的纯函数，所以干脆自己在 canvas 上重画一遍，
 * 再用 MediaRecorder 把这条 canvas 流编成 mp4 / webm——一键、免权限、只录库区。
 */
import {
  AISLE_C,
  BLOCKS,
  CROSS_R,
  DEPTH,
  LIFT,
  RACK_ROWS,
  SLOT_COLS,
  SLOT_TOTAL,
  TOTAL_C,
  TOTAL_R,
  frameAt,
  slotLabel,
  type Frame,
  type Timeline,
} from './shuttleSim'
import type { PlanResult, Scenario } from './planner'

const W = 1600
const H = 900
const FPS = 30

export const FILM = { width: W, height: H, fps: FPS } as const

const COLORS = {
  ink: '#1a2421',
  muted: '#4d6059',
  paper: '#f3f6f4',
  line: '#c5d2cc',
  teal: '#0f3d3e',
  tealSoft: '#1f6a6b',
  coral: '#d97757',
}

const MONO = `'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
const SANS = `'IBM Plex Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif`
const DISPLAY = `'Fraunces', Georgia, 'Songti SC', 'SimSun', serif`

/** 库区在画布里的位置：宽 1408、高 612，正好 23:10，格子是正方形 */
const STAGE = { x: 96, y: 148, w: 1408, h: 612 }
const PAD = 96
const CW = STAGE.w / TOTAL_C
const CH = STAGE.h / TOTAL_R

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.lineTo(x + w - rad, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad)
  ctx.lineTo(x + w, y + h - rad)
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h)
  ctx.lineTo(x + rad, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad)
  ctx.lineTo(x, y + rad)
  ctx.quadraticCurveTo(x, y, x + rad, y)
  ctx.closePath()
}

/* ── 录像 ─────────────────────────────────────────────────────── */

const MIMES = [
  'video/mp4;codecs=avc1.42E01E',
  'video/mp4',
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm',
]

export function canRecord() {
  return (
    typeof MediaRecorder !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function'
  )
}

function pickMime() {
  if (!canRecord()) return ''
  for (const mime of MIMES) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime
    } catch {
      // 某些浏览器对不认识的 mime 直接抛错，跳过
    }
  }
  return ''
}

export type FilmProgress = { ratio: number; elapsed: number; total: number }
export type Film = { blob: Blob; ext: 'mp4' | 'webm'; mime: string }
export type Painter = (ctx: CanvasRenderingContext2D, t: number) => void

export type RecordOptions = {
  /** 场景总时长（秒） */
  sceneSeconds: number
  /** 场景秒 / 真实秒。1 = 原速；1.6 = 视频里跑得快一点、文件短一点 */
  speed?: number
  /** 片头静置秒数：让人看清库型再开始 */
  lead?: number
  /** 片尾静置秒数：看完最后一托停下 */
  tail?: number
  bitrate?: number
  onProgress?: (p: FilmProgress) => void
  signal?: AbortSignal
}

/**
 * 实时录制：边画边录，画多快由墙钟决定，这样视频时长和动画时长对得上。
 * （captureStream + requestFrame 可以离屏快录，但时间戳来自墙钟，快录出来的片子会「加速」。）
 */
export async function recordScene(
  canvas: HTMLCanvasElement,
  paint: Painter,
  opts: RecordOptions,
): Promise<Film> {
  const { sceneSeconds, speed = 1, lead = 0.9, tail = 1.5, bitrate = 5_500_000 } = opts
  const mime = pickMime()
  if (!mime) throw new Error('这个浏览器不支持录像，换 Chrome / Edge 试试')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('画布初始化失败')

  // 字体没到位就录，标题会掉成默认字体——能等就等一会儿
  try {
    await document.fonts?.ready
  } catch {
    /* 字体加载失败也照样录 */
  }

  canvas.width = W
  canvas.height = H
  paint(ctx, 0)

  const stream = canvas.captureStream(FPS)
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bitrate })
  const chunks: Blob[] = []
  rec.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data)
  }
  const stopped = new Promise<void>((resolve) => {
    rec.onstop = () => resolve()
  })

  const total = lead + sceneSeconds / Math.max(speed, 0.1) + tail
  const startedAt = performance.now()
  let raf = 0
  let aborted = false

  rec.start(200)

  await new Promise<void>((resolve) => {
    const step = (now: number) => {
      if (opts.signal?.aborted) {
        aborted = true
        resolve()
        return
      }
      const elapsed = (now - startedAt) / 1000
      const scene = Math.min(Math.max(elapsed - lead, 0) * speed, sceneSeconds)
      paint(ctx, scene)
      opts.onProgress?.({ ratio: clamp01(elapsed / total), elapsed, total })
      if (elapsed >= total) {
        resolve()
        return
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
  })

  cancelAnimationFrame(raf)
  if (rec.state !== 'inactive') rec.stop()
  for (const track of stream.getTracks()) track.stop()
  await stopped

  if (aborted) throw new DOMException('取消录制', 'AbortError')
  const type = mime.split(';')[0]
  return {
    blob: new Blob(chunks, { type }),
    ext: type === 'video/mp4' ? 'mp4' : 'webm',
    mime,
  }
}

/* ── 公共版面：底、页眉、图例、页脚 ───────────────────────────── */

function backdrop(ctx: CanvasRenderingContext2D) {
  const base = ctx.createLinearGradient(0, 0, 0, H)
  base.addColorStop(0, '#f2f6f3')
  base.addColorStop(1, '#e7eee9')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, W, H)

  const warm = ctx.createRadialGradient(120, -180, 40, 120, -180, 900)
  warm.addColorStop(0, 'rgba(31,106,107,0.18)')
  warm.addColorStop(1, 'rgba(31,106,107,0)')
  ctx.fillStyle = warm
  ctx.fillRect(0, 0, W, H)

  const coral = ctx.createRadialGradient(W - 60, -80, 40, W - 60, -80, 760)
  coral.addColorStop(0, 'rgba(217,119,87,0.16)')
  coral.addColorStop(1, 'rgba(217,119,87,0)')
  ctx.fillStyle = coral
  ctx.fillRect(0, 0, W, H)

  ctx.strokeStyle = 'rgba(15,61,62,0.045)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let x = 0; x <= W; x += 48) {
    ctx.moveTo(x + 0.5, 0)
    ctx.lineTo(x + 0.5, H)
  }
  for (let y = 0; y <= H; y += 48) {
    ctx.moveTo(0, y + 0.5)
    ctx.lineTo(W, y + 0.5)
  }
  ctx.stroke()
}

/** 逐字加字距：canvas 没有 letter-spacing，标题上那点疏排得自己画 */
function spacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  extra: number,
  align: 'left' | 'right' = 'left',
) {
  const chars = [...text]
  const widths = chars.map((ch) => ctx.measureText(ch).width)
  const total = widths.reduce((a, b) => a + b, 0) + extra * Math.max(chars.length - 1, 0)
  let cursor = align === 'right' ? x - total : x
  ctx.textAlign = 'left'
  chars.forEach((ch, i) => {
    ctx.fillText(ch, cursor, y)
    cursor += widths[i] + extra
  })
}

function ellipsis(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text
  let cut = text
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1)
  return `${cut}…`
}

function header(
  ctx: CanvasRenderingContext2D,
  kicker: string,
  title: string,
  sub: string,
) {
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = COLORS.tealSoft
  ctx.font = `500 12.5px ${MONO}`
  spacedText(ctx, kicker.toUpperCase(), PAD - 1, 58, 3.4)

  ctx.fillStyle = COLORS.teal
  ctx.font = `600 42px ${DISPLAY}`
  ctx.fillText(title, PAD - 2, 106)

  ctx.fillStyle = COLORS.muted
  ctx.font = `400 14px ${SANS}`
  ctx.fillText(ellipsis(ctx, sub, 1000), PAD - 1, 132)
}

type LegendItem = { color: string; label: string; outline?: boolean }

function legend(
  ctx: CanvasRenderingContext2D,
  items: LegendItem[],
  right: number,
  top: number,
) {
  ctx.textBaseline = 'middle'
  ctx.font = `400 11.5px ${SANS}`
  const half = Math.ceil(items.length / 2)
  const rows = [items.slice(0, half), items.slice(half)].filter((r) => r.length > 0)
  rows.forEach((row, ri) => {
    const y = top + ri * 21
    let x = right
    for (let i = row.length - 1; i >= 0; i--) {
      const item = row[i]
      x -= ctx.measureText(item.label).width
      ctx.textAlign = 'left'
      ctx.fillStyle = COLORS.muted
      ctx.fillText(item.label, x, y)
      x -= 18
      if (item.outline) {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(x, y - 5.5, 11, 11)
        ctx.strokeStyle = COLORS.line
        ctx.lineWidth = 1
        ctx.strokeRect(x + 0.5, y - 5, 10, 10)
      } else {
        ctx.fillStyle = item.color
        ctx.fillRect(x, y - 5.5, 11, 11)
      }
      x -= 12
    }
  })
}

/**
 * 页脚只有两样东西必须留：一行标题（六车场景里就是「N 台车 · 总代价 X 步」）和进度条。
 * 副标题、右侧读数、页脚小字都是可选：给了才画，所以视频里可以干净到只剩标题 + 进度条。
 */
function footer(
  ctx: CanvasRenderingContext2D,
  o: {
    title: string
    sub?: string
    right?: string
    rightSub?: string
    progress: number
    footLeft?: string
    footRight?: string
  },
) {
  const rich = Boolean(o.sub || o.right || o.rightSub || o.footLeft || o.footRight)

  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  ctx.fillStyle = COLORS.ink
  ctx.font = `600 ${rich ? 17 : 19}px ${SANS}`
  ctx.fillText(ellipsis(ctx, o.title, rich ? 760 : W - PAD * 2), PAD, rich ? 794 : 806)

  if (o.sub) {
    ctx.fillStyle = COLORS.muted
    ctx.font = `400 13px ${SANS}`
    ctx.fillText(ellipsis(ctx, o.sub, 820), PAD, 820)
  }

  if (o.right) {
    ctx.textAlign = 'right'
    ctx.fillStyle = COLORS.tealSoft
    ctx.font = `500 13px ${MONO}`
    ctx.fillText(o.right, W - PAD, 794)
  }

  if (o.rightSub) {
    ctx.textAlign = 'right'
    ctx.fillStyle = COLORS.muted
    ctx.font = `400 12px ${MONO}`
    ctx.fillText(ellipsis(ctx, o.rightSub, 520), W - PAD, 820)
  }

  const barY = rich ? 848 : 850
  const barH = rich ? 4 : 5
  const barW = W - PAD * 2
  ctx.fillStyle = hexA(COLORS.line, 0.65)
  ctx.fillRect(PAD, barY, barW, barH)
  ctx.fillStyle = COLORS.coral
  ctx.fillRect(PAD, barY, barW * clamp01(o.progress), barH)

  if (o.footLeft || o.footRight) {
    ctx.font = `400 10.5px ${MONO}`
    ctx.fillStyle = hexA(COLORS.muted, 0.75)
    ctx.textAlign = 'left'
    if (o.footLeft) ctx.fillText(o.footLeft, PAD, 878)
    ctx.textAlign = 'right'
    if (o.footRight) ctx.fillText(o.footRight, W - PAD, 878)
  }
}

/* ── 四向穿梭车 ───────────────────────────────────────────────── */

function dashLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
) {
  ctx.save()
  ctx.setLineDash([7, 7])
  ctx.strokeStyle = color
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
  ctx.restore()
}

function paintShuttleStage(
  ctx: CanvasRenderingContext2D,
  frame: Frame,
  showRail: boolean,
  showTrail: boolean,
) {
  const { shuttle, pallet, run, step } = frame
  const target = run.slot
  /** 顶升时托盘在车上，货位上那份要藏起来，否则一托货画两遍 */
  const hideKey = pallet && pallet.lift > 0.04 ? `${Math.round(pallet.c)},${Math.round(pallet.r)}` : null
  const lifting = step.kind === 'lift' || step.kind === 'drop'

  // 库区裁一刀：交接位的托盘是从「楼层上方」落下来的，不裁会飘到页眉里去
  ctx.save()
  ctx.beginPath()
  ctx.rect(STAGE.x, STAGE.y, STAGE.w, STAGE.h)
  ctx.clip()

  ctx.fillStyle = '#f7fbf9'
  ctx.fillRect(STAGE.x, STAGE.y, STAGE.w, STAGE.h)

  // 6 大块货架底
  for (const b of BLOCKS) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(STAGE.x + b.c0 * CW, STAGE.y + b.r0 * CH, (b.c1 - b.c0 + 1) * CW, (b.r1 - b.r0 + 1) * CH)
  }

  // 横路（r=0 是电梯口那条主横路）
  for (const r of CROSS_R) {
    ctx.fillStyle = '#e2ece7'
    ctx.fillRect(STAGE.x, STAGE.y + r * CH, STAGE.w, CH)
    if (showRail && r !== 0) {
      dashLine(
        ctx,
        STAGE.x,
        STAGE.y + (r + 0.5) * CH,
        STAGE.x + STAGE.w,
        STAGE.y + (r + 0.5) * CH,
        hexA(COLORS.teal, 0.2),
      )
    }
  }

  // 竖路，中间那条是主路，颜色深一点
  for (const c of AISLE_C) {
    ctx.fillStyle = c === LIFT.c ? '#d8e6df' : '#e2ece7'
    ctx.fillRect(STAGE.x + c * CW, STAGE.y, CW, STAGE.h)
    if (showRail) {
      dashLine(
        ctx,
        STAGE.x + (c + 0.5) * CW,
        STAGE.y,
        STAGE.x + (c + 0.5) * CW,
        STAGE.y + STAGE.h,
        hexA(COLORS.teal, 0.2),
      )
    }
  }

  // 块号，贴在每块上沿的横路里
  ctx.font = `500 9px ${MONO}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = hexA(COLORS.teal, 0.55)
  for (const b of BLOCKS) {
    ctx.fillText(b.id, STAGE.x + b.c0 * CW + 2.5, STAGE.y + b.r0 * CH - 4)
  }

  // 本趟路径：画在货下面，货压住路径才自然
  if (showTrail && step.kind === 'move' && step.path && step.path.length > 1) {
    ctx.save()
    ctx.setLineDash([9, 8])
    ctx.strokeStyle = hexA(COLORS.coral, 0.85)
    ctx.lineWidth = 2.6
    ctx.lineCap = 'round'
    ctx.beginPath()
    step.path.forEach((p, i) => {
      const x = STAGE.x + (p.c + 0.5) * CW
      const y = STAGE.y + (p.r + 0.5) * CH
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()
    ctx.restore()
  }

  // 库位
  for (const c of SLOT_COLS) {
    for (const r of RACK_ROWS) {
      const key = `${c},${r}`
      const under = clamp01(1 - Math.max(Math.abs(shuttle.c - c), Math.abs(shuttle.r - r)))
      const x = STAGE.x + c * CW + CW * 0.04
      const y = STAGE.y + r * CH + CH * 0.04
      const w = CW * 0.92
      const h = CH * 0.92
      const filled = frame.occupied.has(key) && hideKey !== key

      if (filled) {
        ctx.globalAlpha = 1 - 0.8 * under
        ctx.fillStyle = COLORS.tealSoft
        roundRect(ctx, x, y, w, h, 1.5)
        ctx.fill()
        ctx.globalAlpha = 1
        ctx.strokeStyle = hexA(COLORS.paper, 0.28)
        ctx.lineWidth = 1
        ctx.stroke()
      } else if (under < 0.5) {
        ctx.fillStyle = '#f6faf8'
        roundRect(ctx, x, y, w, h, 1.5)
        ctx.fill()
        ctx.strokeStyle = hexA(COLORS.teal, 0.1)
        ctx.lineWidth = 1
        ctx.stroke()
      }
    }
  }

  // 提升机 / 出入库口
  const lx = STAGE.x + LIFT.c * CW + CW * 0.06
  const ly = STAGE.y + LIFT.r * CH + CH * 0.06
  const lw = CW * 0.88
  ctx.fillStyle = COLORS.teal
  roundRect(ctx, lx, ly, lw, lw, 2)
  ctx.fill()
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.fillStyle = COLORS.paper
  ctx.font = `500 16px ${SANS}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('↑', lx + lw / 2, ly + lw / 2 + 1)

  // 目标库位：四角标 + 编号牌
  const tx = STAGE.x + target.c * CW
  const ty = STAGE.y + target.r * CH
  const arm = CW * 0.24
  const inset = CW * 0.05
  ctx.strokeStyle = COLORS.coral
  ctx.lineWidth = 2.2
  ctx.lineCap = 'square'
  const corners: [number, number, number, number][] = [
    [tx + inset, ty + inset, 1, 1],
    [tx + CW - inset, ty + inset, -1, 1],
    [tx + inset, ty + CH - inset, 1, -1],
    [tx + CW - inset, ty + CH - inset, -1, -1],
  ]
  for (const [x, y, sx, sy] of corners) {
    ctx.beginPath()
    ctx.moveTo(x + sx * arm, y)
    ctx.lineTo(x, y)
    ctx.lineTo(x, y + sy * arm)
    ctx.stroke()
  }
  ctx.font = `500 9.5px ${MONO}`
  const tag = slotLabel(target.c, target.r)
  const tagW = ctx.measureText(tag).width + 10
  const tagX = Math.min(Math.max(tx + CW / 2 - tagW / 2, STAGE.x + 2), STAGE.x + STAGE.w - tagW - 2)
  ctx.fillStyle = COLORS.coral
  ctx.fillRect(tagX, ty - 15, tagW, 15)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(tag, tagX + tagW / 2, ty - 7)

  // 车
  const sx = STAGE.x + (shuttle.c + 0.5) * CW
  const sy = STAGE.y + (shuttle.r + 0.5) * CH
  const size = CW * 0.72
  ctx.save()
  ctx.translate(sx, sy)
  ctx.rotate(((shuttle.angle || 0) * Math.PI) / 180)
  if (lifting) {
    ctx.strokeStyle = hexA(COLORS.coral, 0.32)
    ctx.lineWidth = 5
    roundRect(ctx, -size / 2 - 2, -size / 2 - 2, size + 4, size + 4, size * 0.2)
    ctx.stroke()
  }
  ctx.shadowColor = 'rgba(15,61,62,0.4)'
  ctx.shadowBlur = 9
  ctx.shadowOffsetY = 3
  ctx.fillStyle = COLORS.coral
  roundRect(ctx, -size / 2, -size / 2, size, size, size * 0.18)
  ctx.fill()
  ctx.shadowColor = 'rgba(0,0,0,0)'
  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 1.6
  ctx.stroke()

  // 四角小轮
  ctx.fillStyle = hexA('#a4532f', 0.75)
  for (const [dx, dy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    ctx.beginPath()
    ctx.arc(dx * size * 0.36, dy * size * 0.36, size * 0.07, 0, Math.PI * 2)
    ctx.fill()
  }

  // 车头箭头
  ctx.strokeStyle = hexA('#ffffff', 0.92)
  ctx.lineWidth = 2.4
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(size * 0.08, -size * 0.17)
  ctx.lineTo(size * 0.27, 0)
  ctx.lineTo(size * 0.08, size * 0.17)
  ctx.stroke()
  ctx.restore()

  // 托盘：只画「在车上 / 交接位」的那一段，货架上的由库位表示
  if (pallet) {
    const px = STAGE.x + (pallet.c + 0.5) * CW
    const py = STAGE.y + (pallet.r + 0.5) * CH - CH * 0.13 * pallet.lift
    const size = CW * (0.4 - pallet.lift * 0.08)
    ctx.save()
    ctx.globalAlpha = clamp01(pallet.fade)
    ctx.shadowColor = 'rgba(15,61,62,0.34)'
    ctx.shadowBlur = 5 + 9 * pallet.lift
    ctx.shadowOffsetY = 2 + 8 * pallet.lift
    ctx.fillStyle = COLORS.teal
    roundRect(ctx, px - size / 2, py - size / 2, size, size, 1.5)
    ctx.fill()
    ctx.shadowColor = 'rgba(0,0,0,0)'
    ctx.shadowBlur = 0
    ctx.shadowOffsetY = 0
    ctx.fillStyle = hexA(COLORS.paper, 0.3)
    for (const k of [-1, 0, 1]) {
      ctx.fillRect(px + k * size * 0.24 - size * 0.035, py - size * 0.36, size * 0.07, size * 0.72)
    }
    ctx.restore()
  }

  // 库区外框
  ctx.restore()
  ctx.strokeStyle = COLORS.line
  ctx.lineWidth = 1
  ctx.strokeRect(STAGE.x + 0.5, STAGE.y + 0.5, STAGE.w - 1, STAGE.h - 1)
}

export function shuttlePainter(
  timeline: Timeline,
  opts: { rail?: boolean; trail?: boolean } = {},
) {
  const total = Math.max(timeline.total, 0.1)
  const rail = opts.rail ?? true
  const trail = opts.trail ?? true

  return (ctx: CanvasRenderingContext2D, t: number) => {
    const frame = frameAt(timeline, t)
    backdrop(ctx)
    header(
      ctx,
      'Four-way shuttle · 顶升式',
      '一托货怎么进出',
      `单层俯视 · 6 大块 × ${DEPTH} 深 × 2 排 = ${SLOT_TOTAL} 个库位 · 主路两侧全是货架`,
    )
    legend(
      ctx,
      [
        { color: COLORS.tealSoft, label: '有货' },
        { color: '#ffffff', label: '空位', outline: true },
        { color: '#d8e6df', label: '主路' },
        { color: '#e2ece7', label: '支路' },
        { color: COLORS.coral, label: '穿梭车' },
        { color: COLORS.teal, label: '提升机' },
      ],
      W - PAD,
      66,
    )
    paintShuttleStage(ctx, frame, rail, trail)

    const { run, step } = frame
    footer(ctx, {
      title: `SC-01 · ${step.phase}`,
      sub: step.detail,
      right: `${Math.min(t, total).toFixed(1)} s / ${total.toFixed(1)} s`,
      rightSub: `任务 ${run.spec.id} · ${run.spec.kind === 'out' ? '出库' : '入库'} · 第 ${frame.jobIndex + 1} / ${timeline.runs.length} 单`,
      progress: t / total,
    })
  }
}

/* ── 多车路径规划 ─────────────────────────────────────────────── */

type Point = { x: number; y: number; angle: number }

/** 和页面上那套采样保持一致：整数时刻在格心，格与格之间线性插值 */
function sampleAt(path: { x: number; y: number }[], time: number): Point {
  const last = path.length - 1
  if (last <= 0) {
    const p = path[0] ?? { x: 0, y: 0 }
    return { x: p.x, y: p.y, angle: 0 }
  }
  const t = Math.min(Math.max(Number.isFinite(time) ? time : 0, 0), last)
  const i = Math.min(Math.floor(t), last - 1)
  const f = t - i
  const a = path[i]
  const b = path[i + 1] ?? a
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
  }
}

export function mapfPainter(scenario: Scenario, plan: PlanResult) {
  const makespan = Math.max(plan.makespan, 1)
  const cell = Math.min(STAGE.w / scenario.width, STAGE.h / scenario.height)
  const gw = cell * scenario.width
  const gh = cell * scenario.height
  const ox = STAGE.x + (STAGE.w - gw) / 2
  const oy = STAGE.y + (STAGE.h - gh) / 2

  return (ctx: CanvasRenderingContext2D, t: number) => {
    backdrop(ctx)
    header(ctx, 'Prioritized space-time A*', '几台车同时上路', scenario.blurb)
    legend(
      ctx,
      scenario.agents.map((a) => ({ color: a.color, label: `车${a.name}` })),
      W - PAD,
      72,
    )

    // 底：空地一格一格铺，障碍是实心深色
    ctx.fillStyle = '#dfe8e2'
    ctx.fillRect(ox, oy, gw, gh)
    const blocked = new Set(scenario.obstacles.map((c) => `${c.x},${c.y}`))
    for (let y = 0; y < scenario.height; y++) {
      for (let x = 0; x < scenario.width; x++) {
        ctx.fillStyle = blocked.has(`${x},${y}`) ? COLORS.teal : '#f4f7f5'
        ctx.fillRect(ox + x * cell + 0.5, oy + y * cell + 0.5, cell - 1, cell - 1)
      }
    }

    // 工位
    for (const station of scenario.stations ?? []) {
      const x = ox + station.cell.x * cell
      const y = oy + station.cell.y * cell
      ctx.fillStyle = hexA(COLORS.coral, 0.16)
      ctx.fillRect(x + cell * 0.08, y + cell * 0.08, cell * 0.84, cell * 0.84)
      ctx.save()
      ctx.setLineDash([cell * 0.12, cell * 0.1])
      ctx.strokeStyle = hexA(COLORS.teal, 0.7)
      ctx.lineWidth = cell * 0.045
      ctx.strokeRect(x + cell * 0.08, y + cell * 0.08, cell * 0.84, cell * 0.84)
      ctx.restore()
      ctx.fillStyle = hexA(COLORS.teal, 0.45)
      ctx.font = `500 ${Math.round(cell * 0.4)}px ${MONO}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(station.label, x + cell / 2, y + cell / 2)
    }

    // 规划路径
    plan.paths.forEach((path, i) => {
      const agent = scenario.agents[i]
      if (!agent || path.length < 2) return
      ctx.save()
      ctx.setLineDash([cell * 0.18, cell * 0.16])
      ctx.strokeStyle = hexA(agent.color, 0.85)
      ctx.lineWidth = cell * 0.12
      ctx.lineCap = 'round'
      ctx.beginPath()
      path.forEach((c, k) => {
        const x = ox + (c.x + 0.5) * cell
        const y = oy + (c.y + 0.5) * cell
        if (k === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.stroke()
      ctx.restore()
    })

    // 终点圈
    for (const agent of scenario.agents) {
      ctx.strokeStyle = agent.color
      ctx.lineWidth = cell * 0.06
      ctx.beginPath()
      ctx.arc(ox + (agent.goal.x + 0.5) * cell, oy + (agent.goal.y + 0.5) * cell, cell * 0.28, 0, Math.PI * 2)
      ctx.stroke()
    }

    // 车
    scenario.agents.forEach((agent, i) => {
      const path = plan.paths[i]
      if (!path?.length) return
      const pos = sampleAt(path, t)
      const size = cell * 0.68
      ctx.save()
      ctx.translate(ox + (pos.x + 0.5) * cell, oy + (pos.y + 0.5) * cell)
      ctx.rotate((pos.angle * Math.PI) / 180)
      ctx.shadowColor = 'rgba(15,61,62,0.35)'
      ctx.shadowBlur = 6
      ctx.shadowOffsetY = 2
      ctx.fillStyle = agent.color
      roundRect(ctx, -size / 2, -size / 2, size, size, size * 0.3)
      ctx.fill()
      ctx.shadowColor = 'rgba(0,0,0,0)'
      ctx.shadowBlur = 0
      ctx.shadowOffsetY = 0
      // 一圈白边：青色那台压在深色货架上时不然就看不见了
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'
      ctx.lineWidth = 1.4
      ctx.stroke()
      ctx.rotate((-pos.angle * Math.PI) / 180)
      ctx.fillStyle = '#ffffff'
      ctx.font = `500 ${Math.round(cell * 0.4)}px ${SANS}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(agent.name, 0, 0.5)
      ctx.restore()
    })

    // 网格外框：不然深色的货架区会浮在背景上
    ctx.strokeStyle = COLORS.line
    ctx.lineWidth = 1
    ctx.strokeRect(ox - 0.5, oy - 0.5, gw + 1, gh + 1)

    // 页脚只留「N 台车 · 总代价」+ 进度条：细节状态字录进视频太吵
    footer(ctx, {
      title: `${scenario.agents.length} 台车 · 总代价 ${plan.soc} 步`,
      progress: t / makespan,
    })
  }
}
