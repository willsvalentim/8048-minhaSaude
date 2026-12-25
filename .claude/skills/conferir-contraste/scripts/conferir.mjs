// Mede o contraste do Minha Saúde no navegador, comparando a cor de cada elemento com os
// pixels que estão atrás dele. Assim, degradês e transparências entram na conta.
// Uso e opções: veja o SKILL.md. Não precisa instalar nada além do Chrome ou do Edge.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs, stripVTControlCharacters } from 'node:util'

const RAIZ = fileURLToPath(new URL('../../../../', import.meta.url))
const TEMAS = ['claro', 'escuro']
const LARGURAS = [1366, 375]

const { values: opcoes } = parseArgs({
  options: {
    url: { type: 'string' },
    telas: { type: 'string' },
    seletor: { type: 'string' },
    css: { type: 'string', default: '' },
  },
})

// ---------- Telas e estados conferidos. Tela ou estado novo no app: acrescente aqui. ----------
const TELAS = {
  entrar: { semSessao: true, hash: 'painel', esperarAntes: 'input[type=password]' },
  'entrar-erro': { semSessao: true, hash: 'painel', esperarAntes: 'input[type=password]', clicar: 'button[type=submit]', esperar: '.erro' },
  inicio: { semDados: true, hash: 'painel', esperarAntes: 'form.perfil' },
  'erro-carga': { semBanco: true, hash: 'painel', esperarAntes: '.aviso.erro' },
  painel: { hash: 'painel' },
  registrar: { hash: 'registrar' },
  'registrar-erro': { hash: 'registrar', clicar: 'button[type=submit]', esperar: '.erro' },
  'registrar-salvo': { hash: 'registrar', preencher: { campo: 'form input', valor: '95' }, clicar: 'button[type=submit]', esperar: '[role=status]:not(.salvando)' },
  graficos: { hash: 'graficos/glicemia' },
  historico: { hash: 'historico' },
  'historico-excluir': { hash: 'historico', clicar: 'td .perigo', esperar: '.cheio' },
  metas: { hash: 'metas' },
  perfis: { hash: 'perfis' },
  copia: { hash: 'copia', dadosLocais: true },
}

