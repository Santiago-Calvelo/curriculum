import { icon, mark, signal } from './icons.mjs'
import { atlas } from './atlas.mjs'
import { elevation, layoutFor } from './neighborhood.mjs'
import { plateFor, routeExample } from './illustrations.mjs'

const name = 'Santiago Calvelo Falduti'
const email = 'scalvelo15@gmail.com'
const github = 'https://github.com/Santiago-Calvelo'
const linkedin = 'https://www.linkedin.com/in/santiago-calvelo-falduti-4a78913b3/'
const links = { LinkedIn: linkedin, GitHub: github }
const first = t => t.projects[0].id
const blocks = t => t.projects.filter(p => p.scene).sort((a,b) => a.scene.block - b.scene.block)
const other = t => t.lang === 'es' ? 'en/index.html' : '../index.html'
const num = n => String(n).padStart(2, '0')
const BASE = 'assets/world/'
const NARROW = '(max-width: 760px), (max-width: 1024px) and (orientation: portrait)'

// Runs before the first paint, so the page never flashes the other theme and
// only the plate that will be seen is requested early.
// The root page is the default: it hands over to English unless the system (or
// the reader's last pick) is Spanish. An explicit /en/ address is left alone.
const speak = `var g;try{g=localStorage.getItem('lang')}catch(e){}
    if(!/^es/i.test(g||navigator.language))location.replace('en/index.html'+location.search+location.hash);
    `
const boot = (base,lang) => `(function(){${lang==='es'?speak:''}var d=document,t;try{t=localStorage.getItem('theme')}catch(e){}
    var s=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light',p=(t||'').split(':');
    t=p[1]===s&&(p[0]==='dark'||p[0]==='light')?p[0]:s;
    d.documentElement.dataset.theme=t;
    if(t==='dark')d.querySelector('meta[name=theme-color]').content='#141517';
    var l=d.createElement('link');l.rel='preload';l.as='image';l.fetchPriority='high';
    l.href='${base + BASE}'+(t==='dark'?'night/':'')+(matchMedia('${NARROW}').matches?'overview-m.webp':'overview.webp');
    d.head.append(l)})()`

function meta(t, base, origin) {
  const url = lang => origin + (lang === 'es' ? '' : 'en/')
  const person = {
    '@context': 'https://schema.org', '@type': 'Person', name,
    ...(origin && { url: url(t.lang) }), jobTitle: 'Backend Engineer',
    email: 'mailto:' + email, sameAs: Object.values(links),
    homeLocation: { '@type': 'City', name: 'Buenos Aires, Argentina' },
    knowsAbout: ['Node.js', 'TypeScript', 'DevOps', 'SQL Server', 'PostgreSQL', 'Rust'],
    worksFor: { '@type': 'Organization', name: 'CEARCA S.A.' }
  }
  return `<meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${t.title}</title>
  <meta name="description" content="${t.description}">
  <meta name="author" content="${name}">
  <meta name="theme-color" content="#f7f7f5">
  <meta property="og:type" content="profile">
  <meta property="og:title" content="${t.title}">
  <meta property="og:description" content="${t.description}">
  <meta property="og:locale" content="${t.locale}">
  <meta property="og:image" content="${origin || base}assets/share-${t.lang}.png">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${t.modelAlt}">
  <meta name="twitter:card" content="summary_large_image">
  ${origin ? `<meta property="og:url" content="${url(t.lang)}">
  <link rel="canonical" href="${url(t.lang)}">
  <link rel="alternate" hreflang="x-default" href="${url('es')}">` : ''}
  <link rel="alternate" hreflang="es" href="${origin ? url('es') : base + 'index.html'}">
  <link rel="alternate" hreflang="en" href="${origin ? url('en') : t.lang === 'es' ? other(t) : 'index.html'}">
  <link rel="icon" href="${base}assets/mark.svg" type="image/svg+xml">
  <link rel="preload" as="font" href="${base}assets/fonts/spacegrotesk.woff2" type="font/woff2" crossorigin>
  <script>${boot(base,t.lang)}</script>
  <link rel="stylesheet" href="${base}assets/site.css">
  <link rel="stylesheet" href="${base}assets/city.css">
  <script type="application/ld+json">${JSON.stringify(person)}</script>
  <script src="${base}assets/world/index.js" defer></script>
  <script src="${base}assets/frames.js" defer></script>
  <script src="${base}assets/scroll-world.js" defer></script>
  <script src="${base}assets/site.js" defer></script>`
}

function cv(t, base, compact=false) {
  return `<a class="download${compact?' compact':''}" href="${base}assets/cv/santiago-calvelo-falduti-${t.lang}.pdf" download
    aria-label="${t.cv} ${t.pdf}"><span>${t.cv}</span>${compact ? '<span aria-hidden="true">CV</span>' : ''}${icon('download',17)}</a>`
}

