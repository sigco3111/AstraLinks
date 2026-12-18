import { koName } from './ko.js'
import './scorecard.css'
import { distance, holeNumber } from './course.js'
import { holeArt } from './hole-art.js'

const sum = (values) => values.reduce((a, b) => a + b, 0)
const relative = (n) => (n === 0 ? 'E' : n > 0 ? '+' + n : '−' + Math.abs(n))
const yards = (h) => Math.round(distance(h.tee, h.pin))
const number = (n) => String(n).padStart(2, '0')
function result(strokes, par) {
  if (strokes === 1) return "홀인원"
  const n = strokes - par
  return (
    ["앨버트로스", "이글", "버디", "파", "보기", "더블 보기", "트리플 보기"][n + 3] ??
    relative(n)
  )
}

export function scorecard(course, round) {
  const { holes } = course
  const { players, hole, stage } = round
  const current = holes[hole]
  const practice = holes.length === 1 && Number.isInteger(course.practice)
  const done = stage === 'finished'
  const totals = players.map((p) => sum(p.scores))
  const par = sum(holes.slice(0, hole + 1).map((h) => h.par))
  const wrap = document.createElement('div')
  wrap.className = 'score-lines'
  const art = holeArt(current)

  const summary = document.createElement('div')
  summary.className = 'card-summary'
  const label = document.createElement('span')
  label.textContent = done
    ? (practice ? "연습" : holes.length + '홀') +
      "  ·  파 " +
      par
    : "홀 " +
      number(holeNumber(course, hole)) +
      "  ·  파 " +
      current.par +
      '  ·  ' +
      yards(current) +
      "야드"
  const outcome = document.createElement('strong')
  outcome.textContent =
    players.length === 1
      ? done
        ? totals[0] + '타'
        : result(players[0].scores[hole], current.par)
      : done
        ? totals[0] === totals[1]
          ? "무승부"
          : "플레이어 " + (totals[0] < totals[1] ? 1 : 2) + " 승리"
        : players.map((player, i) => 'P' + (i + 1) + '  ' + player.scores[hole]).join('   /   ')
  summary.append(label, outcome)
  wrap.append(summary)

  for (let start = 0; start < holes.length; start += 9) {
    const group = holes.slice(start, start + 9)
    const table = document.createElement('table')
    table.setAttribute('aria-label', "스코어카드 · " + koName(course.name))
    function row(title, values, total) {
      const tr = table.insertRow()
      const heading = document.createElement('th')
      heading.scope = 'row'
      heading.textContent = title
      tr.append(heading)
      for (const [i, value] of [...values, total].entries()) {
        const cell = document.createElement(title === "홀" ? 'th' : 'td')
        if (title === "홀") cell.scope = 'col'
        if (i < group.length && start + i === hole) cell.className = 'played'
        if (value instanceof Node) cell.append(value)
        else cell.textContent = value ?? '–'
        tr.append(cell)
      }
    }
    const pars = group.map((h) => h.par)
    row(
      "홀",
      group.map((_, i) => holeNumber(course, start + i)),
      holes.length <= 9 ? "합계" : start ? "후반" : "전반",
    )
    row("파", pars, sum(pars))
    players.forEach((p, index) => {
      const scores = p.scores.slice(start, start + group.length)
      const marks = group.map((h, i) => {
        const score = scores[i]
        if (!score) return
        const mark = document.createElement('span')
        mark.textContent = score
        mark.className = score < h.par ? 'under' : score > h.par ? 'over' : ''
        if (Math.abs(score - h.par) >= 2) mark.classList.add('double')
        mark.title = koName(h.name) + ' · ' + result(score, h.par)
        return mark
      })
      row(
        players.length === 1 ? "타수" : 'P' + (index + 1),
        marks,
        scores.length ? sum(scores) : '–',
      )
    })
    wrap.append(table)
  }
  const footer = document.createElement('div')
  footer.className = 'card-total'
  const through = document.createElement('span')
  through.textContent = practice ? "연습" : done ? "최종" : "완료 홀 " + number(holeNumber(course, hole))
  footer.append(through)
  totals.forEach((total, i) => {
    const item = document.createElement('b')
    const offset = document.createElement('em')
    item.textContent = (players.length > 1 ? 'P' + (i + 1) + '  ' : '') + total
    offset.textContent = relative(total - par)
    offset.title = "기준 타수 대비 점수"
    item.append(offset)
    footer.append(item)
  })
  wrap.append(footer)
  return { wrap, art }
}
