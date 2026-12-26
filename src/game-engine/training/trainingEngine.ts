import type { Career, TrainingChoice, TrainingPlan, WeeklyTrainingState } from '../../domain/career/model'
import { calculateOvr } from '../player/calculateOvr'
import { createDefaultLifeState } from '../../domain/career/lifeState'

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
type SituationContext = Pick<Career,'week'|'fatigue'|'position'|'coachTrust'|'form'|'ovr'|'appearances'|'traits'|'squad'|'lastMatch'|'lifeState'>
type SituationTemplate = { id:string; title:string; description:string; eligible:(career:SituationContext)=>boolean; choices:TrainingChoice[] }
const situations:SituationTemplate[]=[
 {id:'training-duel',title:'Конкурент задаёт темп',description:'На двустороннем упражнении игрок твоей позиции действует особенно уверенно. Как ответишь?',eligible:c=>c.week>1&&c.week%4!==1,choices:[
  {id:'compete',label:'Принять вызов',description:'Работать интенсивнее и побороться за внимание тренера.',progressMultiplier:1.35,fatigueDelta:12,trustDelta:2,moraleDelta:1},
  {id:'focus',label:'Сосредоточиться на задании',description:'Не отвлекаться и выполнить установку штаба.',progressMultiplier:1.05,fatigueDelta:3,trustDelta:2,moraleDelta:0},
  {id:'tilt',label:'Раздражённо спорить',description:'Выплеснуть эмоции вместо спокойной работы.',progressMultiplier:.65,fatigueDelta:2,trustDelta:-3,moraleDelta:-2}]},
 {id:'coach-feedback',title:'Разбор ошибки с тренером',description:'Тренер возвращается к эпизоду прошлого матча и предлагает разобрать твоё решение.',eligible:c=>Boolean(c.lastMatch),choices:[
  {id:'accept',label:'Внимательно разобрать эпизод',description:'Признать недочёт и закрепить правильное решение.',progressMultiplier:1.2,fatigueDelta:2,trustDelta:3,moraleDelta:0},
  {id:'defend',label:'Объяснить свою позицию',description:'Отстоять мнение, но рискнуть испортить разговор.',progressMultiplier:.9,fatigueDelta:1,trustDelta:-2,moraleDelta:1}]},
 {id:'recovery-check',title:'Тренер замечает усталость',description:'После последних нагрузок ты выглядишь уставшим. Тренер предлагает скорректировать занятие.',eligible:c=>c.fatigue>=58,choices:[
  {id:'recover',label:'Прислушаться к штабу',description:'Снизить нагрузку и качественно восстановиться.',progressMultiplier:.75,fatigueDelta:-18,trustDelta:2,moraleDelta:1},
  {id:'push',label:'Попросить полноценную работу',description:'Получить больше практики, но накопить усталость.',progressMultiplier:1.25,fatigueDelta:12,trustDelta:1,moraleDelta:0}]},
 {id:'extra-session',title:'Дополнительная работа после занятия',description:'Ассистент тренера предлагает остаться на поле и отработать несколько игровых эпизодов.',eligible:c=>c.fatigue<48&&c.week>1,choices:[
  {id:'stay',label:'Остаться и поработать',description:'Дополнительные повторения ускорят развитие, но потребуют сил.',progressMultiplier:1.35,fatigueDelta:10,trustDelta:2,moraleDelta:1},
  {id:'schedule',label:'Внести работу в личный план',description:'Не перегружаться сегодня и выполнить задание отдельно.',progressMultiplier:1.05,fatigueDelta:1,trustDelta:1,moraleDelta:0}]},
 {id:'video-review',title:'Видеоразбор соперника',description:'Штаб показывает эпизоды будущего соперника и просит обратить внимание на его слабые места.',eligible:c=>Boolean(c.lastMatch)&&c.week%3!==0,choices:[
  {id:'study',label:'Изучить детали',description:'Лучше читать игру и быстрее принимать решения.',progressMultiplier:1.2,fatigueDelta:0,trustDelta:2,moraleDelta:1},
  {id:'skim',label:'Ограничиться основными моментами',description:'Сохранить силы, но получить меньше пользы от разбора.',progressMultiplier:.9,fatigueDelta:-1,trustDelta:0,moraleDelta:0}]},
 {id:'captain-request',title:'Просьба капитана',description:'Капитан просит помочь молодым игрокам освоить упражнение. Тренер наблюдает за твоей реакцией.',eligible:c=>c.week>2,choices:[
  {id:'help',label:'Помочь партнёрам',description:'Укрепить командные связи и показать ответственность.',progressMultiplier:1.05,fatigueDelta:2,trustDelta:3,moraleDelta:2,teamChemistryDelta:4},
  {id:'focus-own',label:'Сосредоточиться на своей работе',description:'Не распыляться и выполнить личное задание.',progressMultiplier:1.15,fatigueDelta:1,trustDelta:0,moraleDelta:0,teamChemistryDelta:-1}]},
 {id:'set-piece',title:'Шанс на стандартные положения',description:'Тренер предлагает дополнительно отработать стандарты. Возможно, в следующем матче появится новая роль.',eligible:c=>c.position!=='Вратарь'&&c.week>2,choices:[
  {id:'volunteer',label:'Вызваться исполнителем',description:'Получить дополнительную практику и внимание штаба.',progressMultiplier:1.25,fatigueDelta:5,trustDelta:2,moraleDelta:1},
  {id:'routine',label:'Отработать базовые задачи',description:'Спокойно улучшить качество исполнения.',progressMultiplier:1.05,fatigueDelta:2,trustDelta:1,moraleDelta:0}]},
 {id:'goalkeeper-distribution',title:'Начало атаки от вратаря',description:'Тренер вратарей хочет улучшить твои решения при начале атаки и игре ногами.',eligible:c=>c.position==='Вратарь',choices:[
  {id:'short-build',label:'Работать над коротким пасом',description:'Улучшить точность и спокойствие при розыгрыше.',progressMultiplier:1.2,fatigueDelta:2,trustDelta:2,moraleDelta:0},
  {id:'long-build',label:'Тренировать длинную передачу',description:'Рискнуть сложными передачами и расширить арсенал.',progressMultiplier:1.15,fatigueDelta:4,trustDelta:1,moraleDelta:1}]},
 {id:'coach-praise',title:'Похвала тренерского штаба',description:'После последних выступлений тренер отмечает твой прогресс и предлагает более сложное упражнение.',eligible:c=>c.form>=72&&c.coachTrust>=60,choices:[
  {id:'challenge',label:'Взяться за сложное задание',description:'Проверить себя на более высоком уровне.',progressMultiplier:1.3,fatigueDelta:7,trustDelta:2,moraleDelta:2},
  {id:'steady',label:'Продолжить в привычном темпе',description:'Закрепить стабильность без лишнего риска.',progressMultiplier:1.05,fatigueDelta:1,trustDelta:1,moraleDelta:1}]},
 {id:'position-switch',title:'Новая роль в упражнении',description:'Ассистент предлагает попробовать непривычную роль в игровом упражнении, чтобы лучше понимать партнёров.',eligible:c=>c.week>4,choices:[
  {id:'try-role',label:'Попробовать новую роль',description:'Получить нестандартный опыт и расширить понимание игры.',progressMultiplier:1.2,fatigueDelta:4,trustDelta:2,moraleDelta:1},
  {id:'keep-role',label:'Отточить свою позицию',description:'Сфокусироваться на профильных действиях.',progressMultiplier:1.1,fatigueDelta:2,trustDelta:1,moraleDelta:0}]},
 {id:'equipment-delay',title:'Сбой в расписании',description:'Поле занято другой группой, и штаб меняет порядок занятия. Можно использовать паузу с пользой.',eligible:c=>c.week>3,choices:[
  {id:'mobility',label:'Поработать над мобильностью',description:'Лёгкая дополнительная работа без большой нагрузки.',progressMultiplier:1.05,fatigueDelta:-2,trustDelta:1,moraleDelta:0},
  {id:'wait',label:'Дождаться основного занятия',description:'Сохранить силы и не менять привычный план.',progressMultiplier:.95,fatigueDelta:0,trustDelta:0,moraleDelta:0}]},
 {id:'teammate-conflict',title:'Спор с партнёром',description:'Партнёр резко реагирует на твою ошибку в упражнении. Нужно решить, как продолжить работу.',eligible:c=>c.week>3,choices:[
  {id:'deescalate',label:'Спокойно обсудить эпизод',description:'Сохранить рабочие отношения и вернуться к заданию.',progressMultiplier:1.1,fatigueDelta:1,trustDelta:2,moraleDelta:1},
  {id:'retort',label:'Ответить резко',description:'Выплеснуть раздражение и осложнить взаимодействие.',progressMultiplier:.85,fatigueDelta:2,trustDelta:-2,moraleDelta:-2}]},
 {id:'team-tension-drill',title:'Партнёры не чувствуют твой темп',description:'В игровом упражнении передачи часто идут не туда, партнёры раздражаются. Командная химия заметно просела. Можно потратить время на восстановление взаимопонимания.',eligible:c=>(c.lifeState?.teamChemistry??50)<=42&&c.week>2,choices:[
  {id:'team-rebuild-drill',label:'Остаться и отработать взаимодействие',description:'Спокойно разобрать передачи и движения партнёров. Это потребует сил, но поможет вернуть взаимопонимание.',progressMultiplier:.95,fatigueDelta:4,trustDelta:2,moraleDelta:1,teamChemistryDelta:7},
  {id:'team-ignore-drill',label:'Сосредоточиться только на своей работе',description:'Ты выполнишь личную часть плана, но общая проблема никуда не исчезнет.',progressMultiplier:1.1,fatigueDelta:0,trustDelta:0,moraleDelta:0,teamChemistryDelta:-3}]},
 {id:'team-combination-drill',title:'Комбинации получаются с первого касания',description:'Партнёры хорошо чувствуют твои движения, а тренер отмечает сыгранность группы. Можно развить этот успех.',eligible:c=>(c.lifeState?.teamChemistry??50)>=72&&c.week>2,choices:[
  {id:'team-combination-repeat',label:'Отработать комбинации ещё раз',description:'Закрепить взаимопонимание и помочь партнёрам лучше читать твои действия.',progressMultiplier:1.1,fatigueDelta:3,trustDelta:2,moraleDelta:2,teamChemistryDelta:3},
  {id:'team-combination-move-on',label:'Перейти к следующему упражнению',description:'Сохранить силы и не зацикливаться на одном элементе.',progressMultiplier:1.05,fatigueDelta:0,trustDelta:1,moraleDelta:0,teamChemistryDelta:0}]},
 {id:'scout-observation',title:'На тренировке присутствует селекционер',description:'За занятием наблюдает представитель клуба. Это не обещание перехода, но возможность показать себя.',eligible:c=>c.squad==='Резервная команда'||c.squad==='Основной состав',choices:[
  {id:'show-quality',label:'Показать максимум',description:'Взять инициативу и выполнить сложные эпизоды.',progressMultiplier:1.25,fatigueDelta:6,trustDelta:1,moraleDelta:2},
  {id:'stay-disciplined',label:'Строго следовать плану',description:'Показать надёжность и тактическую дисциплину.',progressMultiplier:1.1,fatigueDelta:2,trustDelta:2,moraleDelta:0}]}
]
function situationFor(career:SituationContext,history:string[]):WeeklyTrainingState['situation']{
 if(career.week===1)return null
 const eligible=situations.filter(item=>item.eligible(career))
 const fresh=eligible.filter(item=>!history.slice(-4).includes(item.id))
 const pool=fresh.length?fresh:eligible
 if(!pool.length)return null
 const seed=Math.abs(career.week*31+career.fatigue*7+career.coachTrust*13+career.form*17+career.ovr*19+career.appearances*23)
 const selected=pool[seed%pool.length]
 return {id:selected.id,title:selected.title,description:selected.description,choices:selected.choices}
}
export function createWeeklyTraining(career:Pick<Career,'position'|'week'|'fatigue'> & Partial<Omit<SituationContext,'position'|'week'|'fatigue'>> & {trainingSituationHistory?:string[]},completed=false):WeeklyTrainingState{
 const category:TrainingPlan['category']=career.fatigue>=72?'Восстановление':(['Техника','Тактика','Физика','Игровая практика'] as const)[(career.week-1)%4]
 const intensity:TrainingPlan['intensity']=category==='Восстановление'?1:career.fatigue>=55?1:category==='Физика'?3:2
 const titles:Record<TrainingPlan['category'],string>={'Техника':'Работа с мячом','Тактика':'Позиция и чтение игры','Физика':'Скорость и выносливость','Игровая практика':'Упражнения в игровых условиях','Восстановление':'Восстановительная сессия'}
 const descriptions:Record<TrainingPlan['category'],string>={'Техника':'Штаб подготовил упражнения на контроль мяча, первый пас и качество действий под давлением.','Тактика':'Разбор игровых эпизодов, выбор позиции и взаимодействие с партнёрами.','Физика':'Интенсивная работа над выносливостью, силой и ускорением.','Игровая практика':'Двусторонняя игра и упражнения, приближённые к матчу.','Восстановление':'Сниженная нагрузка: мобильность, лёгкая работа и восстановление после накопленной усталости.'}
 const context:SituationContext={...career,coachTrust:career.coachTrust??50,form:career.form??50,ovr:career.ovr??50,appearances:career.appearances??0,traits:career.traits??['','',''],squad:career.squad??'Академия',lastMatch:career.lastMatch??null,lifeState:career.lifeState}
 return {plan:{week:career.week,category,title:titles[category],description:descriptions[category],intensity,targetSkills:skillsForPlan(category,career.position)},situation:completed?null:situationFor(context,career.trainingSituationHistory??[]),completed,choiceId:null,outcome:null}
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
 const nextOvr=calculateOvr(skills,career.position)
 const ratingHistory=nextOvr!==career.ovr?[...(career.ratingHistory??[]),{week:career.week,from:career.ovr,to:nextOvr,change:nextOvr-career.ovr,reason:improved.length?'Рост навыков: '+improved.join(', '):'Изменение игровых характеристик'}]:career.ratingHistory??[]
 const trainingSituationHistory=situation?[...(career.trainingSituationHistory??[]),situation.id].slice(-12):career.trainingSituationHistory??[]
 const teamChemistryChange=choice?.teamChemistryDelta??0
 const currentLifeState=career.lifeState??createDefaultLifeState()
 const lifeState={...currentLifeState,teamChemistry:clamp(currentLifeState.teamChemistry+teamChemistryChange,0,100)}
 const outcomeDescription=(choice?.description??'Занятие выполнено по плану тренерского штаба.')+(teamChemistryChange!==0?' Командная химия '+(teamChemistryChange>0?'+':'')+teamChemistryChange+'.':'')
 const nextState:WeeklyTrainingState={...career.weeklyTraining,completed:true,choiceId,outcome:{description:outcomeDescription,progressAdded,skillsImproved:improved,fatigueChange:nextFatigue-career.fatigue,teamChemistryChange}}
 return {...career,lifeState,skills,skillProgress,stats:updateStats(career,skills),ovr:nextOvr,ratingHistory,trainingSituationHistory,fatigue:nextFatigue,form:clamp(career.form+(career.weeklyTraining.plan.category==='Восстановление'?1:2),25,100),morale:clamp(career.morale+moraleDelta,20,100),coachTrust:clamp(career.coachTrust+trustDelta,15,95),trained:true,weeklyTraining:nextState}
}
