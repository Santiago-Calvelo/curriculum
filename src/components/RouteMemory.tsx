import { useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { profile } from '../content/profile'
import { signalField } from '../interaction/signals'
import { getDestinations, useLanguage } from '../content/language'
import './route-memory.css'

const sections: Record<string, string> = {
  'sobre-mi': 'Sobre mí',
  capacidades: 'Capacidades',
  experiencia: 'Experiencia',
  formacion: 'Formación',
  creaciones: 'Creaciones',
  contacto: 'Contacto',
  'cv-completo': 'CV completo',
}
const projectNames: Record<string, string> = Object.fromEntries(profile.projects.map(project => [project.id, project.title]))
const RECENT_KEY = 'santiago-route-recent-v1'
const SAVED_KEY = 'santiago-route-saved-v1'
const isProject = (key: string) => key.startsWith('project:')
const identifier = (key: string) => key.slice(key.indexOf(':') + 1)
const label = (key: string, language: 'es' | 'en') => isProject(key)
  ? projectNames[identifier(key)]
  : Object.fromEntries(getDestinations(language).map(item => [item.id, item.title]))[identifier(key)] ?? (language === 'en' ? 'Full résumé' : 'CV completo')
const valid = (key: unknown): key is string => typeof key === 'string'
  && (key.startsWith('section:') && Object.hasOwn(sections, identifier(key))
    || key.startsWith('project:') && Object.hasOwn(projectNames, identifier(key)))
const sectionKey = (destination: string) => Object.hasOwn(sections, destination) ? `section:${destination}` : null

function readRoutes(key: string, limit: number) {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(value) ? [...new Set(value.filter(valid))].slice(0, limit) : []
  } catch { return [] }
}

function writeRoutes(key: string, values: string[]) {
  try { localStorage.setItem(key, JSON.stringify(values)); return true }
  catch { return false }
}

