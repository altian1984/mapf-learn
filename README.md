# MAPF 算法面试速查

面向多智能体路径规划（MAPF）面试的中文速查与**可打印讲义**，覆盖：

- **问题总览**：MAPF 定义、冲突类型、工程流水线
- **执行层**：路径锁定窗口与 DAG（明确每台车当前能走的格子）
- **单智能体**：Dijkstra、A*、时空 A*（Time-based A*）、SIPP
- **多智能体**：CBS、ECBS（口语常称 EBS）、LaCAM*
- **任务分配**：匈牙利算法、拍卖算法
- **元启发式**：遗传算法（GA）

每条算法按「一句话 → 基本原理 → 步骤 → 面试答法 → 优缺点」组织，并附场景选型表。

## 本地运行

```bash
npm install
npm run dev
```

开发服务器默认：`http://127.0.0.1:3847`

- 速查首页：`/`
- 运行演示：`/#demo`（几台车用时空 A* 规划并动画行驶）
- 可打印讲义：`/#print`（页面内点「打印 / 存 PDF」）

```bash
npm run build
npm run preview
```

## 技术栈

Vite · React · TypeScript · Tailwind CSS v4 · Framer Motion
