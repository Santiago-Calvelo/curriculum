import {
  VERTEX_FILAMENT, FRAGMENT_FILAMENT, VERTEX_QUAD, FRAGMENT_NEBULA,
  VERTEX_MEMBRANE, FRAGMENT_MEMBRANE,
} from './astralShaders';

export interface GPUStrand { points: Float32Array; alpha: number; width: number; depth: number }
export interface GPUSheet {
  strands: GPUStrand[];
  light: Float32Array;
  arc: Float32Array;
  pink: number;
  opacity: number;
  axis: 'x' | 'y';
}
export interface GPULayout { right: number; bottom: number; portals: { x: number; y: number }[]; reading: boolean }
export interface GPUPulse {
  x: number;
  y: number;
  age: number;
  origins: { arc: number; weight: number }[];
}

type UniformName = 'uResolution' | 'uDpr' | 'uIntro' | 'uPortals' | 'uPointer'
  | 'uTime' | 'uGrid' | 'uPulses' | 'uOrigins' | 'uLight' | 'uReading' | 'uSuture' | 'uSutureStrength';
interface Program {
  handle: WebGLProgram;
  uniforms: Record<UniformName, WebGLUniformLocation | null>;
}
interface Scene {
  grid: Float32Array;
  cursor: { x: number; y: number };
  presence: number;
  pulses: GPUPulse[];
  elapsed: number;
}

const GRID_WIDTH = 33, GRID_HEIGHT = 23, ACROSS = 8;
const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Static ribbon topology stays on the GPU. A frame uploads only the small
 * spring field and light sources; no filament is rebuilt or rasterized in JS.
 */
export class AstralGPU {
  private width = 1;
  private height = 1;
  private dpr = 1;
  private nebulaWidth = 1;
  private nebulaHeight = 1;
  private lost = false;
  private disposed = false;
  private sheets: GPUSheet[] = [];
  private layout: GPULayout = { right: 0, bottom: 0, portals: [], reading: false };
  private light = false;
  private reading = false;
  private suture = [0.5, 0.5, 0.2, 0.2];
  private sutureStrength = 0;
  private scene: Scene | null = null;
  private programs: WebGLProgram[] = [];
  private buffers: WebGLBuffer[] = [];
  private textures: WebGLTexture[] = [];
  private arrays: WebGLVertexArrayObject[] = [];
  private framebuffers: WebGLFramebuffer[] = [];
  private filament: Program | null = null;
  private membrane: Program | null = null;
  private nebula: Program | null = null;
  private filamentArray: WebGLVertexArrayObject | null = null;
  private membraneArray: WebGLVertexArrayObject | null = null;
  private quadArray: WebGLVertexArrayObject | null = null;
  private filamentBuffer: WebGLBuffer | null = null;
  private filamentIndices: WebGLBuffer | null = null;
  private membraneBuffer: WebGLBuffer | null = null;
  private membraneIndices: WebGLBuffer | null = null;
  private gridTexture: WebGLTexture | null = null;
  private nebulaTexture: WebGLTexture | null = null;
  private nebulaFramebuffer: WebGLFramebuffer | null = null;
  private filamentCount = 0;
  private membraneCount = 0;
  private readonly pulseData = new Float32Array(9);
  private readonly originData = new Float32Array(30);

  static create(canvas: HTMLCanvasElement, onRestore?: () => void): AstralGPU | null {
    const gl = canvas.getContext('webgl2', {
      alpha: false, antialias: false, depth: false, stencil: false,
      premultipliedAlpha: false, preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });
    return gl ? new AstralGPU(canvas, gl, onRestore) : null;
  }

  private constructor(private readonly canvas: HTMLCanvasElement, private readonly gl: WebGL2RenderingContext, private readonly onRestore?: () => void) {
    try { this.initialize(); }
    catch (error) { this.release(); throw error; }
    canvas.addEventListener('webglcontextlost', this.onLost);
    canvas.addEventListener('webglcontextrestored', this.onRestored);
  }

