// Geometry is static on the GPU. Only the small displacement texture and
// interaction uniforms change during a frame; no strand is rebuilt on the CPU.
const field = `
uniform sampler2D uGrid;
uniform vec2 uResolution;
vec2 displacement(vec2 uv) {
  vec2 p = clamp(uv, 0., 1.) * vec2(32.,22.);
  ivec2 cell = ivec2(min(floor(p), vec2(31.,21.)));
  vec2 f = p - vec2(cell);
  return mix(mix(texelFetch(uGrid, cell, 0).xy,
                 texelFetch(uGrid, cell + ivec2(1,0), 0).xy, f.x),
             mix(texelFetch(uGrid, cell + ivec2(0,1), 0).xy,
                 texelFetch(uGrid, cell + ivec2(1,1), 0).xy, f.x), f.y);
}
`;

const suture = `
uniform vec4 uSuture;
uniform float uSutureStrength;
float sutureQuiet(vec2 p) {
  vec2 d = abs(p - uSuture.xy) / max(uSuture.zw,vec2(.01));
  return (1. - smoothstep(.80,1.35,max(d.x,d.y))) * uSutureStrength;
}
`;

const exposure = `
${suture}
uniform vec2 uIntro;
uniform float uReading;
float exposure(vec2 p) {
  float quiet = (1. - smoothstep(uIntro.x - .16, uIntro.x + .025, p.x))
              * (1. - smoothstep(uIntro.y - .04, uIntro.y + .075, p.y));
  float opening = (1. - quiet) * (1. - smoothstep(.77, .92, p.y));
  float mobile = 1. - step(761., uResolution.x);
  float edge = smoothstep(uIntro.x - .04, uIntro.x + .12, p.x);
  float mobileEdge = .035 + .35 * smoothstep(.45, 1., p.x);
  float reading = mix(edge, mobileEdge, mobile) * mix(.75, .35, mobile);
  reading *= 1. - smoothstep(.88, 1.06, p.y);
  return mix(opening, reading, uReading) * (1. - sutureQuiet(p) * .985);
}
`;