function dadosFicticios() {
  const dia = (n) => {
    const d = new Date()
    d.setDate(d.getDate() - n)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
  const registros = []
  // O mais recente fica acima da faixa, para o texto de alerta aparecer no Painel.
  for (const [i, valor] of [128, 92, 61, 104, 88, 97].entries()) {
    registros.push({ id: `g${i}`, perfilId: 'a', tipo: 'glicemia', valor, data: dia(i * 3), hora: '07:30', momento: 'Jejum', observacao: i === 1 ? 'Observação de teste' : '' })
    registros.push({ id: `p${i}`, perfilId: 'a', tipo: 'peso', valor: 72 + i / 2, data: dia(i * 3), observacao: '' })
  }
  registros.push({ id: 'r', perfilId: 'a', tipo: 'relogio', origem: 'Samsung', passos: 8432, sonoMinutos: 435, batimentos: 62, data: dia(0), observacao: '' })
  const metas = { peso: { alvo: 70, inicial: 76 }, naFaixa: 80, registrosSemana: 7 }
  return { versao: 1, perfilAtualId: 'a', registros, perfis: [{ id: 'a', nome: 'Pessoa Teste', metas }, { id: 'b', nome: 'Outro Perfil' }] }
}

const SESSAO = JSON.stringify({
  access_token: 'teste', refresh_token: 'teste', token_type: 'bearer', expires_in: 86400,
  expires_at: Math.floor(Date.now() / 1000) + 86400,
  user: { id: '00000000-0000-4000-8000-000000000000', aud: 'authenticated', email: 'pessoa@exemplo.com', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' },
})

/** Responde no lugar do Supabase: nenhum pedido desta conferência chega ao banco real. */
function responderBanco({ method, url }, tela) {
  if (method === 'OPTIONS') return [204]
  const tabela = new URL(url).pathname.split('/').at(-1)
  if (tela.semBanco) return [500, { code: 'TESTE', message: 'erro de teste' }]
  if (method !== 'GET') return [201]
  const { perfis, registros } = dadosFicticios()
  if (tela.semDados) return [200, []]
  if (tabela === 'perfis') return [200, perfis.map((p) => ({ faixas: null, metas: null, ...p }))]
  if (tabela !== 'registros') return [404, { message: `Pedido não previsto: ${url}` }]
  const vazia = { valor: null, hora: null, momento: null, origem: null, passos: null, sono_minutos: null, batimentos: null }
  return [200, registros.map(({ perfilId, sonoMinutos, ...r }) => ({ ...vazia, ...r, perfil_id: perfilId, ...(sonoMinutos && { sono_minutos: sonoMinutos }) }))]
}

// ---------- Funções que rodam dentro da página ----------

/** Lista o que precisa de contraste: cor da frente e áreas onde medir o fundo. */
function coletar({ seletor, marcado, comFoco }) {
  const pincel = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true })
  const rgba = (cor) => {
    pincel.clearRect(0, 0, 1, 1)
    pincel.fillStyle = cor
    pincel.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = pincel.getImageData(0, 0, 1, 1).data
    return [r, g, b, a / 255]
  }
  const nomear = (el) => {
    const curto = (e) => e.tagName.toLowerCase() + [...e.classList].map((c) => `.${c}`).join('')
    const estado = ['aria-pressed', 'aria-current'].filter((a) => el.hasAttribute(a)).map((a) => `[${a}=${el.getAttribute(a)}]`).join('')
    return `${el.parentElement ? `${curto(el.parentElement)} > ` : ''}${curto(el)}${estado}`
  }
  const visivel = (el) => {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false
    for (let e = el; e; e = e.parentElement) {
      if (e.offsetWidth <= 1 && e.offsetHeight <= 1 && getComputedStyle(e).overflow !== 'visible') return false // só para leitor de tela
    }
    return !el.closest(':disabled, [aria-disabled=true]')
  }
  const corComOpacidade = (el, cor) => {
    const c = rgba(cor)
    for (let e = el; e; e = e.parentElement) c[3] *= Number(getComputedStyle(e).opacity)
    return c
  }
  const area = (r, f = [0, 0, 1, 1]) => ({ x: r.left + scrollX + r.width * f[0], y: r.top + scrollY + r.height * f[1], w: r.width * (f[2] - f[0]), h: r.height * (f[3] - f[1]) })
  const moldura = (r, d) => {
    const [x, y, w, h] = [r.left + scrollX - d, r.top + scrollY - d, r.width + 2 * d, r.height + 2 * d]
    // Só o meio de cada lado: nos cantos arredondados a distância muda.
    return [{ x: x + w * 0.3, y, w: w * 0.4, h: 1 }, { x: x + w * 0.3, y: y + h - 1, w: w * 0.4, h: 1 }, { x, y: y + h * 0.4, w: 1, h: h * 0.2 }, { x: x + w - 1, y: y + h * 0.4, w: 1, h: h * 0.2 }]
  }

  const base = marcado ? document.querySelector('[data-contraste-alvo]') : document.body
  const dentro = (el) => !seletor || el.closest(seletor)
  const itens = []
  const incluir = (el, tipo, cor, areas, minimo, ideal, texto = '') =>
    itens.push({ elemento: nomear(el), tipo, cor, areas, minimo, ideal, texto: texto.trim().replace(/\s+/g, ' ').slice(0, 40) })
  const incluirTexto = (el, cor, areas, texto) => {
    const s = getComputedStyle(el)
    const tamanho = parseFloat(s.fontSize)
    const grande = tamanho >= 24 || (tamanho >= 18.66 && Number(s.fontWeight) >= 700)
    incluir(el, grande ? 'texto grande' : 'texto', corComOpacidade(el, cor), areas, grande ? 3 : 4.5, grande ? 4.5 : 7, texto)
  }

  const nos = document.createTreeWalker(base, NodeFilter.SHOW_TEXT)
  while (nos.nextNode()) {
    const el = nos.currentNode.parentElement
    if (!nos.currentNode.data.trim() || el.closest('script, style, select, svg') || !visivel(el) || !dentro(el)) continue
    const trecho = document.createRange()
    trecho.selectNodeContents(nos.currentNode)
    incluirTexto(el, getComputedStyle(el).color, [...trecho.getClientRects()].map((r) => area(r)), nos.currentNode.data)
  }

  const todos = (s) => [...(marcado && base.matches(s) ? [base] : []), ...base.querySelectorAll(s)].filter((el) => visivel(el) && dentro(el))
  for (const el of todos('input, select, textarea')) {
    const s = getComputedStyle(el)
    const r = el.getBoundingClientRect()
    const arquivo = el.type === 'file'
    // O lado direito fica fora por causa da seta e do calendário do navegador.
    incluirTexto(el, s.color, [area(r, arquivo ? [0.6, 0.2, 0.95, 0.8] : [0.05, 0.2, 0.6, 0.8])], el.value || el.type)
    if (el.placeholder) incluirTexto(el, getComputedStyle(el, '::placeholder').color, [area(r, [0.05, 0.2, 0.6, 0.8])], `dica: ${el.placeholder}`)
    if (arquivo) {
      const botao = getComputedStyle(el, '::file-selector-button')
      incluir(el, 'texto', rgba(botao.color), rgba(botao.backgroundColor), 4.5, 7, 'botão de escolher arquivo')
    }
    if (parseFloat(s.borderTopWidth) > 0) incluir(el, 'borda de campo', corComOpacidade(el, s.borderTopColor), moldura(r, 3), 3, 3)
  }
  for (const el of todos('a svg, button svg')) {
    // Só o miolo: em ícone com fundo redondo, os cantos do quadro ficam fora do círculo.
    incluir(el, 'ícone', corComOpacidade(el, getComputedStyle(el).color), [area(el.getBoundingClientRect(), [0.2, 0.2, 0.8, 0.8])], 3, 3)
  }
  for (const el of todos('svg[role=img] path')) {
    incluir(el, 'linha de gráfico', corComOpacidade(el, getComputedStyle(el).stroke), [area(el.closest('svg').getBoundingClientRect())], 3, 3)
  }
  for (const el of todos('[role=progressbar] > *')) {
    incluir(el, 'barra de progresso', rgba(getComputedStyle(el).backgroundColor), rgba(getComputedStyle(el.parentElement).backgroundColor), 3, 3)
  }
  if (comFoco) {
    const antes = document.activeElement
    for (const el of todos('a[href], button, input, select, textarea')) {
      el.focus({ preventScroll: true, focusVisible: true })
      const s = getComputedStyle(el)
      const largura = s.outlineStyle === 'none' ? 0 : parseFloat(s.outlineWidth)
      if (largura === 0) incluir(el, 'foco sem contorno', [0, 0, 0, 0], [255, 255, 255, 1], 3, 3)
      else incluir(el, 'contorno de foco', rgba(s.outlineColor), moldura(el.getBoundingClientRect(), parseFloat(s.outlineOffset) + largura + 2), 3, 3)
    }
    if (antes instanceof HTMLElement && antes !== document.body) antes.focus({ preventScroll: true })
    else document.activeElement?.blur()
  }
  return itens
}

