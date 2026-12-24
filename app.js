import {prepare, filter, shuffled} from './study.js'
import {icon} from './icons.js'

const $ = selector => document.querySelector(selector)
const content = $('#content')
const filters = $('#filters')
const menu = {vocabulario:['book','Vocabulario'], gramatica:['grammar','Gramática'], practica:['cards','Práctica'], guardadas:['bookmark','Guardadas']}
const format = n => n.toLocaleString('es-ES', {useGrouping:'always'})
const count = (n, term) => format(n) + ' ' + term + (n === 1 ? '' : 's')
const blank = () => ({chapter:'', section:'', tag:'', query:'', saved:false})
const storageKey = 'shami.saved.v1'
let chapters, words, notes, tags, view, matches, session
let state = blank(), limit = 60, showAll = false, direction = 'ar', length = '10'
let bookmarks = new Set()
try { bookmarks = new Set(JSON.parse(localStorage.getItem(storageKey))) } catch {}

async function load(file) {
  const response = await fetch('data/' + file + '.json')
  if (!response.ok) throw Error(response.statusText)
  return response.json()
}
async function start() {
  const [book, vocabulary, grammar] = await Promise.all(['chapters','vocabulary','grammar'].map(load))
  chapters = book
  words = prepare(book, vocabulary)
  notes = prepare(book, grammar)
  tags = [...new Set(words.flatMap(w => w.tags))].sort((a,b) => a.localeCompare(b,'es'))
  bookmarks = new Set(words.filter(w => bookmarks.has(w.id)).map(w => w.id))
  $('nav').innerHTML = Object.entries(menu).slice(0,3).map(([key,[symbol,title]]) =>
    `<a href="#${key}">${icon(symbol)}${title}</a>`).join('')
  $('#info').innerHTML = icon('info',21)
  $('#info').onclick = $('#about').onclick = () => $('dialog').showModal()
  updateBookmarks()
  window.addEventListener('hashchange', navigate)
  document.addEventListener('keydown', onKey)
  document.addEventListener('click', onClick)
  navigate()
}
function updateBookmarks() {
  $('#saved').innerHTML = icon('bookmark') + 'Guardadas <span>' + bookmarks.size + '</span>'
}
function navigate() {
  document.body.classList.remove("playing")
  view = location.hash.slice(1)
  if (!Object.hasOwn(menu, view)) view = 'vocabulario'
  session = null
  length = '10'
  state = blank()
  state.saved = view === 'guardadas'
  limit = 60
  for (const link of document.querySelectorAll('header a:not(.brand)')) {
    if (link.hash === '#' + view) link.setAttribute('aria-current','page')
    else link.removeAttribute('aria-current')
  }
  $('h1').textContent = menu[view][1]
  document.title = menu[view][1] + ' · Shami'
  $('#subtitle').textContent = {
    vocabulario:format(words.length) + ' palabras y expresiones en ' + chapters.length + ' capítulos',
    gramatica:notes.length + ' apuntes con ejemplos por capítulo',
    practica:'Repasa a tu ritmo con tarjetas de vocabulario',
    guardadas:'Tu selección de palabras en este navegador'
  }[view]
  window.scrollTo(0,0)
  renderFilters()
}
function select(key, label, entries, symbol, value = state[key]) {
  const options = entries.map(([id,text]) => `<option value="${id}" ${String(id) === value ? 'selected' : ''}>${text}</option>`).join('')
  return `<label class="select ${value ? 'selected' : ''}">${icon(symbol,18)}<select id="${key}" aria-label="${label}">${options}</select>${icon('down',16)}</label>`
}
function sectionName(section) {
  const [c,i] = section.split('-').map(Number)
  return (i ? 'ABCDEFGH'[i-1] + ' · ' : '') + chapters[c-1].sections[i][1]
}
function choices() {
  const list = [['','Todas las secciones']]
  chapters.forEach((c,i) => {
    if (state.chapter && Number(state.chapter) !== i+1) return
    c.sections.forEach((_,j) => {
      if (view === 'gramatica' && !j) return
      const key = (i+1) + '-' + j
      list.push([key, (state.chapter ? '' : 'Cap. ' + (i+1) + ' · ') + sectionName(key)])
    })
  })
  return select('chapter','Capítulo',[['','Todos los capítulos'],...chapters.map((c,i) => [i+1, (i+1) + '. ' + c.title])],'book')
    + select('section','Sección',list,'layers')
    + (view === 'gramatica' ? '' : select('tag','Tema',[['','Todos los temas'],...tags.map(t => [t,t])],'tag'))
}
function renderFilters() {
  const practice = view === 'practica'
  const grammar = view === 'gramatica'
  filters.innerHTML = practice ? '' : `<div class="bar ${grammar ? 'grammar' : ''}">
    <label class="search">${icon('search',21)}<input type="search" aria-label="Buscar" id="query" placeholder="${grammar ? 'Buscar en los apuntes…' : 'Buscar en árabe, español o transcripción…'}"><kbd>/</kbd></label>
    ${choices()}${grammar ? '' : '<button id="practice" class="primary">'+icon('play',16)+'Practicar</button>'}
  </div>`
  if (!practice) {
    $('#query').value = state.query
    $('#query').oninput = e => {state.query = e.target.value; limit = 60; renderResults()}
  }
  renderResults()
}
document.addEventListener('change', e => {
  const key = e.target.id
  if (key === 'showAll') {
    showAll = e.target.checked
    document.querySelectorAll('.entries details').forEach(el => {el.open = showAll})
  } else if (key === 'length') length = e.target.value
  else if (key === 'direction') direction = e.target.value
  else if (['chapter','section','tag'].includes(key)) {
    state[key] = e.target.value
    if (key === 'chapter') state.section = ''
    if (key === 'section' && state.section) state.chapter = state.section.split('-')[0]
    limit = 60
    renderFilters()
    document.getElementById(key)?.focus({preventScroll:true})
  } else if (key === 'savedOnly') {
    state.saved = e.target.checked
    renderResults()
  }
})
function example(item) {
  const [ar,tr,es] = item.example
  return `<div class="example"><div class="arabic" lang="ar" dir="rtl">${ar}</div><div class="trans">${tr}</div><div>${es}</div></div>`
}
function bookmark(w) {
  return `<button class="icon save" aria-label="Guardar ${w.es}" aria-pressed="${bookmarks.has(w.id)}" data-id="${w.id}">${icon('bookmark',19)}</button>`
}
function row(w) {
  const chapter = w.match ? `Cap. ${w.chapter} · ` : ''
  return `<div class="entry">
    <details ${showAll ? 'open' : ''}>
      <summary class="columns">
        <span class="arabic" lang="ar" dir="rtl">${w.ar}</span><span class="trans">${w.tr}</span>
        <span class="spanish">${w.es}</span><span class="topic" data-topic="${w.tags[0]}">${w.tags[0]}</span>
        <span class="page">${w.page}</span>${icon('down',18)}
      </summary>
      <div class="extra">${example(w)}<div class="meta">${chapter}Pág. ${w.page} · ${sectionName(w.section)}
        ${w.tags.map(t => `<button data-tag="${t}">#${t}</button>`).join('')}</div>
      </div>
    </details>${bookmark(w)}</div>`
}
function note(n) {
  const chapter = n.match ? `Cap. ${n.chapter} · ` : ''
  return `<article><div class="meta">${chapter}${sectionName(n.section)} · Pág. ${n.page}</div><h3>${n.title}</h3><p>${n.body}</p>${example(n)}</article>`
}
function group(items, total, first) {
  const grammar = view === 'gramatica'
  const {chapter, match} = items[0]
  const labels = {
    primary: grammar ? 'En los apuntes' : 'Palabras y expresiones',
    topic: 'Por tema',
    example: 'En los ejemplos'
  }
  const title = match ? labels[match] : chapters[chapter-1].title
  return `<section class="group ${match ? 'search-group' : ''}">
    <div class="heading">
      ${match ? '' : `<span class="chapter">Capítulo ${chapter}</span>`}
      <h2>${title}</h2><span class="total">${count(total,grammar ? 'apunte' : 'entrada')}</span>
      ${first && !grammar ? `<label class="switch"><input id="showAll" type="checkbox" role="switch" ${showAll ? 'checked' : ''}>Mostrar ejemplos</label>` : ''}
    </div>
    ${grammar ? '<div class="notes">' + items.map(note).join('') + '</div>' :
    `<div class="entries"><div class="columns labels" aria-hidden="true">
      <span>Árabe</span><span>Transcripción</span><span>Español</span><span>Tema</span><span>Pág.</span>
    </div>${items.map(row).join('')}</div>`}
  </section>`
}
function renderResults() {
  matches = filter(view === 'gramatica' ? notes : words, state, bookmarks)
  if (view === 'practica') return setup()
  const active = state.chapter || state.section || state.tag || state.query
  if ($('#practice')) $('#practice').disabled = !matches.length
  if (!matches.length) {
    const empty = state.saved && !bookmarks.size
    content.innerHTML = `<div class="empty">${icon(empty ? 'bookmark' : 'search',32)}
      <h2>${empty ? 'Aún no has guardado palabras' : 'Sin resultados'}</h2>
      ${empty ? '<p>Pulsa el marcador de una palabra para repasarla aquí.</p><a href="#vocabulario">Ver vocabulario</a>' : '<button class="secondary" id="reset">Limpiar filtros</button>'}</div>`
    return
  }
  const visibleCount = view === 'gramatica' ? matches.length : Math.min(limit, matches.length)
  const groups = new Map()
  matches.forEach((item, index) => {
    const key = item.match ?? item.chapter
    if (!groups.has(key)) groups.set(key, {items: [], total: 0})
    const section = groups.get(key)
    section.total++
    if (index < visibleCount) section.items.push(item)
  })
  const info = active ? `<div class="results">${count(matches.length,'resultado')}<button id="reset">${icon('close',16)}Limpiar filtros</button></div>` : ''
  const sections = [...groups.values()].filter(section => section.items.length)
  content.innerHTML = info + sections.map(({items,total},i) => group(items,total,i===0)).join('') +
    (visibleCount < matches.length ? `<button id="more" class="secondary">Ver más · ${format(visibleCount)} de ${format(matches.length)}${icon('down',16)}</button>` : '')
}
function setup() {
  content.innerHTML = `<div class="panel setup">
    <h2>Configura tu repaso</h2>
    <div class="setupFilters">${choices()}</div>
    <div class="setupOptions">
      <div><h3>Dirección</h3>${select('direction','Dirección',[['ar','Árabe → Español'],['es','Español → Árabe']],'cards',direction)}</div>
      <div><h3>Tarjetas</h3>${select('length','Tarjetas',[['10','Hasta 10'],['20','Hasta 20'],['50','Hasta 50'],['all','Todas']],'list',length)}</div>
    </div>
    <label class="switch"><input id="savedOnly" type="checkbox" role="switch" ${state.saved?'checked':''}>Solo guardadas (${bookmarks.size})</label>
    <div class="actions"><span>${count(matches.length,'entrada')} en la selección</span>
      <button id="begin" class="primary" ${matches.length?'':'disabled'}>${icon('play',16)}Empezar</button></div>
    ${matches.length ? '' : '<p>No hay palabras con estos filtros. <button id="reset">Limpiar filtros</button></p>'}
  </div>`
}
function startSession(items) {
  const deck = shuffled(items).slice(0, length === 'all' ? items.length : Number(length))
  session = {deck, index:0, review:[], revealed:false}
  document.body.classList.add('playing')
  window.scrollTo(0,0)
  drawCard()
}
function drawCard() {
  const {deck,index,review,revealed} = session
  const w = deck[index]
  const end = '<button id="end">'+icon('close',17)+'Salir</button>'
  if (!w) {
    content.innerHTML = `<div class="panel empty">${icon('check',34)}<h2>Repaso completado</h2>
      <p>${deck.length-review.length} de ${deck.length} aprendidas · ${review.length} por repasar</p>
      <div class="buttons">${review.length ? '<button class="primary" id="retry">Repasar pendientes</button>':''}
      <button class="secondary" id="again">Repetir sesión</button>${end}</div></div>`
    return
  }
  const ar = `<div class="arabic" lang="ar" dir="rtl">${w.ar}</div>`
  const es = `<div>${w.es}</div>`
  content.innerHTML = `<div class="panel card">
    <div class="actions">${end}<strong>${index + 1} de ${deck.length}</strong>${bookmark(w)}</div>
    <progress max="${deck.length}" value="${index+1}"></progress>
    <div class="meta">Capítulo ${w.chapter} · ${sectionName(w.section)} · Pág. ${w.page}</div>
    <div class="prompt">${direction === 'ar' ? ar : es}</div>
    ${revealed ? `<div class="answer">${direction === 'ar' ? es : ar}<div class="trans">${w.tr}</div></div>${example(w)}
      <div class="buttons"><button class="secondary" id="review">${icon('repeat',18)}Repasar</button>
      <button class="primary" id="know">${icon('check',18)}La sé</button></div>` :
      '<button class="primary" id="reveal">Mostrar respuesta</button>'}
    </div>`
}
function onClick(e) {
  const link = e.target.closest('header a')
  if (link && link.hash === location.hash) navigate()
  const button = e.target.closest('button')
  if (!button) return
  if (button.dataset.id) {
    const id = Number(button.dataset.id)
    if (bookmarks.has(id)) bookmarks.delete(id)
    else bookmarks.add(id)
    try { localStorage.setItem(storageKey,JSON.stringify([...bookmarks])) }
    catch { $('#subtitle').textContent = 'Este navegador solo permite guardar durante la sesión.' }
    button.setAttribute('aria-pressed',String(bookmarks.has(id)))
    updateBookmarks()
    if (view === 'guardadas' && !session) renderResults()
  }
  if (button.dataset.tag) {
    state.tag = button.dataset.tag
    limit = 60
    renderFilters()
    filters.scrollIntoView()
  }
  switch(button.id) {
    case 'reset': state = {...blank(),saved:view==='guardadas'}; limit = 60; renderFilters(); break
    case 'more': {
      const open = [...document.querySelectorAll('details[open]')].map(d => d.nextElementSibling.dataset.id)
      limit += 60
      renderResults()
      for (const id of open) $(`[data-id="${id}"]`).previousElementSibling.open = true
      break
    }
    case 'practice': direction = 'ar'; length = 'all'; startSession(matches); break
    case 'begin': startSession(matches); break
    case 'reveal': session.revealed = true; drawCard(); break
    case 'review':
    case 'know':
      if (button.id === 'review') session.review.push(session.deck[session.index])
      session.index++
      session.revealed = false
      drawCard()
      break
    case 'again': startSession(session.deck); break
    case 'retry': startSession(session.review); break
    case 'end': session = null; document.body.classList.remove('playing'); renderResults(); break
  }
}
function onKey(e) {
  if ($('dialog').open || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,select')) return
  if (session) {
    if (e.key === 'Escape') $('#end').click()
    if (e.key === 'ArrowLeft') $('#review')?.click()
    if (e.key === 'ArrowRight') $('#know')?.click()
    if (e.key === ' ' && $('#reveal') && e.target === document.body) {
      e.preventDefault()
      $('#reveal').click()
    }
  } else if (e.key === '/' && $('#query')) {
    e.preventDefault()
    $('#query').focus()
  }
}
start().catch(error => {
  console.error(error)
  content.innerHTML = '<p>No se han podido cargar los datos. Vuelve a cargar la página.</p>'
})
