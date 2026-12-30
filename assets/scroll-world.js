/**
 * Scroll World — the three scenes share their landing frames.
 * Adapted from oso95/scroll-world, references/scrub-engine.js.
 * Copyright (c) 2026 cyw. MIT license, see scroll-world-LICENSE.txt.
 * https://github.com/oso95/scroll-world
 *
 * Each chapter is an ordinary block in document flow. Only the illustration
 * is sticky. The camera observes scroll; no input handler moves the reader.
 */
(() => {
  'use strict'
  const clamp = value => Math.max(0, Math.min(value, 1))
  const ease = t => t * t * (3 - 2 * t)
  const fps = 60
  const frames = 90
  const narrow = matchMedia('(max-width: 760px), (max-width: 1024px) and (orientation: portrait)')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const connection = navigator.connection
  let reduceMotion = reduced.matches
  const still = () => reduceMotion || connection?.saveData ||
    ['slow-2g','2g'].includes(connection?.effectiveType)

  function mountScrollWorld(root) {
    const html = document.documentElement
    const host = root.querySelector('[data-sequence]')
    const panels = Array.from(root.querySelectorAll('[data-panel]'))
    const posters = panels.map(el => Array.from(el.querySelectorAll(':scope > [data-poster]')))
    const last = panels.length - 1
    const copies = panels.map(el => el.querySelector('.track > *'))
    let overflow = panels.map(() => 0)
    const callouts = root.querySelector('.callouts')
    const route = Array.from(root.querySelectorAll('[data-stop]'))
    const next = root.querySelector('.quick-next')
    const explore = next.lastElementChild.textContent
    const stage = root.querySelector('[data-world]')
    const plate = root.querySelector('.plate')
    const shadow = root.querySelector('.projection')
    const playable = !!document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028"')
    const films = new Map()
    const night = () => html.dataset.theme === 'dark'
    // `frame` is where the scroll asks the camera to be and `intent` where it is,
    // both counted in frames along the whole tour, so it can cross a stop in motion.
    let active = -1, visible = -1, leg = 0, stops = [], frame = 0
    let scheduled = 0, dirty = true, previous = 0, warm = false
    let player = null, currentFilm = null, reader = null, intent = 0, velocity = 0, lastSeek = -1
    const shown = () => Math.min(last - 1, Math.floor(intent / frames))

    posters.forEach(group => host.append(...group))
    root.querySelector('.drawing').append(root.querySelector('.introduction .location'))
    html.classList.add('has-world')

    // Only the matching pair of camera angles has a transition. An editorial
    // chapter added to the catalogue does not need to provide a film.
    function segment(i) {
      if (i < 0 || i >= last) return null
      const to = panels[i+1]
      if (to.dataset.from !== panels[i].id) return null
      return to.id
    }
    function drop(id) {
      const film = films.get(id)
      films.delete(id)
      film.request.abort()
      if (film.url?.startsWith('blob:')) URL.revokeObjectURL(film.url)
    }
    async function load(id) {
      if (!id || films.has(id) || !playable || still() || document.hidden) return
      const film = { request: new AbortController(), url: null }
      films.set(id,film)
      const file = (night() ? 'night/' : '') +
        'scroll-' + id + (narrow.matches ? '-m' : '') + '.mp4'
      const path = host.dataset.folder + file
      film.table = window.calveloFrames?.[file]
      if (location.protocol === 'file:') {
        film.url = path
      } else {
        try {
          const response = await fetch(path, { signal:film.request.signal, priority:'low' })
          if (!response.ok) return
          const bytes = await response.arrayBuffer()
          if (films.get(id) !== film) return
          film.bytes = bytes
          film.url = URL.createObjectURL(new Blob([bytes], {type:'video/mp4'}))
        } catch { return } // An offline page still has the chapter illustrations.
      }
      schedule()
    }
    function prepare(i) {
      const current = segment(i)
      const adjacent = segment(i + (frame - i * frames >= frames / 2 ? 1 : -1))
      for (const key of films.keys()) {
        if (key !== current && key !== adjacent && key !== segment(shown())) drop(key)
      }
      if (warm && scrollY < stops.at(-1) + innerHeight * .5) {
        load(current)
        load(adjacent)
      }
      const nearby = posters[active + (active === i ? 1 : -1)]
      if (nearby && scrollY > 0 && !connection?.saveData) {
        const image = (nearby[night() ? 1 : 0] || nearby[0]).querySelector('img')
        if (image) image.loading = 'eager'
      }
    }
    function dispose() {
      const old = player
      player = null
      currentFilm = null
      lastSeek = -1
      if (reader) {
        reader.close()
        reader = null
      } else if (old) {
        old.remove()
        old.removeAttribute('src')
        old.load()
      }
    }
    function attach(film) {
      dispose()
      currentFilm = film
      if (!film.useVideo) {
        reader = window.openFrameReader?.(film.bytes, film.table, schedule, () => {
          film.useVideo = true
          dispose()
          poster(active)
          schedule()
        })
      }
      if (reader) {
        player = reader.canvas
        host.append(player)
        return
      }
      const video = player = document.createElement('video')
      video.muted = video.defaultMuted = video.playsInline = true
      video.disablePictureInPicture = true
      video.preload = 'auto'
      video.setAttribute('aria-hidden','true')
      video.setAttribute('playsinline','')
      video.setAttribute('muted','')
      video.addEventListener('loadeddata', schedule)
      video.addEventListener('seeked', schedule)
      video.addEventListener('error', () => {
        if (player !== video) return
        film.failed = true
        dispose()
        poster(active)
      })
      video.src = film.url
      host.append(video)
    }

    function announce(i) {
      if (active === i) return
      active = i
      root.dataset.active = String(i)
      const start = Math.max(0, Math.min(i-2, route.length-3))
      const end = Math.min(start+2,route.length-1)
      route.forEach((link,n) => {
        if (i === n+1) link.setAttribute('aria-current','location')
        else link.removeAttribute('aria-current')
        link.hidden = n < start || n > end
        link.classList.toggle('edge-start',n===start)
        link.classList.toggle('edge-end',n===end)
      })
      const target = panels[i+1]
      next.href = '#' + (target?.id || 'about')
      const label = target?.querySelector('h2').textContent || next.dataset.end
      next.lastElementChild.textContent = i ? label : explore
      next.setAttribute('aria-label',i ? next.dataset.next + ' · ' + label : explore)
      const image = posters[i][0]
      host.setAttribute('aria-label', image.querySelector('img')?.alt || image.dataset.alt)
      if (i > 0) warm = true
    }
    function poster(i) {
      if (player?.classList.contains('show')) player.classList.remove('show')
      if (visible === i) return
      posters[visible]?.forEach(el => el.classList.remove('show'))
      posters[i].forEach(el => el.classList.add('show'))
      visible = i
      root.dataset.at = String(i)
    }
    function revealFilm() {
      if (visible === -1) return
      posters[visible].forEach(el => el.classList.remove('show'))
      visible = -1
      root.dataset.at = ''
      player.classList.add('show')
    }

    function pose(i, t) {
      const position = i + t
      const home = clamp(1 - position * 6.5)
      plate.style.setProperty('--intro', String(1 - ease(clamp(position * 2.5))))
      callouts.classList.toggle('inactive', home < .4)
      callouts.style.opacity = String(home)
      shadow.style.opacity = String(home)
      plate.style.setProperty('--flight', String(4 * t * (1 - t)))
      // While there is no copy to read, the phone gives its space to the city.
      const soar = ease(clamp((1 - Math.abs(2 * t - 1) - .35) / .65))
      stage.style.setProperty('--soar', String(soar))
    }
    // On a phone the copy sits above the city instead of beside it. It stays
    // pinned (position: sticky) and dissolves, so it never slides under the plate.
    function pin() {
      const floor = parseFloat(getComputedStyle(stage).top) || innerHeight
      overflow = copies.map((copy, i) => {
        const style = getComputedStyle(panels[i])
        const top = parseFloat(style.paddingTop)
        const spare = floor - top - parseFloat(style.paddingBottom) - copy.offsetHeight
        const over = Math.max(0, -spare)
        panels[i].classList.toggle('tall', over > 0)
        panels[i].style.setProperty('--pin', top + spare / (spare > 0 ? 2 : 1) + 'px')
        panels[i].style.setProperty('--slack', Math.max(0, spare / 2) + 'px')
        panels[i].style.setProperty('--over', over + 'px')
        return over
      })
    }
    function dissolve() {
      copies.forEach((copy, i) => {
        if (!narrow.matches) {
          copy.style.opacity = copy.style.translate = copy.style.pointerEvents = ''
          return
        }
        const past = scrollY - stops[i]
        const neighbour = stops[past < 0 ? i-1 : i+1]
        const away = past < 0 ? -past : Math.max(0, past - overflow[i])
        const gone = neighbour === undefined ? 0 :
          ease(clamp((away / Math.max(1, Math.abs(neighbour - stops[i]) - (past < 0 ? 0 : overflow[i])) - .1) / .3))
        copy.style.opacity = String(1 - gone)
        copy.style.translate = still() ? '' : '0 ' + -Math.sign(past) * gone * 22 + 'px'
        copy.style.pointerEvents = gone > .5 ? 'none' : ''
      })
    }
    function measure() {
      if (narrow.matches) pin()
      stops = panels.map(panel => panel.getBoundingClientRect().top + scrollY)
      scroll()
    }
    function read() {
      dirty = false
      dissolve()
      let i = 0
      while (i < last - 1 && scrollY >= stops[i+1]) ++i
      const t = clamp((scrollY - stops[i]) / Math.max(1, stops[i+1] - stops[i]))
      const was = active
      announce(i + Math.round(t))
      // The render already eases at the ends. Reserve a few pixels at
      // either side of the anchor for the higher-resolution still.
      const previousLeg = leg
      leg = i
      frame = i * frames + frames * clamp((t - .028) / .944)
      // A jump across the tour (a map link, a restored position) is not flown.
      if (Math.abs(frame - intent) > frames * 1.2) {
        intent = frame
        velocity = 0
        poster(active)
      }
      if (!warm && scrollY > 0) warm = true
      if (was !== active || previousLeg !== leg || (segment(i) && !films.has(segment(i)))) prepare(i)
      if (still() || !segment(leg)) {
        intent = frame
        velocity = 0
        poster(active)
        pose(leg, active - leg)
      }
    }
    function tick(now) {
      scheduled = 0
      if (dirty) read()
      const elapsed = previous ? Math.min(.08, (now - previous) / 1000) : 1/60
      previous = 0
      if (document.hidden || still()) return
      // A critically damped spring: wheel notches arrive as steps, the camera
      // keeps its speed between them and still settles without overshooting.
      if (intent !== frame) {
        const omega = 16, decay = Math.exp(-omega * elapsed)
        const offset = intent - frame, push = (velocity + omega * offset) * elapsed
        velocity = (velocity - omega * push) * decay
        intent = frame + (offset + push) * decay
        if (Math.abs(intent - frame) < .5 && Math.abs(velocity) < 20) {
          intent = frame
          velocity = 0
        } else {
          previous = now
          schedule()
        }
      }
      const at = shown()
      const position = Math.round(intent) - at * frames
      const wanted = Math.max(0, Math.min(position, frames))
      const film = films.get(segment(at))
      if (!film?.url || film.failed) {
        poster(active)
        pose(at, active - at)
        return
      }
      // At most one decoder and one seek in flight. Discard stale targets
      // during a flick and never hold up scrolling or the article text.
      if (currentFilm !== film) {
        poster(at + Math.round(wanted / frames))
        attach(film)
      }
      if (wanted === 0 || wanted === frames) {
        poster(at + Number(wanted === frames))
        pose(at,wanted / frames)
        return
      }
      if (reader) {
        const painted = reader.draw(wanted)
        if (painted >= 0) {
          pose(at,painted / frames)
          revealFilm()
        }
        return
      }
      if (player.readyState < 2 || player.seeking || !Number.isFinite(player.duration)) return
      if (lastSeek > 0 && Math.abs(lastSeek - wanted) <= 18) {
        pose(at, lastSeek / frames)
        revealFilm()
      }
      if (lastSeek === wanted) return
      lastSeek = wanted
      player.currentTime = Math.min((wanted + .25) / fps,player.duration - .001)
    }
    function schedule() {
      if (!scheduled && !document.hidden) scheduled = requestAnimationFrame(tick)
    }
    function scroll() {
      dirty = true
      schedule()
    }
    function reset() {
      dispose()
      for (const key of [...films.keys()]) drop(key)
      if (active >= 0) poster(active)
      measure()
    }
    function warmup() {
      warm = true
      prepare(leg)
    }
    // Keep the native fragment, touch, keyboard, wheel and history semantics.
    window.addEventListener('scroll', scroll, {passive:true})
    window.addEventListener('pageshow', measure)
    document.addEventListener('visibilitychange', scroll)
    document.addEventListener('themechange',reset)
    reduced.addEventListener('change',event => {
      reduceMotion = event.matches
      reset()
    })
    narrow.addEventListener('change',reset)
    connection?.addEventListener?.('change', () => {
      if (still() || !films.size) reset()
    })
    const observer = new ResizeObserver(measure)
    for (const el of [...panels, ...copies]) observer.observe(el)
    measure()
    read()
    poster(active)
    if ('requestIdleCallback' in window) requestIdleCallback(warmup,{timeout:1250})
    else setTimeout(warmup,350)
    return { current: () => active, panels, posters }
  }

  window.mountScrollWorld = mountScrollWorld
})()
