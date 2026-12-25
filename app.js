import {
  errors, shots, zones, missedServe, isReturn, outcomeFor, localDay, emptyData, selectEntries, analyse, coachingPattern,
  byMatch, validName, readData, mergeData, csv, opponentFor, setOpponent, namedEntries, saveNote, setKey, repeatedPatterns
} from './tracker.mjs'
import { icon } from './icons.mjs'

const $ = id => document.getElementById(id)
const storageKey = 'shuttlelog.v1'
let data = emptyData()
let language = 'en'
let page = 'record'
let storageBlocked = false
let writeFailed = false
let offlineReady = false
let toastTimer

try {
  const saved = localStorage.getItem(storageKey)
  if (saved !== null) {
    const stored = JSON.parse(saved)
    data = readData(stored)
    // Upgrade in one write only after validating every entry. The browser
    // keeps the original value if storage is full.
    if (stored.version !== data.version) {
      try { localStorage.setItem(storageKey, JSON.stringify(data)) }
      catch { writeFailed = true }
    }
  }
  if (localStorage.getItem('shuttlelog.language') === 'da') language = 'da'
} catch {
  storageBlocked = true
}
// Resume today's session, but don't put a new day's errors into yesterday's match.
if (data.session.date !== localDay()) {
  data.session = {player: data.session.player, date: localDay(), match: 1, set: 1}
}

const t = (en, da) => language === 'da' ? da : en
const errorLabel = type => t(type, ({
  Net:'Net', Out:'Ud', 'Serve Fault':'Servefejl', [missedServe]:'Misset servretur',
  "Couldn't reach":'Nåede den ikke', 'Swung and missed':'Slog forbi',
  'Out–Back':'Ud–Bag', 'Out–Side':'Ud–Side', 'Out–Wide':'Ud–Bred',
  'Missed Drop':'Misset drop', 'Missed Smash':'Misset smash', Other:'Andet'
})[type])
const shotLabel = incoming => incoming ? t('Their shot','Deres slag') : t('Shot type','Slagtype')
const zoneLabel = incoming => incoming ? t('Landed in','Landet i') : t('Played from','Slået fra')
const shotOf = e => isReturn(e?.errorType) ? e.incomingShot : e?.shot
const zoneOf = e => isReturn(e?.errorType) ? e.landingZone : e?.zone
const isServe = type => type === missedServe || type === 'Serve Fault'
const errorCount = count => count + ' ' + t(count === 1 ? 'error' : 'errors', 'fejl')
const sessionText = s => t(`Match ${s.match} · Set ${s.set}`, `Kamp ${s.match} · Sæt ${s.set}`)
const versus = name => name ? t('vs ', 'mod ') + name : ''
const opponentNames = () => [...new Set(data.opponents.map(item => item.name))]
  .sort((a,b) => a.localeCompare(b, locale()))
const locale = () => t('en-GB', 'da-DK')
const dayText = (date, includeYear = true) => new Date(date + 'T12:00:00').toLocaleDateString(locale(), {
  day: 'numeric', month: 'short', year: includeYear ? 'numeric' : undefined
})
const timeText = e => new Date(e.timestamp).toLocaleTimeString(locale(), {hour:'2-digit', minute:'2-digit'})

function zoneText(zone) {
  const [depth, side] = zone.split(' ')
  const depthDA = {Front:'Forrest', 'Mid-front':'Midt for', 'Mid-back':'Midt bag', Back:'Bagest'}
  return t(zone, depthDA[depth] + ' ' + (side === 'left' ? 'venstre' : 'højre'))
}

function label(id, text) {
  $(id).setAttribute('aria-label', text)
  $(id).title = text
}

function element(tag, text, className) {
  const el = document.createElement(tag)
  if (text !== undefined) el.textContent = text
  if (className) el.className = className
  return el
}

function options(id, list, selected) {
  $(id).replaceChildren(...list.map(([value, name]) => new Option(name, value)))
  $(id).value = selected
}

function notice(message, restore) {
  clearTimeout(toastTimer)
  $('notice').firstElementChild.textContent = message
  $('notice').hidden = false
  $('restore').hidden = !restore
  $('restore').onclick = () => {
    $('notice').hidden = true
    restore()
  }
  toastTimer = setTimeout(() => { $('notice').hidden = true }, restore ? 6000 : 3000)
}

function renderStatus() {
  const unsaved = storageBlocked || writeFailed
  $('warning').hidden = !unsaved
  const status = unsaved ? t('Unsaved', 'Ikke gemt') : offlineReady
    ? t('Offline ready', 'Klar offline') : t('Keep open', 'Hold åben')
  $('status').textContent = status
  $('status').parentElement.title = status
  $('status').previousElementSibling.innerHTML = icon(offlineReady && !unsaved ? 'ready' : 'clock')
  $('clear').disabled = storageBlocked
  $('warning').textContent = t(
    'Changes are only in memory. Export JSON before closing. Browser storage is unavailable or changed in another tab.',
    'Ændringer er kun i hukommelsen. Gem JSON før du lukker. Lageret er utilgængeligt eller ændret i en anden fane.')
}

// Never overwrite unreadable data or a different tab's edits. Keep the current
// copy available for export, without reading the whole store on each tap.
window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) {
    storageBlocked = true
    renderStatus()
  }
})

function save(next) {
  data = next
  $('notice').hidden = true
  if (!storageBlocked) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(data))
      writeFailed = false
    } catch {
      writeFailed = true
    }
  }
  renderStatus()
  if (page === 'record') renderRecord()
  else renderReview()
}

