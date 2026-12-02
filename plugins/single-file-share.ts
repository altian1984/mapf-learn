import fs from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { build, type Plugin, type Rollup } from 'vite'

/** 单文件 HTML 的访问路径：dev 与 build 都产出同一份内容 */
export const SHARE_PATH = '/mapf-offline.html'
export const SHARE_FILE = 'mapf-offline.html'
/** 演示页变体：打开即进入 #demo 并自动循环播放 */
export const DEMO_PATH = '/mapf-demo.html'
export const DEMO_FILE = 'mapf-demo.html'

type Reader = (fileName: string) => string | undefined

/**
 * 单文件在 file:// 下没法 fetch 自己，所以让它在解析阶段把自己整份 HTML 存进全局变量。
 * 这段是经典内联脚本，会在 module 脚本（deferred）之前执行，此时 DOM 还是干净的原始文档。
 * 解析到这里时 </body></html> 还没被解析，所以缺尾巴的话自己补上。
 * 存的是 outerHTML 字符串，不写进 DOM，所以不会一层层套娃。
 */
const SELF_CAPTURE =
  '<script>(function(){var h="<!doctype html>\\n"+document.documentElement.outerHTML;' +
  'if(h.lastIndexOf("</html>")<0){h+="\\n</body>\\n</html>"}' +
  'window.__MAPF_SELF_HTML__=h})()</script>'

/**
 * 往文档末尾（真正的 </body> 之前）插一段脚本。
 * 注意必须取最后一处：内联后的 bundle 里也有 </body> 字面量（分享逻辑的替换目标），
 * 盲replace 会插进 JS 字符串里，把代码改坏。
 */
function beforeBodyEnd(html: string, snippet: string): string {
  const at = html.lastIndexOf('</body>')
  if (at < 0) return `${html}\n${snippet}`
  return `${html.slice(0, at)}  ${snippet}\n${html.slice(at)}`
}

/**
 * 把 index.html 的外部 js / css 内联成一个自包含文件。
 * 同时去掉 Google Fonts 的 preconnect / stylesheet：离线打开时不发任何网络请求，
 * 字体回落到 CSS 里已声明的 Georgia / system-ui。
 */
function inlineAssets(html: string, read: Reader): string {
  let out = html
    .replace(/\s*<link[^>]*rel="preconnect"[^>]*>/gi, '')
    .replace(/\s*<link[^>]*rel="modulepreload"[^>]*>/gi, '')
    .replace(/\s*<link[^>]*href="https?:\/\/[^"]*"[^>]*>/gi, '')

  out = out.replace(
    /<script([^>]*?)\ssrc="([^"]+)"([^>]*)><\/script>/gi,
    (match, _pre: string, src: string) => {
      const code = read(src.replace(/^\//, ''))
      if (!code) return match
      return `<script type="module">${code.replace(/<\/script/gi, '<\\/script')}</script>`
    },
  )

  out = out.replace(
    /<link([^>]*?)href="([^"]+\.css)"([^>]*)>/gi,
    (match, _pre: string, href: string) => {
      const css = read(href.replace(/^\//, ''))
      return css ? `<style>${css}</style>` : match
    },
  )

  out = out.replace(
    '<div id="root">',
    '<!-- 单文件离线版：JS/CSS 已内联，手机断网也能打开 -->\n    <div id="root">',
  )

  return out
}

/** 给单文件挂上「自备份」脚本，让它在 file:// 下仍能再下载一份自己 */
function withSelfCapture(html: string): string {
  return beforeBodyEnd(html, SELF_CAPTURE)
}

/**
 * 在单文件基础上生成「演示专用」变体：
 * 默认跳进 #demo 视图（不影响手动指定的 hash），并开启播完自动循环。
 * 注入的是经典脚本，会在模块脚本（deferred）之前执行。
 * 顺序：先补启动脚本、再补自备份，这样自备份里也带着启动脚本。
 */
