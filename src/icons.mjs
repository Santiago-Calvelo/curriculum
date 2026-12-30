// Icons live on a 24-unit grid. The signature is drawn separately.
const icons = {
  map: 'M2 5.5 8 3l8 2.5L22 3v15.5L16 21l-8-2.5L2 21ZM8 3v15.5M16 5.5V21',
  pin: 'M20 10c0 5.3-8 12-8 12S4 15.3 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  down: 'M12 3v18m-8-8 8 8 8-8',
  up: 'M12 21V3M4 11l8-8 8 8',
  right: 'M3 12h18m-8-8 8 8-8 8',
  left: 'M21 12H3m8-8-8 8 8 8',
  external: 'M4 20 20 4M5 4h15v15',
  download: 'M12 2v13M6.5 9.5 12 15l5.5-5.5M4 17v4h16v-4',
  close: 'M4 4l16 16M20 4 4 20',
  menu: 'M1 8h22M1 16h22',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c5.6 4.2 5.6 15.8 0 20-5.6-4.2-5.6-15.8 0-20Z',
  plus: 'M12 3v18M3 12h18',
  minus: 'M3 12h18',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  cube: 'M12 1.6 22 7v10L12 22.4 2 17V7L12 1.6ZM2 7l10 5.4L22 7M12 12.4v10',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 1.6 7',
  copy: 'M8 8h13v13H8zM16 5V3H3v13h2',
  linkedin: 'M4 10v11M4 3.6v.2M10 21V10M10 15.2c0-3.4 2.2-5.2 5-5.2s5 1.8 5 5.2V21',
  github: 'M9 19c-5 1.5-5-2.5-7-3m14 6v-3.9a3.4 3.4 0 0 0-1-2.6c3.200-.3 6.500-1.500 6.500-7A5.400 5.400 0 0 0 20 4.800 5 5 0 0 0 19.900 1S18.700.700 16 2.500a13.400 13.400 0 0 0-7 0C6.300.700 5.100 1 5.100 1A5 5 0 0 0 5 4.800a5.400 5.400 0 0 0-1.500 3.700c0 5.500 3.300 6.700 6.500 7A3.400 3.400 0 0 0 9 18.100V22',
  moon: 'M20.500 14.500A9 9 0 1 1 9.500 3.500a7 7 0 0 0 11 11Z',
  sun: 'M16.500 12a4.500 4.500 0 1 1-9 0 4.500 4.500 0 1 1 9 0ZM12 1.500v2M12 20.500v2M1.500 12h2M20.500 12h2M4.600 4.600 6 6M18 18l1.400 1.400M4.600 19.400 6 18M18 6l1.400-1.400',
  check: 'M3 13l5.5 5.5L21 6',
  rotate: 'M6.5 17c-2.7-.9-4.5-2.4-4.5-4.1C2 10.1 6.5 8 12 8s10 2.1 10 4.9c0 2.2-3 4.1-7.3 4.7M12 5l3 3-3 3'
}
export function icon(name, size=20) {
  if (!icons[name]) throw new Error('Missing icon ' + name)
  return `<svg class="icon icon-${name}" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[name]}"/></svg>`
}

export const mark = `<svg class="mark" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 48" width="52" height="48" fill="currentColor">
<path d="m1 14 24-13 24 13-8.6 4.7L25 10.3l-6.65 3.6L49 30.6 25 43.7l-24-13 8.65-4.72L25 34.36l6.67-3.65L1 14Z"/>
<path d="m1 18.4 8.6 4.65L1 27.7Zm48 0-8.55 4.65L49 27.7Z"/>
</svg>`

export const signal = `<svg width="24" height="15" viewBox="0 0 24 15" class="signal" aria-hidden="true"><path d="M4 0h5L5 15H0zm7.5 0h5l-4 15h-5zM19 0h5l-4 15h-5z" fill="currentColor"/></svg>`