export const VERTEX_FILAMENT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPosition;
layout(location=1) in vec2 aOffset;
layout(location=2) in vec4 aAppearance;
layout(location=3) in vec4 aMaterial;
out vec4 vAppearance;
out float vEdge;
out vec2 vPosition;
out float vArc;
out float vSheet;
${field}
void main() {
  vPosition = aPosition + displacement(aPosition) * aMaterial.x;
  vec2 p = vPosition + aOffset / uResolution;
  gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.);
  vAppearance = aAppearance;
  vEdge = aMaterial.y;
  vArc = aMaterial.z;
  vSheet = aMaterial.w;
}`;

export const FRAGMENT_FILAMENT = `#version 300 es
precision highp float;
in vec4 vAppearance;
in float vEdge;
in vec2 vPosition;
in float vArc;
in float vSheet;
uniform vec2 uResolution;
uniform vec4 uPortals;
uniform vec3 uPointer;
uniform vec3 uPulses[3];
uniform vec2 uOrigins[15];
uniform float uTime;
uniform float uLight;
out vec4 fragColor;
${exposure}
void main() {
  vec2 relative = (vPosition - uPointer.xy) * vec2(uResolution.x / uResolution.y, 1.);
  float heat = exp(-dot(relative,relative) / .014) * uPointer.z * .5;
  for (int i=0; i<3; i++) {
    if (uPulses[i].z < 0.) continue;
    vec2 origin = uOrigins[i * 5 + int(vSheet + .5)];
    float front = (abs(vArc - origin.x) - uPulses[i].z * .26) / .05;
    heat += exp(-front * front) * origin.y * pow(max(0.,1. - uPulses[i].z / 2.4),2.) * .9;
  }
  float hue = .5 + .5 * sin(vArc * 8. + vSheet * 2.4 + uTime * .18);
  vec3 spectrum = mix(vec3(.52,.56,1.), vec3(1.,.34,.79), hue);
  vec3 color = mix(vAppearance.rgb, spectrum, .27);
  color = mix(color, vec3(1.,.79,1.), min(.8,heat));
  vec2 middle = mix(uPortals.xy,uPortals.zw,.54) + vec2(0.,.035);
  vec2 central = (vPosition-middle) / vec2(.075,.048);
  vec2 crest = (vPosition-vec2(.91,uPortals.w-.104)) / vec2(.08,.045);
  vec2 returning = (vPosition-vec2(.86,.70)) / vec2(.06,.08);
  float pinkFold = exp(-dot(central,central)*1.5);
  float pearlFold = exp(-dot(crest,crest)*1.8);
  float roseFold = exp(-dot(returning,returning)*1.8);
  color = mix(color,vec3(1.,.27,.84),min(.85,pinkFold*.8+roseFold*.85));
  color = mix(color,vec3(.94,.89,1.),pearlFold*.85);
  float coverage = 1. - smoothstep(.25,1.,abs(vEdge));
  float alpha = vAppearance.a * coverage * exposure(vPosition)
              * (1. + heat * 1.3 + pinkFold*.65 + pearlFold*.65 + roseFold*.8);
  if (uLight > .5) {
    // Premultiplied lilac fibers converge toward pearl. Overlapping caustics
    // retain their luminosity instead of accumulating toward black ink.
    vec3 fiber = mix(vec3(.54,.55,.85),vec3(.67,.40,.83),hue);
    vec2 upper = (vPosition-vec2(.60,.304)) / vec2(.045,.035);
    vec2 upperTip = (vPosition-vec2(.645,.112)) / vec2(.04,.03);
    vec2 sourceA = (vPosition-uPortals.xy) / vec2(.045,.04);
    vec2 sourceB = (vPosition-uPortals.zw) / vec2(.045,.04);
    float source = max(exp(-dot(sourceA,sourceA)*2.),exp(-dot(sourceB,sourceB)*2.));
    float upperFold = max(exp(-dot(upper,upper)*2.),exp(-dot(upperTip,upperTip)*2.));
    float ridge = max(max(pinkFold,pearlFold),max(roseFold,upperFold));
    float hot = clamp(max(max(ridge*.95,source*.98),heat*.65),0.,.98);
    fiber = mix(fiber,vec3(242.,237.,244.)/255.,hot);
    float opacity = vAppearance.a * coverage * exposure(vPosition)
                  * (1. + heat*.45 + ridge*.22) * 1.15;
    fragColor = vec4(fiber * opacity,opacity);
  } else {
    fragColor = vec4(color * alpha, alpha);
  }
}`;

export const VERTEX_MEMBRANE = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPosition;
layout(location=1) in vec4 aData;
out vec2 vPosition;
out vec4 vData;
${field}
void main() {
  vPosition = aPosition + displacement(aPosition) * aData.w;
  gl_Position = vec4(vPosition.x * 2. - 1.,1. - vPosition.y * 2.,0.,1.);
  vData = aData;
}`;

