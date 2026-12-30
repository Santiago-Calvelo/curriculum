(() => {
  'use strict'
  const one = (query, root = document) => root.querySelector(query)
  const all = (query, root = document) => Array.from(root.querySelectorAll(query))
  const html = document.documentElement
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const narrow = matchMedia('(max-width: 760px), (max-width: 1024px) and (orientation: portrait)')
  const scriptBase = new URL('.', document.currentScript.src)
  const supportDialog = typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal
  const journey = one('[data-journey]')
  const panels = all('[data-panel]', journey)
  const world = window.mountScrollWorld && window.ResizeObserver && supportDialog
    ? window.mountScrollWorld(journey) : null
  html.classList.add('has-js')
  if (!motion.matches) html.classList.add('smooth')
  motion.addEventListener('change', () => html.classList.toggle('smooth', !motion.matches))

  const header = one('[data-header]')
  const nav = one('#navigation')
  const navigation = all(':scope > a:not([data-locale])', nav)
  const toggle = one('.menu-toggle')
  const openLabel = toggle.getAttribute('aria-label')
  const indexLinks = all('#city-map a')
  const languages = all('[data-locale]')
  const languageBase = languages[0].getAttribute('href')
  const about = one('#about')
  const contact = one('#contact')

  function menu(show) {
    toggle.setAttribute('aria-expanded',String(show))
    toggle.setAttribute('aria-label',show ? toggle.dataset.close : openLabel)
    header.classList.toggle('open',show)
  }
  toggle.addEventListener('click', () => {
    const show = !header.classList.contains('open')
    menu(show)
    if (show) navigation[0].focus({preventScroll:true})
  })
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('open')) {
      menu(false)
      toggle.focus()
    }
  })
  document.addEventListener('click', event => {
    if (!toggle.contains(event.target)) menu(false)
  })
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) menu(false)
  })
  matchMedia('(max-width: 930px)').addEventListener('change', () => {
    menu(false)
  })

  const lamp = one('[data-theme-toggle]')
  const system = matchMedia('(prefers-color-scheme: dark)')
  function theme(name) {
    const changed = html.dataset.theme !== name
    html.dataset.theme = name
    lamp.setAttribute('aria-pressed',String(name === 'dark'))
    one('meta[name="theme-color"]').content = name === 'dark' ? '#141517' : '#f7f7f5'
    if (changed) document.dispatchEvent(new Event('themechange'))
  }
  theme(html.dataset.theme)
  const scheme = () => system.matches ? 'dark' : 'light'
  const forget = () => { try { localStorage.removeItem('theme') } catch { /* nothing kept */ } }
  lamp.addEventListener('click',() => {
    const name = html.dataset.theme === 'dark' ? 'light' : 'dark'
    // A pick only lasts while the system stays as it was when it was made.
    try { localStorage.setItem('theme',name + ':' + scheme()) } catch { /* the choice lasts for this page */ }
    theme(name)
  })
  // Changing the system's mode always wins.
  system.addEventListener('change',() => { forget(); theme(scheme()) })

  languages.forEach(link => link.addEventListener('click',() => {
    try { localStorage.setItem('lang',link.lang) } catch { /* the system decides again */ }
  }))

  function pageState() {
    const y = innerHeight * .42
    const atEnd = Math.ceil(scrollY + innerHeight) >= html.scrollHeight - 2
    if (atEnd || contact.getBoundingClientRect().top < y) return [3, 'contact']
    if (about.getBoundingClientRect().top < y) return [2,'about']
    const panel = world ? panels[world.current()] : panels.reduce((picked, current) =>
      current.getBoundingClientRect().top <= y * (narrow.matches ? .5 : 1) ? current : picked, panels[0])
    return [panel === panels[0] ? 0 : 1, panel.id]
  }
  let previous = '', updating = false
  function updateNavigation() {
    updating = false
    const [i, id] = pageState()
    if (id === previous) return
    previous = id
    navigation.forEach((link,n) => {
      if (n === i) link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    })
    indexLinks.forEach(link => {
      if (link.hash === '#' + id) link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    })
    languages.forEach(link => link.setAttribute('href',languageBase + (i === 0 ? '' : '#' + id)))
  }
  function onScroll() {
    if (!updating) requestAnimationFrame(updateNavigation)
    updating = true
  }
  window.addEventListener('scroll',onScroll,{passive:true})
  window.addEventListener('resize',onScroll)
  window.addEventListener('pageshow',updateNavigation)
  updateNavigation()

  const times = all('.clock time')
  const format = new Intl.DateTimeFormat('es-AR', {
    hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',timeZone:'America/Argentina/Buenos_Aires'
  })
  let timer
  function time() {
    clearTimeout(timer)
    if (document.hidden) return
    const now = new Date()
    const label = format.format(now)
    times.forEach(clock=>{
      clock.textContent = label
      clock.dateTime = label
      clock.parentElement.hidden = false
    })
    timer = setTimeout(time,1020 - now.getMilliseconds())
  }
  time()
  document.addEventListener('visibilitychange',time)

  const copy = one('[data-copy]')
  const status = one('.email-row [role="status"]')
  let notification
  if (navigator.clipboard?.writeText) {
    copy.hidden = false
    copy.addEventListener('click',async()=>{
      const link = one('.email')
      try {
        await navigator.clipboard.writeText(link.textContent.trim())
        status.textContent = status.dataset.copied
        copy.classList.add('copied')
      } catch {
        const selection = window.getSelection()
        const range = document.createRange()
        range.selectNodeContents(link)
        selection.removeAllRanges()
        selection.addRange(range)
        status.textContent = status.dataset.error
      }
      clearTimeout(notification)
      notification = setTimeout(()=>{
        copy.classList.remove('copied')
        status.textContent = ''
      },3000)
    })
  }

  for (const example of all('.experiment')) {
    const options = all('button',example)
    const outcomes = all('.outcome',example)
    function select(chosen) {
      options.forEach((option,i)=>{
        option.setAttribute('aria-pressed',String(i === chosen))
        outcomes[i].hidden = i !== chosen
      })
    }
    options.forEach((option,i)=>option.addEventListener('click',()=>select(i)))
    select(0)
  }
  if (!supportDialog) return

  for (const dialog of all('dialog')) {
    dialog.addEventListener('click', event => {
      if (event.target === dialog || event.target.closest('[data-close-dialog]')) dialog.close()
    })
    dialog.addEventListener('close', () => {
      html.classList.remove('locked')
      html.style.removeProperty('scrollbar-gutter')
    })
  }
  function reveal(dialog) {
    if (innerWidth > html.clientWidth) html.style.scrollbarGutter = 'stable'
    dialog.showModal()
    html.classList.add('locked')
    dialog.scrollTop = 0
  }

  const map = one('#city-map')
  const lots = all('[data-lot]',map)
  const addresses = all('[data-address]',map)
  html.classList.add('has-atlas')
  function highlightAddress(id,from) {
    for (const a of [...addresses,...lots]) {
      const hit = a.hash === '#' + id
      a.classList.toggle('marked',hit)
      if (!hit || a === from) continue
      const box = a.parentNode
      const scroller = a.dataset.lot ? box.parentNode : box
      if (scroller.scrollHeight <= scroller.clientHeight + 1) continue
      const view = scroller.getBoundingClientRect()
      const rect = a.getBoundingClientRect()
      if (rect.top < view.top || rect.bottom > view.bottom) {
        scroller.scrollTop += rect.top-view.top + (rect.height-view.height)/2
      }
    }
  }
  for (const a of [...addresses,...lots]) {
    a.addEventListener('focus',()=>highlightAddress(a.hash.slice(1),a))
    a.addEventListener('pointerenter',event=>{
      if (event.pointerType!=='touch') highlightAddress(a.hash.slice(1),a)
    })
  }
  for (const button of all('[data-open-map]')) {
    button.setAttribute('aria-haspopup','dialog')
    button.setAttribute('aria-controls',map.id)
    button.setAttribute('aria-label',one('#map-title',map).textContent)
    button.addEventListener('click',event=>{
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      if (header.classList.contains('open')) {
        menu(false)
        toggle.focus({preventScroll:true})
      }
      reveal(map)
      const active = pageState()[1]
      highlightAddress(addresses.some(a=>a.hash==='#'+active) ? active : addresses[0].hash.slice(1))
    })
  }
  map.addEventListener('click',event=>{
    const link = event.target.closest('a')
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    map.close()
    html.classList.remove('locked')
  })

  const sheet = one('#case-dialog')
  const stage = one('[data-world]')
  const next = one('.quick-next', stage)
  // Native focus scrolling only sees the viewport. On small screens the
  // sticky illustration also covers the bottom part of the reading area.
  function showFocusedCase(summary) {
    if (!world || summary !== document.activeElement || !summary.matches(':focus-visible')) return
    const bounds = summary.getBoundingClientRect()
    const panel = summary.closest('[data-panel]')
    const chapter = panel.getBoundingClientRect()
    // The copy of a neighbouring chapter waits in place, still transparent.
    if (summary.closest('.chapter').style.opacity < 1 && narrow.matches) {
      window.scrollBy({top:chapter.top + (parseFloat(panel.style.getPropertyValue('--over')) || 0), behavior:'instant'})
      return
    }
    const bottom = (parseFloat(getComputedStyle(stage).top) || next.offsetTop) - 12
    if (bounds.bottom <= bottom && bounds.top >= header.getBoundingClientRect().bottom + 6) return
    const top = Math.max(chapter.top, bounds.bottom - bottom)
    window.scrollBy({top, behavior:'instant'})
  }
  for (const details of all('.case')) {
    const summary = one('summary',details)
    const body = one('.case-content',details)
    summary.setAttribute('aria-haspopup','dialog')
    summary.setAttribute('aria-controls',sheet.id)
    summary.addEventListener('focus',()=>requestAnimationFrame(()=>showFocusedCase(summary)))
    summary.addEventListener('click',event=>{
      event.preventDefault()
      one('[data-slot]',sheet).append(body)
      sheet.setAttribute('aria-labelledby', one('h3',body).id)
      sheet.addEventListener('close',()=>{
        details.append(body)
        // Browsers generally restore focus themselves, before the asynchronous
        // close event. Respect a Tab press that already moved to the next case.
        if (document.activeElement===document.body || sheet.contains(document.activeElement)) {
          summary.focus({preventScroll:true})
        }
      },{once:true})
      reveal(sheet)
    })
  }

  if (!world) return
  const viewer = one('#viewer')
  const openView = one('[data-inspect]')
  const picture = one('[data-fallback]',viewer)
  const message = one('.view-status',viewer)
  const canvas = one('canvas',viewer)
  const choices = all('[data-block]',viewer)
  const placeSelect = one('.place-select',viewer)
  const visit = one('.view-link',viewer)
  const original = visit.firstChild.nodeValue
  let model, ready, place = 0
  function pick(i) {
    place = i
    if (placeSelect) placeSelect.value=choices[i].dataset.block
    choices.forEach((control,k)=>control.setAttribute('aria-pressed',String(k===i)))
    const target = choices[i].dataset.project
    const index = panels.findIndex(panel => panel.id === target)
    const group = world.posters[index<0?0:index]
    const art = group[html.dataset.theme === 'dark' ? 1 : 0] || group[0]
    const image = art.querySelector('img')
    one('.still-stage :is(.diagram,.elevation)',viewer)?.remove()
    if (image) {
      picture.src = image.currentSrc || image.src
      picture.alt = image.alt
      picture.classList.toggle('plaza-detail',target==='about')
      picture.hidden = !canvas.hidden && !!model && !model.unavailable
    } else {
      const diagram = art.cloneNode(true)
      diagram.classList.remove('show')
      picture.parentNode.append(diagram)
      picture.hidden=true
    }
    visit.href = '#' + target
    const label = target==='about' ? visit.dataset.about : visit.dataset.label + ' ' + choices[i].textContent
    visit.firstChild.nodeValue = i ? label + ' ' : original
    if (model && !model.unavailable) {
      model.select(Number(choices[i].dataset.block))
      message.textContent = i ? message.dataset.inspectLabel : message.dataset.ready
    }
  }
  function fallback() {
    canvas.hidden = true
    picture.hidden = !!one('.still-stage :is(.diagram,.elevation)',viewer)
    one('.orbit',viewer).hidden = true
    message.textContent = message.dataset.unavailable
  }
  function loadViewer() {
    if (ready) return ready
    ready = new Promise((resolve,reject)=>{
      const script = document.createElement('script')
      script.src = new URL('viewer.js', scriptBase).href
      script.onload = () => {
        if (typeof window.openModelViewer !== 'function') return reject()
        resolve(window.openModelViewer(viewer,fallback))
      }
      script.onerror = reject
      document.head.append(script)
    })
    return ready
  }
  openView.addEventListener('click',async()=>{
    pick(Math.max(0,choices.findIndex(button => button.dataset.project === panels[world.current()].id)))
    reveal(viewer)
    if (!model) picture.hidden = !!one('.still-stage :is(.diagram,.elevation)',viewer)
    try {
      model = await loadViewer()
      if (!model || model.unavailable || !viewer.open) return
      model.select(Number(choices[place].dataset.block))
      picture.hidden = true
      canvas.hidden = false
      message.textContent = place ? message.dataset.inspectLabel : message.dataset.ready
      model.render()
    } catch {
      fallback()
    }
  })
  viewer.addEventListener('chooseblock',e=>{
    const i=choices.findIndex(button=>Number(button.dataset.block)===e.detail)
    if (i>=0) pick(i)
  })
  placeSelect?.addEventListener('change',()=>pick(choices.findIndex(el=>el.dataset.block===placeSelect.value)))
  choices.forEach((choice,i)=>choice.addEventListener('click',()=>pick(i)))
  visit.addEventListener('click',()=>viewer.close())
  viewer.addEventListener('close',()=>{
    if (document.activeElement===document.body) openView.focus({preventScroll:true})
  })
})()
