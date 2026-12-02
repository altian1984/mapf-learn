/** 单文件里自带的「自身副本」，由 plugins/single-file-share.ts 在解析阶段写入 */
type SelfWindow = { __MAPF_SELF_HTML__?: string }

function selfCopy(): string | null {
  if (typeof window === 'undefined') return null
  const html = (window as unknown as SelfWindow).__MAPF_SELF_HTML__
  return typeof html === 'string' && html.length > 2000 ? html : null
}

/**
 * 取要下载的单文件 HTML。
 * 1) dev / 静态部署：向服务端要最新构建的那一份；
 * 2) 双击打开的离线副本（file:// 或部署里没有该文件）：fetch 拿不到，退回文件内自带的副本，
 *    这样「分享/下载」按钮在任何打开方式下都能用。
 */
export async function loadOffline(path: string): Promise<string> {
  const url = path.startsWith('/') ? path : `/${path}`
  try {
    const res = await fetch(url, { cache: 'no-store' })
    if (res.ok) {
      const text = await res.text()
      if (text.length > 2000) return text
    }
  } catch {
    // file:// 下 fetch 会直接抛错，继续走自带副本
  }
  const self = selfCopy()
  if (self) return self
  throw new Error(`拿不到 ${url}`)
}

/**
 * 往真正的 </body> 之前插一段脚本。
 * 必须取最后一处：文件里的 bundle 也含 </body> 字面量，插错位置会把代码改坏。
 */
export function injectBeforeBodyEnd(html: string, snippet: string): string {
  const at = html.lastIndexOf('</body>')
  if (at < 0) return `${html}\n${snippet}\n`
  return `${html.slice(0, at)}  ${snippet}\n${html.slice(at)}`
}
