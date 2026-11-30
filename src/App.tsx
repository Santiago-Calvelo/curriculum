import { useEffect, useMemo, useRef, useState } from 'react'
import type { FocusEvent } from 'react'
import Field from './visual/Field'
import Icon from './components/Icon'
import SectionContent, { cvUrl } from './components/SectionContent'
import { destinationIds, getDestinations, getWords, LanguageContext } from './content/language'
import { usePreferences } from './hooks/usePreferences'
import type { ThemeChoice } from './hooks/usePreferences'
import RouteMemory from './components/RouteMemory'

function currentDestination() {
  const id = window.location.hash.slice(1)
  return destinationIds.includes(id as typeof destinationIds[number]) || id === 'cv-completo' ? id : 'inicio'
}

function fieldFocus(event: FocusEvent<HTMLAnchorElement>) {
  const box = event.currentTarget.getBoundingClientRect()
  window.dispatchEvent(new CustomEvent('field-focus', { detail: { x: (box.left + box.width / 2) / window.innerWidth, y: (box.top + box.height / 2) / window.innerHeight } }))
}

export default function App() {
  const preferences = usePreferences()
  const [language, setLanguage] = useState<'es' | 'en'>(() => {
    try { return localStorage.getItem('santiago-language') === 'en' ? 'en' : 'es' } catch { return 'es' }
  })
  const words = getWords(language)
  const destinations = useMemo(() => getDestinations(language), [language])
  const [destination, setDestination] = useState(currentDestination)
  const heading = useRef<HTMLHeadingElement>(null)
  const returnTarget = useRef<HTMLElement | null>(null)
  const initialized = useRef(false)
  const reading = destination !== 'inicio'
  const complete = destination === 'cv-completo'
  const selected = destinations.find((item) => item.id === destination)

  useEffect(() => {
    const change = () => {
      if (currentDestination() !== 'inicio' && document.activeElement instanceof HTMLElement && document.querySelector('.is-presence')) {
        returnTarget.current = document.activeElement
      }
      setDestination(currentDestination())
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])

  useEffect(() => {
    document.title = reading ? `${complete ? words.fullCv : selected?.title} · Santiago Calvelo` : words.title
    document.documentElement.lang = language
  }, [reading, complete, selected, words, language])

  useEffect(() => {
    if (reading) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      heading.current?.focus({ preventScroll: true })
    } else if (initialized.current) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      if (returnTarget.current?.isConnected) returnTarget.current.focus({ preventScroll: true })
      else document.querySelector<HTMLAnchorElement>('.portal')?.focus({ preventScroll: true })
    }
    initialized.current = true
  }, [destination, reading])

  useEffect(() => {
    try { localStorage.setItem('santiago-language', language) } catch { /* Language remains usable without storage. */ }
  }, [language])

  useEffect(() => {
    if (!reading) return
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') window.location.hash = 'inicio'
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [reading])

  const themeButtons: { value: ThemeChoice, label: string, icon: 'sun' | 'moon' | 'system' }[] = [
    { value: 'light', label: words.light, icon: 'sun' },
    { value: 'dark', label: words.dark, icon: 'moon' },
    { value: 'system', label: words.system, icon: 'system' },
  ]

  return <LanguageContext.Provider value={language}><div data-section={destination} data-motion={preferences.paused || preferences.reducedMotion ? 'still' : 'reactive'} className={`experience ${reading ? 'is-reading' : 'is-presence'} ${complete ? 'is-complete' : ''} ${destination === 'creaciones' ? 'is-creations' : ''}`}>
    <a className="skip-link" href="#cv-completo">{words.skip}</a>
    <Field composition={destination} theme={preferences.theme} reading={reading} creations={destination === 'creaciones'} reducedMotion={preferences.reducedMotion} paused={preferences.paused} />
    <header className="site-header">
      <div className="header-origin">{reading
        ? <a className="back-link" href="#inicio" aria-label={words.back}><Icon name="back" /><span>{words.back}</span></a>
        : <a className="wordmark" href="#inicio" aria-label={words.home}>{words.home}</a>}<RouteMemory destination={destination} /></div>
      <div className="header-controls">
        <a className="download-link" href={cvUrl} download><span>{words.download}</span><Icon name="download" /></a>
        <div className="header-preferences">
          <div className="language-switch" role="group" aria-label={language === 'es' ? 'Seleccionar idioma' : 'Choose language'}>
            {([['es', 'ES', 'Español'], ['en', 'EN', 'English']] as const).map(([value, label, name]) => <button key={value} type="button" className="language-choice" aria-label={name} title={name} aria-pressed={language === value} onClick={() => setLanguage(value)}>{label}</button>)}
          </div>
          <span className="preference-divider" aria-hidden="true" />
          <div className="theme-controls" role="group" aria-label={words.appearance}>{themeButtons.map((item) => <button key={item.value} className="icon-button" aria-label={item.label} title={item.label} aria-pressed={preferences.choice === item.value} onClick={() => preferences.setChoice(item.value)}><Icon name={item.icon} /></button>)}</div>
        </div>
        <button className="icon-button motion-control" aria-label={preferences.paused ? words.resume : words.pause} title={preferences.reducedMotion ? words.reduced : preferences.paused ? words.resume : words.pause} aria-pressed={preferences.paused} disabled={preferences.reducedMotion} onClick={() => preferences.setPaused(!preferences.paused)}><Icon name={preferences.paused || preferences.reducedMotion ? 'play' : 'pause'} /></button>
      </div>
    </header>

    {!reading ? <main className="presence" id="contenido">
      <div className="introduction">
        <h1>Santiago<span className="name-dot" aria-hidden="true">.</span></h1>
        <p className="profession">{words.profession}</p>
        <p className="intro-description">{words.intro}</p>
        <a className="github-profile" href="https://github.com/Santiago-Calvelo" target="_blank" rel="noreferrer" aria-label="Abrir perfil de GitHub de Santiago Calvelo">
          <Icon name="github" /><span>GitHub</span>
        </a>
      </div>
      <div className="portals" aria-label={words.explore}>
        <a className="portal portal-explore" href="#sobre-mi" onFocus={fieldFocus}><span className="portal-orbit" aria-hidden="true"><i /></span><span className="portal-name">{words.about}</span></a>
        <a className="portal portal-discover" href="#creaciones" onFocus={fieldFocus}><span className="portal-orbit" aria-hidden="true"><i /></span><span className="portal-name">{words.projects}</span></a>
      </div>
    </main> : <main className="reading-region" id="contenido">
      <div className="reading-heading"><h1 ref={heading} tabIndex={-1}>{complete ? words.fullCv : selected?.title}<span className="name-dot" aria-hidden="true">.</span></h1></div>
      {complete ? <div className="complete-content">{destinations.map((item) => <section className="complete-section" key={item.id} aria-labelledby={`complete-${item.id}`}><h2 id={`complete-${item.id}`}>{item.title}</h2><SectionContent id={item.id} expanded /></section>)}</div> : selected && <article className="reading-content" aria-label={selected.title}><SectionContent key={selected.id} id={selected.id} /></article>}
    </main>}

    <nav className="spatial-navigation" aria-label={words.nav}>
      <svg className="navigation-thread" viewBox="0 0 1200 70" preserveAspectRatio="none" aria-hidden="true"><path d="M0 35C40 35 60 20 100 35S240 50 300 35S440 20 500 35S640 50 700 35S840 20 900 35S1040 50 1100 35S1170 38 1200 35" /></svg>
      {destinations.map((item) => <a key={item.id} href={`#${item.id}`} onFocus={fieldFocus} aria-current={destination === item.id ? 'page' : undefined}><span className="destination-point" aria-hidden="true" /><span>{item.title}</span></a>)}
    </nav>
    <footer className="site-footer"><span>Buenos Aires, Argentina</span><a href={complete ? '#inicio' : '#cv-completo'}>{complete ? words.returnHome : words.continuous}<Icon name="arrow" /></a></footer>
  </div></LanguageContext.Provider>
}
