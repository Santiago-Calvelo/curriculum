// Optional browser validation using a pre-existing Playwright and Chrome/Edge.
// Run against the local preview: node tests/browser.cjs
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const fs = require('node:fs/promises')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const root = path.resolve(__dirname,'..')
const base = process.env.PREVIEW_URL || 'http://127.0.0.1:5173/'
const browserName = process.env.BROWSER || 'chrome'
const ids = ['home','cearca','sage','navi']
const errors = []
const delay = ms=>new Promise(resolve=>setTimeout(resolve,ms))
const digest = buffer => createHash('sha256').update(buffer).digest('hex')
const url = lang => base+(lang==='en'?'en/':'')

async function open(browser, viewport, lang='es', options={}, setup, target=url(lang)) {
  const [width,height] = viewport
  const page = await browser.newPage({viewport:{width,height},isMobile:width<760,hasTouch:width<760,locale:'es-AR',...options})
  page.setDefaultTimeout(6000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if (r.status()>=400) errors.push(r.status()+' '+r.url())})
  page.on('request',r=>{
    const request = new URL(r.url())
    if (['http:','https:'].includes(request.protocol) && request.hostname!=='127.0.0.1' && request.hostname!=='localhost') {
      errors.push('Unexpected external dependency '+request.hostname)
    }
  })
  await page.addInitScript(()=>{
    window.__shifts=0
    if ('PerformanceObserver' in window) {
      new PerformanceObserver(list=>{
        for(const entry of list.getEntries()) if (!entry.hadRecentInput) window.__shifts+=entry.value
      }).observe({type:'layout-shift',buffered:true})
    }
  })
  if (setup) await setup(page)
  await page.goto(target)
  await page.evaluate(()=>document.fonts.ready)
  assert.equal(await page.locator('html').getAttribute('lang'),lang)
  assert.equal(await page.locator('h1').count(),1)
  return page
}

async function go(page,id) {
  await page.evaluate(id=>document.getElementById(id).scrollIntoView({behavior:'instant'}),id)
}

async function landing(page,index) {
  await page.waitForFunction(n=>{
    const {active,at}=document.querySelector('[data-journey]').dataset
    const poster=document.querySelectorAll('.panel')[n].id.replace('home','overview')
    return Math.abs(document.querySelectorAll('.panel')[n].getBoundingClientRect().top)<2 && active===String(n) && at===String(n) && document.querySelector('[data-poster].show')?.dataset.poster===poster &&
      (location.protocol==='file:' || performance.getEntriesByType('resource').some(e=>e.name.endsWith('.mp4') && e.responseEnd))
  },index)
}

async function checkPdf(page,lang) {
  const promise = page.waitForEvent('download')
  await page.locator('header .download').click()
  const download = await promise
  const filename = 'santiago-calvelo-falduti-'+lang+'.pdf'
  assert.equal(download.suggestedFilename(),filename)
  const actual = await fs.readFile(await download.path())
  const expected = await fs.readFile(path.join(root,'assets/cv',filename))
  assert.equal(digest(actual),digest(expected))
  await download.delete()
}