/** Compara cada item com os pixels da imagem tirada sem texto e sem ícones. */
async function medir({ imagem, itens, origem }) {
  const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${imagem}`)).blob())
  const tela = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d', { willReadFrequently: true })
  tela.drawImage(bitmap, 0, 0)
  const luz = (cor) => {
    const [r, g, b] = cor.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const comparar = (frente, fundo) => {
    const mistura = [0, 1, 2].map((i) => frente[i] * frente[3] + fundo[i] * (1 - frente[3]))
    const [a, b] = [luz(mistura), luz(fundo)].sort((x, y) => y - x)
    return (a + 0.05) / (b + 0.05)
  }
  const saida = []
  for (const { areas, ...item } of itens) {
    const medidas = []
    if (typeof areas[0] === 'number') medidas.push({ razao: comparar(item.cor, areas), fundo: areas.slice(0, 3) })
    else {
      for (const a of areas) {
        const x = Math.max(0, Math.round(a.x - origem.x))
        const y = Math.max(0, Math.round(a.y - origem.y))
        const w = Math.min(bitmap.width - x, Math.max(1, Math.round(a.w)))
        const h = Math.min(bitmap.height - y, Math.max(1, Math.round(a.h)))
        if (w <= 0 || h <= 0) continue
        const { data } = tela.getImageData(x, y, w, h)
        const passo = Math.max(1, Math.floor((w * h) / 1500))
        for (let i = 0; i < w * h; i += passo) {
          const fundo = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]
          medidas.push({ razao: comparar(item.cor, fundo), fundo })
        }
      }
    }
    if (medidas.length === 0) continue
    medidas.sort((a, b) => a.razao - b.razao)
    // Pior caso, descartando 2% de pixels isolados (bordas suavizadas).
    saida.push({ ...item, ...medidas[Math.floor(medidas.length * 0.02)] })
  }
  return saida
}

/** Marca, um por um, os elementos em que vale testar o cursor em cima. */
function marcarProximo(vistos) {
  document.querySelector('[data-contraste-alvo]')?.removeAttribute('data-contraste-alvo')
  for (const el of document.querySelectorAll('a[href], button')) {
    const chave = [el.parentElement.className, el.className, el.ariaPressed, el.ariaCurrent, !!el.closest('.escuro')].join('|')
    const r = el.getBoundingClientRect()
    if (vistos.includes(chave) || !el.checkVisibility() || r.width === 0) continue
    el.setAttribute('data-contraste-alvo', '')
    return { chave, x: r.x + r.width / 2, y: r.y + r.height / 2, clip: { x: r.x + scrollX, y: r.y + scrollY, width: Math.ceil(r.width), height: Math.ceil(r.height), scale: 1 } }
  }
  return null
}

/** Com cores forçadas, preenchimentos somem: o estado precisa aparecer de outro jeito. */
function conferirCoresForcadas() {
  const problemas = []
  const cara = (el) => { const s = getComputedStyle(el); return [s.backgroundColor, s.color, s.borderTopColor, s.borderTopWidth, s.outlineStyle, s.textDecorationLine].join() }
  const nome = (el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`
  for (const el of document.querySelectorAll('[aria-pressed=true]')) {
    const outro = el.parentElement.querySelector('[aria-pressed=false]')
    if (outro && cara(el) === cara(outro)) problemas.push(`${nome(el)}: o escolhido fica igual aos outros`)
  }
  for (const el of document.querySelectorAll('[role=progressbar] > *')) {
    if (getComputedStyle(el).backgroundColor === getComputedStyle(el.parentElement).backgroundColor) problemas.push(`${nome(el.parentElement)}: o preenchimento da barra some`)
  }
  return [...new Set(problemas)]
}

