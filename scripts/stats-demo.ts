import { buildFactory, planScenario } from '../src/demo/planner.ts'

let nulls = 0
let unsolvable = 0
let ok = 0
const shapes = new Map<string, number>()
const t0 = Date.now()
for (let i = 0; i < 200; i++) {
  const seed = 5000 + i * 37
  const s = buildFactory(seed)
  if (!s) {
    nulls++
    continue
  }
  const p = planScenario(s)
  if (!p.ok) {
    unsolvable++
    continue
  }
  ok++
  shapes.set(String(s.stations?.length), (shapes.get(String(s.stations?.length)) ?? 0) + 1)
}
console.log({ total: 200, ok, nulls, unsolvable, ms: Date.now() - t0 })
console.log('station counts:', [...shapes.entries()].sort())
