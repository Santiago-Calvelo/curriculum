import { mkdir, writeFile, cp, copyFile, unlink } from 'node:fs/promises'
import { frameTable } from './film.mjs'
import { fileURLToPath } from 'node:url'
import { page } from '../src/template.mjs'
import { mark } from '../src/icons.mjs'
import es from '../src/es.mjs'
import en from '../src/en.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
process.chdir(root)
const origin = process.env.SITE_URL?.replace(/\/+$/, '') || ''
if (origin && (!/^https?:\/\/[^\s"'<>?#]+$/i.test(origin) || !URL.canParse(origin))) {
  throw Error('SITE_URL must be an absolute HTTP(S) URL without a query string or fragment')
}
const publicBase = origin ? origin + '/' : ''
await mkdir('en', {recursive: true})
await Promise.all([
  writeFile('assets/world/index.js',frameTable()),
  writeFile('index.html',page(es,publicBase)),
  writeFile('en/index.html',page(en,publicBase)),
  writeFile('assets/mark.svg',mark.replace('currentColor','#f64c13'))
])
if (!process.argv.includes('--pages-only')) {
  await mkdir('dist/en',{recursive:true})
  await Promise.all([
    copyFile('index.html','dist/index.html'),copyFile('en/index.html','dist/en/index.html'),
    cp('assets','dist/assets',{recursive:true,filter:path => !/[\\/](to|back)-(cearca|sage|navi)(-m)?\.mp4$/.test(path)})
  ])
  if (publicBase) {
    const urls=[publicBase,publicBase+'en/'].map(u=>`<url><loc>${u.replaceAll('&','&amp;')}</loc></url>`)
    await writeFile('dist/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`)
  } else await unlink('dist/sitemap.xml').catch(error=>{ if (error.code !== 'ENOENT') throw error })
  console.log('Built the static site in dist/')
}