// ---------- Navegador e servidor ----------
const encerrar = []

function acharNavegador() {
  const candidatos = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ]
  const achado = candidatos.find((c) => c && existsSync(c))
  if (!achado) throw new Error('Chrome ou Edge não encontrado. Informe o caminho na variável CHROME_PATH.')
  return achado
}

/** Espera um texto na saída do processo e devolve o trecho capturado. */
function esperarSaida(processo, padrao, nome) {
  return new Promise((resolver, rejeitar) => {
    let saida = ''
    const limite = setTimeout(() => rejeitar(new Error(`${nome} não respondeu em 20 s.\n${saida}`)), 20000)
    const ler = (parte) => {
      saida += String(parte)
      const achado = stripVTControlCharacters(saida).match(padrao)
      if (achado) { clearTimeout(limite); resolver(achado[1]) }
    }
    processo.stdout.on('data', ler)
    processo.stderr.on('data', ler)
    processo.on('error', rejeitar)
    processo.on('exit', () => { clearTimeout(limite); setTimeout(() => rejeitar(new Error(`${nome} fechou antes da hora.\n${saida}`)), 200) })
  })
}

/** Abre um servidor próprio, com configuração de teste. O que já estiver aberto no projeto continua como está. */
async function abrirServidor() {
  if (opcoes.url) return opcoes.url
  const vite = spawn(process.execPath, [join(RAIZ, 'node_modules/vite/bin/vite.js'), '--port', '5198', '--bypass-lock'], {
    cwd: RAIZ,
    env: { ...process.env, VITE_SUPABASE_URL: 'http://supabase.teste', VITE_SUPABASE_KEY: 'teste' },
  })
  encerrar.push(() => vite.kill())
  return esperarSaida(vite, /(http:\/\/localhost:\d+\/)/, 'O servidor do Vite')
}