async function content(browser,lang) {
  const page = await open(browser,[1440,900],lang,{},p=>p.addInitScript(()=>{
    // Verify the exact value without changing a person's clipboard.
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{window.__clipboard=s}}})
  }))
  await landing(page,0)
  const start = await page.evaluate(()=>({
    shifts:window.__shifts,
    mesh:performance.getEntriesByType('resource').some(r=>r.name.endsWith('model.js'))
  }))
  assert.equal(start.mesh,false)
  assert.ok(start.shifts<.1,'layout shift '+start.shifts)
  await checkPdf(page,lang)
  await page.locator('.quick-next').click()
  await landing(page,1)
  for(let i=1;i<4;++i) {
    if(i>1) {
      await page.locator('.quick-next').click()
      await landing(page,i)
    }
    const detail=page.locator('#'+ids[i]+' summary')
    await detail.focus()
    await page.keyboard.press('Enter')
    const dialog=page.locator('#case-dialog')
    await dialog.waitFor({state:'visible'})
    assert.equal(await dialog.locator('h3').textContent(),ids[i].toUpperCase())
    const interaction=dialog.locator('.experiment').first()
    const options=interaction.locator('.choices button')
    assert.equal(await options.first().getAttribute('aria-pressed'),'true')
    const before=await interaction.locator('.outcome:visible').textContent()
    await options.nth(1).click()
    assert.notEqual(await interaction.locator('.outcome:visible').textContent(),before)
    if (ids[i]==='sage') {
      const directions=dialog.locator('.wayfinding')
      const route=directions.locator('.outcome:visible')
      const first=await route.locator('p').innerText()
      await directions.locator('button').last().click()
      assert.notEqual(await route.locator('p').innerText(),first)
      assert.equal(await route.locator('.destination').getAttribute('x'),'389')
      assert.ok((await dialog.innerText()).includes('zxing-cpp'))
      assert.ok((await dialog.innerText()).includes('Google Places'))
    }
    await page.keyboard.press('Escape')
    await dialog.waitFor({state:'hidden'})
    await page.waitForFunction(id=>document.activeElement===document.querySelector('#'+id+' summary'), ids[i])
    await landing(page,i)
  }
  await page.locator('.quick-next').click()
  await page.waitForFunction(()=>location.hash==='#about' && document.getElementById('about').getBoundingClientRect().top < 142)
  for (const summary of await page.locator('.resume summary').all()) {
    await summary.click()
    assert.equal(await summary.evaluate(el=>el.parentNode.open),true)
  }
  await page.locator('nav#navigation a[href="#contact"]').click()
  await page.waitForFunction(()=>innerHeight+scrollY>=document.documentElement.scrollHeight-2)
  assert.equal(await page.locator('.utilities [data-locale]').getAttribute('href').then(v=>v.split('#').at(-1)),'contact')
  await page.locator('[data-copy]').click()
  assert.equal(await page.evaluate(()=>window.__clipboard),'scalvelo15@gmail.com')
  await page.locator('.back').click()
  await landing(page,0)
  await page.waitForFunction(()=>scrollY===0)
  await page.locator('.point-2').click()
  await landing(page,2)
  await page.locator('.utilities [data-locale]').click()
  await page.waitForFunction(language=>document.documentElement.lang!==language,lang)
  await landing(page,2)
  assert.equal(new URL(page.url()).hash,'#sage')
  console.log(lang,'PDF, cases, focus, disclosures, copy, anchor + locale switch OK. CLS',start.shifts)
  await page.close()
}

async function layout(browser) {
  const matrix=[[320,568],[360,640],[375,812],[390,844],[412,915],[768,1024],[844,390],[932,430],[1024,768],[1280,720],[1440,900],[1920,1080],[2560,1440]]
  const problems=[]
  for (const lang of ['es','en']) {
    const page=await open(browser,[1280,720],lang,{reducedMotion:'reduce'})
    for (const [width,height] of matrix) {
      await page.setViewportSize({width,height})
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      for (const [i,id] of ids.entries()) {
        await go(page,id)
        await page.waitForFunction(n=>document.querySelector('[data-journey]').dataset.active===String(n),i)
        const problemsAtSize=await page.evaluate(id=>{
          const failures=[]
          const get=q=>document.querySelector(q).getBoundingClientRect()
          const content=get('#'+id+(id==='home'?' .identity':' .chapter'))
          const image=get('.plate')
          const bar=get('header')
          const action=get('.quick-next')
          const bottom=get('[data-inspect]')
          const wide=image.left>innerWidth*.32
          const stageTop=get('.stage').top
          if(document.documentElement.scrollWidth>innerWidth+1) failures.push('page overflow')
          if(content.top<bar.bottom-2) failures.push('header overlaps content')
          if(wide && content.right>image.left+image.width*.055) failures.push('text too close to model '+Math.round(content.right-image.left))
          if(!wide && content.bottom>stageTop+3) failures.push('copy clipped by '+Math.round(content.bottom-stageTop))
          if(action.right>bottom.left) failures.push('actions overlap')
          if(action.bottom>innerHeight+1) failures.push('action below fold')
          if(document.querySelector('video')) failures.push('film despite reduced motion')
          if(document.querySelector('[data-poster].show')?.dataset.poster!==(id==='home'?'overview':id)) failures.push('wrong poster')
          return failures
        },id)
        for(const fail of problemsAtSize)problems.push([lang,width,height,id,fail])
      }
    }
    await page.close()
  }
  console.log('Layout issues', JSON.stringify(problems))
  assert.equal(problems.length,0)
  console.log('Checked',matrix.length*8,'chapter layouts with motion reduced')
}

