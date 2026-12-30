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
// Rendered frames per ride and their playback rate.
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

for (const night of [false, true]) {
  const out = night ? dest + '/night' : dest
  mkdirSync(out, { recursive: true })
  for (const variant of requested.length ? requested : ['stills', 'desktop', 'phone', 'details']) {
    if (!['stills', 'desktop', 'portrait', 'phone', 'details'].includes(variant)) throw Error('Unknown render set')
    const folder = 'tmp/renders/' + variant + (night ? '-night' : '')
    if (variant === 'details') {
      for (const name of ids.slice(1)) {
        encode(folder + '/' + name + '.png', out + '/' + name + '-detail.webp',
          ['-frames:v', '1', '-c:v', 'libwebp', '-quality', '87', '-compression_level', '6'])
      }
      continue
    }
    const mobile = variant === 'portrait' || variant === 'phone'
    const suffix = mobile ? '-m' : ''
    const final = (ids.length - 1) * leg
    if (!existsSync(folder + '/' + final + '.png')) throw Error('Render incomplete in ' + folder)
    if (variant !== 'desktop') {
      ids.forEach((name, i) => {
        const frame = String(i * leg).padStart(3, '0')
        encode(folder + '/' + frame + '.png', out + '/' + name + suffix + '.webp',
          ['-frames:v', '1', '-c:v', 'libwebp', '-quality', mobile ? '86' : '90', '-compression_level', '6'])
      })
    }
    if (variant === 'stills') continue
    // Cut at shared frames. A short interval between keyframes bounds the work
    // of seeking backwards, so a separate film per direction isn't needed.
    ids.slice(1).forEach((name, i) => {
      encode(folder + '/%03d.png', out + '/scroll-' + name + suffix + '.mp4', [
        '-frames:v', String(leg + 1),
        '-vf', 'scale=out_color_matrix=bt709,format=yuv420p',
        '-c:v', 'libx264', '-preset', 'slow', '-crf', mobile ? '25' : '24', '-threads', '3',
        '-bf', '0', '-g', '6', '-keyint_min', '6', '-sc_threshold', '0',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
        '-movflags', '+faststart'
      ], ['-framerate', String(rate), '-start_number', String(i * leg)])
    })
  }
}
