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
    const search = normalize([ar, tr, es, title, body, ...example, ...tags].join(' '))
    return {...item, chapter, section, search}
  })
}

export function filter(items, {chapter, section, tag, query, saved}, bookmarks) {
  const terms = normalize(query).split(' ')
  return items.filter(item =>
    (!saved || bookmarks.has(item.id)) &&
    (!chapter || item.chapter === Number(chapter)) &&
    (!section || item.section === section) &&
    (!tag || item.tags.includes(tag)) &&
    terms.every(term => item.search.includes(term)))
}

export function shuffled(items) {
  const deck = [...items]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}
