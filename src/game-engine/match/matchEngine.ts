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

function positionGroup(position: string): 'goalkeeper' | 'defender' | 'midfielder' | 'forward' | 'other' {
  const value = position.toLocaleLowerCase('ru-RU')
  if (value.includes('вратар')) return 'goalkeeper'
  if (value.includes('полузащит')) return 'midfielder'
  if (value.includes('защит')) return 'defender'
  if (value.includes('напада') || value.includes('вингер') || value.includes('форвард')) return 'forward'
  return 'other'
}

function tacticalApproachForScore(
  current: MatchTeamSnapshot['approach'],
  scoreDifference: number,
  minute: number,
): MatchTeamSnapshot['approach'] {
  if (scoreDifference <= -2) return minute >= 60 ? 'attacking' : 'high-press'
  if (scoreDifference === -1) return minute >= 60 ? 'attacking' : 'high-press'
  if (scoreDifference >= 2) return 'defensive'
  if (scoreDifference === 1) return minute >= 75 ? 'defensive' : 'counter-attack'
  if (minute >= 75) return 'attacking'
  return current === 'high-press' ? 'balanced' : current
}

function applyCoachDecisions(
  team: MatchTeamSnapshot,
  side: 'home' | 'away',
  minute: number,
  scoreDifference: number,
  eventTeam: 'player' | 'opponent',
  sessionId: string,
  score: string,
): { team: MatchTeamSnapshot; events: MatchTimelineEvent[] } {
  if (minute !== 45 && minute !== 60 && minute !== 75) return { team, events: [] }
  if (team.substitutionWindowsUsed.includes(minute)) return { team, events: [] }

  const next: MatchTeamSnapshot = {
    ...team,
    onPitch: team.onPitch.map(player => ({ ...player })),
    bench: team.bench.map(player => ({ ...player })),
    substitutionWindowsUsed: [...team.substitutionWindowsUsed, minute],
  }
  const events: MatchTimelineEvent[] = []
  const maximumForWindow = minute === 45 ? 2 : minute === 60 ? 2 : 1
  const remaining = Math.max(0, 5 - next.substitutionsUsed)
  const substitutionCount = Math.min(maximumForWindow, remaining)
  const introducedThisWindow = new Set<string>()

  for (let index = 0; index < substitutionCount; index++) {
    const candidates = next.onPitch
      .map(player => ({ player }))
      .filter(({ player }) =>
        !introducedThisWindow.has(player.id) &&
        !player.redCard &&
        positionGroup(player.position) !== 'goalkeeper' &&
        next.bench.some(candidate =>
          !candidate.redCard && !candidate.injured &&
          positionGroup(candidate.position) === positionGroup(player.position),
        ),
      )
      .sort((a, b) => {
        const urgency = (player: typeof a.player) =>
          (player.injured ? 1000 : 0) +
          (100 - player.fitness) * 0.62 +
          player.yellowCards * 13 +
          Math.max(0, player.minutesPlayed - 45) * 0.12
        return urgency(b.player) - urgency(a.player) ||
          a.player.overall - b.player.overall ||
          a.player.id.localeCompare(b.player.id)
      })
    const outgoing = candidates[0]?.player
    if (!outgoing) break
    const incoming = next.bench
      .filter(player =>
        !player.redCard && !player.injured &&
        positionGroup(player.position) === positionGroup(outgoing.position),
      )
      .sort((a, b) =>
        (b.overall * 0.58 + b.fitness * 0.42) -
        (a.overall * 0.58 + a.fitness * 0.42) ||
        a.id.localeCompare(b.id),
      )[0]
    if (!incoming) continue

    next.onPitch = next.onPitch.filter(player => player.id !== outgoing.id)
    next.bench = next.bench.filter(player => player.id !== incoming.id)
    next.onPitch.push(incoming)
    introducedThisWindow.add(incoming.id)
    next.bench.push(outgoing)
    next.substitutionsUsed += 1
    const reason = outgoing.yellowCards > 0
      ? 'тренер снимает игрока с предупреждением'
      : outgoing.fitness < 65
        ? 'игрок заметно устал'
        : scoreDifference < 0
          ? 'тренер усиливает атакующую игру'
          : scoreDifference > 0
            ? 'тренер освежает состав для удержания преимущества'
            : 'тренер освежает игру'
    events.push({
      id: sessionId + '-sub-' + minute + '-' + side + '-' + index,
      minute,
      type: 'substitution',
      team: eventTeam,
      title: 'Замена: ' + incoming.name,
      detail: incoming.name + ' выходит вместо ' + outgoing.name + '. Причина: ' + reason + '.',
      score,
    })
  }

  const nextApproach = tacticalApproachForScore(next.approach, scoreDifference, minute)
  if (nextApproach !== next.approach) {
    const previous = next.approach
    next.approach = nextApproach
    const labels: Record<MatchTeamSnapshot['approach'], string> = {
      balanced: 'сбалансированная игра',
      attacking: 'атакующая игра',
      defensive: 'оборонительная игра',
      'high-press': 'высокий прессинг',
      'counter-attack': 'контратаки',
    }
    events.push({
      id: sessionId + '-tactic-' + minute + '-' + side,
      minute,
      type: 'tactical-change',
      team: eventTeam,
      title: 'Тренер меняет тактику',
      detail: 'Установка изменена: ' + labels[previous] + ' → ' + labels[nextApproach] + '.',
      score,
    })
  }

  return { team: next, events }
}

