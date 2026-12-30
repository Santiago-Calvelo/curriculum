// Encode the day and night plates and the seekable Scroll World segments.
// FFMPEG may be an absolute path when FFmpeg is installed outside PATH.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
process.chdir(root)
const binary = process.env.FFMPEG || 'ffmpeg'
const dest = 'assets/world'
const ids = ['overview', 'cearca', 'sage', 'navi']
// All views share the same street positions and end frames.
const leg = 90, rate = 60
const requested = process.argv.slice(2)
mkdirSync(dest, { recursive: true })

function encode(input, output, args, rate = []) {
  const result = spawnSync(binary, ['-nostdin', '-loglevel', 'error', '-y', ...rate,
    '-i', input, '-an', '-map_metadata', '-1', ...args, output], { stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) throw Error('Failed to encode ' + output)
  console.log(output, Math.round(statSync(output).size / 1024) + ' KiB')
}

const work = requested.filter(value => !['--day','--night'].includes(value))
if (work.some(value=>!['stills','films','details'].includes(value))) throw Error('Expected stills, films or details')
const run = task => work.includes(task) || (!work.length && task!=='details')
for (const night of [false,true]) {
  if (requested.includes(night?'--day':'--night')) continue
  const suffix = night ? '-night' : ''
  const out = night ? dest + '/night' : dest
  mkdirSync(out, {recursive:true})
  if (run('details')) {
    for (const name of ids.slice(1)) {
      encode('tmp/renders/details'+suffix+'/'+name+'.png',out+'/'+name+'-detail.webp',
        ['-frames:v','1','-c:v','libwebp','-quality','87','-compression_level','6'])
    }
  }
  const last = String(leg * (ids.length - 1)).padStart(3,'0')
  const png = 'tmp/renders/city-stills'+suffix+'/'
  const film = 'tmp/renders/city'+suffix+'/'
  for (const mobile of [false,true]) {
    const size = mobile ? '-m' : ''
    // Preserve the square projection and its map anchors in portrait mode.
    const resize = 'scale=768:768:flags=lanczos,pad=768:832:0:32:'+(night?'black':'white')
    if (run('stills')) {
      if (!existsSync(png+last+'.png')) throw Error('Missing stills in '+png)
      ids.forEach((name,i)=>{
        const frame=String(i*leg).padStart(3,'0')
        encode(png+frame+'.png',out+'/'+name+size+'.webp',[
          ...(mobile ? ['-vf',resize] : []),'-frames:v','1','-c:v','libwebp',
          '-quality',mobile ? '88':'91','-compression_level','6'
        ])
      })
    }
    if (!run('films')) continue
    if (!existsSync(film+last+'.png')) throw Error('Render incomplete in '+film)
    for (const [i,name] of ids.slice(1).entries()) {
      const file=out+'/scroll-'+name+size+'.mp4'
      const vf=(mobile?resize+',':'')+'scale=out_color_matrix=bt709,format=yuv420p'
      // Random access every six frames bounds the cost of reverse scrolling.
      encode(film+'%03d.png',file,[
        '-frames:v',String(leg+1),'-vf',vf,'-c:v','libx264','-preset','slow','-threads','3',
        '-crf',mobile?'25':'26','-bf','0','-g','6','-keyint_min','6','-sc_threshold','0',
        '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart'
      ],['-framerate',String(rate),'-start_number',String(i*leg)])
    }
  }
}
