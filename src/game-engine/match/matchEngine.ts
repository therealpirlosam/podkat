import type { MatchSession, MatchTeamSnapshot } from '../../domain/match/session'
import type { MatchTimelineEvent } from '../../domain/match/model'

type RandomResult = { value: number; state: number }

function nextRandom(state: number): RandomResult {
  let next = state >>> 0
  if (next === 0) next = 0x6d2b79f5
  next ^= next << 13
  next ^= next >>> 17
  next ^= next << 5
  next >>>= 0
  return { value: next / 0x100000000, state: next }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function attackBonus(approach: MatchTeamSnapshot['approach']): number {
  switch (approach) {
    case 'attacking': return 0.07
    case 'high-press': return 0.06
    case 'counter-attack': return 0.035
    case 'defensive': return -0.055
    default: return 0
  }
}

function defenceBonus(approach: MatchTeamSnapshot['approach']): number {
  switch (approach) {
    case 'defensive': return 0.065
    case 'counter-attack': return 0.025
    case 'balanced': return 0.015
    case 'attacking': return -0.025
    case 'high-press': return -0.035
    default: return 0
  }
}

function teamStrength(team: MatchTeamSnapshot): number {
  if (!team.onPitch.length) return 35
  const total = team.onPitch.reduce((sum, player) => sum + player.overall * 0.72 + player.fitness * 0.28, 0)
  return total / team.onPitch.length
}

function nextMinute(session: MatchSession): MatchSession['nextDecisionMinute'] {
  if (session.currentMinute < 45) return 45
  if (session.currentMinute < 60) return 60
  if (session.currentMinute < 75) return 75
  if (session.currentMinute < 85) return 85
  return 90
}

function updateParticipants(team: MatchTeamSnapshot): MatchTeamSnapshot {
  return {
    ...team,
    onPitch: team.onPitch.map(player => ({
      ...player,
      minutesPlayed: player.minutesPlayed + 15,
      fitness: Math.max(0, Math.round((player.fitness - (player.position === 'Вратарь' ? 0.7 : 1.8)) * 10) / 10),
    })),
  }
}

function eventScore(homeScore: number, awayScore: number): string {
  return homeScore + ':' + awayScore
}

function createTeamEvents(
  session: MatchSession,
  team: MatchTeamSnapshot,
  opponent: MatchTeamSnapshot,
  side: 'home' | 'away',
  minuteStart: number,
  minuteEnd: number,
  random: { state: number },
  scores: { home: number; away: number },
): MatchTimelineEvent[] {
  const events: MatchTimelineEvent[] = []
  const strengthDifference = teamStrength(team) - teamStrength(opponent)
  const chanceProbability = clamp(
    0.39 + strengthDifference * 0.004 + attackBonus(team.approach) - defenceBonus(opponent.approach),
    0.2,
    0.62,
  )
  const chanceRoll = nextRandom(random.state)
  random.state = chanceRoll.state
  if (chanceRoll.value >= chanceProbability) return events

  const minuteRoll = nextRandom(random.state)
  random.state = minuteRoll.state
  const minute = minuteStart + 1 + Math.floor(minuteRoll.value * (minuteEnd - minuteStart))
  const eventTeam = side === 'home'
    ? (session.homeIsPlayer ? 'player' : 'opponent')
    : (session.homeIsPlayer ? 'opponent' : 'player')
  const eventId = session.id + '-segment-' + session.segmentIndex + '-' + side
  events.push({
    id: eventId + '-chance',
    minute,
    type: 'chance',
    team: eventTeam,
    title: 'Опасный момент',
    detail: team.clubName + ' доводит атаку до удара. Защита соперника вынуждена срочно реагировать.',
    score: eventScore(scores.home, scores.away),
  })

  const goalRoll = nextRandom(random.state)
  random.state = goalRoll.state
  const goalProbability = clamp(0.235 + strengthDifference * 0.002 + attackBonus(team.approach) * 0.18, 0.13, 0.34)
  if (goalRoll.value >= goalProbability) return events

  const scorerRoll = nextRandom(random.state)
  random.state = scorerRoll.state
  const scorerWeight = (player: MatchTeamSnapshot['onPitch'][number]) => {
    const position = player.position.toLocaleLowerCase('ru-RU')
    if (position.includes('нападающий') || position.includes('вингер')) return 4.5
    if (position.includes('полузащитник')) return 2.2
    if (position.includes('защитник')) return 0.35
    return 0.01
  }
  const totalScorerWeight = team.onPitch.reduce((sum, player) => sum + scorerWeight(player), 0)
  let scorerRollValue = scorerRoll.value * totalScorerWeight
  const scorer = team.onPitch.find(player => {
    scorerRollValue -= scorerWeight(player)
    return scorerRollValue < 0
  }) ?? team.onPitch[team.onPitch.length - 1] ?? null
  if (side === 'home') scores.home += 1
  else scores.away += 1
  if (scorer) {
    const updated = team.onPitch.map(player => player.id === scorer.id ? { ...player, goals: player.goals + 1 } : player)
    team.onPitch.splice(0, team.onPitch.length, ...updated)
  }
  events.push({
    id: eventId + '-goal',
    minute,
    type: 'goal',
    team: eventTeam,
    title: 'ГОЛ! ' + (scorer?.name ?? team.clubName),
    detail: 'Атака ' + team.clubName + ' завершилась точным ударом.',
    score: eventScore(scores.home, scores.away),
  })
  return events
}

/**
 * Resolves one deterministic 15-minute match segment.
 * It never mutates the input session and is safe to repeat after a reload.
 */
export function advanceMatchSegment(session: MatchSession): MatchSession {
  if (session.status === 'completed' || session.currentMinute >= 90) return session

  const minuteStart = session.currentMinute
  const minuteEnd = Math.min(90, minuteStart + 15)
  const random = { state: session.randomState || session.randomSeed || 0x6d2b79f5 }
  const scores = { home: session.homeScore, away: session.awayScore }
  const home = { ...session.home, onPitch: session.home.onPitch.map(player => ({ ...player })) }
  const away = { ...session.away, onPitch: session.away.onPitch.map(player => ({ ...player })) }

  const events = [
    ...createTeamEvents(session, home, away, 'home', minuteStart, minuteEnd, random, scores),
    ...createTeamEvents(session, away, home, 'away', minuteStart, minuteEnd, random, scores),
  ]

  if (minuteEnd === 45) {
    events.push({
      id: session.id + '-halftime',
      minute: 45,
      type: 'whistle',
      team: 'neutral',
      title: 'Перерыв',
      detail: 'Первый тайм завершён. Тренерский штаб оценивает игру и готовит изменения.',
      score: eventScore(scores.home, scores.away),
    })
  }
  if (minuteEnd === 90) {
    events.push({
      id: session.id + '-fulltime',
      minute: 90,
      type: 'whistle',
      team: 'neutral',
      title: 'Финальный свисток',
      detail: 'Матч завершён.',
      score: eventScore(scores.home, scores.away),
    })
  }

  const playerTeam = session.homeIsPlayer ? home : away
  const previousPlayerTeam = session.homeIsPlayer ? session.home : session.away
  const careerPlayer = playerTeam.onPitch.find(player => player.isCareerPlayer)
  const previousCareerPlayer = previousPlayerTeam.onPitch.find(player => player.isCareerPlayer)
  const playerGoalDelta = careerPlayer && previousCareerPlayer ? careerPlayer.goals - previousCareerPlayer.goals : 0
  const playerTeamScored = session.homeIsPlayer ? scores.home > session.homeScore : scores.away > session.awayScore
  const playerTeamConceded = session.homeIsPlayer ? scores.away > session.awayScore : scores.home > session.homeScore
  const playedThisSegment = Boolean(careerPlayer)
  const segmentRating = clamp(
    6.1 + playerGoalDelta * 1.1 + (playerTeamScored ? 0.15 : 0) - (playerTeamConceded ? 0.22 : 0),
    4.5,
    9.5,
  )
  const nextSession: MatchSession = {
    ...session,
    home: updateParticipants(home),
    away: updateParticipants(away),
    homeScore: scores.home,
    awayScore: scores.away,
    currentMinute: minuteEnd,
    segmentIndex: session.segmentIndex + 1,
    nextDecisionMinute: minuteEnd >= 90 ? 90 : nextMinute({ ...session, currentMinute: minuteEnd }),
    status: minuteEnd >= 90 ? 'completed' : 'in-progress',
    timeline: [...session.timeline, ...events].sort((a, b) => a.minute - b.minute || (a.type === 'whistle' ? 1 : 0) - (b.type === 'whistle' ? 1 : 0) || a.id.localeCompare(b.id)),
    randomState: random.state,
    playerRatingTotal: session.playerRatingTotal + (playedThisSegment ? segmentRating : 0),
    playerRatingSamples: session.playerRatingSamples + (playedThisSegment ? 1 : 0),
  }
  return nextSession
}
