import type { Career, TrainingChoice, TrainingPlan, WeeklyTrainingState } from '../../domain/career/model'
import { calculateOvr } from '../player/calculateOvr'

const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))
function skillsForPlan(category:TrainingPlan['category'],position:Career['position']):string[]{
 if(category==='Восстановление')return []
 if(position==='Вратарь'){
  if(category==='Техника')return ['reflexes','handling','gkFootwork']
  if(category==='Тактика')return ['gkPositioning','oneOnOne','comingOut']
  if(category==='Физика')return ['gkJumping','strength','stamina']
  return ['reflexes','gkPositioning','gkFootwork']
 }
 if(category==='Техника')return position.includes('защитник')?['shortPassing','longPassing','crossing']:['dribbling','shortPassing','weakFoot']
 if(category==='Тактика')return position.includes('защитник')?['positioning','marking','interceptions']:['positioning','shortPassing','interceptions']
 if(category==='Физика')return ['stamina','strength','acceleration']
 return position==='Центральный нападающий'?['finishing','shooting','positioning']:['shortPassing','crossing','dribbling']
}
function situationFor(career:Pick<Career,'week'|'fatigue'>):WeeklyTrainingState['situation']{
 if(career.fatigue>=58)return {id:'recovery-check',title:'Тренер замечает усталость',description:'После последних нагрузок ты выглядишь уставшим. Тренер предлагает скорректировать занятие.',choices:[
  {id:'recover',label:'Прислушаться к штабу',description:'Снизить нагрузку и качественно восстановиться.',progressMultiplier:.75,fatigueDelta:-18,trustDelta:2,moraleDelta:1},
  {id:'push',label:'Попросить полноценную работу',description:'Получить больше практики, но накопить усталость.',progressMultiplier:1.25,fatigueDelta:12,trustDelta:1,moraleDelta:0}
 ]}
 if(career.week%3===0)return {id:'training-duel',title:'Конкурент задаёт темп',description:'На двустороннем упражнении игрок твоей позиции действует особенно уверенно. Как ответишь?',choices:[
  {id:'compete',label:'Принять вызов',description:'Работать интенсивнее и побороться за внимание тренера.',progressMultiplier:1.35,fatigueDelta:12,trustDelta:2,moraleDelta:1},
  {id:'focus',label:'Сосредоточиться на задании',description:'Не отвлекаться и выполнить установку штаба.',progressMultiplier:1.05,fatigueDelta:3,trustDelta:2,moraleDelta:0},
  {id:'tilt',label:'Раздражённо спорить',description:'Выплеснуть эмоции вместо спокойной работы.',progressMultiplier:.65,fatigueDelta:2,trustDelta:-3,moraleDelta:-2}
 ]}
 if(career.week%5===0)return {id:'coach-feedback',title:'Разговор с тренером',description:'Тренер указывает на ошибку в твоём последнем матче и просит уделить ей внимание.',choices:[
  {id:'accept',label:'Принять замечание',description:'Спокойно разобрать ошибку и поработать над ней.',progressMultiplier:1.15,fatigueDelta:2,trustDelta:3,moraleDelta:0},
  {id:'defend',label:'Объяснить свою позицию',description:'Отстоять мнение, но рискнуть испортить разговор.',progressMultiplier:.9,fatigueDelta:1,trustDelta:-2,moraleDelta:1}
 ]}
 return null
}
export function createWeeklyTraining(career:Pick<Career,'position'|'week'|'fatigue'>,completed=false):WeeklyTrainingState{
 const category:TrainingPlan['category']=career.fatigue>=72?'Восстановление':(['Техника','Тактика','Физика','Игровая практика'] as const)[(career.week-1)%4]
 const intensity:TrainingPlan['intensity']=category==='Восстановление'?1:career.fatigue>=55?1:category==='Физика'?3:2
 const titles:Record<TrainingPlan['category'],string>={'Техника':'Работа с мячом','Тактика':'Позиция и чтение игры','Физика':'Скорость и выносливость','Игровая практика':'Упражнения в игровых условиях','Восстановление':'Восстановительная сессия'}
 const descriptions:Record<TrainingPlan['category'],string>={'Техника':'Штаб подготовил упражнения на контроль мяча, первый пас и качество действий под давлением.','Тактика':'Разбор игровых эпизодов, выбор позиции и взаимодействие с партнёрами.','Физика':'Интенсивная работа над выносливостью, силой и ускорением.','Игровая практика':'Двусторонняя игра и упражнения, приближённые к матчу.','Восстановление':'Сниженная нагрузка: мобильность, лёгкая работа и восстановление после накопленной усталости.'}
 return {plan:{week:career.week,category,title:titles[category],description:descriptions[category],intensity,targetSkills:skillsForPlan(category,career.position)},situation:completed?null:situationFor(career),completed,choiceId:null,outcome:null}
}
function updateStats(career:Career,skills:Record<string,number>):Career['stats']{
 const map:Record<string,keyof Career['stats']>={speed:'speed',shooting:'shooting',shortPassing:'passing',dribbling:'dribbling',tackling:'defending',strength:'physical',positioning:'tactical'}
 const stats={...career.stats}
 for(const [skill,stat] of Object.entries(map))if(skills[skill]!==undefined)stats[stat]=skills[skill]
 return stats
}
export function completeTrainingSession(career:Career,choiceId:string|null):Career{
 if(career.trained||career.matchPlayed||career.weeklyTraining.completed)throw new Error('Тренировка на этой неделе уже завершена.')
 const situation=career.weeklyTraining.situation
 const choice:TrainingChoice|undefined=situation?.choices.find(item=>item.id===choiceId)
 if(situation&&!choice)throw new Error('Нужно выбрать реакцию на ситуацию тренировки.')
 if(!situation&&choiceId)throw new Error('Для этой тренировки не требуется выбор реакции.')
 const traits=career.traits
 const disciplineBonus=traits.includes('Несгибаемый')?1.08:1
 const calmBonus=traits.includes('Хладнокровный')&&choice?.id==='accept'?1.08:1
 const ambitionBonus=traits.includes('Самоуверенный')&&choice?.id==='compete'?1.08:1
 const progressAdded=Math.round((career.weeklyTraining.plan.category==='Восстановление'?4:9+career.weeklyTraining.plan.intensity*4)*(choice?.progressMultiplier??1)*disciplineBonus*calmBonus*ambitionBonus)
 const fatigueChange=(career.weeklyTraining.plan.category==='Восстановление'?-8:career.weeklyTraining.plan.intensity*7)+(choice?.fatigueDelta??0)
 const nextFatigue=clamp(career.fatigue+fatigueChange,0,100)
 const skillProgress={...career.skillProgress},skills={...career.skills},improved:string[]=[]
 for(const key of career.weeklyTraining.plan.targetSkills){
  if((skills[key]??40)>=99)continue
  const total=(skillProgress[key]??0)+progressAdded
  if(total>=100){skills[key]=Math.min(99,(skills[key]??40)+Math.floor(total/100));skillProgress[key]=total%100;improved.push(key)}
  else skillProgress[key]=total
 }
 const temperPenalty=traits.includes('Вспыльчивый')&&choice?.id==='tilt'
 const trustDelta=(career.weeklyTraining.plan.category==='Восстановление'?0:1)+(choice?.trustDelta??0)+(temperPenalty?-2:0)
 const moraleDelta=(career.weeklyTraining.plan.category==='Восстановление'?1:0)+(choice?.moraleDelta??0)+(temperPenalty?-1:0)
 const nextState:WeeklyTrainingState={...career.weeklyTraining,completed:true,choiceId,outcome:{description:choice?.description??'Занятие выполнено по плану тренерского штаба.',progressAdded,skillsImproved:improved,fatigueChange:nextFatigue-career.fatigue}}
 return {...career,skills,skillProgress,stats:updateStats(career,skills),ovr:calculateOvr(skills,career.position),fatigue:nextFatigue,form:clamp(career.form+(career.weeklyTraining.plan.category==='Восстановление'?1:2),25,100),morale:clamp(career.morale+moraleDelta,20,100),coachTrust:clamp(career.coachTrust+trustDelta,15,95),trained:true,weeklyTraining:nextState}
}
