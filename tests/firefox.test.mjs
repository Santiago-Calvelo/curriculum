// Optional integration test using an installed Firefox and the local preview.
import { existsSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { firefox, binary } from './firefox-driver.mjs'

test('Firefox scrolls natively while following the camera in both directions',
     {skip:!existsSync(binary),timeout:60000}, async () => {
  const f = await firefox()
  const base = process.env.PREVIEW_URL || 'http://127.0.0.1:5173/'
  const read = () => f.run(`[scrollY, document.querySelector('[data-journey]').dataset.active, window.events, window.prevented]`)
  const click = selector => f.run(`document.querySelector(${JSON.stringify(selector)}).click()`)
  const waitFor = async expression => {
    for(let i=0;i<90;i++) {
      if(await f.run(expression)) return
      await f.wait(70)
    }
    assert.fail('Firefox timed out on '+expression)
  }
  try {
    await f.open(base)
    await waitFor("!!document.querySelector('.sequence canvas, .sequence video')")
    await f.run(`(()=>{
      window.prevented=window.events=0
      window.addEventListener('wheel',e=>{window.events++; if(e.defaultPrevented)window.prevented++},{passive:true})
      const draw=CanvasRenderingContext2D.prototype.drawImage
      window.paint=[]
      CanvasRenderingContext2D.prototype.drawImage=function(frame,...args){
        draw.apply(this,[frame,...args])
        if(this.canvas.closest('.sequence'))paint.push(frame.timestamp)
      }
      const start=performance.now()
      window.videos=new Set()
      function watch(){
        const active=document.querySelector('.sequence video.show')
        if(active)videos.add(active.currentTime)
        if(performance.now()-start<12000)requestAnimationFrame(watch)
      }
      watch()
    })()`)
    await f.wheel(100,12,50)
    await f.wait(700)
    const [down,active,events,canceled]=await read()
    console.log('Firefox wheel', {down,active,events,canceled})
    assert.equal(canceled,0)
    assert.ok(events>=10)
    assert.ok(down>1050 && down<1370,'the wheel must progress without stopping at a project')
    const [renders,videoPositions] = await f.run('[paint.length, videos.size]')
    console.log('Firefox motion samples', {renders,videoPositions})
    assert.ok(renders + videoPositions > 3)
    await f.wheel(-35, 6, 45)
    await f.wait(700)
    const [up]=await read()
    assert.ok(up < down-120 && up > down-360)
    await click('.directory-toggle')
    await click('#project-index a[href="#sage"]')
    await waitFor("Math.abs(document.getElementById('sage').getBoundingClientRect().top)<2 && document.querySelector('[data-journey]').dataset.at==='2'")
    const previousTheme=await f.run('document.documentElement.dataset.theme')
    await click('[data-theme-toggle]')
    await f.wait(400)
    assert.notEqual(await f.run('document.documentElement.dataset.theme'),previousTheme)
    assert.equal((await read())[1],'2')
    await click('#sage summary')
    await waitFor("document.getElementById('case-dialog').open")
    await click('.wayfinding button:last-child')
    assert.equal(await f.run("document.querySelector('.wayfinding button:last-child').getAttribute('aria-pressed')"),'true')
    await click('#case-dialog .dismiss')
    await f.wait(250)
    assert.equal(await f.run('document.activeElement.closest("article")?.id'),'sage')
    await click('.inspect')
    await waitFor("document.querySelector('#viewer canvas').width>320 || document.querySelector('.view-status').textContent===document.querySelector('.view-status').dataset.unavailable")
    console.log('Firefox viewer',await f.run("document.querySelector('#viewer canvas').hidden?'static':'webgl'"))
    await click('[data-floor="1"]')
    await click('#viewer .view-link')
    await waitFor("location.hash==='#cearca' && document.querySelector('[data-journey]').dataset.at==='1'")
    assert.deepEqual(f.errors,[])
  } finally { await f.close() }
})