const currentEntries = () => selectEntries(data.entries, data.session)
const lastEntry = () => currentEntries().at(-1)

function record(errorType) {
  const id = crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
  // No defaults from the last rally, even if the same error was tapped again.
  const entry = {
    id, ...data.session, timestamp: new Date().toISOString(),
    errorType, shot: null, outcome: outcomeFor(errorType), cell: null, zone: null
  }
  if (isReturn(errorType)) Object.assign(entry, {incomingShot:null, landingZone:null})
  save({...data, entries: [...data.entries, entry]})
  const key = $('keypad').querySelectorAll('button')[errors.indexOf(errorType)]
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    key.animate([{backgroundColor:'#b9f4d8'}, {backgroundColor:'#fff'}], 380)
  }
}

function updateEntry(id, changes) {
  save({...data, entries: data.entries.map(e => e.id === id ? {...e, ...changes} : e)})
}

$('undo').onclick = () => {
  const entry = lastEntry()
  if (!entry) return
  const previous = data
  save({...data, entries:data.entries.filter(e => e !== entry)})
  notice(t('Undid ', 'Fortrudt · ') + errorLabel(entry.errorType), () => save(previous))
}

function tag(zone) {
  const entry = lastEntry()
  if (!entry) return
  const field = isReturn(entry.errorType) ? 'landingZone' : 'zone'
  updateEntry(entry.id, {cell:null, [field]:!entry.cell && zone === entry[field] ? null : zone})
}
$('untag').onclick = () => tag(null)
for (const shot of shots) {
  const button = element('button', shot)
  button.dataset.shot = shot
  button.onclick = () => {
    const e = lastEntry()
    if (!e || isServe(e.errorType)) return
    const field = isReturn(e.errorType) ? 'incomingShot' : 'shot'
    updateEntry(e.id, {[field]:e[field] === shot ? null : shot})
  }
  $('shots').append(button)
}

function setSession(changes) {
  save({...data, session:{...data.session, ...changes}})
  renderSession()
}

function renderSession() {
  const s = data.session
  $('playerName').textContent = s.player
  const opponent = opponentFor(data)
  $('opponent').firstElementChild.innerHTML = icon(opponent ? 'edit' : 'plus', 16)
  $('opponent').lastElementChild.textContent = versus(opponent) || t('Opponent', 'Modstander')
  label('opponent', opponent ? t('Edit opponent', 'Ret modstander') + ' · ' + opponent
    : t('Add opponent (optional)', 'Tilføj modstander (valgfrit)'))
  options('player', [...data.players.map((name,i) => [i,name]),
    ['rename', t('Rename player…', 'Omdøb spiller…')], ['add', t('Add player…', 'Tilføj spiller…')]
  ], data.players.indexOf(s.player))
  $('date').value = s.date
  $('today').hidden = s.date !== localDay()
  $('day').textContent = dayText(s.date, $('today').hidden)
  for (const key of ['match','set']) {
    $(key).textContent = s[key]
    $(key+'Minus').disabled = s[key] <= 1
    $(key+'Plus').disabled = s[key] >= 999
  }
}

for (const key of ['match','set']) {
  for (const [action, step] of [['Minus',-1],['Plus',1]]) {
    $(key+action).onclick = () => setSession(key === 'match'
      ? {match:data.session.match + step, set:1} : {set:data.session.set + step})
  }
}

$('date').onchange = () => {
  if ($('date').validity.valid && $('date').value !== data.session.date) {
    setSession({date:$('date').value, match:1, set:1})
  } else renderSession()
}
$('date').onclick = () => $('date').showPicker?.()

$('opponent').onclick = () => {
  const {player, date, match} = data.session
  $('matchTitle').textContent = t('Match ', 'Kamp ') + match
  $('matchPlayer').textContent = player + ' · ' + dayText(date)
  $('knownOpponents').replaceChildren(...opponentNames().map(name => new Option(name, name)))
  $('opponentName').value = opponentFor(data)
  $('opponentName').setCustomValidity('')
  $('matchDialog').showModal()
  $('opponentName').focus()
  $('opponentName').select()
}
$('opponentName').oninput = () => $('opponentName').setCustomValidity('')
$('opponentForm').onsubmit = event => {
  event.preventDefault()
  const name = $('opponentName').value.trim()
  if (name && !validName(name)) {
    $('opponentName').setCustomValidity(t('Use a name or nickname.', 'Brug et navn eller kaldenavn.'))
    $('opponentName').reportValidity()
    return
  }
  const old = opponentFor(data)
  if (old && old !== name && !confirm(t(
    `Change the opponent for every set in match ${data.session.match} against ${old}?`,
    `Ret modstanderen for alle sæt i kamp ${data.session.match} mod ${old}?`
  ))) return
  $('matchDialog').close()
  if (old !== name) {
    save(setOpponent(data, name))
    renderSession()
  }
}

let renaming
function playerDialog(rename) {
  renaming = rename
  $('profileTitle').textContent = rename ? t('Rename player', 'Omdøb spiller') : t('Add player', 'Tilføj spiller')
  $('name').value = rename ? data.session.player : ''
  $('name').setCustomValidity('')
  $('profileHelp').textContent = rename
    ? t('This changes the name on past errors too.', 'Navnet ændres også på tidligere fejl.')
    : t('Use a first name or nickname.', 'Brug et fornavn eller kaldenavn.')
  $('profile').showModal()
  $('name').focus()
  $('name').select()
}