async function motion(browser) {
  for (const mobile of [false,true]) {
    const page=await open(browser,mobile?[390,844]:[1366,768])
    if (mobile) {
      const devtools=await page.context().newCDPSession(page)
      await devtools.send('Emulation.setCPUThrottlingRate',{rate:4})
    }
    await landing(page,0)
    await page.waitForSelector('.sequence :is(canvas,video)',{state:'attached'})
    const samples = await page.evaluate(async()=>{
      const positions = [...document.querySelectorAll('.panel')].map(p=>p.getBoundingClientRect().top)
      const next = () => new Promise(resolve=>requestAnimationFrame(resolve))
      const jump = top => scrollTo({top,behavior:'instant'})
      const reading = document.querySelector('#cearca .chapter')
      const start = reading.getBoundingClientRect().top
      const draw = CanvasRenderingContext2D.prototype.drawImage
      const painted = []
      CanvasRenderingContext2D.prototype.drawImage = function(image,...args) {
        draw.apply(this,[image,...args])
        if (this.canvas.closest('.sequence')) painted.push(image.timestamp)
      }
      const legs = []
      let from = 0, drift = 0, covered = 0
      const stage = document.querySelector('[data-world]')
      const copies = [...document.querySelectorAll('.track > *')]
      for (const to of [1,2,3,2,1,0]) {
        await new Promise(r=>setTimeout(r,180))
        const videos = new Set()
        const sizes = new Set()
        painted.length = 0
        for (let n=1;n<=60;n++) {
          jump(positions[from]+(positions[to]-positions[from]) * n/60)
          await next()
          const video = document.querySelector('.sequence video.show')
          if (video) videos.add(video.currentTime)
          const plate = document.querySelector('.sequence :is(canvas,video).show')
          if (plate) sizes.add(plate.videoWidth || plate.width)
          drift = Math.max(drift,Math.abs(reading.getBoundingClientRect().top+scrollY-start))
          // On a phone, copy that can be read never goes under the city.
          const floor = stage.getBoundingClientRect().top
          for (const copy of copies) if (copy.style.opacity > .02) {
            covered = Math.max(covered,copy.getBoundingClientRect().bottom-floor)
          }
        }
        await new Promise(r=>setTimeout(r,300))
        const list=painted.length ? painted : [...videos]
        const unexpected=list.filter((v,k)=>k && (v-list[k-1])*(to-from)<0).length
        legs.push([to, list.length, unexpected, [...sizes], +document.querySelector('[data-journey]').dataset.at])
        from=to
      }
      CanvasRenderingContext2D.prototype.drawImage = draw
      for(const n of [.3,2,.7,2.9,2.3,1.1,0,1.6,3]) {
        jump(n*positions[1])
        await next()
      }
      return {legs,drift,covered}
    })
    console.log(mobile?'Phone 4x CPU slowdown':'Desktop',JSON.stringify(samples))
    if (mobile) assert.ok(samples.covered<1,'text slides under the city '+samples.covered)
    else assert.ok(samples.drift<1,'text moved independently of scroll')
    for (const [to,count,reversed,widths,stop] of samples.legs) {
      assert.ok(count>=9,'camera frames to '+to+': '+count)
      assert.equal(reversed,0,'camera reversed unexpectedly')
      assert.deepEqual(widths,[mobile?768:1200])
      assert.equal(to,stop)
    }
    await landing(page,3)
    if (mobile) {
      for(const [width,height,m] of [[844,390,false],[390,844,true]]) {
        await page.setViewportSize({width,height})
        await go(page,'sage')
        await landing(page,2)
        await page.waitForFunction(m=>performance.getEntriesByType('resource')
          .findLast(e=>e.name.endsWith('.mp4')).name.endsWith('-m.mp4')===m,m)
      }
      await page.locator('.menu-toggle').click()
      await page.locator('#navigation').waitFor({state:'visible'})
      await page.keyboard.press('Escape')
      await page.locator('#navigation').waitFor({state:'hidden'})
      await page.locator('.menu-toggle').click()
      await page.locator('.directory-toggle').click()
      await page.locator('#project-index a[href="#navi"]').click()
      await landing(page,3)
      assert.ok(await page.locator('#navigation').isHidden())
    }
    await page.close()
  }
}

