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
    if (signature !== 0x31464353 || indexStart + layers.reduce((a,b)=>a+b*4,0) !== bytes.byteLength) {
      throw new Error('Invalid SCF mesh')
    }
    return {
      vertices: new Uint8Array(bytes,28,indexStart-28),
      indices: new Uint32Array(bytes,indexStart),
      layers
    }
  }

  const meshVertex = `#version 300 es
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 albedo;
    uniform vec3 center;
    uniform vec2 scale;
    uniform mat3 camera;
    out vec3 viewNormal;
    out vec3 paint;
    out vec3 world;
    flat out int material;
    void main() {
      world = point / 2048.0;
      vec3 p = camera * (world - center);
      viewNormal = camera * normal;
      paint = albedo;
      // Identifiers from the baked palette in studio/geometry.py.
      ivec3 rgb = ivec3(round(255.0 * albedo));
      material = rgb == ivec3(65,73,79) ? 1 :
                 rgb == ivec3(254,92,14) ? 2 :
                 rgb == ivec3(148,159,160) ? 3 : 0;
      gl_Position = vec4(p.xy * scale, -p.z / 24.0, 1.0);
    }`

  const meshFragment = `#version 300 es
    precision highp float;
    in vec3 viewNormal;
    in vec3 paint;
    in vec3 world;
    flat in int material;
    uniform bool night;
    uniform int floorId;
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
        // Work lights are fixed to the floors, so pools of light stay put
        // when the reader orbits the camera.
        float pool = 0.;
        if (floorId == 1) {
          vec3 v = (world-vec3(-1.65,-1.5,8.55))/vec3(5.,3.5,1.7);
          pool = 1.-smoothstep(.27,1.22,length(v));
        } else if (floorId == 2) {
          vec3 v = (world-vec3(-.5,-1.1,4.2))/vec3(4.7,4.7,3.);
          pool = 1.-smoothstep(.15,1.2,length(v));
        } else if (floorId == 3) {
          vec3 v = (world-vec3(-.9,-.2,.9))/vec3(4.,3.4,1.3);
          pool = 1.-smoothstep(.1,1.3,length(v));
        }
        lit = lit*vec3(.49,.56,.66) + pool*paint*vec3(.56,.35,.18);
        if (material == 1) lit = vec3(1.,.82,.56);
        if (material == 2) lit = vec3(1.,.36,.09);
        if (material == 3) lit = vec3(.91,.43,.22);
      }
      color = vec4(lit,1);
      surface = vec4(n*.5+.5, 1);
    }`

  const screenVertex = `#version 300 es
    out vec2 coord;
    void main(){
      vec2 p = vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
      coord = p;
      gl_Position = vec4(p*2.0-1.0,0.0,1.0);
    }`

  // Short-range contact shadows in screen space keep the small components
  // legible when the assembly is turned or a single level is isolated.
  const screenFragment = `#version 300 es
    precision highp float;
    precision highp sampler2D;
    in vec2 coord;
    out vec4 result;
    uniform sampler2D paint;
    uniform sampler2D surface;
    uniform sampler2D depth;
    uniform vec2 worldToUV;
    uniform vec3 paper;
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
        vec3 sampleOffset = vec3(delta,(z-nearby)*48.0);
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
    return function draw(yaw,pitch,zoom,layer) {
      const {clientWidth:w, clientHeight:h} = gl.canvas
      if (!w || !h || gl.isContextLost()) return
      const budget = matchMedia('(pointer: coarse)').matches ? 1350000 : 2400000
      const dpr = Math.min(Math.max(devicePixelRatio,1.55),2.25,Math.sqrt(budget/(w*h)),4096/w,4096/h)
      gl.bindFramebuffer(gl.FRAMEBUFFER,target)
      resize(Math.max(1,Math.round(w*dpr)),Math.max(1,Math.round(h*dpr)))
      const fit = zoom*Math.min(width/(layer?15.4:16.7),height/(layer?11.8:17.2))
      gl.clearColor(1,1,1,1)
      gl.enable(gl.DEPTH_TEST)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      const cy=Math.cos(radians(yaw)), sy=Math.sin(radians(yaw))
      const cp=Math.cos(radians(pitch)), sp=Math.sin(radians(pitch))
      gl.useProgram(model.handle)
      gl.bindVertexArray(vao)
      const night = document.documentElement.dataset.theme === 'dark'
      gl.uniform1i(model('night'),night ? 1 : 0)
      gl.uniform3f(model('center'),0,0,[4.73,8.59,4.45,.38][layer])
      gl.uniform2f(model('scale'),2*fit/width,2*fit/height)
      gl.uniformMatrix3fv(model('camera'),false,[cy,-sy*sp,sy*cp,sy,cy*sp,-cy*cp,0,cp,sp])
      let start = 0
      mesh.layers.forEach((length,i)=>{
        gl.uniform1i(model('floorId'),i+1)
        if (!layer || layer === i+1) gl.drawElements(gl.TRIANGLES,length,gl.UNSIGNED_INT,start*4)
        start+=length
      })
      gl.bindVertexArray(null)
      gl.disable(gl.DEPTH_TEST)
      gl.bindFramebuffer(gl.FRAMEBUFFER,null)
      gl.useProgram(shade.handle)
      gl.uniform2f(shade('worldToUV'),fit/width,fit/height)
      // By day the stylesheet multiplies the plate over the page. By night it is opaque.
      gl.uniform3fv(shade('paper'),night ? [20/255,21/255,23/255] : [1,1,1])
      gl.drawArrays(gl.TRIANGLES,0,3)
    }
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
    let lost = false, draw, mesh
    const fail = () => {
      lost = true
      fallback()
    }
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault()
      fail()
    })
    mesh = await loadGeometry(viewer.dataset.model)
    draw = renderer(gl,mesh)
    let layer=0, yaw=35, pitch=24, zoom=1, scheduled=0
    function render() {
      if (scheduled || lost || !viewer.open) return
      scheduled = requestAnimationFrame(()=>{
        scheduled=0
        if (lost || !viewer.open) return
        try { draw(yaw,pitch,zoom,layer) } catch { fail() }
      })
    }
    function select(index) {
      layer = index
      yaw = [35,24,-19,38][layer]
      pitch = [24,28,29,45][layer]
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
    const distance = ([a,b])=> Math.hypot(a.x-b.x,a.y-b.y)
    canvas.addEventListener('pointerdown',event=>{
      if (event.button !== 0) return
      canvas.setPointerCapture(event.pointerId)
      pointers.set(event.pointerId,event)
      canvas.focus({preventScroll:true})
    })
    canvas.addEventListener('pointermove',event=>{
      const prev = pointers.get(event.pointerId)
      if (!prev) return
      const old = [...pointers.values()]
      pointers.set(event.pointerId,event)
      if (pointers.size===1) adjust((prev.x-event.x)*.38,(event.y-prev.y)*.28)
      if (pointers.size===2) adjust(0,0,distance([...pointers.values()])/Math.max(1,distance(old)))
    })
    for (const end of ['pointerup','pointercancel','lostpointercapture']) {
      canvas.addEventListener(end,event=>pointers.delete(event.pointerId))
    }
    viewer.addEventListener('close',()=>pointers.clear())
    document.addEventListener('themechange',render)
    new ResizeObserver(render).observe(canvas)
    return { select,render, get unavailable() {return lost} }
  }

  window.openModelViewer = openModelViewer
})()
