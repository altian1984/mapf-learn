/**
 * 11 个算法的单步数据都在这里登记：key = 算法 id。
 * 页面按 id 取，取不到就不渲染这块（新增算法时也不会报错）。
 */
import type { Lab } from './labTypes'
import { astarLab, astarReopenLab, astarSwapLab, dijkstraLab, laneLab, sippLab, spaceTimeLab } from './labSearch'
import { adgLab, cbsLab, ecbsLab, lacamLab } from './labMulti'
import { auctionLab, gaLab, hungarianLab } from './labAssign'

const LABS: Record<string, Lab> = {
  dijkstra: dijkstraLab,
  astar: astarLab,
  'astar-swap': astarSwapLab,
  'astar-lane': laneLab,
  'astar-reopen': astarReopenLab,
  'space-time-astar': spaceTimeLab,
  sipp: sippLab,
  cbs: cbsLab,
  ecbs: ecbsLab,
  lacam: lacamLab,
  adg: adgLab,
  hungarian: hungarianLab,
  auction: auctionLab,
  ga: gaLab,
}

export const getLab = (id: string): Lab | null => LABS[id] ?? null

export const hasLab = (id: string): boolean => id in LABS
