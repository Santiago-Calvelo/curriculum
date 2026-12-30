// Optional production utility. Use an existing Playwright and Chrome to
// typeset the Open Graph images from the actual site, without a network.
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const root = path.resolve(__dirname,'..')

;(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER || 'chrome',headless:true})
  try {
    for (const lang of ['es','en']) {
      const tab=await browser.newPage({
        viewport:{width:1200,height:630},reducedMotion:'reduce',colorScheme:'light'
      })
      const file=path.join(root,lang==='es'?'':'en','index.html')
      await tab.goto(pathToFileURL(file).href)
      await tab.addStyleTag({content:`
        :root {--header:124px;--model-size:635px}
        body {overflow:hidden}
        .masthead {background:transparent}
        .panels .project {visibility:hidden}
        .masthead::after, #navigation, .utilities, .quick-next, .inspect,
        .drawing::before, .clock, .location svg, .route-nav {display:none}
        .mark {width:57px}
        .masthead-layout {display:flex}
        .drawing .location {
          color:var(--soft);left:74px;bottom:auto;top:35px;transform:none;
          font:500 15px var(--mono);letter-spacing:-.04em
        }
        .panel {padding:100px 0 0}
        .identity {padding:0}
        h1 {font-size:112px}
        .profession {font-size:30px;margin-top:35px}
        .plate {left:70.5%;top:50%}
        .ordinal {font-size:12px}
        .sign {font-size:15px}
      `})
      await tab.evaluate(async()=>{
        await document.fonts.ready
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
        await document.querySelector('.sequence .day.show[data-poster="overview"] img').decode()
      })
      const png=await tab.screenshot({path:path.join(root,'assets','share-'+lang+'.png')})
      if (png.length < 180000) throw Error('Missing model on the '+lang+' share image')
      await tab.close()
    }
  } finally {await browser.close()}
})()

