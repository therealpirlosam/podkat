import type { Career } from '../../domain/career/model'
import type { LeagueFixture, ClubPlayer, FootballWorld } from '../../domain/world/model'
import type { MatchSession, MatchTeamSnapshot, MatchParticipantSnapshot } from '../../domain/match/session'
import { normalizeTeamSelection } from '../../game-engine/world/teamSelection'

type SessionCareer = Pick<Career,
  'firstName' | 'lastName' | 'position' | 'ovr' | 'form' | 'fatigue' |
  'coachTrust' | 'squad' | 'week' | 'injuryWeeks' | 'suspensionMatches' | 'skills' | 'traits' | 'form' | 'morale'
>

function hash(value: string): number {
  let result = 2166136261
  for (let index = 0; index < value.length; index++) {
    result ^= value.charCodeAt(index)
    result = Math.imul(result, 16777619)
  }
  return result >>> 0 || 0x6d2b79f5
}

function randomFor(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6D2B79F5) | 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function snapshotPlayer(player: ClubPlayer, career?: SessionCareer): MatchParticipantSnapshot {
  return {
    id: player.id,
    name: player.firstName + ' ' + player.lastName,
    position: player.isCareerPlayer && career ? career.position : player.position,
    overall: player.isCareerPlayer && career ? career.ovr : player.overall,
    fitness: player.isCareerPlayer && career ? clamp(100 - career.fatigue, 0, 100) : player.fitness,
    isCareerPlayer: player.isCareerPlayer,
    yellowCards: player.yellowCards ?? 0,
    matchYellowCards: 0,
    redCard: false,
    injured: (player.injuryWeeks ?? 0) > 0,
    injuryWeeks: player.injuryWeeks ?? 0,
    episodeSkills: player.isCareerPlayer && career ? { ...(career.skills ?? {}) } : undefined,
    episodeTraits: player.isCareerPlayer && career ? [...(career.traits ?? [])] : undefined,
    episodeForm: player.isCareerPlayer && career ? (career.form ?? 60) : undefined,
    episodeMorale: player.isCareerPlayer && career ? (career.morale ?? 60) : undefined,
    minutesPlayed: 0,
    goals: 0,
    assists: 0,
  }
}

function approachForFormation(formation: string): MatchTeamSnapshot['approach'] {
  if (formation === '3-4-3') return 'attacking'
  if (formation === '4-3-3') return 'high-press'
  if (formation === '4-2-3-1') return 'balanced'
  if (formation === '3-5-2') return 'counter-attack'
  return 'balanced'
}