$('player').onchange = event => {
  const value = event.target.value
  if (value === 'rename' || value === 'add') {
    event.target.value = data.players.indexOf(data.session.player)
    playerDialog(value === 'rename')
  } else setSession({player:data.players[value]})
}
$('addPlayer').onclick = () => playerDialog(false)
$('name').oninput = () => $('name').setCustomValidity('')
$('profileForm').onsubmit = event => {
  event.preventDefault()
  const player = $('name').value.trim()
  const old = data.session.player
  if (!validName(player) || data.players.some(p => (!renaming || p !== old) && p.toLowerCase() === player.toLowerCase())) {
    $('name').setCustomValidity(t('Enter a unique player name.', 'Angiv et unikt spillernavn.'))
    $('name').reportValidity()
    return
  }
  const players = renaming ? data.players.map(p => p === old ? player : p) : [...data.players, player]
  const rename = items => renaming ? items.map(e => e.player === old ? {...e, player} : e) : items
  $('profile').close()
  save({...data, players, entries:rename(data.entries), opponents:rename(data.opponents),
    notes:rename(data.notes), session:{...data.session, player}})
  renderSession()
}

function noteContext(s) {
  return [s.player, versus(opponentFor(data, s)), dayText(s.date), sessionText(s)].filter(Boolean).join(' · ')
}

function openNote(session) {
  const existing = data.notes.find(n => setKey(n) === setKey(session))
  const input = $('noteText')
  input.value = existing?.text || ''
  input.setCustomValidity('')
  input.oninput = () => input.setCustomValidity('')
  $('noteContext').textContent = noteContext(session)
  $('deleteNote').hidden = !existing
  function finish(next) {
    $('noteDialog').close()
    save(next)
  }
  $('noteForm').onsubmit = event => {
    event.preventDefault()
    let next
    try { next = saveNote(data, session, input.value) }
    catch {
      input.setCustomValidity(t('Write a reminder before saving.', 'Skriv en note, før du gemmer.'))
      input.reportValidity()
      return
    }
    finish(next)
  }
  $('deleteNote').onclick = () => {
    if (confirm(t('Delete this set note?', 'Slet denne note?') + '\n' + noteContext(session))) {
      finish(saveNote(data, session, null))
    }
  }
  $('noteDialog').showModal()
  input.focus()
  input.setSelectionRange(input.value.length, input.value.length)
}
$('note').onclick = () => openNote(data.session)

function renderNotes(notes) {
  const panel = $('setNotes')
  const expanded = !!panel.querySelector('details[open]')
  panel.replaceChildren()
  panel.hidden = !notes.length
  if (!notes.length) return
  let list = panel
  if (notes.length > 1) {
    list = element('details')
    list.open = expanded
    list.append(element('summary', t('Set notes', 'Noter til sæt') + ' (' + notes.length + ')'))
    panel.append(list)
  }
  const singleSet = filter.player && filter.match && filter.set && filter.from && filter.from === filter.to
  for (const note of notes.reverse()) {
    const article = element('article')
    const content = element('div')
    const title = t('Your note', 'Din note') + (singleSet ? '' : ' · ' + noteContext(note))
    content.append(element('strong', title), element('p', note.text))
    article.append(content, actionButton('edit', t('Edit note', 'Ret note') + ' · ' + noteContext(note),
      () => openNote(note)))
    list.append(article)
  }
}

function buildCourt(id) {
  const grid = $(id)
  const buttons = zones.map(zone => {
    const el = element(id === 'court' ? 'button' : 'span')
    if (id === 'court') el.onclick = () => tag(zone)
    el.dataset.zone = zone
    el.append(element('b'))
    if (id === 'heat') el.append(element('strong'))
    return el
  })
  grid.replaceChildren(...buttons)
}

const symbols = ['net','side','reach','swing']
function buildKeys() {
  $('ownKeys').replaceChildren()
  $('returnKeys').replaceChildren()
  errors.forEach((type,i) => {
    const button = element('button')
    button.className = symbols[i]
    button.innerHTML = `<i>${icon(symbols[i], 28)}</i><span>${errorLabel(type)}</span><strong></strong>`
    button.onclick = () => record(type)
    $(isReturn(type) ? 'returnKeys' : 'ownKeys').append(button)
  })
}