async function scrolling(browser) {
  const page=await open(browser,[1440,900])
  await landing(page,0)
  await page.mouse.move(500,450)
  await page.evaluate(()=>{
    window.canceled=0
    window.positions=[]
    addEventListener('wheel',event=>{if(event.defaultPrevented) window.canceled++},{passive:true})
    addEventListener('scroll',()=>positions.push(scrollY),{passive:true})
  })
  for (const [count, delta] of [[12,100],[20,-18],[14,4],[16,160]]) {
    const start = await page.evaluate(()=>{window.positions=[];return scrollY})
    for (let i=0;i<count;i++) {
      await page.mouse.wheel(0,delta)
      await delay(21)
    }
    await delay(350)
    const [end,events,canceled]=await page.evaluate(()=>[scrollY,window.positions,window.canceled])
    assert.equal(canceled,0)
    assert.equal(end,start+count*delta,'native scroll distance')
    assert.ok(events.every((n,i)=>!i || (n-events[i-1])*delta>=0))
  }
  const before=await page.evaluate(()=>scrollY)
  await page.keyboard.press('PageUp')
  await page.waitForFunction(y=>scrollY<y,before)
  await page.keyboard.press('Home')
  await landing(page,0)
  await page.keyboard.press('ArrowDown')
  await page.waitForFunction(()=>scrollY>0)
  await delay(500)
  assert.ok(await page.evaluate(()=>scrollY<innerHeight*.25))
  await page.close()
  const phone=await open(browser,[390,844])
  const cdp=await phone.context().newCDPSession(phone)
  const swipe=async(from,to)=>{
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:200,y:from}]})
    for(let k=1;k<=10;k++) {
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:200,y:from+(to-from)*k/10}]})
      await delay(26)
    }
    await delay(150)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await delay(500)
    return phone.evaluate(()=>scrollY)
  }
  const down=await swipe(600,400)
  assert.ok(down>80 && down<350,'short swipe '+down)
  assert.ok(await swipe(300,440)<down,'upward scroll')
  await phone.close()
  console.log('Mouse wheel, trackpad-size deltas, keyboard and touch scroll without a snap or lock')
}

async function theme(browser) {
  const page=await open(browser,[1440,900],'es',{colorScheme:'dark'})
  const requested=[]
  page.on('request',r=>requested.push(r.url()))
  await page.reload()
  await landing(page,0)
  assert.equal(await page.locator('html').getAttribute('data-theme'),'dark')
  assert.ok(requested.some(u=>u.includes('/night/overview.webp')) && !requested.some(u=>u.endsWith('/world/overview.webp')),'only the night plate')
  await page.locator('.directory-toggle').click()
  await page.locator('#project-index a[href="#sage"]').click()
  await landing(page,2)
  await page.locator('[data-theme-toggle]').click()
  await landing(page,2)
  assert.equal(await page.locator('picture.day.show').count()+await page.locator('video.show').count()>0,true)
  await page.reload()
  assert.equal(await page.locator('html').getAttribute('data-theme'),'light')
  // The pick holds until the system changes, live or between visits.
  await page.emulateMedia({colorScheme:'light'})
  await page.emulateMedia({colorScheme:'dark'})
  await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark')
  for (const stale of ['light','light:light']) {
    await page.evaluate(value=>localStorage.setItem('theme',value),stale)
    await page.reload()
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark','stale pick '+stale)
  }
  await page.close()
  const problems=[]
  for (const width of [320,360,390,480,768,930,931,1024,1100,1280,1440,1920]) {
    const p=await open(browser,[width,width<760?740:800],'es',{reducedMotion:'reduce'})
    for (const id of ['home','sage','contact']) {
      await go(p,id)
      problems.push(...await p.evaluate(([id,width])=>{
        const parts=[...document.querySelectorAll('.brand, #navigation, .language, .reach > a, .theme, .menu-toggle')]
          .map(el=>[el.className||el.id||el.title,el.getBoundingClientRect()]).filter(([,b])=>b.width && b.height<200)
        const out=[]
        if (document.querySelectorAll('.reach > a').length!==3) out.push('missing link')
        parts.forEach(([a,x],i)=>{
          if (x.left<0||x.right>document.documentElement.clientWidth||x.top<0||x.bottom>innerHeight) out.push([id,width,a,'out of view'])
          parts.slice(i+1).forEach(([b,y])=>{if(x.left<y.right-1&&y.left<x.right-1&&x.top<y.bottom&&y.top<x.bottom) out.push([id,width,a,b])})
        })
        return out
      },[id,width]))
    }
    await p.close()
  }
  assert.deepEqual(problems,[])
  console.log('Night theme, saved choice, and header links always in view OK')
}