function demoVariant(html: string): string {
  const boot =
    '<script>window.__MAPF_DEMO_LOOP__=true;' +
    'window.__MAPF_DEMO_SCENARIO__=null;' +
    "if(!window.location.hash||window.location.hash==='#'){window.location.hash='#demo'}" +
    '</script>'
  return withSelfCapture(beforeBodyEnd(html, boot))
}

function collectOutput(
  output: (Rollup.OutputChunk | Rollup.OutputAsset)[],
): { html: string; files: Map<string, string> } {
  const files = new Map<string, string>()
  let html = ''
  for (const item of output) {
    if (item.type === 'asset') {
      const source =
        typeof item.source === 'string' ? item.source : new TextDecoder().decode(item.source)
      if (item.fileName.endsWith('.html')) html = source
      else files.set(item.fileName, source)
    } else {
      files.set(item.fileName, item.code)
    }
  }
  return { html, files }
}

/** dev 下按需临时构建一份（不落盘），保证分享的文件和当前代码一致 */
async function buildInMemory(): Promise<string> {
  const result = (await build({
    configFile: false,
    root: process.cwd(),
    mode: 'production',
    logLevel: 'error',
    plugins: [react(), tailwindcss()],
    build: { write: false, assetsInlineLimit: 0 },
  })) as Rollup.RollupOutput | Rollup.RollupOutput[]

  const runs = Array.isArray(result) ? result : [result]
  const { html, files } = collectOutput(runs.flatMap((run) => run.output))
  if (!html) throw new Error('没有拿到 index.html 产物')
  return inlineAssets(html, (file) => files.get(file))
}

export function singleFileShare(): Plugin {
  let cached: { mtime: number; html: string } | null = null

  return {
    name: 'mapf-single-file-share',

    configureServer(server) {
      // 源码一改就让缓存失效
      server.watcher.on('all', (_event, file) => {
        if (!file.includes('node_modules') && !file.includes(`${path.sep}dist${path.sep}`)) {
          cached = null
        }
      })

      const getHtml = async () => {
        const mtime = Date.now()
        if (!cached || mtime - cached.mtime > 15_000) {
          cached = { mtime, html: await buildInMemory() }
        }
        return cached.html
      }

      const serve = (res: import('node:http').ServerResponse, html: string) => {
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.setHeader('Cache-Control', 'no-store')
        res.end(html)
      }

      const fail = (res: import('node:http').ServerResponse, error: unknown) => {
        res.statusCode = 500
        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        res.end(`生成单文件失败：${String(error)}`)
      }

      server.middlewares.use(SHARE_PATH, (req, res) => {
        void (async () => {
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            res.statusCode = 405
            res.end('Method Not Allowed')
            return
          }
          try {
            serve(res, withSelfCapture(await getHtml()))
          } catch (error) {
            fail(res, error)
          }
        })()
      })

      server.middlewares.use(DEMO_PATH, (req, res) => {
        void (async () => {
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            res.statusCode = 405
            res.end('Method Not Allowed')
            return
          }
          try {
            serve(res, demoVariant(await getHtml()))
          } catch (error) {
            fail(res, error)
          }
        })()
      })
    },

    closeBundle() {
      const dist = path.resolve(process.cwd(), 'dist')
      const indexPath = path.join(dist, 'index.html')
      if (!fs.existsSync(indexPath)) return

      const html = fs.readFileSync(indexPath, 'utf8')
      const inlined = inlineAssets(html, (file) => {
        const target = path.join(dist, file)
        return fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : undefined
      })
      const single = withSelfCapture(inlined)
      fs.writeFileSync(path.join(dist, SHARE_FILE), single, 'utf8')
      const demo = demoVariant(inlined)
      fs.writeFileSync(path.join(dist, DEMO_FILE), demo, 'utf8')
      const kb = Math.round(Buffer.byteLength(single) / 1024)
      console.log(`\n  单文件离线版: dist/${SHARE_FILE} (${kb} kB)`)
      console.log(`  演示单文件:   dist/${DEMO_FILE} (${kb} kB，打开即自动播放)`)
    },
  }
}
