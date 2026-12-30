/**
 * An on-demand orthographic viewer for the same meshes as the Scroll World film.
 * No render loop when idle. Only opening, resizing or manipulating the model
 * invalidates the frame. The model is local, including in a file:// preview.
 */
(() => {
  'use strict'
  const radians = degrees => degrees * Math.PI / 180
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))

  async function loadGeometry(url) {
    await new Promise((resolve,reject)=>{
      const script = document.createElement('script')
      script.onload = resolve
      script.onerror = reject
      script.src = url
      document.head.append(script)
    })
    const compressed = Uint8Array.from(atob(window.__calveloMesh), char => char.charCodeAt(0))
    delete window.__calveloMesh
    const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))
    const bytes = await new Response(stream).arrayBuffer()
    const [signature, count, ...layers] = new Uint32Array(bytes,0,7)
    const indexStart = 28 + 12 * count
    if (signature !== 0x32464353 || indexStart + layers.reduce((a,b)=>a+b*4,0) !== bytes.byteLength) {
      throw new Error('Invalid SCF mesh')
    }
    return {
      vertices: new Uint8Array(bytes,28,indexStart-28),
      indices: new Uint32Array(bytes,indexStart),
      layers
    }
  }

  // Entries added to the catalogue receive plots on the next street, in
  // the same two-column order as the plan. Mesh coordinates stay local to
  // the lot so a long street never runs out of signed 16-bit positions.
  function extendCity(mesh, controls) {
    const blocks = [
      [1,-7.35,6.1,1.93],[2,7.35,6.1,1.1],[3,-7.35,-6.1,1.89],
      [4,7.35,-6.1,1.36],[0,0,0,0]
    ]
    const extras = controls.filter(place=>Number(place.dataset.block)>4)
    const rows = Math.ceil(extras.length / 2)
    mesh.blocks = blocks
    mesh.extension = rows ? 12.2*rows+1.46 : 0
    if (!rows) return

    const vertices = [], indices = []
    const start = mesh.vertices.length / 12
    const enamel = 0xe2e5e6, steel = 0x687078, concrete = 0xc9cccb
    const orange = 0xfe5c0e, dark = 0x282d32, glass=0x41494f, window=0x7c8587
    const directions = [[1,2,0],[2,0,1],[0,1,2]]
    function box(x,y,z,w,d,h,color) {
      const center=[x,y,z], half=[w/2,d/2,h/2]
      for (const [u,v,axis] of directions) for (const side of [-1,1]) {
        const first = start + vertices.length / 12
        for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
          const point=[...center],normal=[0,0,0]
          point[u]+=half[u]*a*side
          point[v]+=half[v]*b
          point[axis]+=half[axis]*side
          normal[axis]=side*127
          for (const p of point) {
            const n=Math.round(p*1024)
            vertices.push(n&255,(n>>8)&255)
          }
          vertices.push(...normal,color>>16,(color>>8)&255,color&255)
        }
        indices.push(first,first+1,first+2,first,first+2,first+3)
      }
    }
    let previous=0
    for (const [n,place] of extras.entries()) {
      const roofs=JSON.parse(place.dataset.roofs)
      const x = n%2 ? 7.35 : -7.35
      const y = -19.76-Math.floor(n/2)*12.2
      const height = Math.max(...roofs.map(roof=>roof[4]))
      blocks.push([Number(place.dataset.block),x,y,height*.32])
      // Pavement, street markings, entry plaza and external services.
      box(0,0,-.72,14.7,12.2,1.23,0x787f82)
      box(0,0,-.045,12.47,9.83,.12,0xe1e0db)
      box(0,0,-1.21,14.72,12.23,.15,enamel)
      box(0,0,-1.03,14.72,12.22,.12,steel)
      for (let i=0;i<12;++i) {
        box(i-5.5,-6.018,-.095,.49,.06,.018,enamel)
        box(-7.275,i*.79-4.4,-.095,.06,.38,.018,enamel)
      }
      function hall(cx,cy,w,d,h) {
        box(cx,cy,h/2,w,d,h,enamel)
        const levels=Math.round(h/.88)
        for(let i=0;i<levels;i++) {
          const z=h*(i+.45)/levels
          box(cx,cy,z,w+.04,d+.04,.42,i%3===1 ? glass:window)
        }
        for (const side of [-1,1]) {
          for(let i=0;i<w;i++) box(cx-w/2+.5+i,cy+side*d/2,h/2,.074,.121,h,concrete)
          for(let i=0;i<d;i++) box(cx+side*w/2,cy-d/2+.5+i,h/2,.121,.074,h,concrete)
        }
        box(cx,cy,h+.066,w+.24,d+.24,.135,concrete)
        box(cx,cy,h+.161,w-.35,d-.35,.096,dark)
        box(cx,cy,h+.37,w*.55,d*.5,.4,steel)
        for (let i=0;i<8;i++) box(cx+(i-3.5)*w*.06,cy,h+.611,.08,d*.49,.11,enamel)
        box(cx,cy-d/2-.26,1.01,w*.74,.629,.148,orange)
        box(cx,cy-d/2-.06,.48,1.22,.14,.956,dark)
      }
      for (const roof of roofs) hall(...roof)
      for (let i=0;i<3;i++) {
        box(5.49+i*.184,.03,.37, .106,6.24,.126,orange)
        box(5.49+i*.184,-3.04,.23,.115,.126,.48,orange)
      }
      mesh.layers.push(indices.length-previous)
      previous=indices.length
    }
    const combined = new Uint8Array(mesh.vertices.length+vertices.length)
    combined.set(mesh.vertices)
    combined.set(vertices,mesh.vertices.length)
    mesh.vertices=combined
    const elements = new Uint32Array(mesh.indices.length+indices.length)
    elements.set(mesh.indices)
    elements.set(indices,mesh.indices.length)
    mesh.indices=elements
  }

  const meshVertex = `#version 300 es
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 albedo;
    uniform vec3 center;
    uniform vec3 translate;
    uniform float depthSpan;
    uniform vec2 scale;
    uniform mat3 camera;
    out vec3 viewNormal;
    out vec3 paint;
    out vec3 world;
    flat out int material;
    void main() {
      world = point / 1024.0 + translate;
      vec3 p = camera * (world - center);
      viewNormal = camera * normal;
      paint = albedo;
      // Identifiers from the baked palette in studio/geometry.py.
      ivec3 rgb = ivec3(round(255.0 * albedo));
      material = rgb == ivec3(65,73,79) ? 1 :
                 rgb == ivec3(254,92,14) ? 2 :
                 rgb == ivec3(148,159,160) ? 3 :
                 rgb == ivec3(255,243,220) ? 4 :
                 rgb == ivec3(124,133,135) ? 5 : 0;
      gl_Position = vec4(p.xy * scale, -p.z * 2.0 / depthSpan, 1.0);
    }`

  const meshFragment = `#version 300 es
    precision highp float;
    precision highp int;
    in vec3 viewNormal;
    in vec3 paint;
    in vec3 world;
    flat in int material;
    uniform bool night;
    uniform int blockId;
    uniform vec3 blockCenter;
    uniform int marked;
    layout(location=0) out vec4 color;
    layout(location=1) out vec4 surface;
    void main() {
      vec3 n = normalize(viewNormal);
      vec3 sun = normalize(vec3(-.51,.86,.42));
      float direct = max(0.0, dot(n, sun));
      float skylight = .67 + .12*n.y + .13*n.z;
      float reflection = pow(max(dot(n,normalize(sun + vec3(0,0,1))), 0.0), 28.0);
      vec3 lit = paint * (skylight + direct*.36) + reflection*.105;
      if (night) {
        // Keep the pools of light anchored to the streets and façades.
        vec3 pos = world - vec3(blockCenter.xy,0.);
        vec3 pointLight = vec3(0.,0.,1.6);
        vec3 spread = vec3(5.1,4.7,2.1);
        if (blockId == 1) pointLight = vec3(-1.65,-2.,.83);
        if (blockId == 2) pointLight = vec3(-.5,-1.1,.58);
        if (blockId == 3) pointLight = vec3(-.9,-.2,2.43);
        if (blockId == 4) spread = vec3(2.3,2.3,3.9);
        float pool = 1. - smoothstep(.18,1.25,length((pos-pointLight)/spread));
        if (blockId == 0) {
          vec2 street = abs(mod(world.xy+vec2(7.35,6.1),vec2(14.7,12.2))-vec2(7.35,6.1));
          pool = .32*(1.-smoothstep(.2,1.85,min(street.x,street.y)))*(1.-smoothstep(.2,1.7,world.z));
        }
        lit = lit*vec3(.49,.56,.66) + pool*paint*vec3(.56,.35,.18);
        if (material == 1) lit = vec3(1.,.82,.56);
        if (material == 2) lit = vec3(1.,.36,.09);
        if (material == 3) lit = vec3(.91,.43,.22);
        if (material == 4) lit = vec3(1.,.91,.74);
        if (material == 5) lit = vec3(.28,.32,.37);
      }
      if (marked > 0) {
        if (blockId == marked) lit += vec3(.11,.044,.018);
        else lit *= .78;
      }
      color = vec4(lit,1);
      // A single pixel from the normals attachment also identifies a block.
      surface = vec4(n*.5+.5, float(min(blockId,255))/255.);
    }`

  const screenVertex = `#version 300 es
    out vec2 coord;
    void main(){
      vec2 p = vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
      coord = p;
      gl_Position = vec4(p*2.0-1.0,0.0,1.0);
    }`

  // Short-range contact shadows in screen space keep the small components
  // legible when the assembly is turned or a single city block is isolated.
  const screenFragment = `#version 300 es
    precision highp float;
    precision highp int;
    precision highp sampler2D;
    in vec2 coord;
    out vec4 result;
    uniform sampler2D paint;
    uniform sampler2D surface;
    uniform sampler2D depth;
    uniform vec2 worldToUV;
    uniform vec3 paper;
    uniform float depthSpan;
    void main(){
      float z = texture(depth,coord).r;
      if (z >= 1.0) {result = vec4(paper,1); return;}
      vec3 n = texture(surface,coord).rgb*2.0-1.0;
      vec3 base = texture(paint,coord).rgb;
      float blocked = 0.0;
      vec2 dir = vec2(.866,.5);
      for (int i=0; i<16; ++i){
        float f = (float(i)+1.0)/16.0;
        vec2 delta = dir * (.033 + .47*f*f);
        float nearby = texture(depth,coord+delta*worldToUV).r;
        vec3 sampleOffset = vec3(delta,(z-nearby)*depthSpan);
        float d = max(.002,length(sampleOffset));
        float side = max(0.0,dot(n,sampleOffset/d)-.085);
        blocked += side * (1.0-smoothstep(.09,1.5,d));
        dir = mat2(-.737369,.67549,-.67549,-.737369) * dir;
      }
      result = vec4(base * (1.0 - min(.48,blocked*.076)),1.0);
    }`

  function program(gl,vs,fs) {
    const output = gl.createProgram()
    for (const [source,kind] of [[vs,gl.VERTEX_SHADER],[fs,gl.FRAGMENT_SHADER]]) {
      const shader = gl.createShader(kind)
      gl.shaderSource(shader,source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(output,shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(output)
    if (!gl.getProgramParameter(output,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(output))
    const locations = new Map()
    const uniform = name=>{
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(output,name))
      return locations.get(name)
    }
    uniform.handle = output
    return uniform
  }

  function renderer(gl, mesh) {
    const model = program(gl,meshVertex,meshFragment)
    const shade = program(gl,screenVertex,screenFragment)
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    function buffer(kind, data) {
      gl.bindBuffer(kind,gl.createBuffer())
      gl.bufferData(kind,data,gl.STATIC_DRAW)
    }
    buffer(gl.ARRAY_BUFFER,mesh.vertices)
    buffer(gl.ELEMENT_ARRAY_BUFFER,mesh.indices)
    gl.vertexAttribPointer(0,3,gl.SHORT,false,12,0)
    gl.vertexAttribPointer(1,3,gl.BYTE,true,12,6)
    gl.vertexAttribPointer(2,3,gl.UNSIGNED_BYTE,true,12,9)
    for (let i=0;i<3;i++) gl.enableVertexAttribArray(i)
    gl.bindVertexArray(null)
    const target = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER,target)
    const textures = [gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1,gl.DEPTH_ATTACHMENT].map((attachment,i)=>{
      const texture = gl.createTexture()
      gl.activeTexture(gl.TEXTURE0+i)
      gl.bindTexture(gl.TEXTURE_2D,texture)
      for (const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) {
        gl.texParameteri(gl.TEXTURE_2D,key,gl.NEAREST)
      }
      for (const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) {
        gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
      }
      gl.framebufferTexture2D(gl.FRAMEBUFFER,attachment,gl.TEXTURE_2D,texture,0)
      return texture
    })
    gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1])
    gl.useProgram(shade.handle)
    ;['paint','surface','depth'].forEach((id,i)=>gl.uniform1i(shade(id),i))
    let width = 0, height = 0
    function resize(w,h) {
      if (w === width && h === height) return
      width = gl.canvas.width = w
      height = gl.canvas.height = h
      gl.viewport(0,0,w,h)
      textures.forEach((tex,i)=>{
        gl.activeTexture(gl.TEXTURE0+i)
        gl.bindTexture(gl.TEXTURE_2D,tex)
        if (i===2) gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
        else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
      })
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error('Incomplete model framebuffer')
    }
    const pixel = new Uint8Array(4)
    function hit(x,y) {
      const bounds=gl.canvas.getBoundingClientRect()
      const px=Math.floor((x-bounds.left)*width/bounds.width)
      const py=height-1-Math.floor((y-bounds.top)*height/bounds.height)
      if(px<0 || py<0 || px>=width || py>=height || gl.isContextLost()) return 0
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,target)
      gl.readBuffer(gl.COLOR_ATTACHMENT1)
      gl.readPixels(px,py,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      gl.readBuffer(gl.COLOR_ATTACHMENT0)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null)
      return pixel[3]===255 ? 0 : pixel[3]
    }
    const extension=mesh.extension
    function draw(yaw,pitch,zoom,layer,marked) {
      const {clientWidth:w, clientHeight:h} = gl.canvas
      if (!w || !h || gl.isContextLost()) return
      const budget = matchMedia('(pointer: coarse)').matches ? 1350000 : 2400000
      const dpr = Math.min(Math.max(devicePixelRatio,1.55),2.25,Math.sqrt(budget/(w*h)),4096/w,4096/h)
      gl.bindFramebuffer(gl.FRAMEBUFFER,target)
      resize(Math.max(1,Math.round(w*dpr)),Math.max(1,Math.round(h*dpr)))
      const selected=mesh.blocks.find(b=>b[0]===layer)
      const focus=layer ? selected.slice(1) : [-1.42,1.48-extension/2,2.14]
      const fit=zoom*Math.min(width/(layer?(layer>4?20.7:17.82):50.76+extension*.73),
                               height/(layer?15.88:40.1+extension*.65))
      const depthSpan=66+extension*1.52
      gl.clearColor(1,1,1,1)
      gl.enable(gl.DEPTH_TEST)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      const cy=Math.cos(radians(yaw)), sy=Math.sin(radians(yaw))
      const cp=Math.cos(radians(pitch)), sp=Math.sin(radians(pitch))
      gl.useProgram(model.handle)
      gl.bindVertexArray(vao)
      const night = document.documentElement.dataset.theme === 'dark'
      gl.uniform1i(model('night'),night ? 1 : 0)
      gl.uniform1i(model('marked'),marked)
      gl.uniform1f(model('depthSpan'),depthSpan)
      gl.uniform3fv(model('center'),focus)
      gl.uniform2f(model('scale'),2*fit/width,2*fit/height)
      gl.uniformMatrix3fv(model('camera'),false,[cy,-sy*sp,sy*cp,sy,cy*sp,-cy*cp,0,cp,sp])
      let start = 0
      mesh.layers.forEach((length,i)=>{
        const [id,x,y,z]=mesh.blocks[i]
        if (!layer || layer===id) {
          gl.uniform1i(model('blockId'),id)
          gl.uniform3f(model('blockCenter'),x,y,z)
          gl.uniform3f(model('translate'),id>4?x:0,id>4?y:0,0)
          gl.drawElements(gl.TRIANGLES,length,gl.UNSIGNED_INT,start*4)
        }
        start+=length
      })
      gl.bindVertexArray(null)
      gl.disable(gl.DEPTH_TEST)
      gl.bindFramebuffer(gl.FRAMEBUFFER,null)
      gl.useProgram(shade.handle)
      gl.uniform1f(shade('depthSpan'),depthSpan)
      gl.uniform2f(shade('worldToUV'),fit/width,fit/height)
      // By day the stylesheet multiplies the plate over the page. By night it is opaque.
      gl.uniform3fv(shade('paper'),night ? [20/255,21/255,23/255] : [1,1,1])
      gl.drawArrays(gl.TRIANGLES,0,3)
    }
    return {draw,hit}
  }

  async function openModelViewer(viewer,fallback) {
    const canvas = viewer.querySelector('canvas')
    const gl = canvas.getContext('webgl2', {
      antialias:false, alpha:false, powerPreference:'low-power', preserveDrawingBuffer:false
    })
    if (!gl || !('DecompressionStream' in window)) {
      fallback()
      return null
    }
    let lost = false, city, mesh
    const fail = () => {
      lost = true
      fallback()
    }
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault()
      fail()
    })
    mesh = await loadGeometry(viewer.dataset.model)
    const controls=[...viewer.querySelectorAll('[data-block]')]
    extendCity(mesh,controls)
    city = renderer(gl,mesh)
    let layer=0, yaw=36, pitch=38, zoom=1, scheduled=0, marked=0
    function render() {
      if (scheduled || lost || !viewer.open) return
      scheduled = requestAnimationFrame(()=>{
        scheduled=0
        if (lost || !viewer.open) return
        try { city.draw(yaw,pitch,zoom,layer,marked) } catch { fail() }
      })
    }
    function mark(block) {
      if (marked===block) return
      marked=block
      canvas.classList.toggle('over-block',!!block)
      for (const button of controls) button.classList.toggle('marked',!!block && Number(button.dataset.block)===block)
      render()
    }
    function select(index) {
      layer = index
      mark(0)
      yaw = [36,25,-18,32,35][layer] ?? 35
      pitch = [38,34,31,38,36][layer] ?? 35
      zoom = 1
      render()
    }
    function adjust(dx=0,dy=0,scale=1) {
      yaw = (yaw+dx)%360
      pitch = clamp(pitch+dy,3,85)
      zoom = clamp(zoom*scale,.65,2.6)
      render()
    }
    const actions = {
      left: ()=>adjust(-16), right: ()=>adjust(16),
      up: ()=>adjust(0,10), down: ()=>adjust(0,-10),
      zoomIn: ()=>adjust(0,0,1.17), zoomOut: ()=>adjust(0,0,1/1.17), reset: ()=>select(layer)
    }
    viewer.querySelectorAll('[data-view]').forEach(button=>{
      button.addEventListener('click',actions[button.dataset.view])
    })
    const keys = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Home:'reset','+':'zoomIn','=':'zoomIn','-':'zoomOut'}
    canvas.addEventListener('keydown',event=>{
      if (event.altKey || event.metaKey || event.ctrlKey) return
      const action = actions[keys[event.key]]
      if (action) { event.preventDefault(); action() }
    })
    canvas.addEventListener('wheel',event=>{
      if (event.ctrlKey || event.metaKey) return
      event.preventDefault()
      adjust(0,0,Math.exp(-clamp(event.deltaY,-120,120)*.0018))
    },{passive:false})
    const pointers = new Map()
    let tap=null, hovering=0, sample
    function hover(event) {
      sample=event
      if (hovering || event.pointerType!=='mouse' || lost || layer) return
      hovering=requestAnimationFrame(()=>{
        hovering=0
        if (sample && !pointers.size && !lost && !layer && viewer.open) {
          mark(city.hit(sample.clientX,sample.clientY))
        }
      })
    }
    canvas.addEventListener('pointerleave',()=>{ sample=null; mark(0) })
    const distance = ([a,b])=> Math.hypot(a.x-b.x,a.y-b.y)
    canvas.addEventListener('pointerdown',event=>{
      if (event.button !== 0) return
      canvas.setPointerCapture(event.pointerId)
      tap = pointers.size===0 ? event : null
      pointers.set(event.pointerId,event)
      canvas.focus({preventScroll:true})
    })
    canvas.addEventListener('pointermove',event=>{
      const prev = pointers.get(event.pointerId)
      if (!prev) return hover(event)
      if (tap && Math.hypot(event.x-tap.x,event.y-tap.y)<5) return
      tap = null
      mark(0)
      const old = [...pointers.values()]
      pointers.set(event.pointerId,event)
      if (pointers.size===1) adjust((prev.x-event.x)*.38,(event.y-prev.y)*.28)
      if (pointers.size===2) adjust(0,0,distance([...pointers.values()])/Math.max(1,distance(old)))
    })
    for (const end of ['pointerup','pointercancel','lostpointercapture']) {
      canvas.addEventListener(end,event=>{
        if (!pointers.delete(event.pointerId)) return
        const click = end==='pointerup' && tap && !layer && !lost
        tap = null
        if (!click) return
        const id = city.hit(event.clientX,event.clientY)
        if (id) viewer.dispatchEvent(new CustomEvent('chooseblock',{detail:id}))
      })
    }
    viewer.addEventListener('close',()=>{
      tap=null
      sample=null
      mark(0)
      pointers.clear()
    })
    document.addEventListener('themechange',render)
    new ResizeObserver(render).observe(canvas)
    return { select,render, get unavailable() {return lost} }
  }

  window.openModelViewer = openModelViewer
})()