async function keyboard(browser) {
  for (const [width,height,lang,reduce] of [
    [320,568,'es',true],[390,844,'es',false],[390,844,'en',true],
    [768,1024,'en',false],[1280,720,'es',true],[1440,900,'en',false]
  ]) {
    const page=await open(browser,[width,height],lang,{reducedMotion:reduce?'reduce':'no-preference'})
    await page.locator('.inspect').focus()
    for (const [key,id] of [
      ['Tab','cearca'],['Tab','sage'],['Tab','navi'],['Tab','about'],
      ['Shift+Tab','navi'],['Shift+Tab','sage'],['Shift+Tab','cearca']
    ]) {
      await page.keyboard.press(key)
      await page.waitForFunction(id=>{
        const summary=document.activeElement
        if (!summary.matches('#'+id+' summary')) return false
        const box=summary.getBoundingClientRect()
        return [box.top+2,box.bottom-2].every(y=>summary.contains(document.elementFromPoint(box.x+box.width/2,y)))
      },id).catch(()=>assert.fail([width,height,lang,key,id,'focus is hidden'].join(' ')))
      if (id==='sage' && key==='Tab') {
        await page.keyboard.press('Enter')
        await page.locator('#case-dialog[open] .dismiss:focus').waitFor()
        await page.keyboard.press('Escape')
        await page.locator('#sage summary:focus').waitFor()
      }
    }
    await page.close()
  }
  console.log('Tab and Shift+Tab, visible case controls, focus after Escape OK')
}

async function atlas(browser) {
  for (const [width,height,lang] of [[1440,900,'es'],[1024,768,'en'],[390,844,'es'],[320,568,'en']]) {
    const small=width<600
    const page=await open(browser,[width,height],lang,{reducedMotion:'reduce',colorScheme:'dark'})
    const follow=async selector=>{
      if(small)await page.locator(selector).tap()
      else await page.locator(selector).click()
    }
    for (const [i,id] of ['cearca','sage','navi','about'].entries()) {
      await go(page,'home')
      await page.locator('.callouts:not(.inactive)').waitFor()
      const sign='.callouts a[href="#'+id+'"]'
      const exposed=await page.locator(sign).evaluate(a=>['.sign','.plot'].every(cls=>{
        const el=a.querySelector(cls),r=el.getBoundingClientRect()
        return r.left>=0 && r.right<=innerWidth+1 && r.top>0 && r.bottom<innerHeight &&
          a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      }))
      assert.ok(exposed,'unreachable on '+width+' / '+id)
      await follow(sign+(i%2?' .sign':' .plot'))
      await page.waitForFunction(id=>location.hash==='#'+id && document.querySelector('.utilities [data-locale]').hash==='#'+id,id)
      if (id==='about') continue
      await page.waitForFunction(id=>Math.abs(document.getElementById(id).getBoundingClientRect().top)<2,id)
      assert.equal(await page.locator('.stops [aria-current]').getAttribute('href'),'#'+id)
      await follow('.route-map')
      await page.locator('#city-map[open]').waitFor()
      assert.equal(await page.locator('.map-lot.marked').getAttribute('href'),'#'+id)
      assert.equal(await page.locator('.address-list [aria-current]').getAttribute('href'),'#'+id)
      await page.keyboard.press('Escape')
      await page.locator('.route-map:focus').waitFor()
    }
    if (width<=930)await follow('.menu-toggle')
    await follow('.directory-toggle')
    await follow('[data-lot="sage"]')
    await page.waitForFunction(()=>location.hash==='#sage' && document.querySelector('[data-journey]').dataset.active==='2')
    assert.equal(await page.locator('dialog[open]').count(),0)
    assert.equal(await page.locator('html.locked').count(),0)
    if (!small) {
      await follow('[data-stop="3"]')
      await page.waitForFunction(()=>location.hash==='#navi' && document.querySelector('[data-journey]').dataset.at==='3')
    }
    assert.ok(!await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>/\.mp4$|\/model\.js$/.test(e.name))))
    await page.close()
  }
  console.log('City labels, plot hits, map/list synchronization, location, locale and route OK')
}

