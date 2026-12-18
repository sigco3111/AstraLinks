import { koName } from './ko.js'
import { assetUrl } from './asset-url.js'
import './clubhouse.css'
import {
  tideline,
  tidelineBack,
  tidelineFull,
  coastalNine,
  distance,
  holeNumber,
  rankedCourses,
} from './course.js'
import { holeArt } from './hole-art.js'
import { drawMap } from './map.js'

const $ = (id) => document.getElementById(id)
const number = (n) => String(n).padStart(2, '0')
const yards = (h) => Math.round(distance(h.tee, h.pin))
function stats({ holes }) {
  const par = holes.reduce((a, h) => a + h.par, 0)
  const total = holes.reduce((a, h) => a + yards(h), 0)
  return [
    holes.length + '홀',
    "파 " + par,
    total.toLocaleString('en-US') + "야드",
  ].join('   •   ')
}
const tips = {
  stormbreak: "화강암 틈 위로 공을 띄우거나, 햇살이 드는 왼쪽 경사면에 떨어뜨려 핀 쪽으로 굴리세요.",
  narrows: "만을 넘겨 바깥쪽 단에 올리거나, 내륙 능선을 돌아 롱 아이언으로 공략하세요.",
  quarry: "도로가 내륙으로 꺾이는 곳에서 바위 틈 사이로 높이 드라이브하세요.",
  bog: "두 번째 샷은 물이 찬 크랜베리 밭 사이의 마른 둑길로 굴리세요.",
  kettle: "가문비나무 아래 바람이 잦아드는 오목한 지형에 아이언 샷을 떨어뜨리세요.",
  hayfield: "돌담을 넘겨 항구로 이어지는 숨은 내리막을 타세요.",
  breakwater: "항구가 내려다보이는 곳에서 나무 사이로 드라이브하며 대서양 바람을 계산하세요.",
  keeper: "등대지기 오두막을 피해 줄무늬 등대의 육지 쪽으로 휘는 샷을 치세요.",
  home: "높은 안부에서 출발해 두 번째 샷으로 물길을 넘겨 클럽하우스 앞 그린을 노리세요.",
  landing: "작은 만을 가로질러 짧은 웨지 샷을 남기거나, 선착장 위쪽 넓은 길로 돌아가세요.",
  ebb: "습지의 굴곡을 따라가거나 두 번째 샷으로 물길을 건너세요.",
  cathedral: "해변 안쪽을 겨냥해 절벽 아래 기울어진 페어웨이에 공을 남기세요.",
  whale: "드라이버로 내리막을 타거나, 능선을 따라 웨지를 쓰기 좋은 거리에 끊어 치세요.",
  bellows: "협곡 너머 넓은 왼쪽에 안전하게 떨어뜨리거나 파도 옆 핀을 직접 노리세요.",
  blowdown: "가문비나무 사이 굽은 구간을 넘겨 공터로 향하는 길을 여세요.",
  staircase: "첫 내리막을 탄 뒤 계단식 지형으로 돌거나 골짜기를 바로 넘기세요.",
  glass: "가까운 단에 공을 떨어뜨리거나 웅덩이처럼 낮은 지형을 지나 핀 쪽으로 굴리세요.",
  lastlight: "만을 따라 바짝 붙이면 클럽하우스 쪽으로 향하는 두 번째 샷이 짧아집니다.",
}
function routeCard(course) {
  const card = $('routeCard')
  $('routeTitle').textContent = koName(course.name)
  const body = card.querySelector('tbody')
  const foot = card.querySelector('tfoot')
  body.replaceChildren()
  foot.replaceChildren()
  function row(section, label, par, length, text) {
    const tr = section.insertRow()
    const title = document.createElement('th')
    title.scope = 'row'
    title.textContent = label
    tr.append(title)
    for (const value of [par, length, text]) tr.insertCell().textContent = value
  }
  let par = 0,
    total = 0
  for (const [i, h] of course.holes.entries()) {
    row(body, number(holeNumber(course, i)) + '\u00a0 ' + koName(h.name), h.par, yards(h), tips[h.layout])
    par += h.par
    total += yards(h)
  }
  const count = course.holes.length
  const label = course === tideline ? "헤드랜드 구간" : course === tidelineBack ? "대서양 구간" : "합계"
  row(
    foot,
    label,
    par,
    total.toLocaleString('en-US'),
    count + '홀' + " 플레이 가능",
  )
  card.showModal()
  card.scrollTop = 0
}
// A course owns one poster. Its playable routes keep their original IDs
// for rankings, saved rounds, challenges and direct links.
const links = {
  name: tideline.name,
  art: assetUrl('art/stormbreak-cove.webp'),
  routes: [{ id: 'tideline', label: "전반 9홀", course: tideline, preview: holeArt }],
}
if (tidelineBack.holes.length)
  links.routes.push({
    id: 'back',
    label: "후반 9홀",
    course: tidelineBack,
    practiceOnly: !rankedCourses.has('back'),
    art: holeArt(tidelineBack.holes.find((h) => h.layout === 'bellows') ?? tidelineBack.holes[0]),
    preview: holeArt,
  })
