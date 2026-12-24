// Stroke icons share a 24-unit grid.
const paths = {
  book: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  grammar: 'M5 3h14v18H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 17h16M8 8h6m-6 4h4',
  cards: 'M6 7h15v13H6zM17 3H2v13',
  bookmark: 'M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v5m0-9v.4',
  play: 'M6 4a1 1 0 0 1 1.5-.8l13 8a1 1 0 0 1 0 1.6l-13 8A1 1 0 0 1 6 20z',
  search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 5.5 5.5',
  down: 'm6 9 6 6 6-6',
  tag: 'M3 3h9l9 9a2 2 0 0 1 0 2.5L14.5 21a2 2 0 0 1-2.5 0l-9-9zM8 8h.2',
  layers: 'm2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  list: 'M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2',
  check: 'm4 12 5 5L20 6',
  repeat: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  close: 'M6 6l12 12M6 18 18 6',
  right: 'M4 12h16m-7-7 7 7-7 7'
}
export function icon(name, size = 20) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}