async function picking(browser) {
  for(const [width,height,lang] of [[1440,900,'es'],[390,844,'en']]){
    const mobile=width<600
    const p=await open(browser,[width,height],lang,{reducedMotion:'reduce',colorScheme:mobile?'dark':'light'})
    const canvas=p.locator('#viewer canvas')
    await p.locator('.inspect').click()
    await p.waitForFunction(()=>document.querySelector('#viewer canvas').width>320)
    const box=await canvas.boundingBox()
    const fit=Math.min(box.width/50.76,box.height/40.1)
    const hit=mobile?p.touchscreen.tap.bind(p.touchscreen):p.mouse.click.bind(p.mouse)
    const center=[box.x+box.width/2,box.y+box.height/2]
    // Projection at the initial pose. The pixel sample uses the actual
    // WebGL normals attachment, after rasterization and depth testing.
    for (const [id,x,y] of [['cearca',-3.92,-6.01],['sage',10.36,-2.492],['navi',-9.72,1.214],['about',2.57,7.521]]) {
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      await hit(center[0]+x*fit,center[1]+y*fit)
      await p.locator('#viewer [data-project="'+id+'"][aria-pressed="true"]').waitFor()
      assert.equal(await p.locator('#viewer .view-link').getAttribute('href'),'#'+id)
      await p.locator('[data-block="0"]').click()
    }
    // After rotating, the picking buffer must follow the new projection.
    for (const [id,wx,wy] of [['cearca',-7.35,6.1],['navi',-7.35,-6.1],['about',7.35,-6.1],['sage',7.35,6.1]]) {
      await canvas.focus()
      for(let n=0;n<6;n++)await p.keyboard.press('ArrowLeft')
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      const angle=-60*Math.PI/180
      const x=wx*Math.cos(angle)+wy*Math.sin(angle)
      const y=(-wx*Math.sin(angle)+wy*Math.cos(angle))*Math.sin(38*Math.PI/180)
      await hit(center[0]+x*fit,center[1]-y*fit)
      await p.locator('#viewer [data-project="'+id+'"][aria-pressed="true"]').waitFor()
      if (id!=='sage') await p.locator('[data-block="0"]').click()
    }
    await p.locator('.view-link').click()
    await p.waitForFunction(()=>location.hash==='#sage' && document.querySelector('[data-journey]').dataset.at==='2')
    await p.close()
  }
  console.log('Desktop and touch select all four sites before and after camera rotation OK')
}

async function viewer(browser) {
  const page=await open(browser,[1366,768])
  await page.locator('.inspect').click()
  const canvas=page.locator('#viewer canvas')
  await page.waitForFunction(()=>document.querySelector('#viewer canvas').width>320 && !document.querySelector('#viewer canvas').hidden)
  const capture=async()=>{
    await delay(180)
    return digest(await canvas.screenshot())
  }
  await canvas.focus()
  // Compare like-for-like after keyboard focus is established. Switching
  // input modality changes rasterization of the canvas' focus layer.
  await page.keyboard.press('Home')
  const home=await capture()
  await page.keyboard.press('ArrowLeft')
  assert.notEqual(await capture(),home)
  await page.keyboard.press('Home')
  assert.equal(await capture(),home)
  const box=await canvas.boundingBox()
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
  await page.mouse.down()
  await page.mouse.move(box.x+box.width/2+140,box.y+box.height/2+52,{steps:8})
  await page.mouse.up()
  const rotated=await capture()
  assert.notEqual(rotated,home)
  await page.locator('[data-view="zoomIn"]').click()
  assert.notEqual(await capture(),rotated)
  const views=new Set([home])
  for (const i of [1,2,3]) {
    await page.locator('[data-block="'+i+'"]').click()
    views.add(await capture())
  }
  assert.equal(views.size,4)
  await page.locator('.view-link').click()
  await landing(page,3)
  await page.locator('.inspect').click()
  await canvas.evaluate(el=>el.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await page.locator('[data-fallback]').waitFor({state:'visible'})
  await page.locator('[data-block="1"]').click()
  assert.match(await page.locator('[data-fallback]').getAttribute('src'),/cearca/)
  await page.keyboard.press('Escape')
  await page.locator('.inspect').click()
  await page.locator('[data-fallback]').waitFor({state:'visible'})
  console.log('3D rotation, zoom, layer selection, navigation and forced context loss OK')
  await page.close()
}

async function fallback(browser) {
  for (const [width,height,scheme,mode] of [[390,844,'light','day'],[1440,900,'dark','night']]) {
    const page=await open(browser,[width,height],'es',{javaScriptEnabled:false,colorScheme:scheme})
    assert.equal(await page.locator('h1').isVisible(),true)
    const visible=page.locator('.panel picture:visible')
    const posters=await page.locator('.panel:has(>picture)').count()
    assert.equal(await visible.count(),posters)
    assert.equal(await page.locator('.panel picture.'+mode+':visible').count(),posters)
    assert.equal(await page.locator('html').evaluate(el=>getComputedStyle(el).colorScheme),scheme)
    assert.equal(await page.locator('video').count(),0)
    await page.locator('#sage summary').click()
    assert.equal(await page.locator('#sage .case-content').isVisible(),true)
    assert.equal(await page.locator('#sage .close-up.'+mode).isVisible(),true)
    await checkPdf(page,'es')
    await page.close()
  }
  // Deliberately stall the on-demand model. A visitor can still choose and
  // open other projects, and sees an image instead of a blank canvas.
  let release
  const waitForModel=new Promise(resolve=>{release=resolve})
  const pending=await open(browser,[1280,800],'es',{reducedMotion:'reduce'},p=>
    p.route('**/world/model.js',async route=>{await waitForModel;await route.continue()}))
  await pending.locator('.inspect').click()
  await pending.locator('[data-fallback]').waitFor({state:'visible'})
  await pending.locator('#viewer [data-project="sage"]').click()
  assert.match(await pending.locator('[data-fallback]').getAttribute('src'),/sage\.webp$/)
  assert.equal(await pending.locator('.view-link').getAttribute('href'),'#sage')
  release()
  await pending.waitForFunction(()=>document.querySelector('#viewer canvas').width>320)
  assert.equal(await pending.locator('[data-fallback]').isVisible(),false)
  await pending.close()
  const limited=await open(browser,[1280,800],'es',{},p=>p.addInitScript(()=>{
    Object.defineProperty(navigator,'connection',{value:{saveData:true}})
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind==='webgl2'?null:get.apply(this,[kind,...args])}
  }))
  await go(limited,'navi')
  await limited.locator('[data-poster=navi].show:visible').waitFor()
  assert.equal(await limited.locator('video').count(),0)
  await limited.locator('.inspect').click()
  await limited.locator('[data-fallback]').waitFor({state:'visible'})
  assert.equal(await limited.locator('#viewer canvas').isVisible(),false)
  await limited.close()
  const local=await open(browser,[1280,720],'en',{},null,pathToFileURL(path.join(root,'en/index.html')).href)
  await go(local,'sage')
  await landing(local,2)
  await local.locator('.inspect').click()
  await local.waitForFunction(()=>document.querySelector('#viewer canvas').width>320)
  await local.close()
  console.log('JS off, Save-Data, WebGL disabled, file preview OK')
}

