// Project locations in the physical model. An extra entry in projects/ is
// given a new lot on the plan automatically, even without custom artwork.
import {icon} from './icons.mjs'
import {parcelPlan} from './neighborhood.mjs'

const number = i => String(i).padStart(2,'0')
const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('')
const rules = (x,y,w,h,n,dx,dy) =>
  '<path d="'+repeat(n,i=>'M'+(x+i*dx)+' '+(y+i*dy)+'h'+w+'v'+h+'h-'+w+'Z')+'"/>'

function plant() {
  return `<path class="roof" d="M30 27H203V120H30Z"/>
    <path d="M147 26v94M153 34h42v79h-42zM209 67h8v72h-56v-8h48Z"/>
    ${rules(36,34,106,19,3,0,27)}${rules(36,56,106,3,3,0,27)}
    <path class="fine" d="${repeat(21,i=>'M'+(39+i*5)+' 34v19m0 8v19m0 8v19')}"/>
    ${[54,92].map(y=>`<g transform="translate(174 ${y})"><circle r="15"/><circle r="12"/>
      <circle r="3"/>${repeat(6,i=>'<path d="M0 -3L3 -11" transform="rotate('+i*60+')"/>')}</g>`).join('')}
    <circle class="focus" cx="40" cy="28" r="12"/><circle cx="40" cy="28" r="7"/>
    ${repeat(3,i=>'<circle cx="'+(70+i*15)+'" cy="24" r="6"/>')}
    ${rules(31,126,13,14,5,17,0)}<path d="M132 120v26h25v-26"/>`
}

function arena() {
  return `<path class="roof" d="M59 26h113v47H59zM22 48h34v83H22zM186 36h24v91h-24Z"/>
    ${rules(63,31,105,5,4,0,10)}${rules(25,52,27,2,13,0,6)}
    ${rules(188,39,19,2,10,0,5)}
    <path d="M101 74h32v8h-32zM101 78h32M63 30v84h106V30M186 94h24v33h-24Z"/>
    <path class="fine" d="M60 88h112m-112 4h112m-112 4h112M68 147v17m97-17v17"/>
    <path class="focus" d="M71 107h90v40H71Z"/>${rules(72,116,6,22,5,20,0)}
    ${repeat(4,i=>'<path d="M'+(81+i*20)+' 131l4 -5 4 5m-4-5v10"/>')}`
}

function laboratory() {
  return `<path class="roof" d="M18 20h204v130H18z"/>${rules(24,26,12,13,7,0,17)}
    <path class="focus" d="M57 52h74v66H57z"/><path d="M64 59h60v52H64Z"/>
    ${rules(69,63,3,44,8,7,0)}${rules(144,36,8,90,4,13,0)}${rules(198,35,14,18,5,0,22)}
    ${rules(52,25,19,14,4,21,0)}${rules(53,128,11,12,6,14,0)}
    <path class="fine" d="${repeat(13,i=>'M40 '+(62+i*4)+'h17m74 0h11')}${repeat(13,i=>'M'+(68+i*4)+' 41v10m0 68v8')}"/>
    <path d="M44 145v13h25m69-14h56"/>`
}

function square() {
  return `<path d="M8 12l221 148m0-148L8 160M8 86h221M118 6v160" stroke-dasharray="4 3"/>
    ${[0,90,180,270].map(a=>`<g transform="translate(118 86) rotate(${a})">
      <path class="roof" d="M-37 -72h74v19L0 -30l-37-23Z"/>
      ${repeat(5,i=>'<circle cx="'+(-28+i*14)+'" cy="-58" r="5"/>')}</g>`).join('')}
    <circle class="focus" cx="118" cy="86" r="27"/><circle cx="118" cy="86" r="22"/>
    <path d="M110 78h16v16h-16ZM110 78l16 16m0-16l-16 16"/>`
}

const plans={cearca:plant,sage:arena,navi:laboratory,about:square}
function parcel(p) {
  const plan = Object.hasOwn(plans,p.id) ? plans[p.id]() : parcelPlan(p.id)
  return `<a href="#${p.id}" class="map-lot" tabindex="-1" data-lot="${p.id}" aria-label="${p.title}">
    <svg viewBox="0 0 238 176" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M0 9l9-9H229l9 9V167l-9 9H9l-9-9Z" class="curb"/>
      <g class="footprint">${plan}</g>
    </svg>
    <span>${p.title}</span>
  </a>`
}

export function atlas(t,blocks) {
  const plaza={id:'about',title:t.nav[2],subtitle:t.place}
  const lots=[...blocks,plaza,...t.projects.filter(p=>!p.scene)]
  const rows = [...t.projects,plaza].map((p,i)=>`<a href="#${p.id}" data-address="${p.id}">
    <span>${p===plaza?icon('globe',17):number(i+1)}</span>
    <span><strong>${p.title}</strong><small>${p.subtitle}</small></span>${icon('external',19)}
  </a>`).join('')
  return `<dialog id="city-map" class="city-map" aria-labelledby="map-title">
    <div class="map-sheet">
      <div class="map-heading">
        <h2 id="map-title">${t.directory}</h2>
        <button type="button" class="dismiss" data-close-dialog aria-label="${t.close}" autofocus>${icon('close',23)}</button>
      </div>
      <nav class="address-list" id="project-index" aria-labelledby="map-title">${rows}</nav>
      <div class="map-window">
        <div class="map-grid">${lots.map(parcel).join('')}</div>
      </div>
      <div class="map-legend">
        <a href="#home">${icon('left',17)} ${t.home}</a>
        <a href="#contact">${t.contact} ${icon('right',17)}</a>
      </div>
    </div>
  </dialog>`
}