function renderRecord() {
  const entries = currentEntries()
  const last = entries.at(-1)
  const {counts, ranking} = analyse(entries)
  $('total').textContent = entries.length
  $('unit').textContent = t(entries.length === 1 ? 'error' : 'errors', 'fejl')
  $('leaders').textContent = ranking.slice(0,3).map(r => errorLabel(r.type) + '\u00a0' + r.count).join(' · ')
    || t('Tap an error below to start', 'Tryk på en fejl for at starte')
  $('undo').disabled = !last
  const hasNote = data.notes.some(n => setKey(n) === setKey(data.session))
  $('note').classList.toggle('has-note', hasNote)
  label('note', hasNote ? t('Edit set note', 'Ret note til sættet') : t('Add set note', 'Tilføj note til sættet'))
  $('keypad').querySelectorAll('button').forEach((button,i) => {
    button.lastElementChild.textContent = counts[errors[i]]
  })
  const incoming = isReturn(last?.errorType)
  const serve = isServe(last?.errorType)
  $('shotLabel').textContent = shotLabel(incoming)
  $('shotTitle').querySelector('.badge').hidden = serve
  $('serveInfo').hidden = !serve
  $('shots').hidden = serve
  $('zoneLabel').textContent = zoneLabel(incoming)
  $('zoneHelp').textContent = incoming
    ? t('Where did the shuttle land?', 'Hvor landede bolden?')
    : t('Where was the player on the last error?', 'Hvor stod spilleren ved den seneste fejl?')
  $('last').textContent = last
    ? t('Last', 'Sidst') + ' · ' + errorLabel(last.errorType) + ' · ' + timeText(last)
    : t('Tap once to record', 'Tryk én gang for at registrere')
  for (const button of $('shots').children) {
    button.disabled = !last || serve
    button.setAttribute('aria-pressed', shotOf(last) === button.dataset.shot)
  }
  $('zone').textContent = zoneOf(last) ? zoneText(zoneOf(last)) + (last.cell ? t(' (estimated)', ' (anslået)') : '')
    : t('No zone selected', 'Ingen zone valgt')
  $('untag').hidden = !zoneOf(last)
  for (const el of $('court').querySelectorAll('button')) {
    const {zone} = el.dataset
    el.disabled = !last
    el.firstChild.textContent = zoneText(zone)
    el.setAttribute('aria-pressed', zoneOf(last) === zone)
  }
}

// The first row in the ranking picks exactly one cue and one drill.
function advice(type) {
  const rules = {
    'Net on drops': [
      t('Give your drops more room over the net.', 'Giv dine drop mere højde over nettet.'),
      t('Hit 10 gentle drops. Aim a racket head above the tape.', 'Slå 10 bløde drop. Sigt et ketsjerhoved over netkanten.')
    ],
    'Net on smashes': [
      t('Aim a little higher on the smash.', 'Sigt lidt højere på dit smash.'),
      t('Smash at half speed 10 times. Aim beyond the short service line.', 'Slå 10 smash med halv kraft. Sigt bag den korte servelinje.')
    ],
    'Net': [
      t('Aim a racket head above the tape.', 'Sigt et ketsjerhoved over netkanten.'),
      t('Play 10 soft shots over the net. Count how many clear the tape.', 'Spil 10 bløde slag over nettet. Tæl hvor mange der går over.')
    ],
    'Out': [
      t('Aim a step inside the lines.', 'Sigt et skridt inden for stregerne.'),
      t('Play 10 shots to targets inside the lines.', 'Slå 10 bolde mod mål inden for stregerne.')
    ],
    'Out on clears': [
      t('Aim your clears a step inside the back line.', 'Sigt dine clear et skridt inden for baglinjen.'),
      t('Hit 10 clears to a strip just inside the back line.', 'Slå 10 clear lige inden for baglinjen.')
    ],
    [missedServe]: [
      t('Racket up before the serve.', 'Ketsjeren op før serven.'),
      t('Return 10 serves, alternating short and long.', 'Returnér 10 skiftevis korte og lange server.')
    ],
    "Couldn't reach": [
      t('Recover towards the middle after your shot.', 'Søg mod midten efter dit slag.'),
      t('Alternate feeds to two corners. Recover between feeds.', 'Spil skiftevis til to hjørner. Søg tilbage mellem slagene.')
    ],
    'Swung and missed': [
      t('Watch the shuttle all the way to your racket.', 'Følg bolden helt ind til ketsjeren.'),
      t('Meet 10 gentle feeds with a short swing.', 'Ram 10 rolige oplæg med et kort sving.')
    ],
    'Late to drops': [
      t('Be ready to step forward as they hit.', 'Vær klar til at gå frem, når de slår.'),
      t('Alternate drops to the two front corners. Recover after each one.', 'Spil drop skiftevis til de to forreste hjørner. Søg tilbage hver gang.')
    ],
    'Missed smash returns': [
      t('Racket in front before they smash.', 'Ketsjeren frem, før de smasher.'),
      t('Block 10 half-speed smashes, alternating sides.', 'Blokér 10 smash i halv fart, skiftevis til hver side.')
    ],
    'Missed Drop': [
      t('Reach high and soften your grip on the drop.', 'Ræk højt og slap af i grebet på droppet.'),
      t('Alternate a clear and a drop five times from the same spot.', 'Skift mellem clear og drop fem gange fra samme sted.')
    ],
    'Missed Smash': [
      t('Meet the shuttle just in front of you.', 'Ram bolden lidt foran kroppen.'),
      t('Hit 10 half-speed smashes towards the middle of the court.', 'Slå 10 smash med halv kraft mod midten af banen.')
    ],
    'Serve Fault': [
      t('Pause and settle your feet before serving.', 'Stå stille et øjeblik inden serven.'),
      t('Serve five times from each side to the same target.', 'Serv fem gange fra hver side mod samme mål.')
    ],
    'Other': [
      t('Return to the middle after each shot.', 'Søg tilbage mod midten efter hvert slag.'),
      t('Shadow six corners twice, returning to the middle each time.', 'Lav to runder til seks hjørner. Gå tilbage til midten hver gang.')
    ]
  }
  return rules[type]
}

let filter = {}
let logLimit = 30
function preset(name) {
  const {date, match, set} = data.session
  const player = filter.player
  filter = {player}
  if (name !== 'all') Object.assign(filter, {from:date, to:date, match})
  if (name === 'current') filter.set = set
  logLimit = 30
  renderReview()
}
for (const name of ['current','whole','all']) $(name).onclick = () => preset(name)
$('showAll').onclick = () => preset('all')