// The fixtures live in this browser context only, never in the output tree.
async function catalogue(browser) {
  const { page:renderPage }=await import('../src/template.mjs')
  const { projectsFor, readProjects, scenes }=await import('../src/projects.mjs')
  const items=readProjects().filter(r=>Object.hasOwn(scenes,r.id)).sort((a,b)=>scenes[a.id].block-scenes[b.id].block)
  for (let i=4; i<=10; ++i) {
    items.push({
      id:'test-'+i, title:'Test '+i, order:i*10, stack:['Node.js','Redis','PostgreSQL'],
      es:{category:'Prueba técnica',role:'Backend',subtitle:'Recepción de pedidos',intro:'Caso de prueba',story:'Detalle de prueba',diagram:['Solicitud','Validación','Registro']},
      en:{category:'Test project',role:'Backend',subtitle:'Order intake',intro:'Test case',story:'Test description',diagram:['Request','Validation','Storage']}
    })
  }
  // Check both an explicit process diagram and the automatic elevation.
  for (const record of items.slice(3,-1)) {
    for (const lang of ['es','en']) delete record[lang].diagram
  }
  // The four modeled blocks retain their physical positions regardless of reading order.
  items.splice(1,0,items.splice(5,1)[0])
  for (const [lang,width,height] of [['es',1440,900],['en',390,844]]) {
    const {default:t}=await import('../src/'+lang+'.mjs')
    const html=renderPage({...t,projects:projectsFor(lang,items)})
    const page=await open(browser,[width,height],lang,{colorScheme:'dark'},p=>
      p.route(url(lang),route=>route.fulfill({body:html,contentType:'text/html; charset=utf-8'})))
    assert.equal(await page.locator('.panel.project').count(),10)
    assert.equal(await page.locator('.callouts a').count(),4)
    assert.equal(await page.locator('#project-index a').count(),11)
    assert.equal(await page.locator('.map-lot').count(),11)
    assert.equal(await page.locator('#viewer [data-block]').count(),12)
    const homeMap=page.locator('.route-map')
    await homeMap.waitFor({state:'visible'})
    if(process.env.CAPTURE)await page.screenshot({path:'tmp/shots/expanded-home-'+lang+'.png'})
    await homeMap.click()
    await page.locator('#project-index a[href="#test-10"]').focus()
    if(process.env.CAPTURE)await page.screenshot({path:'tmp/shots/expanded-map-'+lang+'.png'})
    await page.keyboard.press('Enter')
    await page.waitForFunction(()=>Math.abs(document.getElementById('test-10').getBoundingClientRect().top)<1.5)
    const diagram=page.locator('.sequence .diagram.show')
    assert.equal(await diagram.locator('span').count(),3)
    assert.equal(await diagram.getAttribute('data-poster'),'test-10')
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    if(process.env.CAPTURE)await page.screenshot({path:'tmp/shots/catalogue-'+lang+'.png'})
    await page.locator('#test-10 summary').click()
    await page.locator('#case-dialog').waitFor({state:'visible'})
    assert.equal(await page.locator('#case-dialog h3').textContent(),'Test 10')
    await page.keyboard.press('Escape')
    await page.locator('.inspect').click()
    await page.waitForFunction(()=>!document.querySelector('#viewer canvas').hidden && document.querySelector('#viewer canvas').width>320)
    assert.equal(await page.locator('#viewer .view-link').getAttribute('href'),'#test-10')
    const choose=page.locator('.place-select')
    const current=await choose.inputValue()
    assert.ok(Number(current)>4)
    await choose.selectOption('0')
    await delay(230)
    if(process.env.CAPTURE)await page.screenshot({path:'tmp/shots/extended-'+lang+'.png'})
    assert.equal(await page.locator('#viewer .view-link').getAttribute('href'),'#home')
    const city=digest(await page.locator('#viewer canvas').screenshot())
    await choose.selectOption(current)
    await delay(240)
    if(process.env.CAPTURE)await page.screenshot({path:'tmp/shots/extended-block-'+lang+'.png'})
    assert.notEqual(digest(await page.locator('#viewer canvas').screenshot()),city)
    assert.equal(await page.locator('#viewer .view-link').getAttribute('href'),'#test-10')
    await page.keyboard.press('Escape')
    await go(page,'test-8')
    await page.locator('.elevation.show[data-poster="test-8"]').waitFor()
    assert.ok(await page.locator('.elevation.show path').count()>24)
    if(process.env.CAPTURE)await page.screenshot({path:'tmp/shots/expanded-elevation-'+lang+'.png'})
    await go(page,'sage')
    await page.locator('.inspect').click()
    assert.equal(await page.locator('[data-block="2"]').getAttribute('aria-pressed'),'true')
    await page.keyboard.press('Escape')
    assert.ok(!/undefined/.test(html))
    assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('test-'))), false)
    await page.close()
  }
  console.log('10 chapters reordered, corresponding plots on the city map and 3D buildings OK')
}

