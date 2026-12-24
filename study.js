export function normalize(value) {
  return value.toLowerCase().normalize('NFD')
    .replace(/[\p{M}ـ'’]/gu, '').replace(/[ى]/g, 'ي')
    .replace(/[-.,،!?؟()…/]+/g, ' ').replace(/\s+/g, ' ').trim()
}

export function prepare(chapters, items) {
  return items.map(item => {
    const chapter = chapters.findLastIndex(c => c.sections[0][0] <= item.page) + 1
    const sections = chapters[chapter - 1].sections
    const index = sections.findLastIndex(([page]) => page <= item.page)
    const section = chapter + '-' + index
    const {ar, tr, es, title, body, example, tags = []} = item
    const fields = (ar ? [ar, tr, es] : [title, body]).map(normalize)
    // Spanish noun entries usually include the article, e.g. "el té".
    if (es && /^(el|la|los|las) /i.test(es)) fields.push(normalize(es.slice(es.indexOf(' ') + 1)))
    const primary = fields.join(' ')
    const withTags = primary + ' ' + normalize(tags.join(' '))
    const search = withTags + ' ' + normalize(example.join(' '))
    return {...item, chapter, section, fields, primary, withTags, search}
  })
}

export function filter(items, {chapter, section, tag, query, saved}, bookmarks) {
  const phrase = normalize(query)
  const terms = phrase.split(' ')
  const containsAll = text => terms.every(term => text.includes(term))
  const results = items.filter(item =>
    (!saved || bookmarks.has(item.id)) &&
    (!chapter || item.chapter === Number(chapter)) &&
    (!section || item.section === section) &&
    (!tag || item.tags.includes(tag)) &&
    containsAll(item.search))
  if (!phrase) return results

  // Keep book order within each level, even when several fields match.
  const exact = [], whole = [], partial = [], topics = [], examples = []
  for (const item of results) {
    if (item.fields.includes(phrase)) exact.push(item)
    else if (item.fields.some(field => (' ' + field + ' ').includes(' ' + phrase + ' '))) whole.push(item)
    else if (containsAll(item.primary)) partial.push(item)
    else if (containsAll(item.withTags)) topics.push(item)
    else examples.push(item)
  }
  return [
    ...exact.concat(whole, partial).map(item => ({...item, match: 'primary'})),
    ...topics.map(item => ({...item, match: 'topic'})),
    ...examples.map(item => ({...item, match: 'example'}))
  ]
}

export function shuffled(items) {
  const deck = [...items]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}