/** A local record of actual navigation. Only validated destination IDs persist. */
export default function RouteMemory({ destination }: { destination: string }) {
  const language = useLanguage()
  const en = language === 'en'
  const text = en
    ? { route: 'Your path', close: 'Close path', saved: 'Saved', recent: 'Recent', empty: 'Your path begins when you choose a destination.', remove: 'Remove shortcut to', savedStatus: 'Shortcut saved in this browser.', temporaryStatus: 'Shortcut available while this page is open.', removedStatus: 'Shortcut removed.', removeTempStatus: 'Removed from this page; browser storage could not be updated.', savedAlready: 'already saved', save: 'Save this destination', savedDestination: 'Destination saved', makeRoom: 'Remove a shortcut to save another.', note: 'Only stored in this browser.' }
    : { route: 'Tu recorrido', close: 'Cerrar recorrido', saved: 'Guardados', recent: 'Recientes', empty: 'Tu recorrido empieza al elegir un destino.', remove: 'Quitar atajo a', savedStatus: 'Atajo guardado en este navegador.', temporaryStatus: 'Atajo disponible mientras esta página esté abierta.', removedStatus: 'Atajo eliminado.', removeTempStatus: 'Quitado de esta página; no se pudo actualizar el navegador.', savedAlready: 'ya está guardado', save: 'Guardar este destino', savedDestination: 'Destino guardado', makeRoom: 'Quitá un atajo para guardar otro.', note: 'Sólo se guarda en este navegador.' }
  const [open, setOpen] = useState(false)
  const [recent, setRecent] = useState(() => readRoutes(RECENT_KEY, 6))
  const [saved, setSaved] = useState(() => readRoutes(SAVED_KEY, 4))
  const [current, setCurrent] = useState<string | null>(() => sectionKey(destination))
  const [arrival, setArrival] = useState(0)
  const [status, setStatus] = useState('')
  const wrapper = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panelHeading = useRef<HTMLHeadingElement>(null)
  const projectFrame = useRef(0)

  const remember = (key: string) => {
    setCurrent(key)
    setRecent(previous => {
      if (previous[0] === key) return previous
      return [key, ...previous.filter(item => item !== key)].slice(0, 6)
    })
    setStatus('')
    setArrival(value => value + 1)
  }

  useEffect(() => {
    const key = sectionKey(destination)
    if (key) remember(key)
    else { setCurrent(null); setStatus('') }
  }, [destination])

  useEffect(() => { writeRoutes(RECENT_KEY, recent) }, [recent])

  useEffect(() => {
    const project = (event: Event) => {
      const id = (event as CustomEvent<{ projectId?: string }>).detail?.projectId
      if (typeof id === 'string' && Object.hasOwn(projectNames, id)) remember(`project:${id}`)
    }
    window.addEventListener('cv-project', project)
    return () => {
      window.removeEventListener('cv-project', project)
      cancelAnimationFrame(projectFrame.current)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const focusFrame = requestAnimationFrame(() => panelHeading.current?.focus({ preventScroll: true }))
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target)) setOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      trigger.current?.focus({ preventScroll: true })
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape, true)
    return () => {
      cancelAnimationFrame(focusFrame)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape, true)
    }
  }, [open])

  const navigate = (key: string, event: MouseEvent<HTMLAnchorElement>) => {
    const projectId = isProject(key) ? identifier(key) : undefined
    signalField('navigate', event.currentTarget, projectId)
    if (projectId) {
      event.preventDefault()
      try { sessionStorage.setItem('santiago-project-focus', projectId) } catch { /* The event also supports a storage-free visit. */ }
      window.location.hash = 'creaciones'
      cancelAnimationFrame(projectFrame.current)
      // The destination may mount a new project reader. Dispatch after its
      // hash transition commits, including when session storage is blocked.
      projectFrame.current = requestAnimationFrame(() => {
        projectFrame.current = requestAnimationFrame(() => {
          window.dispatchEvent(new CustomEvent('cv-open-project', { detail: { projectId } }))
        })
      })
    }
    setOpen(false)
  }

  const save = (element: HTMLButtonElement) => {
    if (!current || saved.includes(current) || saved.length >= 4) return
    const next = [...saved, current]
    const persisted = writeRoutes(SAVED_KEY, next)
    setSaved(next)
    setStatus(persisted ? text.savedStatus : text.temporaryStatus)
    signalField('save', element, isProject(current) ? identifier(current) : undefined)
    setArrival(value => value + 1)
  }

  const remove = (key: string) => {
    const next = saved.filter(item => item !== key)
    const persisted = writeRoutes(SAVED_KEY, next)
    setSaved(next)
    setStatus(persisted ? text.removedStatus : text.removeTempStatus)
  }

  const close = () => {
    setOpen(false)
    trigger.current?.focus({ preventScroll: true })
  }
  const recentOnly = recent.filter(key => !saved.includes(key))
  const alreadySaved = current !== null && saved.includes(current)
  const full = saved.length >= 4

  return <div className="route-memory" ref={wrapper} data-open={open} onBlur={event => {
    if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
  }}>
    <button ref={trigger} className="route-memory-toggle" aria-label={text.route} aria-expanded={open} aria-controls="route-memory-panel" aria-haspopup="dialog" title={text.route} onClick={() => setOpen(value => !value)}>
      <svg key={arrival} className={`route-memory-glyph${arrival ? ' has-arrived' : ''}`} viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path d="M5 19 12 7l10 5-5 10L5 19Z" />
        <path d="m12 7 5 15" />
        <circle cx="5" cy="19" r="1.7" /><circle cx="12" cy="7" r="2" /><circle cx="22" cy="12" r="1.5" /><circle cx="17" cy="22" r="1.2" />
      </svg>
      <span>{en ? 'Path' : 'Recorrido'}</span>
    </button>
    {open && <div className="route-memory-panel" id="route-memory-panel" role="dialog" aria-modal="false" aria-labelledby="route-memory-title">
      <div className="route-memory-heading"><h2 id="route-memory-title" ref={panelHeading} tabIndex={-1}>{text.route}</h2><button className="route-memory-close" aria-label={text.close} onClick={close}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg></button></div>
      {saved.length > 0 && <section className="route-memory-group" aria-labelledby="route-memory-saved"><h3 id="route-memory-saved">{text.saved}</h3><ul>{saved.map(key => <li key={key}><a href={isProject(key) ? '#creaciones' : `#${identifier(key)}`} onClick={event => navigate(key, event)}><i aria-hidden="true" /><span>{label(key, language)}</span></a><button className="route-memory-remove" aria-label={`${text.remove} ${label(key, language)}`} onClick={() => remove(key)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10h10" /></svg></button></li>)}</ul></section>}
      {recentOnly.length > 0 && <section className="route-memory-group" aria-labelledby="route-memory-recent"><h3 id="route-memory-recent">{text.recent}</h3><ul>{recentOnly.map(key => <li key={key}><a href={isProject(key) ? '#creaciones' : `#${identifier(key)}`} onClick={event => navigate(key, event)}><i aria-hidden="true" /><span>{label(key, language)}</span></a></li>)}</ul></section>}
      {saved.length === 0 && recentOnly.length === 0 && <p className="route-memory-empty">{text.empty}</p>}
      {current && <div className="route-memory-save"><button disabled={alreadySaved || full} aria-label={alreadySaved ? `${label(current, language)} ${text.savedAlready}` : `${text.save}: ${label(current, language)}`} onClick={event => save(event.currentTarget)}>{alreadySaved ? text.savedDestination : text.save}<span aria-hidden="true">{alreadySaved ? '✓' : '+'}</span></button>{full && !alreadySaved && <p>{text.makeRoom}</p>}</div>}
      <p className="route-memory-status" role="status">{status}</p>
      <p className="route-memory-note">{text.note}</p>
    </div>}
  </div>
}