async function resilience(browser) {
  // Without WebCodecs the same file supports ordinary video seeks.
  const simple=await open(browser,[1280,720],'es',{},p=>p.addInitScript(()=>{
    Object.defineProperty(window,'VideoDecoder',{value:undefined})
  }))
  await landing(simple,0)
  await simple.evaluate(()=>scrollTo({top:300,behavior:'instant'}))
  await simple.waitForFunction(()=>document.querySelector('video.show')?.currentTime>.35)
  await simple.emulateMedia({reducedMotion:'reduce'})
  await simple.waitForFunction(()=>!document.querySelector('.sequence video, .sequence canvas'))
  await go(simple,'sage')
  await simple.locator('.sequence .day.show[data-poster="sage"]').waitFor()
  await simple.emulateMedia({reducedMotion:'no-preference'})
  await simple.waitForFunction(()=>!!document.querySelector('.sequence video'))
  await simple.close()
  const offline=await open(browser,[390,844],'en',{},p=>p.route('**/*.mp4',route=>route.abort()))
  await go(offline,'navi')
  await offline.waitForFunction(()=>document.querySelector('[data-journey]').dataset.at==='3')
  await offline.locator('#navi summary').click()
  assert.equal(await offline.locator('#case-dialog h3').textContent(),'NAVI')
  await offline.close()
  const denied=await open(browser,[390,844],'en',{colorScheme:'dark'},p=>p.addInitScript(()=>{
    Object.defineProperty(window,'localStorage',{get(){throw Error('storage denied')}})
  }))
  await denied.locator('[data-theme-toggle]').click()
  assert.equal(await denied.locator('html').getAttribute('data-theme'),'light')
  await denied.close()
  console.log('WebCodecs disabled, reduced motion changed live, video requests blocked, storage denied OK')
}

;(async()=>{
  const browser=await chromium.launch({channel:browserName,headless:true})
  try {
    const checks={layout,content:async b=>{await content(b,'es');await content(b,'en')},motion,scrolling,theme,keyboard,atlas,picking,viewer,fallback,catalogue,resilience}
    const selected=process.argv.slice(2)
    for(const [name,check] of Object.entries(checks)){
      if (selected.length && !selected.includes(name)) continue
      try {await check(browser)}catch(error) {console.error(name,error);process.exitCode=1}
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
})()
