import { useEffect, useLayoutEffect, useRef, type CSSProperties, type RefObject } from 'react'
import { LOGO_MACAYA, LOGO_RULE, LOGO_STUDIO, LOGO_VIEWBOX } from './logo-paths'
import './Hero.css'

const heroHeadline = 'The spaces we inhabit shape who we become.'

function InlineLogo() {
  return (
    <svg className="hero-mark" viewBox={LOGO_VIEWBOX} role="img" aria-label="Studio Macaya">
      <g>
        {LOGO_STUDIO.map((d) => (
          <path key={d.slice(0, 12)} d={d} />
        ))}
      </g>
      <rect {...LOGO_RULE} />
      <g>
        {LOGO_MACAYA.map((d) => (
          <path key={d.slice(0, 12)} d={d} />
        ))}
      </g>
    </svg>
  )
}

/* Headline split into words so each can rise out of its own mask. */
function Headline() {
  return (
    <h1 id="hero-title" aria-label={heroHeadline}>
      {heroHeadline.split(' ').map((w, i) => (
        <span key={i} className="hero-word" style={{ '--i': i } as CSSProperties}>
          {i > 0 && ' '}
          <span>{w}</span>
        </span>
      ))}
    </h1>
  )
}

/*
 * Drives `--p` (0 → 1) from the page scroll on browsers without CSS
 * scroll-driven animations. Where they are supported the CSS does this on
 * the compositor and this hook does nothing.
 */
function useScrollProgress(ref: RefObject<HTMLElement | null>, distanceVh: number) {
  useEffect(() => {
    const el = ref.current
    if (!el || CSS.supports('animation-timeline: scroll()')) return
    if (!document.documentElement.classList.contains('do-anim')) return

    let frame = 0
    const update = () => {
      frame = 0
      const distance = (window.innerHeight * distanceVh) / 100
      const p = Math.min(1, Math.max(0, window.scrollY / distance))
      el.style.setProperty('--p', p.toFixed(4))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [ref, distanceVh])
}

const PORTAL_DISTANCE_VH = 90

export function Hero({ logoRef }: { logoRef: RefObject<HTMLDivElement | null> }) {
  const ref = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const windowRef = useRef<HTMLDivElement>(null)
  useScrollProgress(ref, PORTAL_DISTANCE_VH)

  // Measure the empty window to position the photograph before it expands.
  useLayoutEffect(() => {
    const section = ref.current
    const stage = stageRef.current
    const win = windowRef.current
    if (!section || !stage || !win) return

    const measure = () => {
      const s = stage.getBoundingClientRect()
      const w = win.getBoundingClientRect()
      section.style.setProperty('--stage-height', `${s.height}px`)
      section.style.setProperty('--top0', `${w.top - s.top}px`)
      section.style.setProperty('--bottom0', `${s.bottom - w.bottom}px`)
      section.style.setProperty('--side0', `${w.left - s.left}px`)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(stage)
    ro.observe(win)
    return () => ro.disconnect()
  }, [])

  return (
    <section ref={ref} className="hero" aria-labelledby="hero-title">
      {/* Not sticky: tells the header when the big logo has effectively gone. */}
      <div className="hero-sentinel" ref={logoRef} aria-hidden="true" />
      <div ref={stageRef} className="hero-stage">
        <figure className="hero-figure" aria-hidden="true">
          <img src="/portfolio/kitchen.jpg" alt="" decoding="async" fetchPriority="high" />
        </figure>
        <div className="hero-logo">
          <InlineLogo />
        </div>
        <div ref={windowRef} className="hero-window" aria-hidden="true" />
        <div className="hero-copy">
          <p className="hero-location">Interior Design in Vancouver, Washington</p>
          <Headline />
          <div className="hero-links">
            <a href="#lisa">Meet Lisa</a>
            <a href="#contact">Begin a conversation</a>
          </div>
        </div>
      </div>
    </section>
  )
}