async function abrirNavegador() {
  const perfil = mkdtempSync(join(tmpdir(), 'contraste-perfil-'))
  const chrome = spawn(acharNavegador(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank'])
  const fechou = new Promise((ok) => { chrome.on('exit', ok) })
  const ws = new WebSocket(await esperarSaida(chrome, /DevTools listening on (ws:\S+)/, 'O navegador'))
  await new Promise((ok, erro) => { ws.onopen = ok; ws.onerror = erro })
  let ultimo = 0
  const pendentes = new Map()
  const aoPedir = new Map() // por aba: quem responde aos pedidos ao banco
  const enviar = (method, params = {}, sessionId = undefined) => new Promise((resolver, rejeitar) => {
    pendentes.set(++ultimo, { resolver, rejeitar, method })
    ws.send(JSON.stringify({ id: ultimo, method, params, sessionId }))
  })
  ws.onmessage = ({ data }) => {
    const { id, result, error, method, params, sessionId } = JSON.parse(data)
    if (method === 'Fetch.requestPaused') return aoPedir.get(sessionId)?.(params)
    const p = pendentes.get(id)
    if (!p) return
    pendentes.delete(id)
    if (error) p.rejeitar(new Error(`${p.method}: ${error.message}`))
    else p.resolver(result)
  }
  encerrar.push(async () => {
    enviar('Browser.close').catch(() => {})
    await Promise.race([fechou, new Promise((ok) => { setTimeout(ok, 3000) })])
    // Pasta temporária criada acima por este script.
    try { rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) } catch { /* o sistema limpa depois */ }
  })
  return Object.assign(enviar, { aoPedir })
}

const FIXO = '*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}'
const SEM_FRENTE = '*,*::before,*::after,::placeholder,::file-selector-button{color:transparent!important;-webkit-text-fill-color:transparent!important;text-decoration-color:transparent!important}svg[role=img] *,.grafico-ponto{visibility:hidden!important}'

async function conferir(enviar, url, tema, largura, telas, pasta, vistos) {
  const { browserContextId } = await enviar('Target.createBrowserContext')
  const { targetId } = await enviar('Target.createTarget', { url: 'about:blank', browserContextId })
  const { sessionId } = await enviar('Target.attachToTarget', { targetId, flatten: true })
  const cdp = (metodo, params) => enviar(metodo, params, sessionId)
  const rodar = async (fn, arg) => {
    const { result, exceptionDetails } = await cdp('Runtime.evaluate', { expression: `(${fn})(${JSON.stringify(arg) ?? ''})`, awaitPromise: true, returnByValue: true })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  const esperar = async (seletor) => {
    const achou = await rodar(async (s) => {
      for (let i = 0; i < 100; i++) {
        if (document.querySelector(s)) return true
        await new Promise((ok) => { setTimeout(ok, 50) })
      }
      return false
    }, seletor)
    if (!achou) throw new Error(`Não apareceu "${seletor}". Se o app mudou, atualize TELAS neste script.`)
  }
  const estilo = (id, css) => rodar(([i, c]) => {
    const s = document.getElementById(i) ?? document.head.appendChild(Object.assign(document.createElement('style'), { id: i }))
    s.textContent = c
    return new Promise((ok) => { requestAnimationFrame(() => requestAnimationFrame(() => ok())) })
  }, [id, css])
  const fotografar = async (clip) => (await cdp('Page.captureScreenshot', { format: 'png', ...(clip && { clip }) })).data
  const tamanho = (height) => cdp('Emulation.setDeviceMetricsOverride', { width: largura, height, deviceScaleFactor: 1, mobile: false })
  const cursor = (x, y) => cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })

  let telaAtual = {}
  enviar.aoPedir.set(sessionId, ({ requestId, request }) => {
    const [status, corpo] = responderBanco(request, telaAtual)
    const cabecalhos = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': request.headers['Access-Control-Request-Headers'] ?? '*', 'Access-Control-Allow-Methods': '*', 'Content-Type': 'application/json' }
    cdp('Fetch.fulfillRequest', {
      requestId,
      responseCode: status,
      responseHeaders: Object.entries(cabecalhos).map(([name, value]) => ({ name, value })),
      body: corpo === undefined ? '' : Buffer.from(JSON.stringify(corpo)).toString('base64'),
    }).catch(() => {}) // a página pode ter mudado antes da resposta
  })
  await cdp('Fetch.enable', { patterns: ['rest', 'auth'].map((p) => ({ urlPattern: `*/${p}/v1/*` })) })
  await cdp('Page.enable')
  await cdp('Emulation.setFocusEmulationEnabled', { enabled: true })
  const dados = JSON.stringify(dadosFicticios())
  const resultados = []
  const forcadas = []

  for (const nome of telas) {
    const tela = TELAS[nome]
    telaAtual = tela
    await tamanho(850)
    await cursor(0, 0)
    // Cada tela começa do zero, com dados fictícios, em um perfil temporário do navegador.
    await cdp('Page.navigate', { url: `${url}favicon.svg?${nome}` })
    await rodar(async (origem) => {
      while (location.origin !== origem || document.readyState !== 'complete') await new Promise((ok) => { setTimeout(ok, 20) })
    }, new URL(url).origin).catch(() => new Promise((ok) => { setTimeout(ok, 300) }))
    await rodar(([d, t, s]) => {
      localStorage.clear()
      if (s) localStorage.setItem('minha-saude-sessao', s)
      if (d) localStorage.setItem('minha-saude', d)
      localStorage.setItem('minha-saude-tema', t)
    }, [tela.dadosLocais ? dados : null, tema, tela.semSessao ? null : SESSAO])
    await cdp('Page.navigate', { url: `${url}#${tela.hash}` })
    await new Promise((ok) => { setTimeout(ok, 100) })
    await esperar(tela.esperarAntes ?? '.menu')
    await esperar('main h1')
    await rodar(async () => { await document.fonts.ready })
    await estilo('contraste-fixo', FIXO + opcoes.css)
    if (tela.preencher) {
      await rodar(({ campo, valor }) => {
        const el = document.querySelector(campo)
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, valor)
        el.dispatchEvent(new Event('input', { bubbles: true }))
      }, tela.preencher)
    }
    if (tela.clicar) await rodar((s) => { document.querySelector(s).click() }, tela.clicar)
    if (tela.esperar) await esperar(tela.esperar)
    const altura = await rodar(() => { scrollTo(0, 0); return document.documentElement.scrollHeight })
    await tamanho(altura)

    const itens = await rodar(coletar, { seletor: opcoes.seletor, comFoco: true })
    if (largura === LARGURAS[0]) writeFileSync(join(pasta, `${tema}-${nome}.png`), Buffer.from(await fotografar(), 'base64'))
    await estilo('contraste-frente', SEM_FRENTE)
    const medidos = await rodar(medir, { imagem: await fotografar(), itens, origem: { x: 0, y: 0 } })
    await estilo('contraste-frente', '')

    if (largura === LARGURAS[0]) {
      for (let alvo; (alvo = await rodar(marcarProximo, vistos));) {
        vistos.push(alvo.chave)
        await cursor(alvo.x, alvo.y)
        await estilo('contraste-frente', '')
        const sobre = (await rodar(coletar, { seletor: opcoes.seletor, marcado: true })).map((i) => ({ ...i, tipo: `${i.tipo}, cursor em cima` }))
        await estilo('contraste-frente', SEM_FRENTE)
        medidos.push(...await rodar(medir, { imagem: await fotografar(alvo.clip), itens: sobre, origem: alvo.clip }))
        await estilo('contraste-frente', '')
      }
      await cursor(0, 0)
      if (tema === 'claro') {
        await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
        forcadas.push(...(await rodar(conferirCoresForcadas)).map((p) => `${nome}: ${p}`))
        writeFileSync(join(pasta, `cores-forcadas-${nome}.png`), Buffer.from(await fotografar(), 'base64'))
        // O navegador troca as cores de texto e borda, mas não as do SVG.
        const linhas = (await rodar(coletar, { seletor: opcoes.seletor })).filter((i) => i.tipo === 'linha de gráfico')
        await estilo('contraste-frente', SEM_FRENTE)
        const fracas = (await rodar(medir, { imagem: await fotografar(), itens: linhas, origem: { x: 0, y: 0 } })).filter((m) => m.razao < m.minimo)
        forcadas.push(...fracas.map((m) => `${nome}: linha de gráfico ${hex(m.cor)} com ${m.razao.toFixed(2)}:1 (precisa 3:1)`))
        await estilo('contraste-frente', '')
        await cdp('Emulation.setEmulatedMedia', { features: [] })
      }
    }
    resultados.push(...medidos.map((m) => ({ ...m, tema, onde: `${nome} ${largura}px` })))
  }
  return { resultados, forcadas }
}