export const FRAGMENT_MEMBRANE = `#version 300 es
precision highp float;
in vec2 vPosition;
in vec4 vData;
uniform vec2 uResolution;
uniform vec4 uPortals;
uniform vec3 uPointer;
uniform float uTime;
uniform float uLight;
out vec4 fragColor;
${exposure}
float lobe(vec2 p, vec2 center, vec2 radii) {
  vec2 d = (p-center) / radii;
  return exp(-dot(d,d) * 2.);
}
void main() {
  float aspect = uResolution.x / uResolution.y;
  vec2 p = vPosition * vec2(aspect,1.);
  vec2 a = uPortals.xy * vec2(aspect,1.), b = uPortals.zw * vec2(aspect,1.);
  float light = lobe(p,a,vec2(.23,.14)) + lobe(p,b,vec2(.25,.17));
  vec2 middle = mix(a,b,.54) + vec2(0.,.035);
  float central = lobe(p,middle,vec2(.22,.075));
  float returning = lobe(vPosition,vec2(.865,.72),vec2(.09,.10));
  float crest = lobe(vPosition,vec2(.91,uPortals.w-.104),vec2(.08,.045));
  light += central * .65 + returning * .5;
  light += lobe(vPosition,vec2(.645,.112),vec2(.07,.09)) * .25;
  light *= 1. - uReading * .80;
  vec2 pointer = (vPosition - uPointer.xy) * vec2(aspect,1.);
  light += exp(-dot(pointer,pointer)/.016) * uPointer.z * .7;
  float volume = pow(max(0.,1. - vData.x * vData.x),.6);
  float hue = clamp(vData.y + .17 * sin(vPosition.x * 13. - vPosition.y * 9. + uTime * .15),0.,1.);
  vec3 color = mix(vec3(.39,.32,.76),vec3(.83,.24,.79),hue);
  color = mix(color,vec3(.9,.67,1.),min(.5,light*.3));
  color = mix(color,vec3(.97,.22,.76),min(.75,central*.7+returning*.7));
  color = mix(color,vec3(.8,.77,1.),crest*.75);
  float alpha = (.004 + volume * .006 + light * .075 + central*.035 + crest*.055)
              * vData.z * exposure(vPosition);
  if (uLight > .5) {
    vec3 surface = mix(vec3(.68,.68,.90),vec3(.77,.60,.91),hue);
    float arch = lobe(vPosition,uPortals.xy+vec2(.075,-.05),vec2(.12,.14));
    float farArch = lobe(vPosition,uPortals.zw+vec2(.035,-.025),vec2(.105,.14));
    float pigment = clamp(arch*.95+farArch*.9+central*.75+returning*.95,0.,1.);
    vec3 foldColor = mix(vec3(.55,.56,.88),vec3(.58,.36,.84),hue);
    surface = mix(surface,foldColor,pigment*.9);
    float ridge = max(max(central,crest),returning);
    float rim = pow(abs(vData.x),10.)*clamp(ridge+arch*.65+farArch*.65,0.,1.);
    surface = mix(surface,vec3(242.,237.,244.)/255.,min(.94,rim*.92+light*.045));
    float opacity = (.012 + volume*.030 + light*.065 + arch*.160 + farArch*.130
                     + central*.100 + returning*.140 + rim*.045)
                  * vData.z * exposure(vPosition) * 2.;
    fragColor = vec4(surface * opacity,opacity);
  } else {
    fragColor = vec4(color * alpha,alpha);
  }
}`;

