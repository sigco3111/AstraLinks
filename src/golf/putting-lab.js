import { koName } from './ko.js'
import { bearing, distance } from './course.js'
import { newRound } from './round.js'
import { greenRead, offsetInches, practiceGreen, starts } from './green-read.js'

const $ = id => document.getElementById(id)
const labels = {
  cupUp: "컵을 위로",
  feet: "거리를 피트로 표시",
  rise: "고도 차이",
  grade: "전체 경사",
  breaks: "구간별 경사",
  offset: "조준 오차",
  fine: "0.5°씩 조준",
  arrows: "내리막 화살표",
  motion: "화살표 애니메이션",
  contrast: "경사 강조",
  contours: "등고선",
  line: "홀컵까지 직선 표시",
}
const storageKey = 'astralinks.puttingHud.v1'
const signed = (n, precision = 0) => {
  const value = Math.abs(n).toFixed(precision)
  return +value ? (n > 0 ? '+' : '−') + value : value
}
const metric = (label, value) => '<span><small>' + label + '</small><strong>' + value + '</strong></span>'

// Share preferences across all local rounds, including anonymous play. Import
// previous lab options and the standalone Cup up choice only on first use.
export function loadPreferences(storage, reduced) {
  const settings = Object.fromEntries(Object.keys(labels).map(key => [key, key !== 'motion' || !reduced]))
  const prefs = { settings, index: 0, low: false }
  try {
    const current = storage.getItem(storageKey)
    const saved = JSON.parse(current ?? storage.getItem('astralinks.puttingLab.v1'))
    for (const key in settings) if (typeof saved?.[key] === 'boolean') settings[key] = saved[key]
    if (!current && typeof saved?.cupUp !== 'boolean' && storage.getItem('astralinks.putting.cupUp') === 'false')
      settings.cupUp = false
    if (Number.isInteger(saved?.index) && starts[saved.index]) prefs.index = saved.index
    prefs.low = saved?.low === true
  } catch {}
  return prefs
}

