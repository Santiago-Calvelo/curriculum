// Decode only the small group of frames around the reading position.
// Six samples start with one independent picture. Keep the on-screen
// group and at most one neighbour. Release the decoder between scenes.
(() => {
  'use strict'
  window.openFrameReader = function openFrameReader(bytes, table, notify, fallback) {
    if (!window.VideoDecoder || !window.EncodedVideoChunk || !bytes || !table) return null
    const {codec, config, offset, sizes} = table
    const offsets = [offset]
    for (const n of sizes) offsets.push(offsets.at(-1) + n)
    if (offsets.at(-1) !== bytes.byteLength) return null // A cached film from another build.
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden','true')
    const ctx = canvas.getContext('2d',{alpha:false})
    if (!ctx) return null

    const group = 6
    const cache = new Map()
    let decoder, decoding = false, closed = false, drawn = -1, target = -1, timer
    function close() {
      closed = true
      clearTimeout(timer)
      if (decoder && decoder.state !== 'closed') decoder.close()
      for (const frame of cache.values()) frame.close()
      cache.clear()
      canvas.remove()
    }
    function fail() {
      if (closed) return
      close()
      fallback()
    }
    const timestamp = n => Math.round(n * 1e6 / 60)
    const output = frame => {
      if (closed) return frame.close()
      const n = Math.round(frame.timestamp * 60 / 1e6)
      cache.get(n)?.close()
      cache.set(n,frame)
      if (drawn !== target) notify()
    }
    try {
      decoder = new VideoDecoder({output,error:fail})
      decoder.configure({codec, description:bytes.slice(...config), optimizeForLatency:true})
    } catch { close(); return null }

    function queue(start) {
      if (decoding || start < 0 || start >= sizes.length || cache.has(start)) return
      const current = target - target % group
      for (const [n,frame] of cache) {
        if (n < current || n >= current + group) {
          cache.delete(n)
          frame.close()
        }
      }
      decoding = true
      timer = setTimeout(fail,550)
      try {
        for (let n = start; n < Math.min(start + group,sizes.length); ++n) {
          decoder.decode(new EncodedVideoChunk({
            timestamp:timestamp(n), duration:timestamp(n+1)-timestamp(n),
            type:n === start ? 'key' : 'delta',
            data:new Uint8Array(bytes,offsets[n],sizes[n])
          }))
        }
        decoder.flush().then(() => {
          clearTimeout(timer)
          decoding = false
          if (!closed) notify()
        },fail)
      } catch { fail() }
    }
    function draw(n) {
      if (closed) return
      const direction = Math.sign(n - target)
      target = n
      if (drawn === n) return drawn
      const key = n - n % group
      // A quick wheel can move faster than a software decoder. Present
      // the best available intermediate frame on the way to the target,
      // without reversing direction or waiting for a now obsolete frame.
      let candidate = n
      if (!cache.has(n)) {
        candidate = -1
        const origin = drawn >= 0 ? drawn : (n < sizes.length / 2 ? 0 : sizes.length - 1)
        for (const k of cache.keys()) {
          if ((n-k)*(origin-k) > 0) continue
          if (drawn < 0 && Math.abs(n-k)>20) continue
          if (candidate < 0 || Math.abs(n-k)<Math.abs(n-candidate)) candidate = k
        }
      }
      if (candidate >= 0 && candidate !== drawn) {
        const frame = cache.get(candidate)
        if (canvas.width !== frame.displayWidth || canvas.height !== frame.displayHeight) {
          canvas.width = frame.displayWidth
          canvas.height = frame.displayHeight
        }
        try { ctx.drawImage(frame,0,0) } catch { fail(); return }
        drawn = candidate
      }
      if (drawn !== target) queue(key)
      else if (direction && (direction > 0 ? n-key >= 3 : n-key <= 2)) queue(key + direction*group)
      return drawn
    }
    return { canvas, draw, close }
  }
})()

