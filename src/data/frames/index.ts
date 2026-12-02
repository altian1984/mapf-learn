import { assignReels } from './assign'
import { graphReels } from './graph'
import { multiReels } from './multi'
import type { Reel } from './kit'

const builders: Record<string, () => Reel> = {
  ...graphReels,
  ...multiReels,
  ...assignReels,
}

const cache = new Map<string, Reel | null>()

export function getReel(id: string): Reel | null {
  if (!cache.has(id)) {
    const b = builders[id]
    cache.set(id, b ? b() : null)
  }
  return cache.get(id) ?? null
}

export function hasReel(id: string) {
  return Boolean(builders[id])
}

/** 「手算第 N 步」对应的帧序号（没有就退到第一帧） */
export function frameForTrace(id: string, tr: number): number {
  const r = getReel(id)
  if (!r) return 0
  const i = r.frames.findIndex((f) => f.tr === tr)
  return i < 0 ? 0 : i
}
