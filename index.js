/**
 * Host half of dsh-project-manager.
 *
 * Exposes one authenticated scan endpoint used by the Client's "language tags"
 * button. The Client sends only a workspace id; the Host resolves the
 * registered directory itself and runs linguist-js locally.
 */
const TAG_API_PATH = '/api/project-manager/tags'
const TAG_API_PREFIX = '/api/project-manager'
const MAX_BODY_BYTES = 64 * 1024

const LANGUAGE_CODES = {
  'TypeScript': 'TS',
  'JavaScript': 'JS',
  'Python': 'PY',
  'Rust': 'RS',
  'Go': 'GO',
  'Java': 'JAVA',
  'C': 'C',
  'C++': 'C++',
  'C#': 'C#',
  'Ruby': 'RB',
  'PHP': 'PHP',
  'Swift': 'SW',
  'Kotlin': 'KT',
  'Dart': 'DART',
  'Vue': 'VUE',
  'Svelte': 'SV',
  'HTML': 'HTML',
  'CSS': 'CSS',
  'SCSS': 'SCSS',
  'Sass': 'SASS',
  'Less': 'LESS',
  'Shell': 'SH',
  'PowerShell': 'PS',
  'SQL': 'SQL',
  'Markdown': 'MD',
  'JSON': 'JSON',
  'YAML': 'YML',
  'TOML': 'TOML',
  'XML': 'XML',
  'Dockerfile': 'DKR',
  'Lua': 'LUA',
  'Perl': 'PL',
  'R': 'R',
  'Scala': 'SC',
  'Elixir': 'EX',
  'Haskell': 'HS',
  'Assembly': 'ASM',
  'Jupyter Notebook': 'NB',
  'Objective-C': 'OC',
  'MATLAB': 'MAT',
  'Clojure': 'CLJ',
  'F#': 'F#',
  'Visual Basic .NET': 'VB',
  'Solidity': 'SOL',
  'Nix': 'NIX',
  'Astro': 'AST',
  'MDX': 'MDX',
}

class ApiError extends Error {
  constructor(code, message, status = 400) {
    super(message)
    this.name = 'ProjectManagerApiError'
    this.code = code
    this.status = status
  }
}

let linguistPromise = null
const loadLinguist = () => {
  if (!linguistPromise) linguistPromise = import('linguist-js')
  return linguistPromise
}
let fileIconsPromise = null
const loadFileIcons = () => {
  if (!fileIconsPromise) fileIconsPromise = import('@exuanbo/file-icons-js')
  return fileIconsPromise
}

const messageOf = (error) => (
  error && typeof error === 'object' && 'message' in error ? String(error.message) : String(error)
)

