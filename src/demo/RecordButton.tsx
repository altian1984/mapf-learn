import { useEffect, useRef, useState } from 'react'
import { FILM, canRecord, recordScene, type Painter } from './film'

type Props = {
  /** 把第 t 秒的场景画到 canvas 上 */
  paint: Painter
  /** 场景总时长（秒） */
  duration: number
  /** 导出倍速：1 = 原速，1.5 = 视频里跑快一点、文件短一点 */
  speed?: number
  /** 下载文件名（不带后缀，后缀按浏览器能编的格式自动来） */
  fileName: string
  variant?: 'header' | 'inline'
  /** 开始录时通知外面：把页面上的播放先停掉，省点力气 */
  onStart?: () => void
  disabled?: boolean
}

/** 存到本地：Blob → a[download]，file:// 下也能用 */
function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

const STYLES = {  header: 'bg-coral px-3 py-1.5 font-mono text-xs tracking-wide text-paper transition-opacity hover:opacity-90 disabled:opacity-60',
  inline:
    'flex items-center gap-1.5 border border-coral/70 px-3 py-1.5 font-mono text-[13px] text-coral transition-colors hover:bg-coral/10 disabled:opacity-60',
}

export default function RecordButton({
  paint,
  duration,
  speed = 1,
  fileName,
  variant = 'inline',
  onStart,
  disabled = false,
}: Props) {
  const [phase, setPhase] = useState<'idle' | 'recording'>('idle')
  const [progress, setProgress] = useState({ ratio: 0, elapsed: 0, total: 0 })
  const [note, setNote] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const startedRef = useRef(false)

  const supported = canRecord()
  const seconds = Math.round(duration / speed)

  // 弹层挂好、canvas 到位之后才开录
  useEffect(() => {
    if (phase !== 'recording' || startedRef.current) return
    const canvas = canvasRef.current
    if (!canvas) return
    startedRef.current = true
    const controller = new AbortController()
    abortRef.current = controller

    recordScene(canvas, paint, {
      sceneSeconds: duration,
      speed,
      signal: controller.signal,
      onProgress: setProgress,
    })
      .then((film) => {
        if (film.blob.size === 0) throw new Error('编码出来是空文件，换个浏览器试试')
        save(film.blob, `${fileName}.${film.ext}`)
        setNote(`已保存 ${fileName}.${film.ext} · ${(film.blob.size / 1048576).toFixed(1)} MB`)
      })
      .catch((err: unknown) => {
        const aborted = err instanceof DOMException && err.name === 'AbortError'
        setNote(aborted ? '已取消录制' : `录制失败：${err instanceof Error ? err.message : String(err)}`)
      })
      .finally(() => {
        startedRef.current = false
        abortRef.current = null
        setPhase('idle')
      })
  }, [phase, paint, duration, speed, fileName])

  // 组件被卸载（切到另一个演示）时别把编码器吊在那儿
  useEffect(() => () => abortRef.current?.abort(), [])

  useEffect(() => {
    if (!note) return
    const timer = setTimeout(() => setNote(''), 7000)
    return () => clearTimeout(timer)
  }, [note])

  const start = () => {
    if (!supported || disabled) return
    setProgress({ ratio: 0, elapsed: 0, total: 0 })
    setNote('')
    onStart?.()
    setPhase('recording')
  }

  return (
    <>
      <button
        type="button"
        onClick={start}
        disabled={disabled || !supported || phase === 'recording'}
        title={
          supported
            ? `从头到尾录一遍，约 ${seconds} 秒，录完自动下载`
            : '这个浏览器不支持录像，换 Chrome / Edge 试试'
        }
        className={STYLES[variant]}
      >
        <span className="inline-flex items-center gap-1.5">
          <i aria-hidden className="inline-block h-2 w-2 rounded-full bg-current" />
          录成视频
        </span>
      </button>

      {phase === 'recording' ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-4">
          <div className="w-full max-w-xl border border-line bg-paper p-4 shadow-[0_24px_60px_rgba(15,61,62,0.35)]">
            <div className="flex items-baseline justify-between gap-3">
              <p className="flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-coral uppercase">
                <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-coral" />
                正在录制
              </p>
              <p className="font-mono text-[11px] text-muted">
                {FILM.width}×{FILM.height} · {FILM.fps}fps
              </p>
            </div>

            <canvas
              ref={canvasRef}
              width={FILM.width}
              height={FILM.height}
              className="mt-2.5 w-full border border-line bg-white"
              style={{ aspectRatio: `${FILM.width} / ${FILM.height}` }}
            />

            <div className="mt-3 h-1 w-full bg-line/50">
              <div
                className="h-full bg-coral"
                style={{ width: `${Math.round(progress.ratio * 100)}%`, transition: 'width 120ms linear' }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 font-mono text-[11.5px] text-muted">
              <span>
                {progress.elapsed.toFixed(1)} / {progress.total.toFixed(1)} s
              </span>
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="border border-line px-2.5 py-1 text-teal-soft transition-colors hover:border-teal hover:text-teal"
              >
                取消
              </button>
            </div>

            <p className="mt-2.5 text-[11.5px] leading-relaxed text-muted">
              录完自动下载，画面就是上面这块库区。录制期间别切走标签页——浏览器会给后台标签限帧。
            </p>
          </div>
        </div>
      ) : null}

      {note ? (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2">
          <p className="border border-line bg-paper px-3.5 py-2 font-mono text-[11.5px] text-ink shadow-[0_10px_30px_rgba(15,61,62,0.25)]">
            {note}
          </p>
        </div>
      ) : null}
    </>
  )
}
