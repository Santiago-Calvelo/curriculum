// A single parcel description drives the plan, the elevation and the WebGL
// geometry. Units are identical to studio/city.py. A room gives its center,
// width, depth and roof height on a 12.47 by 9.83 lot.
export function layoutFor(id) {
  let seed=23
  for (const ch of id) seed=(seed*31+ch.charCodeAt(0))>>>0
  const kind = seed%4
  const height = 4 + ((seed>>>7)%5)*.54
  const roofs = [
    [[0,2.54,10,2.48,2.85],[0,-1.36,3,4.61,height],[-4,-2,2,3,1.7],[4,-2,2,3,1.34]],
    [[0,2.92,10,2,3.3],[-4,.03,2,3,height],[0,-2.93,10,2,1.84],[.39,0,1.24,1.24,2.72]],
    [[-3.08,0,4,7,height],[2.46,2.13,5,3,height*.67],[2.46,-1.99,5,3,2.78]],
    [[-3.58,1.2,3,5,2.72],[.1,1.22,3,5,height],[3.71,1.22,3,5,3.92],[0,-2.94,10,1.64,1.69]]
  ][kind]
  return roofs.map(([x,y,w,d,h])=>[x,y,w,d,Math.round(h*100)/100])
}

const round = n => Math.round(n*10)/10

export function parcelPlan(id) {
  return layoutFor(id).map(([x,y,w,d,h])=>{
    const a=round(119+(x-w/2)*18),b=round(88-(y+d/2)*16)
    const width=round(w*18),depth=round(d*16)
    const count=Math.max(2,Math.floor(width/8))
    const vents=Array.from({length:count},(_,i)=>`M${round(5+i*(width-10)/(count-1))} 6v${round(depth-14)}`).join('')
    return `<g transform="translate(${a} ${b})">
      <rect class="roof" width="${width}" height="${depth}"/>
      <path class="fine" d="${vents}"/>
      <rect class="focus" x="${round(width*.24)}" y="${round(depth*.33)}"
        width="${round(width*.52)}" height="${round(depth*.34)}"/>
      <path d="M${round(width*.11)} ${depth}v4h${round(width*.78)}v-4"/>
    </g>`
  }).join('')
}

// Axonometric drawing for an entry without a custom illustration. It is
// static HTML, so it also works offline and with JavaScript or WebGL disabled.
export function elevation(p,t) {
  const point = (x,y,z) => `${round(300+28*x+19*y)},${round(346+12*x-18*y-30*z)}`
  const shape = (cls,pts) => `<path class="${cls}" d="M${pts.map(v=>point(...v)).join(' ')}Z"/>`
  function box(x,y,z,w,d,h,faces) {
    const l=x-w/2,r=x+w/2,a=y-d/2,b=y+d/2,c=z+h
    return shape(faces[0],[[l,a,z],[r,a,z],[r,a,c],[l,a,c]])+
           shape(faces[1],[[r,a,z],[r,b,z],[r,b,c],[r,a,c]])+
           shape(faces[2],[[l,a,c],[r,a,c],[r,b,c],[l,b,c]])
  }
  const concrete=['wall','shaded','slab']
  const window=['pane','shade-pane','wall']
  const line=['copper','copper','tape']
  const scores=([x,y,w,d])=>x-w/2-y+d/2
  const lots=layoutFor(p.id).sort((a,b)=>scores(a)-scores(b))
  const blocks=lots.map(([x,y,w,d,h])=>{
    let out=box(x,y,.04,w,d,h,concrete)
    for(let i=.38;i<h-.22;i+=.82) {
      out+=box(x,y,i,w+.05,d+.05,.32,window)
    }
    const edge=y-d/2
    out+=box(x,y,h+.02,w+.18,d+.18,.13,concrete)
    out+=box(x,y,h+.17,w*.54,d*.56,.25,window)
    out+=box(x,edge-.12,.02,Math.min(1.2,w/2),.2,.91,window)
    out+=box(x,edge-.25,.97,w*.75,.56,.114,line)
    return out
  }).join('')
  const label=p.image || (t.lang==='es'?'Manzana de ':'City block for ')+p.title
  return `<figure class="elevation" data-poster="${p.id}" role="img" aria-label="${label}" data-alt="${label}">
    <svg viewBox="0 0 600 600" aria-hidden="true" stroke-linejoin="round">
      <path class="survey" d="M18 345l548-347M35 590l549-346M22 146l550 235M11 298l562 240"/>
      ${box(0,0,-.94,13.95,11.74,.69,concrete)}
      ${box(0,0,-.25,13.82,11.61,.1,line)}
      ${box(0,0,-.15,13.91,11.71,.15,window)}
      ${box(0,0,0,12.47,9.83,.073,concrete)}
      ${blocks}
    </svg>
  </figure>`
}

