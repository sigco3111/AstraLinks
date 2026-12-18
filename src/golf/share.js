import { koName } from './ko.js'
import { tidelineFull, rankedCourses } from './course.js'
import { holeArt } from './hole-art.js'

const scoreText = (score, par) =>
  score === 1
    ? "홀인원"
    : (["앨버트로스", "이글", "버디", "파", "보기", "더블 보기"][score - par + 3] ??
      (score === par ? "이븐 파" : (score > par ? '+' : '') + (score - par)))

// Leave the invitation fragment, player credentials and session state behind.
export function scoreLink(course, round, date, origin = location.origin, basePath = '/') {
  const url = new URL(basePath, origin)
  const hole = course.holes[0]
  const layout = tidelineFull.holes.find((h) => h.layout === hole.layout)?.layout
  if (date) url.searchParams.set('daily', date)
  else if (course.holes.length === 1 && layout) {
    url.searchParams.set('practice', layout)
    url.searchParams.set('wind', [round.wind.mph, round.wind.heading].join(','))
    url.searchParams.set('beat', round.players[0].scores[0])
  } else if (round.winds?.length === course.holes.length) {
    const id = [...rankedCourses].find(([, c]) =>
      c.name === course.name && c.holes.length === course.holes.length,
    )?.[0]
    if (!id) return url.href
    if (id !== 'tideline') url.searchParams.set('course', id)
    url.searchParams.set('wind', round.winds.map((w) => w.mph + ',' + w.heading).join('~'))
    url.searchParams.set(
      'beat',
      round.players[0].scores.reduce((a, b) => a + b, 0),
    )
  }
  return url.href
}
export function sharedWind(params, count = 1) {
  const raw = params.get('wind')
  if (!raw || raw.length > 32 * count) return
  const winds = raw.split('~').map((pair) => {
    const [mph, heading] = pair.split(',').map(Number)
    return { mph, heading }
  })
  if (
    winds.length === count &&
    winds.every(
      ({ mph, heading }) =>
        Number.isInteger(mph) && mph >= 5 && mph <= 18 && heading >= 0 && heading <= Math.PI * 2,
    )
  )
    return winds
}
function drawCard(image, title, subtitle, score) {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 630
  const ctx = canvas.getContext('2d')
  const scale = Math.max(1200 / image.width, 630 / image.height)
  const w = image.width * scale,
    h = image.height * scale
  ctx.drawImage(image, (1200 - w) / 2, (630 - h) / 2, w, h)
  const fade = ctx.createLinearGradient(0, 0, 980, 0)
  fade.addColorStop(0, '#032a32')
  fade.addColorStop(0.6, '#032a32b0')
  fade.addColorStop(1, '#032a3200')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 1200, 630)
  ctx.fillStyle = '#ffcf63'
  ctx.fillRect(60, 65, 70, 7)
  ctx.font = 'italic 800 46px "Barlow Condensed", "Noto Sans KR Variable"'
  ctx.fillText("ASTRALINKS   /   해안 골프", 60, 135)
  ctx.fillStyle = '#fff6d7'
  ctx.font = 'italic 800 98px "Barlow Condensed", "Noto Sans KR Variable"'
  ctx.fillText(title.toUpperCase(), 58, 285, 1060)
  ctx.font = '34px "Space Mono", "Noto Sans KR Variable"'
  ctx.fillText(subtitle, 62, 352, 1060)
  ctx.fillStyle = '#ffcf63'
  ctx.font = 'italic 800 92px "Barlow Condensed", "Noto Sans KR Variable"'
  ctx.fillText(score.toUpperCase(), 60, 535, 1060)
  return canvas
}

export function addSharing(wrap, course, round, date) {
  const player = round.players[0]
  const total = player.scores.reduce((a, b) => a + b, 0)
  const par = course.holes.reduce((a, h) => a + h.par, 0)
  const single = course.holes.length === 1
  const title = koName(single ? course.holes[0].name : course.name)
  const subtitle =
    (date ? "오늘의 홀  /  " + date : single ? "1홀" : course.holes.length + "홀") +
    "  ·  파 " +
    par
  const result =
    total + '타' + '  ·  ' + scoreText(total, par)
  const url = scoreLink(course, round, date, import.meta.env.VITE_SHARE_ORIGIN || location.origin,
    new URL(import.meta.env.BASE_URL, location.href).pathname)
  const text = '⛳ AstraLinks • ' + title + '\n' + subtitle + '\n' + result + "\n제 기록에 도전해 보세요!"
  const toolbar = document.createElement('div')
  toolbar.className = 'share-actions'
  const button = (label, fn) => {
    const b = document.createElement('button')
    b.textContent = label
    b.onclick = fn
    toolbar.append(b)
  }
  const note = document.createElement('p')
  note.setAttribute('role', 'status')
  note.className = 'share-status'
  button(navigator.share ? "기록 공유" : "기록 복사", async () => {
    try {
      if (navigator.share) await navigator.share({ title: 'AstraLinks', text, url })
      else {
        await navigator.clipboard.writeText(text + '\n' + url)
        note.textContent = "기록과 링크를 복사했습니다."
      }
    } catch (e) {
      if (e.name === 'AbortError') return
      const copy = document.createElement('textarea')
      copy.readOnly = true
      copy.value = text + '\n' + url
      copy.setAttribute('aria-label', "기록과 링크를 복사하세요")
      note.replaceChildren(copy)
      copy.select()
    }
  })
  button("스코어카드 저장", async () => {
    try {
      const image = new Image()
      image.src = holeArt(course.holes[round.hole])
      await Promise.all([image.decode(), document.fonts.load('800 98px "Noto Sans KR Variable"', title + subtitle + result + '해안 골프')])
      const a = document.createElement('a')
      a.download = 'AstraLinks-' + (date || 'scorecard') + '.png'
      a.href = drawCard(image, title, subtitle, result).toDataURL('image/png')
      a.click()
    } catch {
      note.textContent = "카드를 저장하지 못했습니다. 대신 기록을 공유해 보세요."
    }
  })
  wrap.append(toolbar, note)
}