function header(t, base) {
  return `<a href="#home" class="skip">${t.skip}</a>
  <header class="masthead" data-header>
    <div class="wrap masthead-layout">
      <a href="#home" class="brand" aria-label="${name} · ${t.home}">${mark}</a>
      <nav id="navigation" aria-label="${t.navName}">
        <a href="#home" aria-current="location">${t.nav[0]}</a>
        <a href="#${first(t)}" class="directory-toggle" data-open-map>${t.nav[1]}${icon('map',16)}</a>
        <a href="#about">${t.nav[2]}</a>
        <a href="#contact">${t.nav[3]}</a>
        <a class="menu-language" lang="${t.target}" hreflang="${t.target}" data-locale href="${other(t)}">${t.changeLang}</a>
      </nav>
      <div class="utilities">
        <div class="language" role="group" aria-label="${t.langLabel}">
          ${['es','en'].map(lang=>lang===t.lang ? `<span lang="${lang}" aria-current="true">${lang.toUpperCase()}</span>` :
            `<a lang="${lang}" aria-label="${t.changeLang}" hreflang="${lang}" data-locale href="${other(t)}">${lang.toUpperCase()}</a>`).join('<i aria-hidden="true">/</i>')}
        </div>
        <div class="reach">
          ${Object.entries(links).map(([key,value])=>`<a href="${value}" rel="me noopener" target="_blank" aria-label="${key}" title="${key}">${icon(key.toLowerCase(),20)}</a>`).join('')}
          ${cv(t,base,true)}
        </div>
        <button type="button" class="theme" data-theme-toggle aria-pressed="false" aria-label="${t.theme}" title="${t.theme}">${icon('moon',20)}${icon('sun',20)}</button>
        <button type="button" class="menu-toggle" aria-label="${t.menu}" data-close="${t.closeMenu}" aria-controls="navigation" aria-expanded="false">
          ${icon('menu',24)}${icon('close',24)}
        </button>
      </div>
    </div>
  </header>`
}

// One plate for each theme. The hidden one is lazy, so it is never requested.
function picture(base, id, alt) {
  return ['day','night'].map(time=>{
    const file = base + BASE + (time==='night'?'night/':'') + id
    return `<picture class="${time}" data-poster="${id}">
    <source media="${NARROW}" srcset="${file}-m.webp" width="768" height="832">
    <img src="${file}.webp" width="1664" height="1664" alt="${alt}" loading="lazy" decoding="async">
  </picture>`}).join('')
}

// Sign positions and plot targets on the square orthographic overview.
// The mobile version has identical horizontal coordinates with 32px gutters.
const signposts = {
  cearca:[20,15.5,42.4,38.4],
  sage:[86.5,24.5,70.9,45.2],
  navi:[12,77,30.1,51.7],
  about:[82.5,82.8,55.1,64.7]
}

function signpost(p,i) {
  const [x,y,tx,ty]=signposts[p.id]
  const d=`M${x*10} ${y*10}V${(y+Math.sign(ty-y)*6)*10}L${tx*10} ${ty*10}`
  return `<div class="marker">
    <svg aria-hidden="true" class="leader" viewBox="0 0 1000 1000" fill="none">
      <path d="${d}"/><path d="${d}"/>
    </svg>
    <a class="point point-${p.scene?.block || 'about'}" href="#${p.id}"
       style="left:${x}%;top:${y}%;--dx:${(tx-x).toFixed(2)}cqw;--dy:${(ty-y).toFixed(2)}cqw">
      <span class="plot" aria-hidden="true"></span>
      <span class="sign">${p.scene?`<span class="ordinal">${num(i+1)}</span>`:icon('pin',15)}${p.title}</span>
    </a>
  </div>`
}

function world(t, base) {
  return `<div class="stage" data-world>
    <div class="drawing">
      <div class="plate">
        <div class="projection" aria-hidden="true"></div>
        <div class="sequence" data-sequence data-folder="${base + BASE}" role="img" aria-label="${t.modelAlt}"></div>
        <nav class="callouts" aria-label="${t.projectNav}">
          ${blocks(t).map(p=>signpost(p,t.projects.indexOf(p))).join('')}
          ${signpost({id:'about',title:t.nav[2]})}
        </nav>
      </div>
      <nav class="route-nav" aria-label="${t.route}">
        <button type="button" class="route-map" data-open-map aria-haspopup="dialog" aria-controls="city-map" aria-label="${t.directory}">${icon('map',20)}<span>${t.map}</span>${t.projects.length>3?`<strong>${t.allProjects.replace('{}',t.projects.length)}</strong>`:''}</button>
        <div class="stops">
          ${t.projects.map((p,i)=>`<a href="#${p.id}" data-stop="${i+1}" title="${p.title}"><span>${p.title}</span></a>`).join('')}
        </div>
      </nav>
      <a class="quick-next" href="#${first(t)}" data-next="${t.next}" data-end="${t.nav[2]}"><span>${icon('down',18)}</span><span>${t.explore}</span></a>
      <button class="inspect" type="button" data-inspect aria-haspopup="dialog">
        ${icon('cube',21)}<span>${t.view}</span>
      </button>
    </div>
  </div>`
}

