// Display-only translations. Stable course names, terrain codes, shot records,
// URL slugs and local-storage keys stay in the original data format.
const names = new Map(Object.entries({
  'Tideline Links': '타이드라인 링크스',
  'Tideline Back Nine': '타이드라인 후반 9홀',
  'Tideline 18': '타이드라인 18홀',
  'Coastal Nine': '코스털 나인',
  'Stormbreak Cove': '스톰브레이크 코브',
  'The Narrows': '나로스 해협',
  'Quarry Road': '채석장 길',
  'Cranberry Bog': '크랜베리 습지',
  'The Kettle': '케틀 분지',
  'Hayfield Rise': '건초밭 언덕',
  'Breakwater': '방파제',
  'Keeper’s Back': '등대지기의 언덕',
  'Home Sound': '홈 만',
  'Lobsterman’s Landing': '바닷가재잡이 선착장',
  'The Ebb': '썰물',
  'Cathedral Beach': '대성당 해변',
  'Whale’s Back': '고래등',
  'The Bellows': '풀무 협곡',
  'The Blowdown': '쓰러진 숲',
  'The Giant’s Staircase': '거인의 계단',
  'The Looking Glass': '거울못',
  'Last Light': '마지막 햇살',
  'Lighthouse Run': '등대 길',
  'Salt Marsh': '염습지',
  'The Long Reach': '긴 물길',
  'Gull Rock': '갈매기 바위',
  'Harbour Mouth': '항구 어귀',
  'Homeward Sound': '귀항 물길',
  'Switchback Quarry': '굽잇길 채석장',
  'Needle Point': '바늘곶',
  'Breaker’s Stair': '파도의 계단',
  'Putting Lab': '퍼팅 연습장',
  'Double break': '이중 경사', 'Warm-up': '몸풀기', 'Uphill': '오르막',
  'Downhill': '내리막', 'Sweeper': '큰 곡선', 'Right turn': '오른쪽 경사',
  'Driver': '드라이버', '3 Wood': '3번 우드', '5 Iron': '5번 아이언',
  '8 Iron': '8번 아이언', 'Wedge': '웨지', 'Putter': '퍼터',
  'Tee': '티잉 구역', 'Fairway': '페어웨이', 'Rough': '러프',
  'Green': '그린', 'Bunker': '벙커', 'Water': '물', 'Fringe': '프린지',
  'Hole in one': '홀인원', 'Double eagle': '앨버트로스', 'Albatross': '앨버트로스',
  'Eagle': '이글', 'Birdie': '버디', 'Par': '파', 'Bogey': '보기',
  'Double bogey': '더블 보기', 'Triple bogey': '트리플 보기',
  'Long putt': '롱 퍼트', 'Hole-out': '홀아웃', 'Pin seeker': '핀에 붙인 샷',
}))
export const koName = (name) => names.get(name) ?? name
const reasons = new Map(Object.entries({
  'Picked up at 12 strokes': '12타 제한으로 홀 종료',
  'Penalty · one stroke and a drop': '1벌타를 받고 드롭했습니다',
  'Clipped a tree': '공이 나무에 맞았습니다',
  'Early': '빠른 타격', 'Late': '늦은 타격', 'Clean strike': '정확한 타격',
}))
export function koShot(message) {
  if (reasons.has(message)) return reasons.get(message)
  const holed = /^Holed in (\d+)$/.exec(message)
  if (holed) return `${holed[1]}타로 홀아웃`
  const gained = /^(?:(Early|Late|Clean strike) · )?(\d+) yd · (.+)$/.exec(message)
  if (!gained) return message
  const [, timing, yards, lie] = gained
  return `${timing ? reasons.get(timing) + ' · ' : ''}${yards}야드 · ${koName(lie)}`
}
export const koWind = ['북', '북동', '동', '남동', '남', '남서', '서', '북서']
