export type FormationId='4-3-3'|'4-2-3-1'|'3-5-2'|'4-4-2'|'3-4-3'
export type FormationDefinition={id:FormationId;name:string;description:string;defenders:number;midfielders:number;forwards:number;attackModifier:number;defenceModifier:number}
export const FORMATIONS:FormationDefinition[]=[
 {id:'4-3-3',name:'4-3-3',description:'Широкая атака и высокий прессинг',defenders:4,midfielders:3,forwards:3,attackModifier:2,defenceModifier:0},
 {id:'4-2-3-1',name:'4-2-3-1',description:'Баланс и контроль центра поля',defenders:4,midfielders:5,forwards:1,attackModifier:0,defenceModifier:2},
 {id:'3-5-2',name:'3-5-2',description:'Плотный центр и два нападающих',defenders:3,midfielders:5,forwards:2,attackModifier:1,defenceModifier:1},
 {id:'4-4-2',name:'4-4-2',description:'Классическая игра в две линии',defenders:4,midfielders:4,forwards:2,attackModifier:1,defenceModifier:1},
 {id:'3-4-3',name:'3-4-3',description:'Максимальное давление в атаке',defenders:3,midfielders:4,forwards:3,attackModifier:3,defenceModifier:-1}
]
export type ClubTeamSelection={formation:FormationId;startingXI:string[];bench:string[]}
export const DEFAULT_FORMATION:FormationId='4-3-3'
