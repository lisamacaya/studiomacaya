import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { designs, groups, imagePath, type Design } from './designs'
import { descriptions } from './descriptions'
import './review.css'

type View = 'all' | 'favorites' | 'shared'
const favoritesKey = 'macaya.review.favorites'
const positionKey = 'macaya.review.position'
const galleryUrl = location.origin + '/review/'

function parseCodes(value: string | null) {
  const requested = new Set(value?.split(','))
  return new Set(designs.filter(d => requested.has(d.code)).map(d => d.code))
}

function readLocal(key: string) {
  try { return localStorage.getItem(key) } catch { return null }
}

function readShared() {
  return parseCodes(new URLSearchParams(location.hash.slice(1)).get('picks'))
}

function Icon({ name }: { name: 'heart' | 'share' | 'close' | 'prev' | 'next' | 'down' | 'expand' }) {
  const paths = {
    heart: 'M20.8 5.8C18.6 3.4 14.6 3.4 12 6.5 9.4 3.4 5.4 3.4 3.2 5.8c-2.4 2.6-1.8 6.3.5 8.6L12 22l8.3-7.6c2.3-2.3 2.9-6 .5-8.6Z',
    share: 'M12 15V2m-5 5 5-5 5 5M5 10H3v11h18V10h-2',
    close: 'M5 5l14 14M5 19 19 5',
    prev: 'M21 12H3m8-8-8 8 8 8',
    next: 'M3 12h18m-8-8 8 8-8 8',
    down: 'm6 9 6 6 6-6',
    expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  }
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" stroke="currentColor"
    strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" fill="none">
    <path d={paths[name]} />
  </svg>
}

function Dialog({ label, close, children }: { label: string, close: () => void, children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} aria-label={label} onCancel={close}
    onClick={e => { if (e.target === ref.current) close() }}>
    {children}
  </dialog>
}

function Share({ picks, close }: { picks: Set<string>, close: () => void }) {
  const [status, setStatus] = useState('')
  const [shortlist, setShortlist] = useState(picks.size > 0)
  const input = useRef<HTMLInputElement>(null)
  const link = galleryUrl + (shortlist ? '#picks=' + [...picks].join(',') : '')
  const title = shortlist ? 'My Studio Macaya favorites' : 'Studio Macaya website openings'
  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setStatus('Link copied')
    } catch {
      input.current?.select()
      setStatus('Select Copy on your device to copy the link.')
    }
  }
  async function share() {
    try { await navigator.share({ title, url: link }) }
    catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setStatus('Use Copy link instead.')
    }
  }
  return <Dialog label="Share designs" close={close}>
    <div className="share-panel">
      <button className="icon close" aria-label="Close" onClick={close}><Icon name="close" /></button>
      <h2>Share designs</h2>
      {picks.size > 0 && <div className="share-options" onChange={() => setStatus('')}>
        <label><input type="radio" name="scope" checked={shortlist} onChange={() => setShortlist(true)} /> My favorites ({picks.size})</label>
        <label><input type="radio" name="scope" checked={!shortlist} onChange={() => setShortlist(false)} /> All designs</label>
      </div>}
      <p>{shortlist
        ? 'This link opens your current picks. Later changes stay on this device.'
        : 'This link opens all 77 designs without sharing your favorites.'}</p>
      <input ref={input} aria-label="Review link" type="url" value={link} readOnly onFocus={e => e.target.select()} />
      <div className="actions">
        <button className="primary" onClick={copy}>Copy link</button>
        {typeof navigator.share === 'function' && <button className="secondary" onClick={share}>
          <Icon name="share" /> Share via…
        </button>}
      </div>
      <p role="status">{status}</p>
    </div>
  </Dialog>
}

