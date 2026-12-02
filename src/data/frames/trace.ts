/**
 * @deprecated 单步数据已改为通用引擎，数据在 lab.ts / labSearch.ts / labMulti.ts / labAssign.ts。
 * 这个文件只保留一个再导出，避免旧引用（如果有）直接断掉。
 */
export { dijkstraLab as dijkstra, IDS } from './labSearch'
export { getLab, hasLab } from './lab'
export type { Lab, LabStep, LabPanel, LabCell, LabItem, LabMap } from './labTypes'