// ---------- Relatório ----------
const hex = (cor) => `#${cor.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`

/** Junta o mesmo elemento visto em várias telas e guarda o pior caso. */
function agrupar(lista) {
  const grupos = new Map()
  for (const r of lista) {
    const chave = [r.tema, r.tipo, r.elemento, hex(r.cor)].join('|')
    const g = grupos.get(chave)
    if (!g) grupos.set(chave, { ...r, telas: new Set([r.onde]) })
    else {
      g.telas.add(r.onde)
      if (r.razao < g.razao) Object.assign(g, r)
    }
  }
  return [...grupos.values()].sort((a, b) => a.razao / a.minimo - b.razao / b.minimo)
}

function escrever(titulo, lista, meta) {
  console.log(`\n${titulo}: ${lista.length}`)
  for (const r of lista) {
    const razao = (Math.floor(r.razao * 100) / 100).toFixed(2)
    console.log(`- [${r.tema}] ${r.tipo} ${razao}:1 (precisa ${r[meta]}:1) ${hex(r.cor)} sobre ${hex(r.fundo)} | ${r.elemento}${r.texto ? ` "${r.texto}"` : ''} | ${[...r.telas].slice(0, 3).join(', ')}${r.telas.size > 3 ? ` e mais ${r.telas.size - 3}` : ''}`)
  }
}