function showFilters(open) {
  $('filters').setAttribute('aria-expanded', open)
  $('details').hidden = !open
}
$('filters').onclick = () => showFilters($('details').hidden)
$('filterPlayer').onchange = e => {
  filter.player = e.target.value
  logLimit = 30
  renderReview()
}
for (const id of ['from','to','filterMatch','filterSet','filterOpponent']) {
  $(id).onchange = () => {
    filter = {player:filter.player, from:$('from').value, to:$('to').value,
      match:Number($('filterMatch').value), set:Number($('filterSet').value), opponent:$('filterOpponent').value}
    logLimit = 30
    renderReview()
  }
}

function renderReview() {
  const s = data.session
  const all = t('All', 'Alle')
  const history = page === 'history'
  $('history').hidden = !history
  $('insights').hidden = history
  $('reviewTitle').textContent = history ? t('History','Historik') : t('Insights','Indsigt')
  const players = data.players.map(p => [p,p])
  options('filterPlayer', [['',t('All players','Alle spillere')], ...players], filter.player)
  const {from, to, match, set, opponent} = filter
  const thisMatch = !opponent && match === s.match && from === s.date && to === s.date
  const allMatches = !from && !to && !match && !set && !opponent
  $('current').setAttribute('aria-pressed', thisMatch && set === s.set)
  $('whole').setAttribute('aria-pressed', thisMatch && !set)
  $('all').setAttribute('aria-pressed', allMatches)
  $('showAll').hidden = allMatches
  const names = opponentNames()
  $('filterOpponent').parentElement.hidden = !names.length
  options('filterOpponent', [['',all], ...names.map(name => [name,name])], opponent || '')
  for (const [field,id] of [['match','filterMatch'],['set','filterSet']]) {
    const numbers = new Set([s[field], ...data.entries.map(e => e[field]), ...data.notes.map(n => n[field])])
    if (filter[field]) numbers.add(filter[field])
    options(id, [['',all], ...[...numbers].sort((a,b) => a-b).map(n => [n,n])], filter[field] || '')
  }
  $('from').value = from || ''
  $('to').value = to || ''
  const entries = selectEntries(namedEntries(data), filter)
  renderNotes(selectEntries(namedEntries(data, data.notes), filter))
  const against = opponent || (filter.player && match && from && from === to
    ? opponentFor(data, {player:filter.player, date:from, match}) : '')
  const range = from && from === to ? dayText(from)
    : [from && t('From ', 'Fra ') + dayText(from), to && t('To ', 'Til ') + dayText(to)].filter(Boolean).join(' · ')
  $('scope').textContent = from && to && from > to
    ? t('Choose an end date on or after the start date.', 'Slutdatoen skal ligge på eller efter startdatoen.')
    : [range, match && t('Match ', 'Kamp ') + match, versus(against), set && t('Set ', 'Sæt ') + set, errorCount(entries.length)]
      .filter(Boolean).join(' · ')
  if (history) renderLog(entries)
  else renderInsights(entries)
}

const shotPlurals = {Clear:'clears', Drop:'drops', Smash:'smashes'}
function shotBreakdown(counts, total) {
  const parts = []
  let unknown = total
  for (const shot of shots) {
    const n = counts[shot]
    if (!n) continue
    const name = shot.toLowerCase()
    parts.push(n + ' ' + t(n === 1 ? name : shotPlurals[shot], name))
    unknown -= n
  }
  if (!parts.length) return ''
  if (unknown) parts.push(unknown + t(' unknown', ' ukendt'))
  return parts.join(' · ')
}

function patternText({type,count}, pair) {
  const n = pair.entries.length
  const place = zoneText(pair.zone).toLowerCase()
  const shots = shotPlurals[pair.shot]
  const da = pair.shot.toLowerCase()
  return isReturn(type)
    ? t(`${n} of ${count} misses came on ${shots} that landed ${place}.`,
      `${n} af ${count} missede returer var på ${da}, der landede ${place}.`)
    : t(`${n} of ${count} were ${shots} played from ${place}.`,
      `${n} af ${count} var ${da} slået fra ${place}.`)
}

function patternCoverage(pattern, total) {
  return t(`Shot and zone recorded for ${pattern.tagged} of ${total}.`,
    `Slag og zone registreret for ${pattern.tagged} af ${total}.`)
}

function patternDetails(rank, pattern) {
  const details = element('details', undefined, 'pattern-details')
  details.append(element('summary', t('Repeated shots and zones', 'Gentagne slag og zoner')),
    element('p', patternCoverage(pattern, rank.count)))
  for (const pair of pattern.repeats) {
    details.append(element('b', patternText(rank,pair)))
    for (const match of byMatch(pair.entries)) {
      const sets = [...match.sets].sort(([a],[b]) => a-b)
        .map(([n,items]) => t('Set ', 'Sæt ') + n + ' × ' + items.length)
      details.append(element('p', [dayText(match.date), t('Match ', 'Kamp ') + match.match,
        versus(match.opponent), ...sets].filter(Boolean).join(' · ')))
    }
  }
  return details
}