const languageCode = (name) => {
  if (!name) return '?'
  if (Object.prototype.hasOwnProperty.call(LANGUAGE_CODES, name)) return LANGUAGE_CODES[name]
  const letters = String(name).toUpperCase().replace(/[^A-Z0-9+#]/g, '')
  return letters.slice(0, 3) || '?'
}

const jsonError = (error) => {
  const status = error instanceof ApiError ? error.status : 500
  const code = error instanceof ApiError ? error.code : 'internal'
  return Response.json({
    ok: false,
    error: { code, message: messageOf(error) },
  }, { status })
}

const readWebBody = async (request) => {
  const length = Number(request.headers.get('content-length') || '0')
  if (Number.isFinite(length) && length > MAX_BODY_BYTES) {
    throw new ApiError('bad-request', 'request body is too large', 413)
  }
  const text = await request.text()
  if (text.length > MAX_BODY_BYTES) {
    throw new ApiError('bad-request', 'request body is too large', 413)
  }
  if (text.trim() === '') return {}
  try {
    return JSON.parse(text)
  } catch {
    throw new ApiError('bad-request', 'request body is not valid JSON', 400)
  }
}

const readNodeBody = async (request) => {
  const chunks = []
  let total = 0
  for await (const chunk of request) {
    const buffer = Buffer.from(chunk)
    total += buffer.length
    if (total > MAX_BODY_BYTES) {
      throw new ApiError('bad-request', 'request body is too large', 413)
    }
    chunks.push(buffer)
  }
  const text = Buffer.concat(chunks).toString('utf8')
  if (text.trim() === '') return {}
  try {
    return JSON.parse(text)
  } catch {
    throw new ApiError('bad-request', 'request body is not valid JSON', 400)
  }
}

const writeNodeJson = (response, status, body) => {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  response.end(JSON.stringify(body))
}

const writeNodeError = (response, error) => {
  const status = error instanceof ApiError ? error.status : 500
  const code = error instanceof ApiError ? error.code : 'internal'
  writeNodeJson(response, status, {
    ok: false,
    error: { code, message: messageOf(error) },
  })
}

/** Refuse cross-site writes on the loopback fallback route. */
const trustedNodeRequest = (request) => {
  const host = request.headers.host
  if (typeof host !== 'string' || host === '') return false
  let hostUrl
  try {
    hostUrl = new URL(`http://${host}`)
  } catch {
    return false
  }
  if (request.headers['sec-fetch-site'] === 'cross-site') return false
  const origin = request.headers.origin
  if (origin !== undefined) {
    try {
      if (new URL(origin).host !== hostUrl.host) return false
    } catch {
      return false
    }
  }
  return true
}

const scanProject = async (ctx, payload) => {
  const workspaceId = payload && typeof payload.workspaceId === 'string' ? payload.workspaceId : ''
  if (!workspaceId) throw new ApiError('bad-request', 'workspaceId is required', 400)
  const registry = ctx.get('workspaceRegistry')
  if (!registry || typeof registry.list !== 'function') {
    throw new ApiError('unavailable', 'workspace registry is unavailable', 503)
  }
  const workspace = registry.list().find((row) => String(row.id) === workspaceId)
  if (!workspace || typeof workspace.path !== 'string' || workspace.path === '') {
    throw new ApiError('not-found', 'workspace not found', 404)
  }

  let linguist
  try {
    const module = await loadLinguist()
    linguist = module && module.default
  } catch (error) {
    linguistPromise = null
    console.warn('[dsh-project-manager] linguist-js import failed:', error)
    throw new ApiError('scan-failed', 'linguist-js is unavailable', 500)
  }
  if (!linguist || typeof linguist.analyseFolders !== 'function') {
    linguistPromise = null
    throw new ApiError('scan-failed', 'linguist-js did not expose analyseFolders', 500)
  }

  let result
  try {
    result = await linguist.analyseFolders([workspace.path], {
      calculateLines: false,
      checkHeuristics: false,
      offline: true,
      keepVendored: false,
    })
  } catch (error) {
    console.warn('[dsh-project-manager] linguist scan failed:', error)
    throw new ApiError('scan-failed', messageOf(error), 500)
  }

  const detected = result && result.languages && result.languages.results
    ? result.languages.results
    : {}
  const repository = result && result.repository ? result.repository : {}
  const items = Object.entries(detected)
    .map(([name, info]) => ({
      name,
      bytes: Number(info && info.bytes) || 0,
      type: repository[name] && repository[name].type ? repository[name].type : 'unknown',
    }))
    .filter((item) => item.bytes > 0)

  let preferred = items.filter((item) => item.type === 'programming' || item.type === 'markup')
  if (preferred.length === 0) preferred = items
  if (preferred.length === 0) {
    throw new ApiError('no-languages', 'no language was detected', 422)
  }
  preferred.sort((left, right) => right.bytes - left.bytes)

  const totalBytes = preferred.reduce((sum, item) => sum + item.bytes, 0)
  const tags = []
  for (const item of preferred) {
    if (tags.length >= 3) break
    if (tags.length === 0 || item.bytes / totalBytes >= 0.05) {
      tags.push(item.name.slice(0, 32))
    }
  }
  const primary = preferred[0].name
  let iconClass = ''
  try {
    const module = await loadFileIcons()
    const icons = module && module.default
    if (icons && typeof icons.getClass === 'function') {
      const classes = await icons.getClass(primary, { color: false })
      const joined = Array.isArray(classes) ? classes.join(' ') : String(classes || '')
      if (joined !== '' && !joined.split(/\s+/).includes('default-icon')) iconClass = joined
    }
  } catch (error) {
    fileIconsPromise = null
    console.warn('[dsh-project-manager] file-icons-js lookup failed:', error)
  }
  return {
    tags,
    icon: languageCode(primary),
    iconClass,
    primary,
  }
}

export function apply(ctx) {
  ctx.inject(['webServer', 'workspaceRegistry'], (child) => {
    try {
      const connection = (() => {
        try { return child.get('connection') } catch { return undefined }
      })()
      if (connection && connection.fetch && typeof connection.fetch.register === 'function') {
        child.effect(() => {
          const dispose = connection.fetch.register({
            path: TAG_API_PATH,
            methods: ['POST'],
            requestBody: 'buffered',
            fetch: async (request) => {
              try {
                const payload = await readWebBody(request)
                return Response.json({ ok: true, value: await scanProject(child, payload) })
              } catch (error) {
                return jsonError(error)
              }
            },
          })
          return async () => {
            await Promise.allSettled([Promise.resolve().then(() => dispose())])
          }
        }, 'dsh-project-manager: language tag API (authenticated)')
        return
      }
      child.effect(() => child.webServer.register({
        kind: 'prefix',
        path: TAG_API_PREFIX,
        handler: async (request, response) => {
          if (request.method !== 'POST' || !trustedNodeRequest(request)) {
            writeNodeJson(response, request.method !== 'POST' ? 405 : 403, {
              ok: false,
              error: {
                code: request.method !== 'POST' ? 'method-not-allowed' : 'forbidden',
                message: request.method !== 'POST' ? 'method not allowed' : 'forbidden',
              },
            })
            return
          }
          const url = new URL(request.url || '/', 'http://dsh.internal')
          if (url.pathname !== TAG_API_PATH) {
            writeNodeJson(response, 404, {
              ok: false,
              error: { code: 'not-found', message: 'unknown route' },
            })
            return
          }
          try {
            const payload = await readNodeBody(request)
            writeNodeJson(response, 200, {
              ok: true,
              value: await scanProject(child, payload),
            })
          } catch (error) {
            writeNodeError(response, error)
          }
        },
      }), 'dsh-project-manager: language tag API (loopback fallback)')
    } catch (error) {
      console.warn('[dsh-project-manager] language tag API registration failed:', error)
    }
  })
}
