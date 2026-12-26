export type LeagueClub = {
 id:string
 name:string
 city:string
 strength:number
}
export type SquadPosition = 'Вратарь'|'Защитник'|'Полузащитник'|'Нападающий'
export type ClubPlayer = {
 id:string
 clubId:string
 firstName:string
 lastName:string
 age:number
 position:SquadPosition
 overall:number
 potential:number
 form:number
 fitness:number
 appearances:number
 goals:number
 assists:number
 developmentProgress:number
 injuryWeeks:number
 suspensionMatches:number
 yellowCards:number
 squadLevel:'Основной состав'|'Резервная команда'|'Молодёжная команда'|'Академия'
 isCareerPlayer:boolean
}
import type {ClubTeamSelection,FormationId} from './tactics'
export type {ClubTeamSelection,FormationId} from './tactics'
export type LeagueResult = 'W'|'D'|'L'
export type LeagueStanding = {
 clubId:string
 played:number
 wins:number
 draws:number
 losses:number
 goalsFor:number
 goalsAgainst:number
 goalDifference:number
 points:number
 form:LeagueResult[]
}
export type LeagueFixture = {
 id:string
 season:number
 round:number
 homeClubId:string
 awayClubId:string
 played:boolean
 homeScore:number|null
 awayScore:number|null
}
export type FootballWorld = {
 leagueId:'rpl'
 season:number
 seasonLabel:string
 currentRound:number
 clubs:LeagueClub[]
 fixtures:LeagueFixture[]
 table:LeagueStanding[]
 rosters:Record<string,ClubPlayer[]>
 teamSelections:Record<string,ClubTeamSelection>
 previousSeasonChampion:string|null
 previousSeasonTable:LeagueStanding[]|null
}