function renderInsights(entries) {
  const stats = analyse(entries)
  const patterns = filter.player ? repeatedPatterns(entries) : new Map()
  const {ranking, shotsByType, returns} = stats
  const played = entries.length - returns
  $('split').textContent = returns
    ? t(`${played} on our shots · ${returns} on missed returns`, `${played} på egne slag · ${returns} på missede returer`) : ''
  const top = ranking[0]
  const coach = $('coaching')
  coach.replaceChildren()
  $('ranking').replaceChildren()
  if (top) {
    const [cue, drill] = advice(coachingPattern({ranking, shotsByType}))
    const pattern = patterns.get(top.type)
    const pair = pattern?.repeats[0]
    // Include untagged errors in the denominator. Ties and smaller repeats
    // are still available in the breakdown under each category.
    const lead = pair && pair.entries.length > top.count / 2
    const head = element('div', undefined, 'eyebrow')
    const early = entries.length < 8
    const heading = early ? t('Early indication', 'Tidligt tegn')
      : lead ? t('Repeated pattern', 'Gentaget mønster') : t('Next set', 'Næste sæt')
    head.innerHTML = icon('target') + heading + ' · ' + errorLabel(top.type)
      + ' ' + top.count + '/' + entries.length + ' (' + top.percent + '%)'
    coach.append(head)
    if (early) coach.append(element('p', t(
      'Too few errors to be sure of a pattern. One idea to try for now.',
      'Der er for få fejl til at se et sikkert mønster. Her er en idé, I kan prøve.'
    ), 'caution'))
    let adviceBox = coach
    if (lead) {
      const headline = element('h3', patternText(top, pair))
      headline.id = 'repeatedPattern'
      const matches = byMatch(pair.entries)
      const sets = matches.reduce((count,m) => count + m.sets.size, 0)
      const spread = sets > 1 ? t(` Seen in ${sets} sets`, ` Set i ${sets} sæt`)
        + (matches.length > 1 ? t(` across ${matches.length} matches.`, ` i ${matches.length} kampe.`) : '.') : ''
      coach.append(headline,element('p',patternCoverage(pattern,top.count) + spread))
      adviceBox = element('details')
      adviceBox.append(element('summary', t('General cue and drill', 'Generelt råd og øvelse')))
      coach.append(adviceBox)
    }
    adviceBox.append(element('h3', cue), element('strong', t('Practice drill', 'Øvelse')), element('p', drill))
    for (const r of ranking) {
      const row = element('div', undefined, 'rank')
      const bar = element('div', undefined, 'bar')
      bar.append(element('div'))
      bar.firstChild.style.width = (100 * r.count / entries.length) + '%'
      row.append(element('strong', errorLabel(r.type)), element('b', r.count), element('span', r.percent + '%'), bar)
      const breakdown = shotBreakdown(shotsByType[r.type], r.count)
      if (breakdown) row.append(element('small', (isReturn(r.type) ? t('Incoming · ', 'Modtaget · ') : '') + breakdown))
      if (patterns.has(r.type)) row.append(patternDetails(r,patterns.get(r.type)))
      $('ranking').append(row)
    }
  } else {
    coach.append(element('h3', t('No errors in this view', 'Ingen fejl i denne visning')),
      element('p', t('Record an error or change the filters to see a coaching cue.', 'Registrér en fejl eller skift filtre for at få et råd.')))
    $('ranking').append(element('p', t('The most frequent error will appear first.', 'Den hyppigste fejl vises først.')))
  }

  $('heatMode').hidden = !returns || !played
  $('origins').onclick = () => renderHeat(stats, played, false)
  $('landings').onclick = () => renderHeat(stats, returns, true)
  renderHeat(stats, isReturn(top?.type) ? returns : played, isReturn(top?.type))
  renderTrends(entries, ranking.slice(0,3))
}

function renderHeat(stats, total, incoming) {
  const heat = incoming ? stats.landings : stats.heat
  const tagged = incoming ? stats.located : stats.tagged
  $('origins').setAttribute('aria-pressed', !incoming)
  $('landings').setAttribute('aria-pressed', incoming)
  $('heatTitle').textContent = incoming ? t('Where did missed returns land?', 'Hvor landede de missede returer?')
    : t('Where were shots played from?', 'Hvor blev slagene slået fra?')
  $('coverage').textContent = incoming
    ? t(`${tagged} of ${total} missed returns tagged`, `${tagged} af ${total} missede returer med placering`)
    : t(`${tagged} of ${total} errors tagged`, `${tagged} af ${total} fejl med placering`)
  $('mapped').hidden = incoming || !stats.mapped
  $('mapped').textContent = t(`${stats.mapped} estimated from the old court. Check these in History.`,
    `${stats.mapped} anslået fra den gamle bane. Se dem i Historik.`)
  const max = Math.max(...Object.values(heat))
  for (const el of $('heat').querySelectorAll('span')) {
    const {zone} = el.dataset
    const n = heat[zone]
    el.dataset.level = n ? Math.ceil(n / max * 4) : 0
    el.firstChild.textContent = zoneText(zone)
    el.lastChild.textContent = n
    el.title = zoneText(zone) + ' · ' + errorCount(n)
    el.setAttribute('aria-label', el.title)
  }
  $('legend').innerHTML = t('Fewer','Færre') + '<i></i><i></i><i></i><i></i>' + t('More','Flere')
}

