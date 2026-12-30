// The route example is a plan of our own venue model. It uses the stage,
// entry lanes and eastern stair from studio/venue.py, not a real guest map.
function plan(map, index) {
  const terrace = index === 1
  const repeat = (n, draw) => Array.from({length:n},(_,i)=>draw(i)).join('')
  return `<svg viewBox="0 0 520 260" class="plan" aria-hidden="true">
    <g stroke="currentColor" fill="none">
      <path stroke-width="3" d="M185 228H25V20H495V228H339M25 190H134V20M385 42V146H495M135 91H350"/>
      <path d="M34 32H124V166H34ZM47 170H112V177H47ZM410 33H465V146M127 195V221M45 195V221M86 195V221"/>
      ${repeat(11,i=>`<path d="M40 ${40+i*10}h79M410 ${39+i*9}h55" opacity=".5"/>`)}
      <path d="M218 95H302M218 100H302M218 105H302"/>
      ${repeat(4,i=>`<g transform="translate(${188+i*48} 166)">
        <rect width="10" height="40" rx="1"/><path d="M18 20h14m-6-6 6 6-6 6" transform="rotate(-90 21 20)"/>
        <rect x="3" y="28" width="4" height="6" fill="currentColor"/>
      </g>`)}
      <rect x="137" y="22" width="211" height="66" class="${terrace ? '' : 'destination'}"/>
      <rect x="389" y="149" width="103" height="75" class="${terrace ? 'destination' : ''}"/>
    </g>
    <g fill="currentColor" text-anchor="middle" font-size="15">
      <text x="260" y="61">${map.options[0]}</text>
      <text x="440" y="190">${map.options[1]}</text>
      <text x="260" y="251">${map.entry}</text>
    </g>
    <path d="${terrace ? 'M260 224V135H367V31H436V148' : 'M260 224V92'}" fill="none" stroke="var(--rust)" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="260" cy="224" r="6" fill="var(--paper)" stroke="var(--rust)" stroke-width="4"/>
    <path fill="var(--rust)" d="${terrace ? 'M436 154l-9-14h18z' : 'M260 85l-9 14h18z'}"/>
  </svg>`
}

export function routeExample(map,id) {
  return `<section class="experiment wayfinding" aria-labelledby="${id}-map">
    <h4 id="${id}-map">${map.title}</h4>
    <p>${map.intro}</p>
    <p class="map-note">${map.label}</p>
    <div class="choices" role="group" aria-label="${map.label}">
      ${map.options.map((option,i)=>`<button type="button" aria-pressed="${!i}" aria-controls="${id}-route-${i}">${option}</button>`).join('')}
    </div>
    <div aria-live="polite">${map.instructions.map((text,i)=>`<div class="outcome" id="${id}-route-${i}">
      ${plan(map,i)}<p>${text}</p>
    </div>`).join('')}</div>
  </section>`
}

// Additional projects can tell their story through a labelled axonometric
// diagram. The labels belong to the case and remain HTML at every zoom.
export function plateFor(p,base) {
  if (p.art) {
    return ['day','night'].map(time=>`<picture class="${time} custom-art" data-poster="${p.id}">
      <img src="${base}assets/projects/${p.art[time] || p.art.day}" width="1280" height="1280" alt="${p.image}" decoding="async" loading="lazy">
    </picture>`).join('')
  }
  const labels = p.diagram || p.choice?.paths[0] || p.stack.slice(0,3)
  const shape = 'M32 128 190 48 348 128 190 208Z'
  return `<figure class="diagram" data-poster="${p.id}" role="img" aria-label="${labels.join(' · ')}" data-alt="${labels.join(' · ')}">
    <svg viewBox="0 0 560 560" aria-hidden="true">
      <g stroke="currentColor" fill="none" stroke-dasharray="4 6" opacity=".4">
        <path d="M32 148V466M348 148V466M190 48V540M6 131H542M6 263H542M6 395H542"/>
      </g>
      ${labels.map((_,i)=>`<g transform="translate(0 ${(labels.length-1-i)*132+20})" stroke="currentColor" stroke-width="1.75">
        <path d="M32 128v19l158 80 158-80v-19" fill="var(--line)"/>
        <path d="M32 128v19l158 80v-19" fill="var(--paper)"/>
        <path d="${shape}" fill="var(--paper)"/>
        ${Array.from({length:7},(_,n)=>`<path d="M${52+n*20} ${118-n*10}l158 80M${170-n*20} ${58+n*10}l158 80" fill="none" stroke="var(--line)" stroke-width="1"/>`).join('')}
        <path d="M111 128l79-40 79 40-79 40z" fill="${i===0?'var(--signal)':'var(--ink)'}"/>
        <path d="M190 128l52-26h134" fill="none" stroke="var(--rust)"/>
        <circle cx="190" cy="128" r="5" fill="var(--paper)"/>
      </g>`).join('')}
    </svg>
    ${labels.map((label,i)=>`<span style="--row:${i}">${label}</span>`).join('')}
  </figure>`
}

