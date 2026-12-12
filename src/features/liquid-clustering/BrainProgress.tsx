import { useEffect, useRef } from 'react'
import brainAsset from '../../assets/learning-brain.png'
import { MILESTONES, STAGE_WEIGHTS, type Stage, type weightedProgress } from './progress'

const WIDTH = 660
const HEIGHT = 440
const REGIONS = [
  { stage: 'read', label: 'Read', place: 'Front', color: '255,140,83', top: 41, bottom: 296,
    outline: 'M0 0 H291 C279 62 292 129 270 188 C251 229 206 238 202 313 H0 Z' },
  { stage: 'recall', label: 'Recall', place: 'Center', color: '80,226,224', top: 139, bottom: 340,
    outline: 'M270 188 C340 140 382 151 435 161 C505 173 556 207 660 190 V303 C595 327 530 304 475 302 C389 347 262 380 202 313 C206 238 251 229 270 188 Z' },
  { stage: 'reuse', label: 'Reuse', place: 'Top cortex', color: '165,245,104', top: 5, bottom: 211,
    outline: 'M291 0 H660 V190 C556 207 505 173 435 161 C382 151 340 140 270 188 C292 129 279 62 291 0 Z' },
] as const

const display = new Intl.NumberFormat('en', { maximumFractionDigits: 1 })
const belowFull = (value: number, complete: boolean) => display.format(complete ? 100 : Math.min(99.9, value))

function paint(canvas: HTMLCanvasElement, photo: HTMLImageElement, stages: Record<Stage, number>) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio))
  canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio))
  const context = canvas.getContext('2d')
  const layer = document.createElement('canvas')
  layer.width = WIDTH
  layer.height = HEIGHT
  const mask = layer.getContext('2d')
  if (!context || !mask) return
  context.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0)
  context.filter = 'brightness(.81) contrast(1.13)'
  context.drawImage(photo, 0, 0, WIDTH, HEIGHT)
  context.filter = 'none'
  for (const region of REGIONS) {
    const level = stages[region.stage]
    if (level === 0) continue
    const boundary = region.bottom - level * (region.bottom - region.top)
    mask.clearRect(0, 0, WIDTH, HEIGHT)
    mask.save()
    mask.clip(new Path2D(region.outline))
    const glow = mask.createLinearGradient(0, boundary - 16, 0, boundary + 25)
    glow.addColorStop(0, `rgba(${region.color},${level === 1 ? .66 : 0})`)
    glow.addColorStop(1, `rgba(${region.color},.78)`)
    mask.fillStyle = glow
    mask.fillRect(0, 0, WIDTH, HEIGHT)
    mask.restore()
    mask.globalCompositeOperation = 'destination-in'
    mask.drawImage(photo, 0, 0, WIDTH, HEIGHT)
    mask.globalCompositeOperation = 'source-over'
    context.globalCompositeOperation = 'screen'
    context.drawImage(layer, 0, 0)
  }
}

export function BrainProgress({ progress, title }: { progress: ReturnType<typeof weightedProgress>; title: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { read, recall, reuse } = progress.stages

  useEffect(() => {
    const target = canvas.current
    if (!target) return
    const photo = new Image()
    const draw = () => { if (photo.naturalWidth > 0) paint(target, photo, { read, recall, reuse }) }
    photo.addEventListener('load', draw)
    photo.src = brainAsset
    const observer = new ResizeObserver(draw)
    observer.observe(target)
    return () => { photo.removeEventListener('load', draw); observer.disconnect() }
  }, [read, recall, reuse])

  return (
    <section id="liquid-progress" tabIndex={-1} className="liquid-brain" aria-label={`${title} progress`}>
      <div className="liquid-brain-head">
        <div><h2>{title} progress</h2><strong className="liquid-score" role="status">{belowFull(progress.total, progress.complete)} / 100</strong></div>
        <span className="liquid-mastery" data-complete={progress.complete}>{progress.complete ? 'Fully learned' : 'In progress'}</span>
      </div>
      <canvas ref={canvas} width={WIDTH} height={HEIGHT} aria-hidden="true" />
      <dl className="liquid-stages">
        {REGIONS.map(({ stage, label, place }) => {
          const value = progress.stages[stage]
          const weight = STAGE_WEIGHTS[stage]
          return (
            <div className={`liquid-stage is-${stage}`} key={stage}>
              <dt>{label} <span>{place}</span></dt>
              <dd><strong>{belowFull(value * 100, value === 1)}%</strong> · {display.format(value * weight)}/{weight} pts</dd>
              <progress aria-label={`${label} region`} value={value} max={1} />
            </div>
          )
        })}
      </dl>
      <ol className="liquid-milestones" aria-label="Learning milestones">
        {MILESTONES.map((target) => {
          const reached = target === 100 ? progress.complete : progress.total >= target
          return <li key={target} data-reached={reached}><span aria-hidden="true">{reached ? '✓' : '·'}</span>{target}<span className="sr-only"> points {reached ? 'reached' : 'to reach'}</span></li>
        })}
      </ol>
    </section>
  )
}