export function puttingHud(redraw) {
  const game = $('game')
  let storage
  try { storage = window.localStorage } catch {}
  const prefs = loadPreferences(storage, matchMedia('(prefers-reduced-motion: reduce)').matches)
  const { settings } = prefs
  let inLab = false
  game.insertAdjacentHTML('beforeend', `
    <aside id="labPanel" aria-label="퍼팅 조작" hidden>
      <div id="labStarts" hidden>
        <small>퍼팅 연습장 <b id="spotCount"></b></small>
        <h2>크랜베리 습지</h2>
        <div class="spot-row">
          <select id="spot" aria-label="퍼팅 시작 위치"></select>
          <button id="labReset" title="조준과 성공 횟수 초기화" aria-label="조준과 성공 횟수 초기화">↺</button>
        </div>
      </div>
      <div class="lab-actions">
        <button id="labSettings" aria-controls="labOptions" aria-expanded="false">화면 표시 설정</button>
        <button id="lowView" aria-pressed="false" title="공 바로 뒤에서 그린을 봅니다">낮은 시점</button>
      </div>
      <div id="labOptions" hidden>
        <div class="lab-presets"><small>표시 항목</small><button id="labAll">모두 켜기</button><button id="labNone">모두 끄기</button></div>
        <div id="labSwitches"></div>
        <p>화살표는 내리막을 가리킵니다. 등고선 간격은 2인치입니다.</p>
      </div>
    </aside>
    <div id="labFeedback" role="status" hidden></div>`)
  game.querySelector('.shot-info').insertAdjacentHTML('beforeend', `<div id="greenRead" hidden>
    <div id="labMetrics"></div>
    <div id="labBreak" aria-label="옆으로 흐르는 경사"></div>
    <div id="labOffset" title="홀컵과 같은 거리에서 조준선이 얼마나 벗어났는지 표시합니다"></div>
  </div>`)
  function save() {
    try { storage.setItem(storageKey, JSON.stringify({ ...settings, index: prefs.index, low: prefs.low })) } catch {}
  }
  const switches = $('labSwitches')
  function syncButtons() {
    for (const button of switches.children)
      button.setAttribute('aria-pressed', String(settings[button.dataset.option]))
    $('lowView').setAttribute('aria-pressed', String(prefs.low))
  }
  function apply() {
    save()
    syncButtons()
    redraw()
  }
  for (const [key, label] of Object.entries(labels)) {
    const button = document.createElement('button')
    button.dataset.option = key
    button.textContent = label
    button.onclick = () => {
      settings[key] = !settings[key]
      if ((key === 'motion' || key === 'contrast') && settings[key]) settings.arrows = true
      if (key === 'arrows' && !settings.arrows) settings.motion = settings.contrast = false
      apply()
    }
    switches.append(button)
  }
  syncButtons()
  $('labPanel').addEventListener('click', event => {
    if (event.detail && event.target.closest('button')) $('swing').focus({ preventScroll: true })
  })
  const spot = $('spot')
  starts.forEach(({ name, feet }, i) => spot.add(new Option(koName(name) + ' · ' + feet + "피트", i)))
  function expand(open) {
    $('labPanel').hidden = !inLab && !open
    $('labOptions').hidden = !open
    $('labSettings').setAttribute('aria-expanded', String(open))
    $('puttingOptions').setAttribute('aria-expanded', String(open))
  }
  $('puttingOptions').onclick = $('labSettings').onclick = () => expand($('labOptions').hidden)
  $('lowView').onclick = () => {
    prefs.low = !prefs.low
    if (matchMedia('(max-width: 800px), (max-height: 700px)').matches) expand(false)
    apply()
  }
  for (const id of ['labAll', 'labNone']) $(id).onclick = () => {
    for (const key in settings) settings[key] = id === 'labAll'
    apply()
  }
  return {
    settings,
    get low() { return prefs.low },
    enterLab(restart, start) {
      inLab = true
      game.classList.add('putting-lab')
      $('labStarts').hidden = false
      const requested = starts.findIndex(s => s.name.toLowerCase().replaceAll(' ', '-') === start)
      if (requested >= 0) prefs.index = requested
      spot.value = String(prefs.index)
      spot.onchange = () => {
        prefs.index = Number(spot.value)
        const url = new URL(location.href)
        if (url.searchParams.has('start')) {
          url.searchParams.delete('start')
          history.replaceState(history.state, '', url)
        }
        restart()
        spot.blur()
      }
      $('labReset').onclick = () => restart()
      expand(matchMedia('(min-width: 1040px) and (min-height: 810px)').matches)
      return puttingLab(prefs, save)
    },
    controls(putting, locked) {
      $('puttingOptions').hidden = inLab || !putting
      $('puttingOptions').disabled = locked
      $('labPanel').inert = locked
      if (!putting || (locked && (!inLab || matchMedia('(max-width: 800px), (max-height: 700px)').matches)))
        expand(false)
    },
    show(hole, ball, aim, height, stroke) {
      const { feet, inches, grade, breaks } = greenRead(ball, hole.pin, height)
      $('labMetrics').innerHTML =
        metric(inLab ? "거리" : "타수 " + stroke, settings.feet ? +feet.toFixed(1) + "피트" : (feet / 3).toFixed(1) + "야드") +
        (settings.rise ? metric("고도 차이", signed(inches) + "인치") : '') +
        (settings.grade ? metric("경사", signed(grade, 1) + '%') : '')
      $('labBreak').hidden = !settings.breaks
      $('labBreak').innerHTML = breaks.map((n, i) => metric(["시작", "중간", "홀컵"][i],
        (Math.abs(n) < 0.05 ? '' : n < 0 ? '← ' : '→ ') + Math.abs(n).toFixed(1) + '%')).join('')
      const offset = offsetInches(feet, aim - bearing(ball, hole.pin))
      $('labOffset').hidden = !settings.offset
      $('labOffset').innerHTML = metric("조준 오차", offset === null ? "방향 벗어남" :
        Math.abs(offset) < 0.05 ? "중앙" : Math.abs(offset).toFixed(1) + "인치 " + (offset < 0 ? "왼쪽" : "오른쪽"))
    },
    exit() {
      inLab = false
      expand(false)
      $('labStarts').hidden = $('labFeedback').hidden = $('greenRead').hidden = true
      game.classList.remove('putting-lab', 'putting-read')
    },
  }
}

function puttingLab(prefs, save) {
  const course = { name: 'Putting Lab', holes: [practiceGreen], practice: 4 }
  let tries, made
  return {
    course,
    begin(previous) {
      const round = newRound(course)
      const start = starts[prefs.index]
      round.wind = { heading: 0.8, mph: 6 }
      round.players[0].ball = { ...start.ball }
      round.players[0].strokes = practiceGreen.par - 1
      if (!previous) {
        tries = made = 0
        $('labFeedback').hidden = true
        $('spotCount').textContent = (prefs.index + 1) + ' / ' + starts.length
        save()
      } else {
        tries++
        const success = previous.players[0].done
        if (success) made++
        const gap = distance(previous.players[0].ball, practiceGreen.pin) * 36
        const result = success ? "성공!" : (gap < 36 ? Math.round(gap) + "인치" : (gap / 12).toFixed(1) + "피트") + " 남음"
        $('labFeedback').textContent = result + '   ·   ' + made + "회 성공 / " + tries + "회 시도"
        $('labFeedback').hidden = false
      }
      return round
    },
  }
}