function createTeamSnapshot(
  world: FootballWorld,
  clubId: string,
  career?: SessionCareer,
  isCareerClub = false,
  seed = 1,
): MatchTeamSnapshot {
  const roster = world.rosters[clubId] ?? []
  const selection = normalizeTeamSelection(roster, world.teamSelections?.[clubId])
  const byId = new Map(roster.map(player => [player.id, player]))
  let starting = selection.startingXI.map(id => byId.get(id)).filter((player): player is ClubPlayer => Boolean(player))
  let bench = selection.bench.map(id => byId.get(id)).filter((player): player is ClubPlayer => Boolean(player))
  if (isCareerClub && career && ((career.injuryWeeks ?? 0) > 0 || (career.suspensionMatches ?? 0) > 0)) {
    starting = starting.filter(player => !player.isCareerPlayer)
    bench = bench.filter(player => !player.isCareerPlayer)
  }

  if (isCareerClub && career) {
    const player = roster.find(item => item.isCareerPlayer)
    const alreadySelected = player && (starting.some(item => item.id === player.id) || bench.some(item => item.id === player.id))
    const unavailable = (career.injuryWeeks ?? 0) > 0 || (career.suspensionMatches ?? 0) > 0
    if (player && !alreadySelected && !unavailable && career.squad !== 'Основной состав') {
      const random = randomFor(seed)
      const tier = career.squad === 'Академия' ? 0 : career.squad === 'Молодёжная команда' ? 1 : 2
      const selectionChance = clamp(
        0.5 + (career.ovr - 55) * 0.02 + (career.form - 60) * 0.004 +
        (career.coachTrust - 50) * 0.012 + (tier === 0 ? -0.06 : tier * 0.025) -
        career.fatigue * 0.003,
        0.12,
        0.94,
      )
      const starterChance = clamp(
        0.18 + career.coachTrust * 0.008 + (career.ovr - 55) * 0.012 - career.fatigue * 0.002,
        0.08,
        0.92,
      )
      const roll = random()
      if (roll < selectionChance * starterChance && starting.length > 0) {
        const samePosition = starting.map((item, index) => ({ item, index }))
          .filter(entry => entry.item.position === player.position && entry.item.position !== 'Вратарь')
        const candidates = samePosition.length
          ? samePosition
          : starting.map((item, index) => ({ item, index })).filter(entry => entry.item.position !== 'Вратарь')
        const replaceIndex = candidates.reduce((weakest, entry) =>
          candidates[weakest].item.overall > entry.item.overall ? candidates.indexOf(entry) : weakest, 0)
        const outgoingId = candidates[replaceIndex]?.item.id
        if (outgoingId) starting = starting.filter(item => item.id !== outgoingId)
        starting.push(player)
      } else if (roll < selectionChance) {
        bench = [...bench.filter(item => item.id !== player.id), player].slice(-7)
      }
    }
  }

  return {
    clubId,
    clubName: world.clubs.find(club => club.id === clubId)?.name ?? clubId,
    formation: selection.formation,
    approach: approachForFormation(selection.formation),
    onPitch: starting.map(player => snapshotPlayer(player, isCareerClub ? career : undefined)),
    bench: bench.map(player => snapshotPlayer(player, isCareerClub ? career : undefined)),
    substitutionsUsed: 0,
    substitutionWindowsUsed: [],
    redCards: 0,
  }
}

/** Creates a persisted match session from the current league fixture and coach-selected squads. */
export function createMatchSession(
  career: SessionCareer,
  world: FootballWorld,
  fixture: LeagueFixture,
): MatchSession {
  if (fixture.played) throw new Error('Этот матч уже завершён.')
  const actualCareerClubId = world.clubs.find(club => (world.rosters[club.id] ?? []).some(player => player.isCareerPlayer))?.id
  if (!actualCareerClubId || (fixture.homeClubId !== actualCareerClubId && fixture.awayClubId !== actualCareerClubId)) {
    throw new Error('Матч карьеры не совпадает с календарём клуба игрока.')
  }
  const sessionId = fixture.id + '-career-week-' + career.week
  const seed = hash(sessionId + '-' + actualCareerClubId)
  const homeIsPlayer = fixture.homeClubId === actualCareerClubId
  const home = createTeamSnapshot(world, fixture.homeClubId, homeIsPlayer ? career : undefined, homeIsPlayer, seed ^ 0x51f15e)
  const away = createTeamSnapshot(world, fixture.awayClubId, !homeIsPlayer ? career : undefined, !homeIsPlayer, seed ^ 0x2a91c3)
  const playerId = 'career-player-' + actualCareerClubId
  return {
    id: sessionId,
    fixtureId: fixture.id,
    season: fixture.season,
    round: fixture.round,
    week: career.week,
    homeIsPlayer,
    home,
    away,
    homeScore: 0,
    awayScore: 0,
    currentMinute: 0,
    segmentIndex: 0,
    nextDecisionMinute: 45,
    status: 'in-progress',
    timeline: [{
      id: sessionId + '-kickoff',
      minute: 0,
      type: 'whistle',
      team: 'neutral',
      title: 'Стартовый свисток',
      detail: 'Команды вышли на поле. Тренерский штаб выбрал состав и игровую установку.',
      score: '0:0',
    }],
    careerPlayerId: playerId,
    playerRatingTotal: 0,
    playerRatingSamples: 0,
    randomSeed: seed,
    randomState: seed,
  }
}
