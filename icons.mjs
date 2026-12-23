// Inline line icons keep the controls legible offline.
const paths = {
  record: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>',
  insights: '<path d="M4 20v-7h3v7zm6.5 0V4h3v16zm6.5 0V9h3v11z"/>',
  history: '<path d="M3 11a9 9 0 1 1 2.4 7M3 5v6h6m3-4v5l3 2"/>',
  ready: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/>',
  addUser: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0m3-14v6m-3-3h6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 14h1m3 0h1m-5 3h1m3 0h1"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  undo: '<path d="m9 4-6 6 6 6M4 10h10q7 0 7 6v3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  edit: '<path d="m4 15 12-12q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  upload: '<path d="M12 15V3m-5 5 5-5 5 5M4 16v4h16v-4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  location: '<path d="M12 22S4 14 4 10a8 8 0 0 1 16 0c0 4-8 12-8 12Z"/><circle cx="12" cy="10" r="2.6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  filter: '<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  // Each keypad symbol is distinguishable by shape as well as colour.
  receive: '<path d="M3 19h18M4 5q10-2 12 9m-4-3 4 3 3-4"/><circle cx="4" cy="5" r="2"/>',
  reach: '<circle cx="10" cy="5" r="2"/><path d="m3 13 4-4 5 2 4-4m-5 4-3 5-6 3m6-3 5 1 3 4"/><circle cx="21" cy="4" r="1.5"/>',
  swing: '<ellipse cx="9" cy="9" rx="5" ry="7" transform="rotate(40 9 9)"/><path d="m5 14-4 6M16 5q6 4 4 12" stroke-dasharray="3 3"/><circle cx="16" cy="19" r="2"/>',
  net: '<path d="M2 4v16M22 4v16M2 6q10 3 20 0M2 16q10 3 20 0"/><path stroke-width="1.25" d="M2 11q10 3 20 0M7 7.3v10m5-9.7v10m5-10.3v10"/>',
  back: '<path d="M3 7h4m10 0h4M12 21V3m-5 5 5-5 5 5"/>',
  side: '<path d="M17 3v4m0 10v4M3 12h18m-5-5 5 5-5 5"/>',
  wide: '<path d="M4 6h9m5 5v9M4 20 21 3m-7 0h7v7"/>',
  drop: '<path d="M3 11c3-10 15-8 15 1v8m-5-5 5 5 4-5"/><path stroke-dasharray="1 3" d="M3 20h9"/>',
  smash: '<path d="m3 3 17 17m0-8v8h-8M2 10l5 5m3-13 5 5"/>',
  serve: '<g transform="rotate(36 12 12)"><path d="M8 16 4 4q2-3 5 0 3-3 6 0 3-3 5 0l-4 12v1a4 4 0 0 1-8 0zm0 0h8M9 4l2 12m4-12-2 12"/></g>',
  other: '<g fill="currentColor" stroke="none"><circle cx="4.5" cy="12" r="2.1"/><circle cx="12" cy="12" r="2.1"/><circle cx="19.5" cy="12" r="2.1"/></g>'
}

export function icon(name, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`
}
