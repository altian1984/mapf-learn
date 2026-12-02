/**
 * 本地核对：把影片里的几帧渲染成 PNG，肉眼看看版面对不对。
 * 只用于开发时检查，不参与构建。
 *   npm run film            → tmp/frames/*.png
 */
import fs from 'node:fs'
import path from 'node:path'
import { createCanvas } from '@napi-rs/canvas'
import { shuttlePainter, mapfPainter, FILM } from '../src/demo/film.ts'
import { buildTimeline } from '../src/demo/shuttleSim.ts'
import { planScenario, scenarios } from '../src/demo/planner.ts'

const outDir = path.resolve('tmp/frames')
fs.mkdirSync(outDir, { recursive: true })

function render(name: string, paint: (ctx: any, t: number) => void, t: number) {
  const canvas = createCanvas(FILM.width, FILM.height)
  const ctx = canvas.getContext('2d')
  paint(ctx as any, t)
  const file = path.join(outDir, `${name}-${String(t).replace('.', '_')}.png`)
  fs.writeFileSync(file, canvas.toBuffer('image/png'))
  console.log(file)
}

const timeline = buildTimeline()
console.log('shuttle total', timeline.total.toFixed(2), 's')
const sp = shuttlePainter(timeline)
for (const t of [0.4, 3.2, 6.0, 9.5, 13.4, timeline.total]) render('shuttle', sp, Number(t.toFixed(2)))

for (const scenario of scenarios) {
  const plan = planScenario(scenario)
  console.log('mapf', scenario.id, scenario.agents.length, '车 makespan', plan.makespan, 'ok', plan.ok)
  const mp = mapfPainter(scenario, plan)
  for (const t of [0, Math.round(plan.makespan / 2), plan.makespan]) {
    render(`mapf-${scenario.id}`, mp, t)
  }
}