export const VERTEX_QUAD = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPosition;
out vec2 vUv;
void main() {
  gl_Position = vec4(aPosition,0.,1.);
  vUv = vec2(aPosition.x * .5 + .5,.5 - aPosition.y * .5);
}`;

export const FRAGMENT_NEBULA = `#version 300 es
precision highp float;
in vec2 vUv;
uniform vec2 uResolution;
uniform vec4 uPortals;
uniform vec3 uPointer;
uniform float uTime;
uniform vec2 uIntro;
uniform float uLight;
uniform float uReading;
out vec4 fragColor;
${suture}
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * .1031);
  p3 += dot(p3,p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3. - 2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float fbm(vec2 p) {
  return .54*noise(p) + .27*noise(p*2.03+17.2) + .135*noise(p*4.11+31.7) + .065*noise(p*8.23+3.1);
}
float cloudRegion(vec2 p, vec2 center, vec2 radius) {
  vec2 d = (p-center) / radius;
  return exp(-dot(d,d)*1.8);
}
float star(vec2 p, vec2 center, float radius) {
  vec2 d = (p-center) * uResolution / radius;
  return exp(-dot(d,d)*1.8);
}
void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / uResolution.y;
  vec2 p = uv * vec2(aspect,1.);
  vec2 cursor = (uv-uPointer.xy) * vec2(aspect,1.);
  vec2 drift = vec2(uTime*.008,-uTime*.004);
  p += exp(-dot(cursor,cursor)/.045) * uPointer.z * vec2(-cursor.y,cursor.x) * .12;
  vec2 warp = vec2(noise(p*3.1+drift),noise(p*3.3+7.4-drift)) - .5;
  float cloud = pow(smoothstep(.25,.77,fbm(p*5. + warp*2.4 + drift)),1.6);
  float cavities = smoothstep(.20,.70,noise(p*3.2+warp*2.-9.4));
  float veil = pow(1. - abs(2.*noise(vec2(p.x*3. + p.y*7.,p.y*24.)+warp*3.)-1.),7.);
  float left = cloudRegion(uv,vec2(.28,.62),vec2(.30,.18));
  float center = cloudRegion(uv,vec2(.62,.69),vec2(.31,.20));
  float right = cloudRegion(uv,vec2(.85,.45),vec2(.25,.28));
  float upper = cloudRegion(uv,vec2(.63,.24),vec2(.20,.24));
  float quiet = (1. - smoothstep(uIntro.x-.12,uIntro.x+.04,uv.x))
              * (1. - smoothstep(uIntro.y-.06,uIntro.y+.10,uv.y));
  float space = (1. - quiet*.94) * (1. - smoothstep(.80,1.,uv.y));
  vec3 color = vec3(7.,6.,11.)/255.;
  vec3 dust = vec3(.13,.044,.20)*left + vec3(.075,.065,.18)*center
            + vec3(.12,.056,.21)*right + vec3(.062,.048,.12)*upper;
  float warmth = noise(p*2.2+warp+21.);
  dust *= mix(vec3(.7,.9,1.3),vec3(1.15,.7,1.),warmth);
  color += dust * (.025+cloud*.85*mix(.15,1.25,cavities)+veil*.17*cloud) * space;
  vec2 a = (uv-uPortals.xy)*vec2(aspect,1.);
  vec2 b = (uv-uPortals.zw)*vec2(aspect,1.);
  color += vec3(.23,.045,.29) * (exp(-dot(a,a)/.009)+exp(-dot(b,b)/.012)) * .50;
  float stars = star(uv,vec2(.952,.096),1.3)+star(uv,vec2(.855,.248),1.0)
              + star(uv,vec2(.686,.454),.8)+star(uv,vec2(.884,.583),1.15)
              + star(uv,vec2(.132,.756),.9)+star(uv,vec2(.423,.696),.8);
  color += vec3(.8,.39,.9)*stars*.55;
  float mobile = 1. - step(761.,uResolution.x);
  float readingEdge = smoothstep(uIntro.x-.04,uIntro.x+.12,uv.x);
  float readingSpace = mix(readingEdge*.7,.025+.075*smoothstep(.55,1.,uv.x),mobile);
  if (uLight > .5) {
    vec3 paper = vec3(230.,226.,232.)/255.;
    vec3 pigment = vec3(.13,.27,.035)*left + vec3(.18,.24,.035)*center
                 + vec3(.12,.25,.025)*right + vec3(.10,.18,.020)*upper;
    float focusMist = (exp(-dot(a,a)/.022)+exp(-dot(b,b)/.028))*(.25+cloud*.75);
    float density = (.04+cloud*.85*mix(.45,1.25,cavities)+veil*.18*cloud+focusMist*.28) * space;
    density *= mix(1.,readingSpace,uReading);
    vec3 matte = paper * (1. - pigment * density);
    float halos = star(uv,vec2(.952,.096),7.)+star(uv,vec2(.855,.248),6.)
                + star(uv,vec2(.686,.454),5.)+star(uv,vec2(.884,.583),7.)
                + star(uv,vec2(.132,.756),5.)+star(uv,vec2(.423,.696),5.);
    float starPresence = mix(1.,readingSpace*.35,uReading);
    matte *= 1. - vec3(.09,.19,.025)*halos*.35*starPresence;
    matte = mix(matte,vec3(242.,237.,244.)/255.,clamp(stars*.48*starPresence,0.,1.));
    color = matte;
  } else if (uReading > .5) {
    vec3 base = vec3(7.,6.,11.)/255.;
    color = base + (color-base)*readingSpace;
  }
  vec3 ground = uLight > .5 ? vec3(230.,226.,232.)/255. : vec3(7.,6.,11.)/255.;
  color = mix(color,ground,sutureQuiet(uv)*.96);
  fragColor = vec4(color,1.);
}`;