function updateParticipants(team: MatchTeamSnapshot): MatchTeamSnapshot {
  return {
    ...team,
    onPitch: team.onPitch.map(player => ({
      ...player,
      minutesPlayed: player.minutesPlayed + (!player.injured && !player.redCard ? 15 : 0),
      fitness: Math.max(0, Math.round((player.fitness - (player.position === 'Вратарь' ? 0.7 : 1.8)) * 10) / 10),
    })),
  }
}

function resolveMatchIncidents(
  team: MatchTeamSnapshot,
  eventTeam: 'player' | 'opponent',
  minuteStart: number,
  minuteEnd: number,
  sessionId: string,
  score: string,
  random: { state: number },
): { team: MatchTeamSnapshot; events: MatchTimelineEvent[] } {
  const next: MatchTeamSnapshot = {
    ...team,
    onPitch: team.onPitch.map(player => ({ ...player })),
    bench: team.bench.map(player => ({ ...player })),
  }
  const events: MatchTimelineEvent[] = []
  if (!next.onPitch.length) return { team: next, events }

  const roll = () => {
    const result = nextRandom(random.state)
    random.state = result.state
    return result.value
  }
  const eventMinute = () => minuteStart + 1 + Math.floor(roll() * (minuteEnd - minuteStart))
  const eligible = next.onPitch.filter(player => !player.redCard)
  if (!eligible.length) return { team: next, events }

  const cardRoll = roll()
  const cardTarget = eligible[Math.floor(roll() * eligible.length)]
  const cardChance = cardTarget.position === 'Защитник' ? 0.095
    : cardTarget.position === 'Полузащитник' ? 0.07 : 0.045
  const directRed = cardRoll < 0.0012
  const yellow = !directRed && cardRoll < cardChance
  if (directRed || yellow) {
    const minute = eventMinute()
    const target = next.onPitch.find(player => player.id === cardTarget.id)!
    if (directRed) {
      target.redCard = true
      next.redCards += 1
      next.onPitch = next.onPitch.filter(player => player.id !== target.id)
      next.bench.push(target)
      events.push({
        id: sessionId + '-red-' + minuteStart + '-' + eventTeam + '-' + target.id,
        minute, type: 'red-card', team: eventTeam,
        title: 'Прямая красная карточка',
        detail: target.name + ' удалён с поля за серьёзное нарушение. Команда продолжит матч в меньшинстве.',
        score,
      })
    } else {
      target.yellowCards += 1
      target.matchYellowCards = (target.matchYellowCards ?? 0) + 1
      events.push({
        id: sessionId + '-yellow-' + minuteStart + '-' + eventTeam + '-' + target.id,
        minute, type: 'yellow-card', team: eventTeam,
        title: 'Жёлтая карточка',
        detail: target.name + ' получил предупреждение.',
        score,
      })
      if (target.matchYellowCards >= 2) {
        target.redCard = true
        next.redCards += 1
        next.onPitch = next.onPitch.filter(player => player.id !== target.id)
        next.bench.push(target)
        events.push({
          id: sessionId + '-second-yellow-' + minuteStart + '-' + eventTeam + '-' + target.id,
          minute, type: 'red-card', team: eventTeam,
          title: 'Вторая жёлтая. Удаление',
          detail: target.name + ' получил второе предупреждение и удалён с поля.',
          score,
        })
      }
    }
  }

  const injuryRoll = roll()
  const injuryCandidates = next.onPitch.filter(player => !player.injured && !player.redCard)
  if (injuryCandidates.length && injuryRoll < 0.009) {
    const target = injuryCandidates[Math.floor(roll() * injuryCandidates.length)]
    const severityRoll = roll()
    const weeks = severityRoll < 0.08 ? 4 : severityRoll < 0.32 ? 3 : severityRoll < 0.72 ? 2 : 1
    target.injured = true
    target.injuryWeeks = weeks
    const severity = weeks >= 4 ? 'серьёзное повреждение' : weeks === 3 ? 'повреждение средней тяжести' : weeks === 2 ? 'небольшая травма' : 'лёгкое повреждение'
    events.push({
      id: sessionId + '-injury-' + minuteStart + '-' + eventTeam + '-' + target.id,
      minute: eventMinute(), type: 'injury', team: eventTeam,
      title: 'Травма: ' + target.name,
      detail: target.name + ' получил ' + severity + '. Предварительный срок восстановления: ' + weeks + (weeks === 1 ? ' неделя.' : weeks < 5 ? ' недели.' : ' недель.'),
      score,
    })
  }
  return { team: next, events }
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
  const updatedHome = updateParticipants(home)
  const updatedAway = updateParticipants(away)
  const homeIncidents = resolveMatchIncidents(
    updatedHome, session.homeIsPlayer ? 'player' : 'opponent', minuteStart, minuteEnd,
    session.id, eventScore(scores.home, scores.away), random,
  )
  const awayIncidents = resolveMatchIncidents(
    updatedAway, session.homeIsPlayer ? 'opponent' : 'player', minuteStart, minuteEnd,
    session.id, eventScore(scores.home, scores.away), random,
  )
  const homeCoach = applyCoachDecisions(
    homeIncidents.team, 'home', minuteEnd, scores.home - scores.away, session.homeIsPlayer ? 'player' : 'opponent', session.id, eventScore(scores.home, scores.away),
  )
  const awayCoach = applyCoachDecisions(
    awayIncidents.team, 'away', minuteEnd, scores.away - scores.home, session.homeIsPlayer ? 'opponent' : 'player', session.id, eventScore(scores.home, scores.away),
  )
  const incidentEvents = [...homeIncidents.events, ...awayIncidents.events]
  const coachEvents = [...homeCoach.events, ...awayCoach.events]
  const nextSession: MatchSession = {
    ...session,
    home: homeCoach.team,
    away: awayCoach.team,
    homeScore: scores.home,
    awayScore: scores.away,
    currentMinute: minuteEnd,
    segmentIndex: session.segmentIndex + 1,
    nextDecisionMinute: minuteEnd >= 90 ? 90 : nextMinute({ ...session, currentMinute: minuteEnd }),
    status: minuteEnd >= 90 ? 'completed' : 'in-progress',
    timeline: [...session.timeline, ...events, ...incidentEvents, ...coachEvents].sort((a, b) => a.minute - b.minute || (a.type === 'whistle' ? 1 : 0) - (b.type === 'whistle' ? 1 : 0) || a.id.localeCompare(b.id)),
    randomState: random.state,
    playerRatingTotal: session.playerRatingTotal + (playedThisSegment ? segmentRating : 0),
    playerRatingSamples: session.playerRatingSamples + (playedThisSegment ? 1 : 0),
  }
  return nextSession
}