if (rankedCourses.has('full'))
  links.routes.push({
    id: 'full',
    label: "전체 18홀",
    course: tidelineFull,
    art: holeArt(tidelineFull.holes.at(-1)),
    preview: holeArt,
    combined: true,
  })
function courseCard(source) {
  const { id, course } = source
  const card = { name: course.name, art: assetUrl('art/tideline-links.webp'), routes: [source] }
  if (course.holes.length === 18) {
    // Both nine-hole views keep a reference to the whole course for editing.
    const nine = (start) => ({ ...course, firstHole: start + 1, holes: course.holes.slice(start, start + 9) })
    card.routes = [
      { id: id + '/front', label: "전반 9홀", course: nine(0), source },
      { id: id + '/back', label: "후반 9홀", course: nine(9), source },
      { id, label: "전체 18홀", course, combined: true },
    ]
  }
  return card
}
const catalog = [links, courseCard({ id: 'stock', course: coastalNine })]

export function clubhouse(library, onSelect, onRanked) {
  const chooser = $('chooser')
  const mode = $('courseMode')
  const ranked = new Option("랭킹 플레이", 'playRanked')
  if (!$('rankings').hidden) mode.add(ranked)
  if ($('lan')) mode.add(new Option("친구와 플레이", 'lan'))
  const actions = Array.from(document.querySelectorAll('.arcade-list button'))
  let entries,
    selected,
    holeIndex,
    index,
    practice,
    active = 0
  const current = () => selected.source ?? selected
  const selectedIndex = () => entries.findIndex((entry) => entry.routes.includes(selected))
  const preferred = (routes) => (routes.includes(selected) ? selected : routes[0])
  function restore() {
    const { course, art, preview, label } = selected,
      entry = entries[selectedIndex()],
      h = course.holes[holeIndex]
    const practiceNumber = h && holeNumber(course, holeIndex)
    $('selectionMode').textContent = h
      ? "연습   /   홀 " + number(practiceNumber)
      : label
        ? "선택한 코스   /   " + label
        : "선택한 코스"
    $('selectionName').textContent = h ? koName(h.name) : koName(entry.name)
    $('details').textContent = h
      ? "파 " + h.par + '   •   ' + yards(h) + "야드   •   " + koName(course.name)
      : stats(course)
    $('vista').style.backgroundImage = 'url("' + (h && preview ? preview(h) : (art ?? entry.art)) + '")'
    $('routing').hidden = !preview
    $('playRanked').hidden = $('rankings').hidden || Boolean(h) || !rankedCourses.has(selected.id)
    if (actions[active].hidden) highlight(0)
    $('soloLabel').textContent = h
      ? h.layout === 'stormbreak'
        ? "스톰브레이크 플레이"
        : "혼자 연습"
      : "빠른 플레이"
    onSelect(h ? { name: course.name, practice: practiceNumber, holes: [h] } : course)
  }
  function load(id, layout) {
    entries = [...catalog, ...library().map(courseCard)]
    if (layout) id = tidelineBack.holes.some((h) => h.layout === layout) ? 'back' : 'tideline'
    selected = entries.flatMap((entry) => entry.routes).find((route) => route.id === id) ?? links.routes[0]
    holeIndex = layout ? selected.course.holes.findIndex((h) => h.layout === layout) : -1
    if (selected.practiceOnly && holeIndex === -1) holeIndex = 0
    restore()
  }
  function choose(route, i = -1) {
    selected = route
    holeIndex = i
    chooser.close()
    $('message').textContent = ''
    restore()
    // Only an explicit choice starts play. Loading or restoring a round also calls restore().
    if (mode.value === ranked.value) onRanked(route.id)
    else $(mode.value).click()
  }
  function routeButtons(group, routes, active, select) {
    group.replaceChildren(
      ...routes.map((route) => {
        const button = document.createElement('button')
        button.textContent = route.label ?? "코스 플레이 ▸"
        button.value = route.id
        if (practice) button.setAttribute('aria-pressed', String(route === active))
        else if (route === active) button.setAttribute('aria-current', 'true')
        button.onclick = () => select(route)
        return button
      }),
    )
  }
  function showCourse(step) {
    const { name, art, routes } = entries[index]
    const playable = routes.filter((route) => !route.practiceOnly)
    const active = preferred(playable)
    ranked.disabled = !playable.every((route) => rankedCourses.has(route.id))
    if (ranked.disabled && mode.value === ranked.value) mode.value = 'solo'
    $('poster').style.backgroundImage = 'url("' + art + '")'
    $('coursePosition').textContent = "코스  " + number(index + 1) + ' / ' + number(entries.length)
    $('courseTitle').textContent = koName(name)
    $('courseStats').textContent = stats((playable.find((route) => route.combined) ?? active).course)
    routeButtons($('courseRoutes'), playable, active, choose)
    $('courseDots').replaceChildren(
      ...entries.map(({ name, art }, i) => {
        const btn = document.createElement('button')
        btn.setAttribute('aria-label', koName(name))
        btn.setAttribute('aria-current', String(i === index))
        const thumb = document.createElement('img'),
          label = document.createElement('span')
        thumb.src = art
        thumb.alt = ''
        label.textContent = koName(name)
        btn.append(thumb, label)
        btn.onclick = () => {
          const delta = i - index
          index = i
          showCourse(delta)
          $('poster').focus()
        }
        return btn
      }),
    )
    const rail = $('courseDots'),
      thumb = rail.children[index]
    rail.scrollLeft = thumb.offsetLeft - rail.offsetLeft - (rail.clientWidth - thumb.offsetWidth) / 2
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      $('poster').animate(
        [
          { opacity: 0.6, transform: 'translateX(' + Math.sign(step) * 4 + '%) scale(.98)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 200 },
      )
  }
  function showHoles() {
    const { name, routes } = entries[index]
    const nines = routes.filter((route) => !route.combined)
    $('practiceName').textContent = koName(name)
    const group = $('practiceRoutes')
    group.hidden = nines.length < 2
    const active = preferred(nines)
    routeButtons(group, nines, active, (route) => {
      for (const btn of group.children) btn.setAttribute('aria-pressed', String(btn.value === route.id))
      showTiles(route)
    })
    showTiles(active)
  }
  function showTiles(route) {
    const { course, preview } = route
    $('choices').replaceChildren(
      ...course.holes.map((h, i) => {
        const b = document.createElement('button')
        if (preview) b.style.backgroundImage = 'url("' + preview(h) + '")'
        else {
          const plan = document.createElement('canvas')
          plan.width = 155
          plan.height = 190
          drawMap(plan, h)
          b.append(plan)
        }
        const badge = document.createElement('span'),
          name = document.createElement('strong'),
          line = document.createElement('small')
        badge.textContent = number(holeNumber(course, i))
        name.textContent = koName(h.name)
        line.textContent = "파 " + h.par + '  •  ' + yards(h) + "야드"
        b.append(badge, name, line)
        b.setAttribute('aria-pressed', String(route === selected && holeIndex === i))
        b.onclick = () => choose(route, i)
        return b
      }),
    )
  }
  function cycle(step) {
    index = (index + step + entries.length) % entries.length
    if (practice) showHoles()
    else showCourse(step)
  }
  function open(isPractice, initialMode = 'solo') {
    practice = isPractice
    mode.value = initialMode
    $('openLab').hidden = !practice
    mode.hidden = practice || mode.options.length === 1
    index = selectedIndex()
    $('chooseTitle').textContent = practice ? "연습" : "코스 선택"
    $('carousel').hidden = practice
    $('practiceRoutes').hidden = true
    $('practiceCourse').hidden = $('choices').hidden = !practice
    if (!chooser.open) chooser.showModal()
    cycle(0)
    const tile = $('choices').children[Math.max(holeIndex, 0)]
    ;(practice ? tile : $('poster')).focus()
  }
  $('routing').onclick = () => routeCard(selected.course)
  $('courses').onclick = () => open(false)
  $('playRanked').onclick = () => open(false, ranked.value)
  $('practice').onclick = () => open(true)
  $('closeChoices').onclick = () => chooser.close()
  $('previous').onclick = $('prevCourse').onclick = () => cycle(-1)
  $('next').onclick = $('nextCourse').onclick = () => cycle(1)
  let swipe
  $('poster').onpointerdown = (e) => {
    if (e.target.closest('button')) return
    swipe = e.clientX
    $('poster').setPointerCapture(e.pointerId)
  }
  $('poster').onpointerup = (e) => {
    if ($('poster').hasPointerCapture(e.pointerId) && Math.abs(e.clientX - swipe) > 42)
      cycle(e.clientX < swipe ? 1 : -1)
  }
  $('poster').onclick = (e) => {
    if (!e.target.closest('button') && Math.abs(e.clientX - swipe) <= 42)
      $('courseRoutes').querySelector('[aria-current]').click()
  }
  chooser.onkeydown = (e) => {
    if (e.target === mode) return
    if (e.target === $('poster') && ['Enter', ' '].includes(e.key)) {
      e.stopPropagation()
      e.preventDefault()
      $('courseRoutes').querySelector('[aria-current]').click()
      return
    }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    const tiles = Array.from($('choices').children)
    const i = tiles.indexOf(document.activeElement)
    const dx = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    const group = e.target.closest('.route-options')
    if (group && dx) {
      const buttons = Array.from(group.children)
      buttons[(buttons.indexOf(e.target) + dx + buttons.length) % buttons.length].focus()
    } else if (!practice && e.key === 'ArrowDown') {
      $('courseRoutes').querySelector('[aria-current]').focus()
    } else if (!practice && e.key === 'ArrowUp') {
      $('poster').focus()
    } else if (practice && group && e.key === 'ArrowDown') {
      tiles[0].focus()
    } else if (practice && i >= 0) {
      const columns = getComputedStyle($('choices')).gridTemplateColumns.split(' ').length
      if (e.key === 'ArrowUp' && i < columns && !$('practiceRoutes').hidden) {
        $('practiceRoutes').querySelector('[aria-pressed=true]').focus()
        e.preventDefault()
        return
      }
      const delta = dx || (e.key === 'ArrowUp' ? -columns : columns)
      tiles[(i + delta + tiles.length) % tiles.length].focus()
    } else if (dx) {
      cycle(dx)
      if (!practice) $('poster').focus()
    }
    e.preventDefault()
  }
  function highlight(i, focus = false) {
    active = (i + actions.length) % actions.length
    actions.forEach((el, j) => el.classList.toggle('lit', active === j))
    if (focus) actions[active].focus({ preventScroll: true })
  }
  actions.forEach((btn, i) => {
    btn.onpointermove = btn.onfocus = () => highlight(i)
  })
  highlight(0)
  document.addEventListener('keydown', (e) => {
    if ($('lobby').hidden || document.querySelector('dialog[open]') || e.altKey || e.metaKey || e.ctrlKey)
      return
    if (e.key === 'Enter' && actions.includes(document.activeElement)) {
      e.preventDefault()
      if (!e.repeat) actions[active].click()
      return
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const step = e.key === 'ArrowDown' ? 1 : -1
      let next = active
      do next = (next + step + actions.length) % actions.length
      while (actions[next].hidden)
      highlight(next, true)
    } else if (e.key === 'Enter' && !e.repeat && document.activeElement === document.body) {
      e.preventDefault()
      actions[active].click()
    }
  })
  return { load, restore, current }
}