function renderTrends(entries, leaders) {
  const trends = $('trends')
  trends.replaceChildren()
  if (!entries.length) {
    trends.textContent = t('No matches in this view.', 'Ingen kampe i denne visning.')
    return
  }
  const header = element('div', undefined, 'trend names')
  header.append(element('span', t('Match','Kamp')), ...leaders.map(r => element('span', errorLabel(r.type))))
  trends.append(header)
  const groups = byMatch(entries)
  const type = leaders[0].type
  let timesTop = 0
  for (const group of groups) {
    const {counts, ranking} = analyse(group.entries)
    if (counts[type] === ranking[0].count) timesTop++
    const row = element('div', undefined, 'trend')
    const name = element('strong', dayText(group.date) + ' · ' + t('Match ', 'Kamp ') + group.match
      + (group.opponent ? ' ' + versus(group.opponent) : '')
      + ' · ' + errorCount(group.entries.length))
    if (!filter.player) name.prepend(group.player + ' · ')
    row.append(name, ...leaders.map(({type}) => element('b', counts[type])))
    const sets = element('div', undefined, 'sets')
    for (const [num, items] of [...group.sets].sort(([a],[b]) => a-b)) {
      const details = analyse(items).ranking.map(r => errorLabel(r.type) + ' ' + r.count).join(' · ')
      sets.append(element('div', t('Set ','Sæt ') + num + ' (' + items.length + ') · ' + details))
    }
    row.append(sets)
    trends.append(row)
  }
  if (filter.player && groups.length > 1) {
    const lead = errorLabel(type)
    trends.prepend(element('p', t(
      `${lead} was the most frequent error in ${timesTop} of ${groups.length} matches, including ties.`,
      `${lead} var den hyppigste fejl i ${timesTop} af ${groups.length} kampe, inklusive delt førsteplads.`
    )))
  }
  trends.style.setProperty('--types', leaders.length)
}

function actionButton(symbol, title, action) {
  const button = element('button')
  button.title = title
  button.setAttribute('aria-label', title)
  button.innerHTML = icon(symbol)
  button.onclick = action
  return button
}

function renderLog(entries) {
  const log = $('log')
  log.replaceChildren()
  if (!entries.length) log.textContent = t('No errors in this view.', 'Ingen fejl i denne visning.')
  $('more').hidden = logLimit >= entries.length
  $('exportView').disabled = !entries.length
  for (const e of entries.slice(-logLimit).reverse()) {
    const row = element('div', undefined, 'entry')
    const details = element('div')
    const shot = e.incomingShot ? t('Incoming ', 'Modtaget ') + e.incomingShot : e.shot
    const title = [errorLabel(e.errorType), shot, e.player, versus(e.opponent)].filter(Boolean).join(' · ')
    const time = dayText(e.date) + ' · ' + timeText(e) + ' · ' + sessionText(e)
    details.append(element('strong', title), element('div', time))
    if (e.landingZone) details.append(element('div', zoneLabel(true) + ' · ' + zoneText(e.landingZone)))
    if (e.zone) details.append(element('div', t('From ', 'Fra ') + zoneText(e.zone)
      + (e.cell ? t(' · Estimated from ', ' · Anslået fra ') + e.cell : '')))
    row.append(details, actionButton('edit', t('Edit ', 'Ret ') + title, () => edit(e)),
      actionButton('trash', t('Delete ', 'Slet ') + title, () => {
        if (confirm(t('Delete this error?', 'Slet denne fejl?') + '\n' + title + '\n' + time)) {
          save({...data, entries:data.entries.filter(item => item.id !== e.id)})
        }
      }))
    log.append(row)
  }
}
$('more').onclick = () => { logLimit += 30; renderReview() }

function edit(entry) {
  $('editDate').value = entry.date
  $('editMatch').value = entry.match
  $('editSet').value = entry.set
  options('editPlayer', data.players.map(p => [p,p]), entry.player)
  const destination = () => ({
    player:$('editPlayer').value, date:$('editDate').value, match:Number($('editMatch').value)
  })
  const showOpponent = () => {
    const name = opponentFor(data, destination())
    $('editOpponent').hidden = !name
    $('editOpponent').textContent = t('Opponent · ', 'Modstander · ') + name
  }
  for (const id of ['editPlayer','editDate','editMatch']) $(id).oninput = showOpponent
  showOpponent()
  const types = errors.includes(entry.errorType) ? errors : [...errors, entry.errorType]
  options('editType', types.map(type => [type, errorLabel(type)]), entry.errorType)
  const none = ['', t('None','Ingen')]
  options('editShot', [none, ...shots.map(shot => [shot,shot])], shotOf(entry) || '')
  options('editZone', [none, ...zones.map(z => [z, zoneText(z)])], zoneOf(entry) || '')
  let incoming = isReturn(entry.errorType)
  const editLabels = () => {
    const type = $('editType').value
    if (incoming !== isReturn(type)) {
      $('editShot').value = ''
      $('editZone').value = ''
    }
    incoming = isReturn(type)
    // Older versions allowed tagging a serve fault. Keep existing tags editable.
    const fixedShot = isServe(type) && !(entry.errorType === type && entry.shot)
    if (fixedShot) $('editShot').value = ''
    $('editShot').parentElement.hidden = fixedShot
    $('editShotLabel').textContent = shotLabel(incoming)
    $('editZoneLabel').textContent = zoneLabel(incoming)
  }
  $('editType').onchange = editLabels
  editLabels()
  $('editor').showModal()
  $('editForm').onsubmit = event => {
    event.preventDefault()
    const errorType = $('editType').value
    const zone = $('editZone').value || null
    const shot = $('editShot').value || null
    const updated = {
      ...entry, ...destination(), set:Number($('editSet').value), errorType,
      outcome:errorType === entry.errorType ? entry.outcome : outcomeFor(errorType),
      cell:!incoming && zone === entry.zone ? entry.cell : null,
      shot:incoming ? null : shot, zone:incoming ? null : zone
    }
    if (incoming) Object.assign(updated, {incomingShot:shot, landingZone:zone})
    else {
      delete updated.incomingShot
      delete updated.landingZone
    }
    // Entry came from the review view. Opponents belong to matches, never to errors.
    delete updated.opponent
    save({...data, entries:data.entries.map(e => e.id === entry.id ? updated : e)})
    $('editor').close()
    if (!storageBlocked && !writeFailed) notice(t('Changes saved', 'Ændringer gemt'))
  }
}