  resize(width: number, height: number, dpr: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.dpr = Math.max(.25, dpr);
    const physicalWidth = Math.max(1, Math.round(this.width * this.dpr));
    const physicalHeight = Math.max(1, Math.round(this.height * this.dpr));
    if (this.canvas.width !== physicalWidth) this.canvas.width = physicalWidth;
    if (this.canvas.height !== physicalHeight) this.canvas.height = physicalHeight;
    if (this.disposed || this.lost) return;
    // Only the diffuse volume uses reduced resolution; filaments remain sharp.
    const scale = Math.min(1 / 3, 640 / physicalWidth, 640 / physicalHeight);
    this.nebulaWidth = Math.max(1, Math.round(physicalWidth * scale));
    this.nebulaHeight = Math.max(1, Math.round(physicalHeight * scale));
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.nebulaTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.nebulaWidth, this.nebulaHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.nebulaFramebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.nebulaTexture, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      throw new Error('AstralGPU: no se pudo crear la superficie de nebulosas.');
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  upload(sheets: GPUSheet[], layout: GPULayout) {
    this.sheets = sheets;
    this.layout = layout;
    if (this.disposed || this.lost) return;
    this.uploadFilaments();
    this.uploadMembranes();
  }

  setAppearance(theme: 'light' | 'dark', reading: boolean) {
    this.light = theme === 'light';
    this.reading = reading;
  }

  setSuture(region: number[], strength: number) {
    this.suture = region;
    this.sutureStrength = strength;
  }

  render(grid: Float32Array, cursor: { x: number; y: number }, presence: number, pulses: GPUPulse[], elapsed: number) {
    this.scene = { grid, cursor, presence, pulses, elapsed };
    if (this.disposed || this.lost || !this.filament || !this.membrane || !this.nebula) return;
    const gl = this.gl;
    this.pulseData.fill(0);
    this.originData.fill(0);
    for (let i = 0; i < 3; i++) {
      const pulse = pulses[i];
      this.pulseData[i * 3 + 2] = pulse?.age ?? -1;
      if (!pulse) continue;
      this.pulseData[i * 3] = pulse.x;
      this.pulseData[i * 3 + 1] = pulse.y;
      for (let j = 0; j < 5; j++) {
        const origin = pulse.origins[j];
        if (!origin) continue;
        this.originData[(i * 5 + j) * 2] = origin.arc;
        this.originData[(i * 5 + j) * 2 + 1] = origin.weight;
      }
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.gridTexture);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GRID_WIDTH, GRID_HEIGHT, gl.RGBA, gl.FLOAT, grid);

    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.nebulaFramebuffer);
    gl.viewport(0, 0, this.nebulaWidth, this.nebulaHeight);
    this.use(this.nebula, cursor, presence, elapsed);
    gl.bindVertexArray(this.quadArray);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.nebulaFramebuffer);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    gl.blitFramebuffer(0, 0, this.nebulaWidth, this.nebulaHeight, 0, 0, this.canvas.width, this.canvas.height, gl.COLOR_BUFFER_BIT, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, this.light ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE_MINUS_SRC_COLOR);

    this.use(this.membrane, cursor, presence, elapsed);
    gl.bindVertexArray(this.membraneArray);
    gl.drawElements(gl.TRIANGLES, this.membraneCount, gl.UNSIGNED_INT, 0);
    this.use(this.filament, cursor, presence, elapsed);
    gl.bindVertexArray(this.filamentArray);
    gl.drawElements(gl.TRIANGLES, this.filamentCount, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    this.release();
    this.sheets = [];
    this.scene = null;
  }

  private use(program: Program, cursor: { x: number; y: number }, presence: number, elapsed: number) {
    const gl = this.gl, u = program.uniforms;
    const [a = { x: .258, y: .527 }, b = { x: .732, y: .547 }] = this.layout.portals;
    gl.useProgram(program.handle);
    gl.uniform2f(u.uResolution, this.width, this.height);
    gl.uniform1f(u.uDpr, this.dpr);
    gl.uniform2f(u.uIntro, this.layout.right, this.layout.bottom);
    gl.uniform4f(u.uPortals, a.x, a.y, b.x, b.y);
    gl.uniform3f(u.uPointer, cursor.x, cursor.y, presence);
    gl.uniform1f(u.uTime, elapsed);
    gl.uniform1f(u.uLight, this.light ? 1 : 0);
    gl.uniform1f(u.uReading, this.reading ? 1 : 0);
    gl.uniform4f(u.uSuture, this.suture[0], this.suture[1], this.suture[2], this.suture[3]);
    gl.uniform1f(u.uSutureStrength, this.sutureStrength);
    gl.uniform1i(u.uGrid, 0);
    gl.uniform3fv(u.uPulses, this.pulseData);
    gl.uniform2fv(u.uOrigins, this.originData);
  }

  private pin(x: number, y: number) {
    let weight = 1;
    for (const p of this.layout.portals) weight *= 1 - Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / .0007);
    return weight;
  }

  private uploadFilaments() {
    let vertexCount = 0, indexCount = 0;
    for (const sheet of this.sheets) for (const strand of sheet.strands) {
      const count = strand.points.length / 2;
      vertexCount += count * 2;
      indexCount += Math.max(0, count - 1) * 6;
    }
    const vertices = new Float32Array(vertexCount * 12), indices = new Uint32Array(indexCount);
    let vertex = 0, index = 0;
    for (let sheetIndex = 0; sheetIndex < this.sheets.length; sheetIndex++) {
      const sheet = this.sheets[sheetIndex];
      for (const strand of sheet.strands) {
        const count = strand.points.length / 2, base = vertex;
        const halfWidth = Math.max(strand.width * .5, .45 / this.dpr) + .65 / this.dpr;
        const coverage = strand.width / (1.25 * halfWidth);
        for (let k = 0; k < count; k++) {
          const x = strand.points[k * 2], y = strand.points[k * 2 + 1];
          const previous = Math.max(0, k - 1), next = Math.min(count - 1, k + 1);
          const dx = (strand.points[next * 2] - strand.points[previous * 2]) * this.width;
          const dy = (strand.points[next * 2 + 1] - strand.points[previous * 2 + 1]) * this.height;
          const length = Math.hypot(dx, dy) || 1;
          const nx = -dy / length * halfWidth, ny = dx / length * halfWidth;
          const t = count > 1 ? k / (count - 1) : 0;
          const light = clamp(sheet.light[Math.round(t * (sheet.light.length - 1))] ?? 0);
          const pink = sheet.pink;
          const r = mix(125 + pink * 55, 214 + pink * 36, light) / 255;
          const g = mix(80 - pink * 15, 158 - pink * 45, light * .85) / 255;
          const b = mix(211 + (1 - pink) * 29, 255, light) / 255;
          const alpha = (.09 + light * light * .40) * clamp(strand.alpha * sheet.opacity) * coverage;
          const depth = strand.depth * this.pin(x, y);
          const arc = sheet.arc[Math.round(t * (sheet.arc.length - 1))] ?? 0;
          for (const side of [-1, 1]) {
            const offset = vertex++ * 12;
            vertices[offset] = x; vertices[offset + 1] = y;
            vertices[offset + 2] = nx * side; vertices[offset + 3] = ny * side;
            vertices[offset + 4] = r; vertices[offset + 5] = g; vertices[offset + 6] = b; vertices[offset + 7] = alpha;
            vertices[offset + 8] = depth; vertices[offset + 9] = side;
            vertices[offset + 10] = arc; vertices[offset + 11] = sheetIndex;
          }
          if (k < count - 1) {
            const a = base + k * 2;
            indices[index++] = a; indices[index++] = a + 1; indices[index++] = a + 2;
            indices[index++] = a + 1; indices[index++] = a + 3; indices[index++] = a + 2;
          }
        }
      }
    }
    const gl = this.gl;
    gl.bindVertexArray(this.filamentArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.filamentBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.filamentIndices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.filamentCount = indices.length;
  }

  private uploadMembranes() {
    let vertexCount = 0, indexCount = 0;
    for (const sheet of this.sheets) {
      const count = sheet.strands[0]?.points.length / 2 || 0;
      vertexCount += count * (ACROSS + 1);
      indexCount += Math.max(0, count - 1) * ACROSS * 6;
    }
    const vertices = new Float32Array(vertexCount * 6), indices = new Uint32Array(indexCount);
    let vertex = 0, index = 0;
    for (const sheet of this.sheets) {
      const count = sheet.strands[0]?.points.length / 2 || 0, base = vertex;
      for (let k = 0; k < count; k++) for (let across = 0; across <= ACROSS; across++) {
        const strandPosition = across / ACROSS * (sheet.strands.length - 1);
        const low = Math.floor(strandPosition), high = Math.min(sheet.strands.length - 1, low + 1);
        const fraction = strandPosition - low;
        const first = sheet.strands[low], last = sheet.strands[high];
        const x = mix(first.points[k * 2], last.points[k * 2], fraction);
        const y = mix(first.points[k * 2 + 1], last.points[k * 2 + 1], fraction);
        const offset = vertex++ * 6;
        vertices[offset] = x; vertices[offset + 1] = y;
        vertices[offset + 2] = across / ACROSS * 2 - 1;
        vertices[offset + 3] = sheet.pink; vertices[offset + 4] = sheet.opacity;
        vertices[offset + 5] = mix(first.depth, last.depth, fraction) * this.pin(x, y);
        if (k < count - 1 && across < ACROSS) {
          const a = base + k * (ACROSS + 1) + across, b = a + ACROSS + 1;
          indices[index++] = a; indices[index++] = b; indices[index++] = a + 1;
          indices[index++] = a + 1; indices[index++] = b; indices[index++] = b + 1;
        }
      }
    }
    const gl = this.gl;
    gl.bindVertexArray(this.membraneArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.membraneBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.membraneIndices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.membraneCount = indices.length;
  }

  private initialize() {
    const gl = this.gl;
    this.filament = this.makeProgram('filamentos', VERTEX_FILAMENT, FRAGMENT_FILAMENT);
    this.membrane = this.makeProgram('membranas', VERTEX_MEMBRANE, FRAGMENT_MEMBRANE);
    this.nebula = this.makeProgram('nebulosas', VERTEX_QUAD, FRAGMENT_NEBULA);
    this.filamentArray = this.makeArray();
    this.filamentBuffer = this.makeBuffer(); this.filamentIndices = this.makeBuffer();
    gl.bindVertexArray(this.filamentArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.filamentBuffer);
    for (const [location, size, offset] of [[0, 2, 0], [1, 2, 8], [2, 4, 16], [3, 4, 32]]) {
      gl.enableVertexAttribArray(location); gl.vertexAttribPointer(location, size, gl.FLOAT, false, 48, offset);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.filamentIndices);
    this.membraneArray = this.makeArray();
    this.membraneBuffer = this.makeBuffer(); this.membraneIndices = this.makeBuffer();
    gl.bindVertexArray(this.membraneArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.membraneBuffer);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.membraneIndices);
    this.quadArray = this.makeArray();
    gl.bindVertexArray(this.quadArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.makeBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
    gl.bindVertexArray(null);
    this.gridTexture = this.makeTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.gridTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, GRID_WIDTH, GRID_HEIGHT, 0, gl.RGBA, gl.FLOAT, null);
    this.nebulaTexture = this.makeTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.nebulaTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.nebulaFramebuffer = this.makeFramebuffer();
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE);
  }

  private makeProgram(name: string, vertexSource: string, fragmentSource: string): Program {
    const gl = this.gl;
    const shaders: WebGLShader[] = [];
    let handle: WebGLProgram | null = null;
    let linked = false;
    try {
      for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
        const shader = gl.createShader(type);
        if (!shader) throw new Error(`AstralGPU: no se pudo crear el shader de ${name}.`);
        shaders.push(shader); gl.shaderSource(shader, source); gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`AstralGPU ${name}: ${gl.getShaderInfoLog(shader)}`);
      }
      handle = gl.createProgram();
      if (!handle) throw new Error(`AstralGPU: no se pudo crear el programa de ${name}.`);
      for (const shader of shaders) gl.attachShader(handle, shader);
      gl.linkProgram(handle);
      if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) throw new Error(`AstralGPU ${name}: ${gl.getProgramInfoLog(handle)}`);
      linked = true;
      const uniforms = {} as Program['uniforms'];
      for (const key of ['uResolution', 'uDpr', 'uIntro', 'uPortals', 'uPointer', 'uTime', 'uGrid', 'uPulses', 'uOrigins', 'uLight', 'uReading', 'uSuture', 'uSutureStrength'] as UniformName[]) {
        uniforms[key] = gl.getUniformLocation(handle, key === 'uPulses' || key === 'uOrigins' ? `${key}[0]` : key);
      }
      this.programs.push(handle);
      return { handle, uniforms };
    } catch (error) {
      if (handle) gl.deleteProgram(handle);
      throw error;
    } finally {
      for (const shader of shaders) {
        if (linked && handle) gl.detachShader(handle, shader);
        gl.deleteShader(shader);
      }
    }
  }

  private makeBuffer() {
    const object = this.gl.createBuffer();
    if (!object) throw new Error('AstralGPU: memoria de geometría no disponible.');
    this.buffers.push(object); return object;
  }
  private makeTexture() {
    const object = this.gl.createTexture();
    if (!object) throw new Error('AstralGPU: memoria de texturas no disponible.');
    this.textures.push(object); return object;
  }
  private makeArray() {
    const object = this.gl.createVertexArray();
    if (!object) throw new Error('AstralGPU: geometría no disponible.');
    this.arrays.push(object); return object;
  }
  private makeFramebuffer() {
    const object = this.gl.createFramebuffer();
    if (!object) throw new Error('AstralGPU: superficie de luz no disponible.');
    this.framebuffers.push(object); return object;
  }

  private release(deleteObjects = true) {
    const gl = this.gl;
    if (deleteObjects) {
      gl.useProgram(null);
      gl.bindVertexArray(null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      for (const object of this.programs) gl.deleteProgram(object);
      for (const object of this.buffers) gl.deleteBuffer(object);
      for (const object of this.textures) gl.deleteTexture(object);
      for (const object of this.arrays) gl.deleteVertexArray(object);
      for (const object of this.framebuffers) gl.deleteFramebuffer(object);
    }
    this.programs = []; this.buffers = []; this.textures = []; this.arrays = []; this.framebuffers = [];
    this.filament = null; this.membrane = null; this.nebula = null;
    this.filamentArray = null; this.membraneArray = null; this.quadArray = null;
    this.filamentBuffer = null; this.filamentIndices = null;
    this.membraneBuffer = null; this.membraneIndices = null;
    this.gridTexture = null; this.nebulaTexture = null; this.nebulaFramebuffer = null;
  }

  private onLost = (event: Event) => {
    event.preventDefault();
    this.lost = true;
  };
  private onRestored = () => {
    if (this.disposed) return;
    try {
      // A restored context invalidates every old GPU object.
      this.release(false);
      this.initialize();
      this.lost = false;
      this.resize(this.width, this.height, this.dpr);
      this.upload(this.sheets, this.layout);
      const scene = this.scene;
      if (scene) this.render(scene.grid, scene.cursor, scene.presence, scene.pulses, scene.elapsed);
      this.onRestore?.();
    } catch (error) {
      this.lost = true;
      console.error('No se pudo restaurar el campo astral.', error);
    }
  };
}
