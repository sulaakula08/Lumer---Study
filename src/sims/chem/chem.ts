import { ELEMENTS } from './elements'

/* Shared chemistry helpers: formula parsing, school molar masses, TeX, atom colours. */

/** Relative atomic masses as used in school problems (rounded). */
const SCHOOL: Record<string, number> = {
  H: 1, He: 4, Li: 7, Be: 9, B: 11, C: 12, N: 14, O: 16, F: 19, Ne: 20, Na: 23, Mg: 24, Al: 27, Si: 28, P: 31, S: 32,
  Cl: 35.5, Ar: 40, K: 39, Ca: 40, Cr: 52, Mn: 55, Fe: 56, Co: 59, Ni: 59, Cu: 64, Zn: 65, Br: 80, Ag: 108, I: 127, Ba: 137, Pb: 207, Hg: 201, Au: 197, Sn: 119,
}

export const Ar = (sym: string) => SCHOOL[sym] ?? +(ELEMENTS.find((e) => e.sym === sym)?.mass ?? NaN).toFixed(1)

/** Parse a formula like "Ca(OH)2", "CuSO4·5H2O" or "C2H5OH" into element counts. Charges ("SO4^2-") are ignored. */
export function parseFormula(f: string): Record<string, number> {
  const src = f.replace(/\^.*$/, '').replace(/\s/g, '')
  const out: Record<string, number> = {}
  const add = (into: Record<string, number>, from: Record<string, number>, k: number) => {
    for (const [s, n] of Object.entries(from)) into[s] = (into[s] ?? 0) + n * k
  }
  for (const [pi, part] of src.split(/[·*.]/).entries()) {
    const m = part.match(/^(\d+)(.*)$/)
    const mult = pi > 0 && m ? +m[1] : 1
    const body = pi > 0 && m ? m[2] : part
    let i = 0
    const group = (): Record<string, number> => {
      const acc: Record<string, number> = {}
      while (i < body.length && body[i] !== ')') {
        if (body[i] === '(' || body[i] === '[') {
          i++
          const inner = group()
          i++ // ')'
          add(acc, inner, num())
        } else {
          const mm = body.slice(i).match(/^[A-Z][a-z]?/)
          if (!mm) throw new Error(`Не понимаю символ «${body[i]}»`)
          i += mm[0].length
          if (!(mm[0] in SCHOOL) && !ELEMENTS.some((e) => e.sym === mm[0])) throw new Error(`Нет элемента «${mm[0]}»`)
          acc[mm[0]] = (acc[mm[0]] ?? 0) + num()
        }
      }
      return acc
    }
    const num = () => {
      const mm = body.slice(i).match(/^\d+/)
      if (!mm) return 1
      i += mm[0].length
      return +mm[0]
    }
    add(out, group(), mult)
  }
  return out
}

export function molarMass(f: string) {
  return Object.entries(parseFormula(f)).reduce((a, [s, n]) => a + Ar(s) * n, 0)
}

/** "H2SO4" → \mathrm{H_2SO_4}; "SO4^2-" → \mathrm{SO_4^{2-}}; "CuSO4·5H2O" keeps the dot. */
export function ftex(f: string) {
  const [body, charge] = f.split('^')
  const t = body.replace(/([A-Za-z)\]])(\d+)/g, "$1_{$2}").replace(/·/g, "\\cdot ")
  return `\\mathrm{${t}${charge ? `^{${charge}}` : ''}}`
}

/** CPK-like colours for atom spheres. */
export const ATOM_COLOR: Record<string, string> = {
  H: '#f1f3f5', C: '#3b3f47', N: '#3d6bd8', O: '#e0463a', F: '#8fd16a', Cl: '#3fb84a', Br: '#a33b2a', I: '#7b3fa0', S: '#e8c53a', P: '#f08a24',
  Na: '#8f62d6', K: '#7a4fc0', Ca: '#5f9e58', Mg: '#4fae6a', Al: '#b9a3a3', Fe: '#d87a3a', Cu: '#c9773d', Zn: '#8a90a8', Ag: '#c0c4cc', Ba: '#3faa9a', Pb: '#5c5f70', Mn: '#9c7ac9', Cr: '#8aa0b8',
}
export const atomColor = (s: string) => ATOM_COLOR[s] ?? '#c58ad6'

/** Format a number the Russian way with a given number of significant decimals. */
export const ru = (v: number, d = 2) => (Number.isFinite(v) ? (+v.toFixed(d)).toString().replace('.', ',') : '—')

export const NA = 6.02e23
export const VM = 22.4
export const F = 96485

/** Smallest integer coefficients (1..8) that balance the atoms, or null. */
export function balance(left: string[], right: string[]): number[] | null {
  const sp = [...left, ...right].map(parseFormula)
  const els = [...new Set(sp.flatMap((p) => Object.keys(p)))]
  const n = sp.length
  const k = Array(n).fill(1)
  const ok = () => els.every((e) => sp.reduce((a, p, i) => a + (i < left.length ? 1 : -1) * (p[e] ?? 0) * k[i], 0) === 0)
  // iterate by increasing total so the first hit is the smallest set
  for (let total = n; total <= n * 8; total++) {
    const rec = (i: number, left_: number): boolean => {
      if (i === n - 1) { if (left_ < 1 || left_ > 8) return false; k[i] = left_; return ok() }
      for (let v = 1; v <= Math.min(8, left_ - (n - 1 - i)); v++) { k[i] = v; if (rec(i + 1, left_ - v)) return true }
      return false
    }
    if (rec(0, total)) return [...k]
  }
  return null
}

/** TeX for a balanced equation. */
export function eqTex(left: string[], right: string[], k: number[], mark: Record<string, string> = {}, arrow = '\\rightarrow') {
  const t = (s: string, i: number) => (k[i] > 1 ? k[i] : '') + ftex(s) + (mark[s] ?? '')
  return left.map((s, i) => t(s, i)).join(' + ') + ` ${arrow} ` + right.map((s, i) => t(s, i + left.length)).join(' + ')
}
