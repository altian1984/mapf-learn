import fs from 'node:fs'

const file = 'src/components/ShuttleView.tsx'
let s = fs.readFileSync(file, 'utf8')

// 1) 字号整体上调：正文 12~13px → 15~16px，标签下限 11px
const sizeMap = {
  0.54: '0.70', 0.55: '0.70', 0.56: '0.70', 0.58: '0.70', 0.6: '0.70', 0.62: '0.72',
  0.64: '0.74', 0.66: '0.76', 0.68: '0.78', 0.7: '0.80', 0.72: '0.82', 0.73: '0.84',
  0.74: '0.85', 0.75: '0.86', 0.76: '0.88', 0.77: '0.89', 0.78: '0.90', 0.79: '0.91',
  0.8: '0.92', 0.82: '0.94', 0.84: '0.97', 0.85: '0.98', 0.86: '0.99', 0.88: '1.00',
  0.9: '1.03', 0.92: '1.05', 0.95: '1.08', 0.98: '1.12',
}
s = s.replace(/text-\[([0-9.]+)rem\]/g, (m, num) => {
  const v = Number(num)
  const hit = sizeMap[v]
  return hit ? `text-[${hit}rem]` : m
})

// 2) 卡片/面板底色改实色，避免背景纹路透上来导致字发灰
s = s.replace(/bg-paper\/(50|60|70|80)/g, 'bg-white')
s = s.replace(/bg-panel\/(40|50)/g, 'bg-panel/55')

fs.writeFileSync(file, s)
console.log('bumped', file)
