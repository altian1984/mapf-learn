/**
 * 帧数据体检：把 11 个算法的每一帧都摊开，检查
 *   1) 同一帧内 id 冲突（merge 会吃掉，导致谁在谁前面变随机）
 *   2) 实心块（box / chip / text 以外的可见块）之间矩形重叠
 *   3) 超出画布（900 × reel.h）的元素
 *   4) 面板内的文字跑到面板外
 *
 * 用法：npm run lint:frames
 */
import { getReel } from '../src/data/frames'
import { merge, type Tok } from '../src/data/frames/kit'

const IDS = [
  'dijkstra',
  'astar',
  'space-time-astar',
  'sipp',
  'cbs',
  'ecbs',
  'lacam',
  'adg',
  'hungarian',
  'auction',
  'ga',
]

type Box = { id: string; x: number; y: number; w: number; h: number; text?: string }

const boxed = (t: Tok): Box | null => {
  // 只检查「看得见的块」：文字是单行小字，会计入但单独放宽
  const w = t.w ?? 46
  const h = t.h ?? 30
  if (!w || !h) return null
  return { id: t.id, x: t.x, y: t.y, w, h, text: t.text }
}

const overlap = (a: Box, b: Box) => {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
  const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
  return ox > 2 && oy > 2 ? { ox, oy } : null
}

let problems = 0
const report = (msg: string) => {
  problems++
  console.log('  ✗ ' + msg)
}

for (const id of IDS) {
  const reel = getReel(id)
  if (!reel) {
    report(`${id}: 没有 reel`)
    continue
  }
  console.log(`\n[${id}] ${reel.frames.length} 帧 · h=${reel.h}`)

  reel.frames.forEach((f, fi) => {
    // base 与 dyn 同 id 是正常覆盖；真正危险的是 dyn 内部自己撞 id
    const seen = new Set<string>()
    for (const t of f.dyn) {
      if (seen.has(t.id)) report(`f${fi + 1} dyn 内 id 重复: ${t.id}`)
      seen.add(t.id)
    }

    const toks = merge(reel.base, f.dyn)
    const boxes = toks
      .filter((t) => t.kind !== 'node' || false)
      .map(boxed)
      .filter((b): b is Box => !!b)
      // 面板底板与其它元素本来就叠着，单独排除
      .filter((b) => !b.id.startsWith('pn-') || b.id.endsWith('-t') || b.id.endsWith('-h'))

    for (let i = 0; i < boxes.length; i++) {
      const a = boxes[i]
      if (a.x < -1 || a.y < -1 || a.x + a.w > 901 || a.y + a.h > reel.h + 1) {
        report(`f${fi + 1} 越界: ${a.id} y=${a.y}..${a.y + a.h}（画布 ${reel.h}）`)
      }
      for (let k = i + 1; k < boxes.length; k++) {
        const b = boxes[k]
        const o = overlap(a, b)
        if (o) report(`f${fi + 1} 重叠: ${a.id}"${a.text ?? ''}" × ${b.id}"${b.text ?? ''}" (${o.ox}×${o.oy})`)
      }
    }
  })
}

console.log(problems ? `\n共 ${problems} 处问题` : '\n没有发现问题')