function location(t) {
  return `<span class="location">${icon('globe',17)}${t.place}<span class="clock" hidden><span aria-hidden="true">/</span>
    <time aria-label="${t.here}"></time></span></span>`
}

function hero(t,base) {
  return `<section id="home" class="panel introduction" data-panel aria-labelledby="name" tabindex="-1">
    <div class="track"><div class="identity">
      <h1 id="name">Santiago<br>Calvelo<span class="name-break"> </span>Falduti</h1>
      <p class="profession" lang="en">${signal}<span>Backend Engineer<span class="sr-only"> | </span><span>DevOps &amp; Infrastructure</span></span></p>
    </div></div>
    ${picture(base,'overview',t.modelAlt)}
    <a href="#${first(t)}" class="explore"><span>${icon('down',20)}</span>${t.explore}</a>
    ${location(t)}
  </section>`
}

function experiment(choice, t, id) {
  return `<div class="experiment">
    <h4>${choice.name}</h4>
    <div class="choices" role="group" aria-label="${t.sample}">
      ${choice.options.map((option,i)=>`<button type="button" aria-pressed="${i===0}" aria-controls="${id}-option-${i}">${option}</button>`).join('')}
    </div>
    <div aria-live="polite">${choice.paths.map((path,i)=>`<div class="outcome" id="${id}-option-${i}">
      <div class="route" aria-hidden="true">${path.join(icon('right',16))}</div>
      <p>${choice.text[i]}</p>
    </div>`).join('')}</div>
  </div>`
}

function chapter(t, base, p, i) {
  const next = t.projects[i+1]
  const props = p.scene ? `data-from="${p.scene.from}"` : 'data-editorial'
  const illustration = p.scene ? picture(base,p.id,p.image) :
    p.art || p.diagram ? plateFor(p,base) : elevation(p,t)
  const closeup = p.scene ? ['day','night'].map(time=>`<img class="close-up ${time}" alt="" width="1280" height="1600" loading="lazy" decoding="async" src="${base + BASE + (time==='night'?'night/':'') + p.id}-detail.webp">`).join('') :
    `<div class="close-up custom-close-up" aria-hidden="true">${plateFor(p,base).replaceAll('data-poster=', 'data-illustration=')}</div>`
  const heading = p.title.length > 8 ? ' class="long-title"' : ''
  return `<article class="panel project" id="${p.id}" data-panel ${props} aria-labelledby="title-${p.id}" tabindex="-1">
    <div class="track"><div class="chapter">
      <div class="reference">${signal}${num(i+1)}<span>/</span>${p.category}</div>
      <h2 id="title-${p.id}"${heading}>${p.title}</h2>
      <h3>${p.subtitle}</h3>
      <p>${p.intro}</p>
      <details class="case">
        <summary>${t.detail} ${icon('plus',17)}</summary>
        <div class="case-content">
          <div class="reference">${signal}${num(i+1)}<span>/</span>${p.category}</div>
          <h3 id="detail-${p.id}"${heading}>${p.title}</h3>
          <p class="job">${p.role}</p>
          ${p.context || p.date ? `<p class="job-place">${[p.context,p.date].filter(Boolean).join('<br>')}</p>` : ''}
          ${closeup}
          <p>${p.story}</p>
          ${p.choice ? experiment(p.choice,t,p.id) : ''}
          ${p.map ? routeExample(p.map,p.id) : ''}
          ${p.decisions.map(([topic,desc])=>`<h4>${topic}</h4><p>${desc}</p>`).join('')}
          <h4>${t.technologies}</h4><p>${p.stack.join(', ')}</p>
          <button class="return" type="button" data-close-dialog>${icon('left',18)} ${t.detailsEnd}</button>
        </div>
      </details>
    </div></div>
    ${illustration}
    <a class="advance" href="#${next?.id || 'about'}">${icon('down',17)} ${t.next}<span>/</span>${next?.title || t.nav[2]}</a>
  </article>`
}

