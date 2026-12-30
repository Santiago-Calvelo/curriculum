import { readdirSync, readFileSync } from 'node:fs'

// The model is a set of illustrations. Its geometry does not define the
// number, order or titles of the editorial chapters.
export const scenes = {
  cearca: { block: 1, from: 'home' },
  sage:   { block: 2, from: 'cearca' },
  navi:   { block: 3, from: 'sage' }
}

const source = new URL('./projects/', import.meta.url)
const reserved = new Set(['home','overview','about','contact','navigation','viewer','case-dialog','name','profile','view-title','contact-title','city-map','project-index','map-title'])

export function readProjects(folder = source) {
  const records = readdirSync(folder).filter(file => file.endsWith('.json')).map(file => {
    const record = JSON.parse(readFileSync(new URL(file,folder),'utf8'))
    if (!record.id) record.id = file.slice(0,-5)
    return record
  })
  return records.sort((a,b) => (a.order ?? 100) - (b.order ?? 100) || a.id.localeCompare(b.id))
}

const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function escaped(value) {
  if (typeof value === 'string') return escape(value)
  if (Array.isArray(value)) return value.map(escaped)
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k,v]) => [k,escaped(v)]))
  return value
}

export function projectsFor(language, records = readProjects()) {
  const seen = new Set(reserved)
  return records.map(record => {
    const { id, title, stack, art } = record
    if (!/^[a-z][a-z0-9-]*$/.test(id) || seen.has(id)) throw Error('Invalid or duplicate project ID ' + id)
    seen.add(id)
    const validText = s => typeof s === 'string' && s.trim().length
    if (!validText(title) || !Array.isArray(stack) || !stack.length || !stack.every(validText))
      throw Error(id + ' needs a title and technology list')
    if (art && (!art.day || ![art.day,art.night].filter(Boolean).every(p => /^[a-zA-Z0-9_-]+\.(webp|avif|png|jpe?g)$/.test(p))))
      throw Error(id + ' needs a local art filename in assets/projects')
    for (const lang of ['es','en']) {
      const copy = record[lang]
      for (const key of ['category','subtitle','intro','role','story',...(art ? ['image'] : [])]) {
        if (!validText(copy?.[key])) throw Error(id + ' needs ' + lang + '.' + key)
      }
      const choice = copy.choice
      if (choice && (!choice.options?.length || choice.options.length !== choice.paths?.length ||
          choice.options.length !== choice.text?.length || !validText(choice.name)))
        throw Error(id + ' has mismatched options in ' + lang)
      if (copy.diagram && (!Array.isArray(copy.diagram) || copy.diagram.length !== 3 || !copy.diagram.every(validText)))
        throw Error(id + ' needs three diagram labels in ' + lang)
    }
    const scene = Object.hasOwn(scenes,id) ? scenes[id] : null
    return escaped({ decisions: [], ...record[language], id, title, stack, art, scene })
  })
}

