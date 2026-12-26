import {afterEach,describe,expect,it,vi} from 'vitest'
import {simulateMatch} from './simulateMatch'
import {createFootballWorld} from '../../game-engine/world/rplLeague'
import {createTeamSelection} from '../../game-engine/world/teamSelection'

const base={week:4,club:'Зенит',playerName:'Иван Тестов',position:'Центральный нападающий' as const,ovr:65,form:70,morale:70,fatigue:10,coachTrust:75,traits:[],squad:'Основной состав',skills:{finishing:65},homeIsPlayer:true,clubStrength:75,opponentStrength:70}

describe('player availability in match simulation',()=>{
 afterEach(()=>vi.restoreAllMocks())
 it('guarantees a selected starter begins the match',()=>{vi.spyOn(Math,'random').mockReturnValue(0.99);const result=simulateMatch({...base,selectionRole:'starter'});expect(result.minutesPlayed).toBeGreaterThanOrEqual(55)})
 it('keeps a reserve player out of the matchday squad',()=>{vi.spyOn(Math,'random').mockReturnValue(0.01);const result=simulateMatch({...base,selectionRole:'reserve'});expect(result.minutesPlayed).toBe(0)})
 it('allows a selected substitute to enter from the bench',()=>{vi.spyOn(Math,'random').mockReturnValue(0.01);const result=simulateMatch({...base,selectionRole:'bench'});expect(result.minutesPlayed).toBeGreaterThan(0);expect(result.minutesPlayed).toBeLessThanOrEqual(38)})
 it('uses the manager plan to decide whether a selected substitute enters',()=>{
  vi.spyOn(Math,'random').mockReturnValue(0.99)
  const world=createFootballWorld('Зенит')
  const roster=world.rosters.zenit
  const selection=createTeamSelection(roster,'4-3-3')
  const benchId=selection.bench.find(id=>roster.find(player=>player.id===id)?.position==='Полузащитник')!
  const teamRoster=roster.map(player=>player.id===benchId?{...player,isCareerPlayer:true,overall:99,fitness:100}:player)
  const result=simulateMatch({...base,position:'Центральный полузащитник',selectionRole:'bench',teamRoster,teamSelection:selection})
  expect(result.minutesPlayed).toBeGreaterThan(0)
  expect(result.timeline.some(event=>event.type==='substitution'&&event.detail.includes(teamRoster.find(player=>player.id===benchId)!.firstName))).toBe(true)
 })
 it('keeps an injured player out and reduces the injury timer by one matchweek',()=>{
  const result=simulateMatch({...base,injuryWeeks:2})
  expect(result.minutesPlayed).toBe(0)
  expect(result.injuryWeeks).toBe(1)
 })
 it('keeps a suspended player out and reduces the ban by one match',()=>{
  const result=simulateMatch({...base,suspensionMatches:1,yellowCards:2})
  expect(result.minutesPlayed).toBe(0)
  expect(result.suspensionMatches).toBe(0)
  expect(result.yellowCards).toBe(2)
 })
})
