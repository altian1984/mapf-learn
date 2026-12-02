import { buildFactory } from '../src/demo/planner.ts'

const scenario = buildFactory(Number(process.argv[2] ?? 20261116))
if (!scenario) {
  console.log('null scenario')
  process.exit(1)
}
const blocked = new Set(scenario.obstacles.map((c) => `${c.x},${c.y}`))
const stations = new Map((scenario.stations ?? []).map((s) => [`${s.cell.x},${s.cell.y}`, s.label]))
const agents = new Map(scenario.agents.map((a, i) => [`${a.start.x},${a.start.y}`, String(i + 1)]))

let out = ''
for (let y = 0; y < scenario.height; y++) {
  let row = ''
  for (let x = 0; x < scenario.width; x++) {
    const k = `${x},${y}`
    if (agents.has(k)) row += `${agents.get(k)}·`
    else if (stations.has(k)) row += `${stations.get(k)}·`
    else row += blocked.has(k) ? '██' : '··'
  }
  out += row + '\n'
}
console.log(out)
console.log('stations:', scenario.stations?.map((s) => `${s.label}(${s.cell.x},${s.cell.y})`).join(' '))
console.log(
  'tasks:',
  scenario.agents.map((a) => `${a.name}: (${a.start.x},${a.start.y})->(${a.goal.x},${a.goal.y})`).join('  '),
)
