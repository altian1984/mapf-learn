import { buildFactory, planScenario, randomScenario, scenarios, type Scenario } from '../src/demo/planner.ts'

const report = (label: string, s: Scenario) => {
  const p = planScenario(s)
  console.log(
    `${label.padEnd(18)} ${p.ok ? 'OK  ' : 'FAIL'} makespan=${String(p.makespan).padStart(3)} soc=${String(
      p.soc,
    ).padStart(3)} stations=${s.stations?.length ?? 0}`,
  )
  if (!p.ok) {
    console.log('   agents:', s.agents.map((a) => `${a.start.x},${a.start.y}>${a.goal.x},${a.goal.y}`).join(' | '))
  }
  return p.ok
}

for (const s of scenarios) report(s.id, s)

let ok = 0
const total = 30
const t0 = Date.now()
for (let i = 0; i < total; i++) {
  const s = randomScenario(1000 + i * 131)
  if (report(`rand#${i}`, s)) ok++
}
console.log(`random ok ${ok}/${total}, ${Date.now() - t0}ms total`)

for (const seed of [20261116, 1, 2, 3, 777, 4242]) {
  const f = buildFactory(seed)
  if (!f) {
    console.log(`factory#${seed} -> null`)
    continue
  }
  report(`factory#${seed}`, f)
}
