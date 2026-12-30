// A local static preview. Only the two pages and their public resources are served.
import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { extname, resolve, sep } from 'node:path'
import './build.mjs'

const root = resolve(fileURLToPath(new URL('../dist',import.meta.url)))
const prefix = new URL(process.env.SITE_URL || 'http://localhost/').pathname.replace(/\/?$/, '/')
const portArg = process.argv.indexOf('--port')
const port = Number(process.env.PORT ?? (portArg >= 0 ? process.argv[portArg+1] : 5173))
const mime = {
  '.html': 'text/html; charset=UTF-8', '.css':'text/css; charset=UTF-8', '.js':'text/javascript; charset=UTF-8',
  '.webp':'image/webp', '.png':'image/png', '.svg':'image/svg+xml', '.mp4':'video/mp4',
  '.avif':'image/avif', '.jpg':'image/jpeg', '.jpeg':'image/jpeg',
  '.woff2':'font/woff2', '.txt':'text/plain; charset=UTF-8', '.xml':'application/xml', '.pdf':'application/pdf'
}
const server = createServer(async (req,res)=>{
  const fail=(code)=>{res.writeHead(code).end()}
  if (req.method !== 'GET' && req.method !== 'HEAD') return fail(405)
  try {
    const url=new URL(req.url,'http://localhost/')
    const path=decodeURIComponent(url.pathname)
    if (!path.startsWith(prefix) || /[\\:\x00]/.test(path)) return fail(404)
    let file=resolve(root,path.slice(prefix.length))
    if (file!==root && !file.startsWith(root+sep)) return fail(404)
    if ((await stat(file)).isDirectory()) {
      if (!path.endsWith('/')) {
        res.writeHead(301,{ Location:url.pathname+'/' }).end()
        return
      }
      file=resolve(file,'index.html')
    }
    const type=mime[extname(file)]
    if(!type) return fail(404)
    const {size}=await stat(file)
    const headers={'Content-Type':type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes'}
    let start=0, end=size-1
    if(req.headers.range) {
      const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
      if(!match) return fail(416)
      start=Number(match[1])
      if(match[2]) end=Math.min(end,Number(match[2]))
      if(start>end) return fail(416)
      headers['Content-Range']=`bytes ${start}-${end}/${size}`
    }
    headers['Content-Length']=end-start+1
    res.writeHead(req.headers.range?206:200,headers)
    if(req.method==='HEAD') return res.end()
    const stream=createReadStream(file,{start,end})
    stream.on('error',()=>res.destroy())
    res.on('close',()=>stream.destroy())
    stream.pipe(res)
  } catch { fail(404) }
})
server.listen(port,'127.0.0.1',()=>console.log(`http://127.0.0.1:${server.address().port}${prefix}`))
