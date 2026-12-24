import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {filter, normalize, prepare, shuffled} from '../study.js'

const data = file => JSON.parse(readFileSync(new URL('../data/' + file + '.json', import.meta.url)))
const chapters = data('chapters')
const words = prepare(chapters, data('vocabulary'))
const notes = prepare(chapters, data('grammar'))

test('Every section has vocabulary, and every lettered section has grammar', () => {
  assert.equal(chapters.length, 8)
  chapters.forEach((c,i) => c.sections.forEach((_,j) => {
    const key = (i+1) + '-' + j
    assert.ok(words.some(w => w.section === key), key)
    if (j) assert.ok(notes.some(n => n.section === key), key)
  }))
})

test('All vocabulary entries have a stable ID, topics and a complete example', () => {
  assert.equal(new Set(words.map(w => w.id)).size, words.length)
  for (const w of words) {
    assert.ok(w.tags.length && w.es && w.ar && w.tr && Number.isInteger(w.id))
    assert.ok(!/^[¿¡][a-záéíóú]/.test(w.es))
  }
  for (const item of [...words,...notes]) {
    const [ar,tr,es] = item.example
    assert.ok(ar && tr && es && item.page >= 23 && item.page < 374)
    assert.ok(!/^[¿¡]?[a-záéíóú]/.test(es), es)
    for (const t of [tr,item.tr].filter(Boolean)) {
      assert.doesNotMatch(t, /[A-Zʿʕʾʔ‘’šḫġ]|aa|ii|uu|ee|oo/)
      assert.equal(t,t.normalize('NFC'))
    }
    assert.equal(ar.at(-1).replace('؟','?'),tr.at(-1), ar)
  }
})

test('Search ignores diacritics and Arabic letter elongation', () => {
  assert.equal(normalize('إسْــم'),normalize('اسم'))
  for (const query of ['3adas','عدس','léntejas','comida']) {
    assert.ok(filter(words,{query}).some(w => w.ar === 'عدس'))
  }
  assert.ok(filter(words,{query:'sabah'}).some(w => w.es === 'buenos días'))
})

test('Direct matches from every chapter precede examples, even in saved words', () => {
  const results = filter(words, {query:'cafe'})
  assert.deepEqual(results.slice(0,3).map(w => w.es), ['el café','el café en grano','el café de la mañana'])
  assert.ok(results.slice(3).every(w => w.match === 'example'))
  const saved = new Set([results[2].id,results[3].id])
  assert.deepEqual(filter(words, {query:'café', saved:true}, saved), results.slice(2,4))
  for (const query of ['عَدَس','3adas','lentejas']) {
    assert.equal(filter(words, {query})[0].es, 'las lentejas')
  }
})

test('Spanish nouns outrank longer phrases and topic matches stay together', () => {
  for (const noun of ['pan','té','libro']) {
    assert.equal(filter(words, {query:noun})[0].es, 'el ' + noun)
  }
  const results = filter(words, {query:'comida'})
  assert.equal(results[0].es, 'la comida')
  const types = results.map(w => w.match)
  assert.deepEqual(types.filter((type,i) => type !== types[i-1]), ['primary','topic','example'])
  assert.equal(new Set(results.map(w => w.id)).size, results.length)
  assert.deepEqual(filter(words, {query:'  '}), words)
})

test('Chapter, section, topic and bookmarks combine without changing the source deck', () => {
  const criteria = {chapter:'5', section:'5-4',tag:'Ropa',query:''}
  const items = filter(words,criteria)
  assert.ok(items.length > 10)
  const ids = new Set([items[0].id,items[2].id,words[0].id])
  assert.deepEqual(filter(words,{...criteria,saved:true},ids),[items[0],items[2]])
  const deck = shuffled(items)
  assert.notEqual(deck,items)
  assert.deepEqual(new Set(deck),new Set(items))
})