function Viewer({ start, items, close, heart }: {
  start: Design, items: Design[], close: () => void, heart: (design: Design) => ReactNode
}) {
  const [index, setIndex] = useState(items.indexOf(start))
  const [zoom, setZoom] = useState(false)
  const image = items[index]
  const pane = useRef<HTMLDivElement>(null)
  const touch = useRef(0)
  function step(delta: number) {
    setZoom(false)
    setIndex(current => (current + delta + items.length) % items.length)
  }
  useLayoutEffect(() => {
    const el = pane.current!
    el.scrollTo((el.scrollWidth - el.clientWidth) / 2, (el.scrollHeight - el.clientHeight) / 2)
  }, [index, zoom])
  return <Dialog label="Enlarged design" close={close}>
    <div className="viewer" onKeyDown={e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        step(e.key === 'ArrowLeft' ? -1 : 1)
      }
    }}>
      <div className="viewer-top">
        <strong aria-live="polite">{image.code} {image.title}</strong>
        {heart(image)}
        <button className="icon" aria-label="Close" onClick={close}><Icon name="close" /></button>
      </div>
      <div ref={pane} className={'pane' + (zoom ? ' zoom' : '')}
        onTouchStart={e => { touch.current = e.touches[0].clientX }}
        onTouchEnd={e => {
          const diff = e.changedTouches[0].clientX - touch.current
          if (!zoom && Math.abs(diff) > 65) step(diff < 0 ? 1 : -1)
        }}>
        <button onClick={() => setZoom(!zoom)} aria-label={zoom ? 'Fit image' : 'Zoom in'}>
          <img src={imagePath(image.code)} width={image.width} height={image.height} alt={descriptions[image.code]} />
        </button>
      </div>
      <div className="viewer-bottom">
        <button className="icon" aria-label="Previous design" disabled={items.length < 2} onClick={() => step(-1)}><Icon name="prev"/></button>
        <span>{index + 1} of {items.length}</span>
        <button onClick={() => setZoom(!zoom)}>{zoom ? 'Fit to screen' : 'Zoom in'}</button>
        <button className="icon" aria-label="Next design" disabled={items.length < 2} onClick={() => step(1)}><Icon name="next"/></button>
      </div>
    </div>
  </Dialog>
}