async function principal() {
  const telas = opcoes.telas ? opcoes.telas.split(',') : Object.keys(TELAS)
  const estranha = telas.find((t) => !Object.hasOwn(TELAS, t))
  if (estranha) throw new Error(`Tela desconhecida: ${estranha}. Use: ${Object.keys(TELAS).join(', ')}`)
  const pasta = join(tmpdir(), opcoes.css ? 'minha-saude-contraste-teste' : 'minha-saude-contraste')
  mkdirSync(pasta, { recursive: true })

  const [url, enviar] = await Promise.all([abrirServidor(), abrirNavegador()])
  const vistos = { claro: [], escuro: [] }
  const partes = await Promise.all(TEMAS.flatMap((tema) => LARGURAS.map((largura) => conferir(enviar, url, tema, largura, telas, pasta, vistos[tema]))))
  const todos = partes.flatMap((p) => p.resultados)
  if (todos.length === 0) throw new Error('Nenhum elemento foi medido. Confira o --seletor.')

  const grupos = agrupar(todos)
  const reprovados = grupos.filter((r) => r.razao < r.minimo)
  const atencao = grupos.filter((r) => r.razao >= r.minimo && r.razao < r.ideal)
  const forcadas = [...new Set(partes.flatMap((p) => p.forcadas))]
  console.log(`Medições: ${todos.length}, em ${telas.length} telas/estados, ${TEMAS.length} temas e ${LARGURAS.length} larguras (${url})`)
  escrever('REPROVADOS (abaixo do mínimo AA)', reprovados, 'minimo')
  escrever('ATENÇÃO (passa no mínimo, mas não chega ao alto contraste AAA)', atencao, 'ideal')
  console.log(`\nCORES FORÇADAS (modo de alto contraste do Windows): ${forcadas.length}`)
  for (const f of forcadas) console.log(`- ${f}`)
  console.log(`\nImagens para olhar: ${pasta}`)
  return reprovados.length + forcadas.length > 0 ? 1 : 0
}

let codigo = 2
try {
  codigo = await principal()
} catch (erro) {
  console.error(`Não deu para conferir: ${erro.message}`)
} finally {
  for (const fechar of encerrar) await fechar()
}
process.exit(codigo)
