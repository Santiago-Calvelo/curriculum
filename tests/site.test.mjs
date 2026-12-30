import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { page } from '../src/template.mjs'
import { projectsFor, readProjects } from '../src/projects.mjs'
import { indexFilm, frameTable } from '../tools/film.mjs'
import es from '../src/es.mjs'
import en from '../src/en.mjs'

const root = new URL('../',import.meta.url)
const read = file => readFileSync(new URL(file,root))
const origin = process.env.SITE_URL?.replace(/\/+$/, '') || ''
const compiled = origin && origin + '/'

for (const t of [es,en]) {
  const filename = t.lang==='es' ? 'index.html' : 'en/index.html'
  const html = page(t)
  const matches = regexp => [...html.matchAll(regexp)].map(m=>m[1])
  test(t.lang+' / generated page and navigation',()=>{
    assert.ok(read(filename).toString().replaceAll('\r\n','\n')===page(t,compiled),'Regenerate '+filename+' with npm run build')
    assert.equal(matches(/<h1\b/g).length,1)
    assert.ok(html.includes('<html lang="'+t.lang+'">'))
    assert.doesNotMatch(html,/\b(?:undefined|NaN)\b/)
    const ids = matches(/\sid="([^"]+)"/g)
    assert.equal(ids.length,new Set(ids).size,'unique HTML identifiers')
    for (const id of [...matches(/href="#([^"]+)"/g),...matches(/aria-(?:controls|labelledby)="([^"]+)"/g)]) {
      assert.ok(ids.includes(id),'no target for '+id)
    }
    assert.deepEqual(matches(/<article [^>]*id="([^"]+)" data-panel/g),t.projects.map(p=>p.id))
    assert.equal(matches(/<a [^>]+download\b/g).length,2)
    const person=JSON.parse(matches(/<script type="application\/ld\+json">(.+?)<\/script>/g)[0])
    assert.equal(person.name,'Santiago Calvelo Falduti')
    assert.equal(person.email,'mailto:scalvelo15@gmail.com')
    for (const target of person.sameAs) assert.ok(html.includes('href="'+target+'"'))
  })
  test(t.lang+' / all local assets and alternate links resolve',()=>{
    const here=new URL(filename,root)
    const resources=matches(/\s(?:href|src|srcset|data-model)="([^"#]+)"/g)
    for(const file of resources){
      if (/^(https?:|mailto:)/.test(file)) continue
      const url=new URL(file,here)
      assert.ok(url.href.startsWith(root.href) && existsSync(url),file)
    }
    assert.doesNotMatch(html,/<(?:script|img|link)[^>]+(?:src|href)="(?:https?:)?\/\//)
    assert.match(html, /<meta name="description" content="[^"]+"/)
    assert.ok(html.includes('assets/share-'+t.lang+'.png'))
    const card=read('assets/share-'+t.lang+'.png')
    assert.equal(card.toString('ascii',1,4),'PNG')
    assert.deepEqual([card.readUInt32BE(16),card.readUInt32BE(20)],[1200,630])
    assert.ok(card.length > 180000)
    const cv='assets/cv/santiago-calvelo-falduti-'+t.lang+'.pdf'
    assert.equal(read(cv).toString('ascii',0,5),'%PDF-')
    assert.equal(resources.filter(x=>x.endsWith(cv)).length,2)
    for(const name of ['ibmplexmono','spacegrotesk']){
      assert.equal(read('assets/fonts/'+name+'.woff2').toString('ascii',0,4),'wOF2')
      assert.match(read('assets/fonts/'+name+'-OFL.txt').toString(),/OPEN FONT LICENSE/i)
    }
  })
  test(t.lang+' / subdirectory publication metadata',()=>{
    const base='https://example.org/portfolio/'
    const site=page(t,base)
    assert.ok(site.includes('rel="canonical" href="'+base+(t.lang==='es'?'':'en/')+'"'))
    assert.ok(site.includes('property="og:image" content="'+base+'assets/share-'+t.lang+'.png"'))
    for(const code of ['es','en','x-default']){
      assert.ok(site.includes('hreflang="'+code+'" href="'+base+(code==='en'?'en/':'')+'"'))
    }
    assert.ok(!html.includes('rel="canonical"'))
  })
}

test('The root page follows the system language until the reader picks one',()=>{
  const boot = page(es).match(/<script>(\(function[\s\S]+?)<\/script>/)[1]
  const run = (language, saved) => {
    let sent = null
    const node = {dataset:{}, append(){}}
    new Function('localStorage','navigator','location','matchMedia','document', boot)(
      {getItem:key=>key==='lang' ? saved : null}, {language}, {search:'', hash:'#sage', replace:url=>{sent=url}},
      ()=>({matches:false}), {documentElement:node, head:node, createElement:()=>({}), querySelector:()=>node})
    return sent
  }
  assert.equal(run('es-AR',null),null)
  assert.equal(run('en-US',null),'en/index.html#sage')
  assert.equal(run('en-US','es'),null)
  assert.equal(run('es-AR','en'),'en/index.html#sage')
  assert.doesNotMatch(page(en),/location\.replace/)
})

test('Bilingual content, source attributions and project examples',()=>{
  assert.deepEqual(es.projects.map(p=>p.id),en.projects.map(p=>p.id))
  assert.deepEqual(es.sections.map(s=>s[1].length),en.sections.map(s=>s[1].length))
  for(const t of [es,en]){
    const sage=t.projects.find(p=>p.id==='sage')
    const content=JSON.stringify(sage)
    for(const word of ['QR','zxing-cpp','Redis','Google Places','Docker','GitHub Actions','VPS']) assert.ok(content.includes(word),word)
    assert.equal(sage.map.options.length,2)
    assert.equal(sage.map.instructions.length,2)
    assert.equal(sage.choice.options.length,2)
    assert.equal(t.projects.filter(p=>p.scene).length,3)
    assert.doesNotMatch(page(t),/seven members|siete personas|API externa|Other team members/)
  }
})

test('Additional projects need neither a new model layer nor a video',()=>{
  const extra={id:'example', title:'Example & Test',stack:['TypeScript'],es:{category:'Tipo',subtitle:'Prueba',intro:'Resumen',role:'Rol',story:'Texto'},en:{category:'Type',subtitle:'Test',intro:'Intro',role:'Role',story:'Body'}}
  const records=[...readProjects(),extra]
  const projects=projectsFor('es',records)
  const html=page({...es,projects})
  assert.ok(html.includes('Example &amp; Test'))
  assert.ok(html.includes('class="elevation" data-poster="example"'))
  assert.ok(html.includes('data-roofs="['))
  assert.ok(html.includes('Ver los 4 proyectos'))
  assert.doesNotMatch(html,/example(-detail|-m)?\.(?:mp4|webp)/)
  assert.equal([...html.matchAll(/data-block="/g)].length,6)
  assert.match(html,/data-lot="example"/)
  assert.match(html,/data-address="example"/)
  assert.throws(()=>projectsFor('es',[...records,extra]),/duplicate/)
  assert.throws(()=>projectsFor('en',[{...extra,en:undefined}]),/en.category/)
})

test('The camera observes native scrolling, and its MIT credit is local',()=>{
  const player=read('assets/scroll-world.js').toString()
  assert.doesNotMatch(player,/preventDefault\(|(?:scrollTo|scrollIntoView)\(|addEventListener\(['"](?:wheel|touchmove)/)
  assert.match(player,/oso95\/scroll-world/)
  assert.match(read('assets/scroll-world-LICENSE.txt').toString(),/MIT License/)
})

test('All 12 camera segments have 91 samples, 16 seek points and no audio track',()=>{
  assert.equal(read('assets/world/index.js').toString().replaceAll('\r\n','\n'),frameTable())
  for (const mode of ['', 'night/']) {
    const path='assets/world/'+mode
    for(const id of ['overview','cearca','sage','navi']){
      for(const suffix of ['', '-m']){
        const poster=read(path+id+suffix+'.webp')
        assert.equal(poster.toString('ascii',8,12),'WEBP')
        if (id==='overview')continue
        const film=read(path+'scroll-'+id+suffix+'.mp4')
        const {codec,sizes,offset}=indexFilm(film)
        assert.ok(codec.startsWith('avc1.'))
        assert.equal(sizes.length,91)
        assert.ok(sizes.every(n=>n>0))
        assert.ok(!film.subarray(0,offset).includes('soun'))
        const header=film.indexOf('avc1',film.indexOf('stsd'))
        assert.deepEqual([film.readUInt16BE(header+28),film.readUInt16BE(header+30)],suffix?[768,832]:[1200,1200])
      }
      if(id!=='overview') assert.equal(read(path+id+'-detail.webp').toString('ascii',8,12),'WEBP')
    }
  }
})

test('The packed city has four selectable blocks and the street grid',()=>{
  const encoded=read('assets/world/model.js').toString().split('"')[1]
  const bytes=gunzipSync(Buffer.from(encoded,'base64'))
  assert.equal(bytes.toString('ascii',0,4),'SCF2')
  const vertices=bytes.readUInt32LE(4)
  const layers=Array.from({length:5},(_,i)=>bytes.readUInt32LE(i*4+8))
  const offset=28+vertices*12
  assert.ok(layers.every(i=>i>0&&i%3===0))
  assert.equal(bytes.length,offset+layers.reduce((sum,n)=>sum+n*4,0))
  for(let i=offset;i<bytes.length;i+=4)assert.ok(bytes.readUInt32LE(i)<vertices)
})

