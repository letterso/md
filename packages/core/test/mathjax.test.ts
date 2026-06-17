import assert from 'node:assert/strict'
import { it } from 'vitest'

const CDN_URL = `https://cdn-doocs.oss-cn-shenzhen.aliyuncs.com/npm/mathjax@3/es5/tex-svg.js`
const EXTENSION_PATH = `static/libs/mathjax/tex-svg.js`

let importCount = 0

function resetGlobals() {
  Reflect.deleteProperty(globalThis, `chrome`)
  Reflect.deleteProperty(globalThis, `browser`)
  Reflect.deleteProperty(globalThis, `window`)
  Reflect.deleteProperty(globalThis, `document`)
}

function installScriptCapture() {
  const appendedScripts: Array<{ id?: string, src?: string, onload?: () => void }> = []

  Object.assign(globalThis, {
    window: {},
    document: {
      getElementById: () => null,
      createElement: () => ({}),
      head: {
        appendChild: (script: { id?: string, src?: string, onload?: () => void }) => {
          appendedScripts.push(script)
        },
      },
    },
  })

  return appendedScripts
}

async function loadMathJaxWithFreshState() {
  const module = await import(`../src/utils/mathjax.ts?case=${importCount++}`)
  return module.loadMathJax as () => Promise<void>
}

it(`loads MathJax from the CDN outside browser extensions`, async () => {
  resetGlobals()
  const scripts = installScriptCapture()
  const loadMathJax = await loadMathJaxWithFreshState()

  void loadMathJax()

  assert.equal(scripts.at(0)?.src, CDN_URL)
})

it(`loads MathJax from the packaged chrome extension asset`, async () => {
  resetGlobals()
  const scripts = installScriptCapture()
  Object.assign(globalThis, {
    chrome: {
      runtime: {
        getURL: (path: string) => `chrome-extension://id/${path}`,
      },
    },
  })
  const loadMathJax = await loadMathJaxWithFreshState()

  void loadMathJax()

  assert.equal(scripts.at(0)?.src, `chrome-extension://id/${EXTENSION_PATH}`)
})

it(`loads MathJax from the packaged firefox extension asset`, async () => {
  resetGlobals()
  const scripts = installScriptCapture()
  Object.assign(globalThis, {
    browser: {
      runtime: {
        getURL: (path: string) => `moz-extension://id/${path}`,
      },
    },
  })
  const loadMathJax = await loadMathJaxWithFreshState()

  void loadMathJax()

  assert.equal(scripts.at(0)?.src, `moz-extension://id/${EXTENSION_PATH}`)
})
