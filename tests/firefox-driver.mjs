// Drives an installed Firefox over WebDriver BiDi, without dependencies.
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'

export const binary = process.env.FIREFOX || 'C:/Program Files/Mozilla Firefox/firefox.exe'

export async function firefox(viewport = { width: 1440, height: 900 }) {
  const temp = join(process.cwd(),'tmp')
  mkdirSync(temp,{recursive:true})
  const profile = mkdtempSync(join(temp,'cv-firefox-'))
  writeFileSync(join(profile, 'user.js'), Object.entries({
    'browser.shell.checkDefaultBrowser': false, 'browser.aboutwelcome.enabled': false,
    'browser.startup.homepage_override.mstone': 'ignore', 'datareporting.policy.dataSubmissionEnabled': false, ...JSON.parse(process.env.FIREFOX_PREFS || '{}')
  }).map(([k, v]) => `user_pref(${JSON.stringify(k)},${JSON.stringify(v)});`).join('\n'))
  const client = spawn(binary,
    ['--no-remote', '--headless', '--profile', profile, '--remote-debugging-port', '0', 'about:blank'], { windowsHide: true })
  const uri = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => { client.kill(); reject(Error('No BiDi address')) }, 20000)
    client.stderr.on('data', raw => {
      const url = /ws:\/\/(?:localhost|127\.0\.0\.1):\d+/.exec(String(raw))
      if (url) { clearTimeout(timer); resolve(url[0]) }
    })
  })
  const socket = new WebSocket(uri + '/session')
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
  const tasks = new Map(), errors = []
  let counter = 0
  socket.onmessage = event => {
    const msg = JSON.parse(event.data)
    if (tasks.has(msg.id)) { tasks.get(msg.id)(msg); tasks.delete(msg.id) }
    else if (msg.method === 'log.entryAdded' && msg.params.level === 'error') errors.push(msg.params.text)
  }
  const command = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++counter
    tasks.set(id, msg => msg.error ? reject(Error(msg.error + ' ' + msg.message)) : resolve(msg.result))
    socket.send(JSON.stringify({ id, method, params }))
  })
  await command('session.new', { capabilities: {} })
  const { context } = (await command('browsingContext.getTree')).contexts[0]
  await command('session.subscribe', { events: ['log.entryAdded'] })
  await command('browsingContext.setViewport', { context, viewport, devicePixelRatio: 1 })
  return {
    wait, errors,
    open: url => command('browsingContext.navigate', { context, url, wait: 'complete' }),
    async run(expression) {
      const out = await command('script.evaluate', { expression: `(async()=>JSON.stringify(await (${expression})))()`, target: { context }, awaitPromise: true })
      if (out.type === 'exception') throw Error(out.exceptionDetails.text)
      return out.result.value === undefined ? undefined : JSON.parse(out.result.value)
    },
    wheel: (deltaY, times = 1, gap = 0) => command('input.performActions', { context, actions: [{ type: 'wheel', id: 'wheel',
      actions: Array.from({ length: times }, () => [{ type: 'scroll', x: 500, y: 450, deltaX: 0, deltaY }, { type: 'pause', duration: gap }]).flat() }] }),
    async shot(file) {
      writeFileSync(file, Buffer.from((await command('browsingContext.captureScreenshot', { context })).data, 'base64'))
    },
    async close() {
      const stopped = client.exitCode === null ? once(client,'exit') : Promise.resolve()
      await command('browser.close').catch(() => {})
      socket.close()
      await Promise.race([stopped,wait(5000,undefined,{ref:false})])
      if (client.exitCode === null) client.kill()
      await wait(500)
      try {
        rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 })
      } catch (error) {
        if (error.code !== 'EPERM' && error.code !== 'EBUSY') throw error
        console.warn('Firefox left a locked temporary profile in',profile)
      }
    }
  }
}
