import katex from 'katex'
import { Fragment, useMemo } from 'react'

export function Tex({ tex, block = false }: { tex: string; block?: boolean }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, { displayMode: block, throwOnError: false, strict: 'ignore' })
    } catch {
      return tex
    }
  }, [tex, block])
  return block ? (
    <div className="katex-block" dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <span dangerouslySetInnerHTML={{ __html: html }} />
  )
}

/** Text with $inline$, $$display$$ math and **bold**. */
export function Rich({ text, className }: { text: string; className?: string }) {
  const parts = useMemo(() => {
    const out: { t: 'txt' | 'im' | 'dm'; v: string }[] = []
    const re = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g
    let last = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(text))) {
      if (m.index > last) out.push({ t: 'txt', v: text.slice(last, m.index) })
      if (m[1] !== undefined) out.push({ t: 'dm', v: m[1] })
      else out.push({ t: 'im', v: m[2] })
      last = re.lastIndex
    }
    if (last < text.length) out.push({ t: 'txt', v: text.slice(last) })
    return out
  }, [text])

  return (
    <div className={className}>
      {parts.map((p, i) =>
        p.t === 'dm' ? (
          <Tex key={i} tex={p.v} block />
        ) : p.t === 'im' ? (
          <Tex key={i} tex={p.v} />
        ) : (
          <Fragment key={i}>{bold(p.v)}</Fragment>
        ),
      )}
    </div>
  )
}

function bold(s: string) {
  const bits = s.split(/\*\*(.+?)\*\*/g)
  return bits.map((b, i) => (i % 2 ? <strong key={i} className="font-semibold text-fg">{b}</strong> : <Fragment key={i}>{b}</Fragment>))
}