export function Gallery() {
  const [picks, setPicks] = useState(() => parseCodes(readLocal(favoritesKey)))
  const [shared, setShared] = useState(readShared)
  const [view, setView] = useState<View>(shared.size ? 'shared' : 'all')
  const [viewer, setViewer] = useState<{ start: Design, items: Design[] } | null>(null)
  const [sharing, setSharing] = useState(false)
  const [temporary, setTemporary] = useState(false)
  const allPosition = useRef(Number(readLocal(positionKey)) || 0)
  const selected = view === 'shared' ? shared : picks
  const items = view === 'all' ? designs : designs.filter(d => selected.has(d.code))

  useLayoutEffect(() => {
    if (view !== 'all') {
      window.scrollTo(0, 0)
      return
    }
    history.scrollRestoration = 'manual'
    window.scrollTo(0, allPosition.current)
    function save() {
      allPosition.current = window.scrollY
      try { localStorage.setItem(positionKey, String(window.scrollY)) } catch { /* Storage is optional. */ }
    }
    document.addEventListener('visibilitychange', save)
    window.addEventListener('pagehide', save)
    return () => {
      document.removeEventListener('visibilitychange', save)
      window.removeEventListener('pagehide', save)
    }
  }, [view])

  useEffect(() => {
    function updateShared() {
      const incoming = readShared()
      setShared(incoming)
      setView(incoming.size ? 'shared' : 'all')
      setViewer(null)
      setSharing(false)
    }
    window.addEventListener('hashchange', updateShared)
    return () => window.removeEventListener('hashchange', updateShared)
  }, [])

  function changeView(next: View) {
    if (view === 'all') allPosition.current = window.scrollY
    setView(next)
  }

  function toggle(code: string) {
    const next = new Set(picks)
    if (next.has(code)) next.delete(code)
    else next.add(code)
    setPicks(next)
    try { localStorage.setItem(favoritesKey, [...next].join(',')) }
    catch { setTemporary(true) }
  }

  function heart(d: Design) {
    return <button className="icon heart" aria-pressed={picks.has(d.code)}
      aria-label={'Favorite ' + d.code} onClick={() => toggle(d.code)}><Icon name="heart" /></button>
  }

  function card(d: Design) {
    return <figure key={d.code}>
      <button className="preview" aria-label={'Enlarge ' + d.code} aria-description={descriptions[d.code]} onClick={() => setViewer({ start: d, items })}>
        <img src={imagePath(d.code)} width={d.width} height={d.height} alt={descriptions[d.code]} loading="lazy"/>
        <span><Icon name="expand"/></span>
      </button>
      <figcaption><b>{d.code}</b>{d.title}{heart(d)}</figcaption>
    </figure>
  }
  return <>
    <header>
      <img src="/logos/logo-principal-musgo.svg" alt="Studio Macaya" width="156" height="43" />
      <h1>Website openings</h1>
      <p>Tap a design to enlarge it. Save your favorites with the heart, then share your picks.</p>
    </header>
    <div className="toolbar">
      <nav aria-label="Design collections">
        <button aria-pressed={view === 'all'} onClick={() => changeView('all')}>All <span>{designs.length}</span></button>
        <button aria-pressed={view === 'favorites'} onClick={() => changeView('favorites')}>Favorites <span>{picks.size}</span></button>
        {shared.size > 0 && <button aria-pressed={view === 'shared'} onClick={() => changeView('shared')}>Shared <span>{shared.size}</span></button>}
      </nav>
      <button className="primary share" aria-label="Share designs" onClick={() => setSharing(true)}>
        <Icon name="share"/><span>Share</span>
      </button>
    </div>
    <main>
      {temporary && <p role="alert">Favorites are temporary on this device. Copy your link before closing the page.</p>}
      {view === 'all' ? groups.map((group, index) =>
        <section key={group.title} id={'group-' + index}>
          <div className="heading">
            <h2 tabIndex={-1}>{group.title}</h2>
            <label className="jump">Jump to <Icon name="down" />
              <select aria-label="Jump to section" value="" onChange={e => {
                const target = document.getElementById(e.target.value)
                target?.scrollIntoView()
                target?.querySelector('h2')?.focus({ preventScroll: true })
              }}>
                <option value="" disabled>Choose a section</option>
                {groups.map((g, i) => <option key={g.title} value={'group-' + i}>{g.title}</option>)}
              </select>
            </label>
          </div>
          <div className="grid">{group.designs.map(card)}</div>
        </section>
      ) : <section>
        <h2>{view === 'shared' ? 'Shared favorites' : 'Your favorites'}</h2>
        <p className="hint">{view === 'shared'
          ? 'Tap a heart to save a shared design to your own favorites.'
          : picks.size ? 'Saved in this browser. Share your list to open it elsewhere.' : 'Heart a design to see it here.'}</p>
        {items.length > 0 ? <div className="grid">{items.map(card)}</div>
          : <button className="secondary" onClick={() => changeView('all')}>Browse designs</button>}
      </section>}
    </main>
    <footer>
      <button onClick={() => window.scrollTo(0, 0)}>Back to top</button>
      <details>
        <summary>Image credits</summary>
        <p>Design studies only. Photographs and project names are illustrative.</p>
        <p>2D · <a href="https://commons.wikimedia.org/wiki/File:Portland_Women%27s_Forum_State_Scenic_Viewpoint_October_2019_panorama.jpg">Columbia River Gorge</a> by King of Hearts, cropped and tinted. <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>
        <p>2G · <a href="https://commons.wikimedia.org/wiki/File:Bremen_staatsarchiv_persischer_travertin_70x70_20141109_bg_1.jpg">Persian travertine</a> by Blutgretchen, cropped. <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a></p>
        <p>3I · <a href="https://commons.wikimedia.org/wiki/File:Vavona-Maser_Holz.JPG">Redwood burl</a> by Philipp Zinger, cropped and darkened. <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>
      </details>
    </footer>
    {viewer && <Viewer {...viewer} heart={heart} close={() => setViewer(null)} />}
    {sharing && <Share picks={picks} close={() => setSharing(false)} />}
  </>
}

createRoot(document.getElementById('root')!).render(<Gallery />)
