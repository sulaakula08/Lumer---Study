import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Tex } from '../components/Tex'

/* Small drawing kit shared by all video scenes. Every scene draws into an 800×450 board. */

export const W = 800
export const H = 450

export const ease = [0.22, 1, 0.36, 1] as const

/** Fades/slides children in once `on` is true. */
export function Show({ on, children, dy = 10, dx = 0, delay = 0, dur = 0.7 }: { on: boolean; children: ReactNode; dy?: number; dx?: number; delay?: number; dur?: number }) {
  return (
    <motion.g
      initial={false}
      animate={on ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, x: dx, y: dy }}
      transition={{ duration: dur, delay: on ? delay : 0, ease }}
      style={{ pointerEvents: 'none' }}
    >
      {children}
    </motion.g>
  )
}

/** A path that draws itself when `on`. */
export function Draw({ d, on, color = 'var(--c-fg)', w = 2.5, dur = 1.2, delay = 0, dash, fill = 'none' }: { d: string; on: boolean; color?: string; w?: number; dur?: number; delay?: number; dash?: string; fill?: string }) {
  return (
    <motion.path
      d={d}
      fill={fill}
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={dash}
      initial={false}
      animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
      transition={{ pathLength: { duration: dur, delay: on ? delay : 0, ease: 'easeInOut' }, opacity: { duration: 0.25, delay: on ? delay : 0 } }}
    />
  )
}

/** KaTeX placed on the board. (x, y) is the anchor; align picks which edge sits at x. */
export function TexAt({ x, y, tex, size = 26, align = 'middle', color = 'var(--c-fg)', w = 520 }: { x: number; y: number; tex: string; size?: number; align?: 'start' | 'middle' | 'end'; color?: string; w?: number }) {
  const left = align === 'start' ? x : align === 'end' ? x - w : x - w / 2
  const just = align === 'start' ? 'flex-start' : align === 'end' ? 'flex-end' : 'center'
  return (
    <foreignObject x={left} y={y - size * 1.1} width={w} height={size * 2.4} style={{ overflow: 'visible' }}>
      <div style={{ display: 'flex', justifyContent: just, alignItems: 'center', height: '100%', fontSize: size, color, whiteSpace: 'nowrap' }}>
        <Tex tex={tex} />
      </div>
    </foreignObject>
  )
}

export function Txt({ x, y, children, size = 18, color = 'var(--c-fg)', anchor = 'middle', weight = 500, serif = false, opacity = 1 }: { x: number; y: number; children: ReactNode; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end'; weight?: number; serif?: boolean; opacity?: number }) {
  return (
    <text x={x} y={y} fontSize={size} fill={color} textAnchor={anchor} fontWeight={weight} opacity={opacity} dominantBaseline="middle" className={serif ? 'font-serif' : 'ui'}>
      {children}
    </text>
  )
}

/** Title card used at the start of every video. */
export function TitleCard({ kicker, title, sub, color, on = true }: { kicker: string; title: string; sub?: string; color: string; on?: boolean }) {
  return (
    <g>
      <Show on={on} dy={0} dur={1}>
        <motion.circle cx={W / 2} cy={H / 2 - 10} r={150} fill={color} opacity={0.08} animate={{ r: [140, 160, 140] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }} />
      </Show>
      <Show on={on} delay={0.1}><Txt x={W / 2} y={150} size={15} color={color} weight={700}>{kicker.toUpperCase()}</Txt></Show>
      <Show on={on} delay={0.3}><Txt x={W / 2} y={205} size={44} serif weight={600}>{title}</Txt></Show>
      {sub && <Show on={on} delay={0.6}><Txt x={W / 2} y={262} size={18} color="var(--c-muted)">{sub}</Txt></Show>}
      <Show on={on} delay={0.9}>
        <motion.line x1={W / 2 - 60} x2={W / 2 + 60} y1={300} y2={300} stroke={color} strokeWidth={3} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: on ? 1 : 0 }} transition={{ duration: 1, delay: 1 }} />
      </Show>
    </g>
  )
}

/** Simple function graph frame. Returns helpers to map maths coords onto the board. */
export function frame(x0: number, x1: number, y0: number, y1: number, box = { l: 70, r: 730, t: 40, b: 410 }) {
  const X = (x: number) => box.l + ((x - x0) / (x1 - x0)) * (box.r - box.l)
  const Y = (y: number) => box.b - ((y - y0) / (y1 - y0)) * (box.b - box.t)
  const path = (f: (x: number) => number, from = x0, to = x1, n = 160) => {
    let d = ''
    for (let i = 0; i <= n; i++) {
      const x = from + ((to - from) * i) / n
      const y = Math.max(y0 - 50, Math.min(y1 + 50, f(x)))
      d += `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y(y).toFixed(1)}`
    }
    return d
  }
  return { X, Y, path, box }
}

export function Axes({ X, Y, x0, x1, y0, y1, ticks = true }: { X: (x: number) => number; Y: (y: number) => number; x0: number; x1: number; y0: number; y1: number; ticks?: boolean }) {
  const xs: number[] = []
  for (let i = Math.ceil(x0); i <= Math.floor(x1); i++) if (i) xs.push(i)
  return (
    <g stroke="var(--c-muted)" strokeWidth={1}>
      {xs.map((i) => <line key={'g' + i} x1={X(i)} x2={X(i)} y1={Y(y0)} y2={Y(y1)} stroke="var(--c-grid)" />)}
      <line x1={X(x0)} x2={X(x1)} y1={Y(0)} y2={Y(0)} strokeWidth={1.5} />
      <line x1={X(0)} x2={X(0)} y1={Y(y0)} y2={Y(y1)} strokeWidth={1.5} />
      {ticks && xs.map((i) => <text key={i} x={X(i)} y={Y(0) + 16} fontSize={11} fill="var(--c-muted)" stroke="none" textAnchor="middle" className="ui">{i}</text>)}
    </g>
  )
}

/** Glowing dot. */
export function Dot({ x, y, r = 7, color = 'var(--c-fg)', on = true, hollow = false }: { x: number; y: number; r?: number; color?: string; on?: boolean; hollow?: boolean }) {
  return (
    <motion.circle
      cx={x}
      cy={y}
      r={r}
      fill={hollow ? 'var(--c-panel)' : color}
      stroke={color}
      strokeWidth={hollow ? 2.5 : 0}
      initial={false}
      animate={{ scale: on ? 1 : 0, opacity: on ? 1 : 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
    />
  )
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (t: number) => t * t * (3 - 2 * t)