function profile(t) {
  return `<section id="about" class="profile" aria-labelledby="profile" tabindex="-1">
    <div class="wrap profile-inner">
      <div class="profile-heading">
        <h2 id="profile">${t.profile}</h2>
        ${location(t)}
      </div>
      <div class="bio">
        ${t.bio.map(p=>`<p>${p}</p>`).join('')}
        <div class="resume">${t.sections.map(([heading,rows])=>`<details>
          <summary>${heading}${icon('plus',22)}</summary>
          <dl>${rows.map(([key,value])=>`<div><dt>${key}</dt><dd>${value}</dd></div>`).join('')}</dl>
        </details>`).join('')}</div>
      </div>
    </div>
  </section>`
}

function contact(t, base) {
  return `<footer id="contact" aria-labelledby="contact-title" tabindex="-1">
    <div class="wrap contact-inner">
      <h2 id="contact-title">${t.contact}</h2>
      <div class="email-row">
        <a class="email" href="mailto:${email}" aria-label="${t.write} · ${email}">${email}${icon('external',56)}</a>
        <button data-copy type="button" aria-label="${t.copy}" title="${t.copy}" hidden>${icon('copy',23)}${icon('check',23)}</button>
        <span role="status" data-copied="${t.copied}" data-error="${t.copyFail}"></span>
      </div>
      <div class="footer-links">
        ${Object.entries(links).map(([key,value])=>`<a href="${value}" rel="me noopener" target="_blank">${key} ${icon('external',15)}</a>`).join('')}
        ${cv(t,base)}
        <a class="back" href="#home">${t.top} ${icon('up',18)}</a>
      </div>
    </div>
  </footer>`
}

function dialogs(t,base) {
  const close = `<button type="button" class="dismiss" data-close-dialog aria-label="${t.close}" autofocus>${icon('close',23)}</button>`
  const v=t.viewer
  const places=[{id:'home',title:t.index,block:0},
    ...blocks(t).map(p=>({...p,block:p.scene.block})),
    {id:'about',title:t.plaza,block:4},
    ...t.projects.filter(p=>!p.scene).map((p,i)=>({...p,block:i+5}))]
  const tool=(id, symbol)=>`<button type="button" data-view="${id}" aria-label="${v[id]}" title="${v[id]}">${icon(symbol,19)}</button>`
  return `${atlas(t,blocks(t))}
  <dialog id="case-dialog" class="case-dialog">
    <div class="dialog-shell">${close}<div data-slot></div></div>
  </dialog>
  <dialog id="viewer" class="viewer-dialog" aria-labelledby="view-title" data-model="${base}assets/world/model.js">
    <div class="model-room">
      ${close}
      <h2 id="view-title">${v.title}</h2>
      <div class="model-stage">
        <div class="still-stage"><img data-fallback alt="${t.modelAlt}" hidden></div>
        <canvas tabindex="0" role="img" aria-label="${v.canvas}" hidden></canvas>
        <p class="view-status" role="status" data-ready="${v.rotate}" data-inspect-label="${v.inspect}" data-unavailable="${v.unavailable}">${v.loading}</p>
      </div>
      <div class="model-tools">
        <div class="model-places" role="group" aria-label="${t.projectNav}">
          ${places.map((p,i)=>`<button type="button" data-block="${p.block}" data-project="${p.id}"${p.block>4?` data-roofs="${JSON.stringify(layoutFor(p.id))}"`:''} aria-pressed="${i===0}">${p.title}</button>`).join('')}
        </div>
        ${places.length>5?`<select class="place-select" aria-label="${t.projectNav}">${places.map(p=>`<option value="${p.block}">${p.title}</option>`).join('')}</select>`:''}
        <div class="orbit">${tool('left','left')}${tool('right','right')}${tool('up','up')}${tool('down','down')}${tool('zoomOut','minus')}${tool('zoomIn','plus')}${tool('reset','reset')}</div>
        <a class="view-link" href="#home" data-label="${v.open}" data-about="${t.nav[2]}">${t.home} ${icon('right',17)}</a>
      </div>
    </div>
  </dialog>`
}

export function page(t,origin='') {
  const base = t.lang === 'en' ? '../' : './'
  return `<!doctype html>
<html lang="${t.lang}">
<head>
  ${meta(t,base,origin)}
</head>
<body>
  ${header(t,base)}
  <main>
    <div class="journey" data-journey${t.projects.length>3?' data-expanded':''}>
      ${world(t,base)}
      <div class="panels wrap">
        ${hero(t,base)}
        ${t.projects.map((project,i)=>chapter(t,base,project,i)).join('\n')}
      </div>
    </div>
    ${profile(t)}
  </main>
  ${contact(t,base)}
  ${dialogs(t,base)}
</body>
</html>
`
}
