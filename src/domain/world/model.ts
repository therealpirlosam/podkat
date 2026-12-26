export type LeagueClub = {
 id:string
 name:string
 city:string
 strength:number
}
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
 previousSeasonChampion:string|null
 previousSeasonTable:LeagueStanding[]|null
}