function download(format, entries) {
  const json = format === 'json'
  const blob = new Blob([json ? JSON.stringify(data, null, 2) : csv(entries)],
    {type:json ? 'application/json' : 'text/csv;charset=utf-8'})
  const link = element('a')
  link.download = `shuttlelog-${localDay()}.${format}`
  link.href = URL.createObjectURL(blob)
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
$('backup').onclick = () => $('transfer').showModal()
$('json').onclick = () => download('json')
$('csv').onclick = () => download('csv', namedEntries(data))
$('exportView').onclick = () => download('csv', selectEntries(namedEntries(data), filter))
$('import').onclick = () => $('file').click()
$('file').onchange = async () => {
  const file = $('file').files[0]
  if (!file) return
  $('file').value = ''
  try {
    const backup = readData(await file.text())
    const merged = mergeData(data, backup)
    const added = merged.entries.length - data.entries.length
    const notes = merged.notes.length - data.notes.length
    const summary = errorCount(added) + ' · ' + notes + t(notes === 1 ? ' note' : ' notes', notes === 1 ? ' note' : ' noter')
    if (!confirm(t('Import new items?', 'Tilføj nye data?') + '\n' + summary)) return
    $('transfer').close()
    filter = {player:merged.session.player}
    save(merged)
    notice(t('Imported ', 'Indlæst · ') + summary)
  } catch (error) {
    if (error.message === 'Note conflict') {
      alert(t('This set already has a different note. Nothing imported.',
        'Sættet har allerede en anden note. Intet indlæst.'))
      return
    }
    if (error.message === 'Opponent conflict') {
      alert(t('The same player, date and match number have different opponents. Nothing imported.',
        'Samme spiller, dato og kampnummer har forskellige modstandere. Intet indlæst.'))
      return
    }
    alert(error.message === 'Conflict'
      ? t('An error with the same ID has different details. Nothing imported.', 'En fejl med samme ID er ændret. Intet indlæst.')
      : t('Choose a valid ShuttleLog JSON backup. Nothing imported.', 'Vælg en gyldig ShuttleLog JSON-fil. Intet indlæst.'))
  }
}
$('clear').onclick = () => {
  if (!confirm(t('Delete all players, errors and notes from this browser? Export JSON first to keep a copy.',
    'Slet alle spillere, fejl og noter i denne browser? Gem først JSON for at beholde en kopi.'))) return
  $('transfer').close()
  filter = {player:'Player 1'}
  save(emptyData())
}
for (const button of document.querySelectorAll('.close')) {
  button.onclick = () => button.closest('dialog').close()
}

function navigate(next) {
  page = next
  for (const button of document.querySelectorAll('nav button')) {
    if (button.dataset.page === page) button.setAttribute('aria-current','page')
    else button.removeAttribute('aria-current')
  }
  $('record').hidden = page !== 'record'
  $('review').hidden = page === 'record'
  if (page === 'record') {
    renderSession()
    renderRecord()
  } else {
    filter = {player:data.session.player}
    showFilters(false)
    preset(page === 'insights' ? 'current' : 'all')
  }
  window.scrollTo(0,0)
}

function translate() {
  document.documentElement.lang = language
  for (const el of document.querySelectorAll('[data-da]')) {
    el.dataset.en ??= el.textContent
    el.textContent = t(el.dataset.en, el.dataset.da)
  }
  for (const code of ['da','en']) $(code).setAttribute('aria-pressed', language === code)
  for (const button of document.querySelectorAll('.close')) button.setAttribute('aria-label', t('Close','Luk'))
  label('player', t('Switch or rename player','Skift eller omdøb spiller'))
  label('date', t('Match date','Kampdato'))
  label('addPlayer', t('Add player','Tilføj spiller'))
  label('filterPlayer', t('Filter by player','Filtrér efter spiller'))
  label('matchMinus', t('Previous match','Forrige kamp'))
  label('matchPlus', t('Next match','Næste kamp'))
  label('setMinus', t('Previous set','Forrige sæt'))
  label('setPlus', t('Next set','Næste sæt'))
  renderStatus()
  buildKeys()
  renderSession()
  if (page === 'record') renderRecord()
  else renderReview()
}

for (const code of ['en','da']) {
  $(code).onclick = () => {
    language = code
    try { localStorage.setItem('shuttlelog.language', code) } catch { /* session only */ }
    translate()
  }
}
for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon)
for (const button of document.querySelectorAll('nav button')) button.onclick = () => navigate(button.dataset.page)
buildCourt('court')
buildCourt('heat')
translate()

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => {
    offlineReady = true
    renderStatus()
  }).catch(() => renderStatus())
}
