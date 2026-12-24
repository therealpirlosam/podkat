import { useEffect, useMemo, useState } from 'react'

type Tab = 'overview' | 'player' | 'club' | 'calendar' | 'training'
type Position = 'Нападающий' | 'Вингер' | 'Атакующий полузащитник' | 'Центральный полузащитник' | 'Опорный полузащитник' | 'Защитник' | 'Вратарь'
type Origin = 'Сын футбольной звезды' | 'Парень из деревни' | 'Уличный талант' | 'Выпускник академии' | 'Спортивная семья' | 'Поздно обнаруженный талант'
type Stats = { speed:number; shooting:number; passing:number; dribbling:number; defending:number; physical:number; tactical:number }
type EventItem = { id:number; week:number; title:string; description:string; kind:'match'|'training'|'career' }
type Career = { firstName:string; lastName:string; city:string; position:Position; foot:string; origin:Origin; traits:[string,string,string]; club:string; squad:string; week:number; age:number; stats:Stats; potential:number; form:number; morale:number; appearances:number; goals:number; assists:number; events:EventItem[]; trained:boolean; matchPlayed:boolean }
const SAVE_KEY='podkat-career-v1'
const positions:Position[]=['Нападающий','Вингер','Атакующий полузащитник','Центральный полузащитник','Опорный полузащитник','Защитник','Вратарь']
const origins:Origin[]=['Сын футбольной звезды','Парень из деревни','Уличный талант','Выпускник академии','Спортивная семья','Поздно обнаруженный талант']
const originText:Record<Origin,string>={
'Сын футбольной звезды':'Техника и футбольная школа с детства. Вместе с талантом получаешь давление фамилии.',
'Парень из деревни':'Физика и характер. Путь в большой футбол пришлось пробивать самому.',
'Уличный талант':'Дриблинг и импровизация. Тактической дисциплине ещё предстоит учиться.',
'Выпускник академии':'Системная подготовка и понимание игры. Меньше спонтанности.',
'Спортивная семья':'Выносливость и режим. Футбольную школу только предстоит пройти.',
'Поздно обнаруженный талант':'Необычные сильные стороны. Профессионального опыта пока мало.'}
const traits={
gameplay:[['Командный диспетчер','Ищет передачи и помогает строить атаки.'],['Индивидуалист','Чаще обыгрывает один в один, но рискует потерями.'],['Хладнокровный завершитель','Спокоен у ворот, но может выпадать из комбинаций.'],['Авантюрист','Пробует нестандартные решения и чаще рискует.']],
team:[['Лидер','Берёт ответственность и поддерживает партнёров.'],['Командный игрок','Ставит интересы команды выше личной статистики.'],['Душа раздевалки','Быстро находит общий язык с командой.'],['Одиночка','Сосредоточен на своей карьере и меньше зависит от мнения группы.']],
mind:[['Хладнокровный','Сохраняет спокойствие под давлением.'],['Вспыльчивый','Эмоционален и может завести команду.'],['Самоуверенный','Не боится сложных решений и ответственности.'],['Несгибаемый','Не сдаётся после неудач.']]} as const
const clubs=['Зенит','Краснодар','Спартак','Динамо','Локомотив','ЦСКА','Ростов','Рубин','Крылья Советов','Акрон']
const statNames:[keyof Stats,string][]=[['speed','Скорость'],['shooting','Удар'],['passing','Пас'],['dribbling','Дриблинг'],['defending','Оборона'],['physical','Физика'],['tactical','Тактика']]
const average=(s:Stats)=>Math.round(Object.values(s).reduce((a,b)=>a+b,0)/7)
const id=()=>Date.now()+Math.floor(Math.random()*999)
function load():Career|null{try{const v=localStorage.getItem(SAVE_KEY);return v?JSON.parse(v) as Career:null}catch{return null}}
function App(){
 const [career,setCareer]=useState<Career|null>(()=>load())
 const [tab,setTab]=useState<Tab>('overview')
 const [notice,setNotice]=useState('')
 const [newCareer,setNewCareer]=useState(false)
 const [form,setForm]=useState({firstName:'Александр',lastName:'Волков',city:'Калуга',position:'Нападающий' as Position,foot:'Правая',origin:'Парень из деревни' as Origin,club:'Спартак',traits:['Командный диспетчер','Командный игрок','Несгибаемый'] as [string,string,string]})
 useEffect(()=>{if(career)localStorage.setItem(SAVE_KEY,JSON.stringify(career));else localStorage.removeItem(SAVE_KEY)},[career])
 const ovr=useMemo(()=>career?average(career.stats):0,[career])
 const setField = <K extends keyof typeof form,>(key:K,value:(typeof form)[K])=>setForm(old=>({...old,[key]:value}))
 const create=()=>{
  if(!form.firstName.trim()||!form.lastName.trim()){setNotice('Укажи имя и фамилию футболиста');return}
  const s:Stats={speed:43,shooting:39,passing:40,dribbling:42,defending:30,physical:44,tactical:37}
  if(form.origin==='Парень из деревни'||form.origin==='Спортивная семья'){s.physical+=9;s.speed+=4;s.tactical-=3}
  if(form.origin==='Сын футбольной звезды'){s.passing+=7;s.tactical+=5;s.dribbling+=3}
  if(form.origin==='Уличный талант'){s.dribbling+=10;s.speed+=4;s.tactical-=5}
  if(form.origin==='Выпускник академии'){s.tactical+=8;s.passing+=5;s.defending+=3}
  if(form.origin==='Поздно обнаруженный талант'){s.shooting+=5;s.physical+=4;s.passing-=2}
  if(form.position==='Нападающий')s.shooting+=5
  if(form.position==='Вингер'){s.speed+=5;s.dribbling+=4}
  if(form.position.includes('полузащитник')){s.passing+=5;s.tactical+=4}
  if(form.position==='Защитник'){s.defending+=8;s.physical+=4}
  if(form.position==='Вратарь'){s.defending+=8;s.tactical+=3}
  setCareer({...form,age:16,squad:form.origin==='Выпускник академии'?'Молодёжная команда':'Академия',week:1,stats:s,potential:72+Math.floor(Math.random()*19),form:65,morale:70,appearances:0,goals:0,assists:0,trained:false,matchPlayed:false,events:[{id:id(),week:1,title:'Первый день в клубе',description:'Ты подписал молодёжное соглашение. Теперь всё зависит от работы на поле.',kind:'career'}]})
  setTab('overview');setNewCareer(false);setNotice('Карьера создана. Добро пожаловать в команду!')
 }
 const train=(key:keyof Stats)=>{
  if(!career||career.trained)return
  const label=statNames.find(x=>x[0]===key)?.[1]||''
  setCareer({...career,stats:{...career.stats,[key]:Math.min(99,career.stats[key]+1)},form:Math.min(100,career.form+3),morale:Math.min(100,career.morale+2),trained:true,events:[{id:id(),week:career.week,title:'Тренировка завершена',description:'Индивидуальная работа: '+label+'. Навык улучшен на 1 пункт.',kind:'training'},...career.events]})
  setNotice('Тренировка проведена. Навык улучшен на 1 пункт.')
 }
 const match=()=>{
  if(!career)return
  if(career.matchPlayed){setNotice('На этой неделе матч уже сыгран. Переходи к следующей неделе.');return}
  const rating=Math.max(5,Math.min(10,5.8+(ovr-40)*.045+(career.form-60)*.025+Math.random()*.9))
  const goals=Math.random()<(career.position==='Нападающий'?.42:.2)?1:0
  const assists=!goals&&Math.random()<.22?1:0
  const w=career.week
  const ev:EventItem={id:id(),week:w,title:'Матч молодёжной команды',description:'Оценка '+rating.toFixed(1)+'. '+(goals?'Ты забил гол! ':'')+(assists?'Ты отдал голевую передачу. ':'')+'Тренер продолжает следить за прогрессом.',kind:'match'}
  setCareer({...career,week:w+1,age:16+Math.floor(w/52),appearances:career.appearances+1,goals:career.goals+goals,assists:career.assists+assists,form:Math.min(100,Math.max(35,career.form+(rating>=7?5:-3))),morale:Math.min(100,Math.max(25,career.morale+(rating>=7?4:-3))),trained:false,matchPlayed:true,events:[ev,...career.events]})
  setNotice('Матч сыгран. Результат добавлен в историю карьеры.');setTab('calendar')
 }
 const advance=()=>{
  if(!career)return
  const w=career.week+1
  setCareer({...career,week:w,age:16+Math.floor((w-1)/52),trained:false,matchPlayed:false,events:[{id:id(),week:w,title:'Началась новая неделя',description:'Тренерский штаб обновил недельный план.',kind:'career'},...career.events]})
  setNotice('Новая неделя началась.')
 }
 const reset=()=>{if(window.confirm('Удалить сохранённую карьеру и начать заново?')){setCareer(null);setNewCareer(true);setTab('overview')}}
 const nav:[Tab,string,string][]=[['overview','⌂','Главная'],['player','◉','Футболист'],['club','⚑','Мой клуб'],['calendar','▦','Календарь'],['training','↗','Тренировки']]
 if(!career||newCareer)return <main className="creation-screen">
  <header className="creation-brand"><span className="brand-symbol">П</span><span>ПОДКАТ<span className="lime">.</span></span><small>CAREER MODE / BETA</small></header>
  <div className="creation-wrap"><div className="creation-intro"><span className="kicker">● НОВАЯ КАРЬЕРА · РПЛ</span><h1>Каждая легенда<br/><em>с чего-то начинается.</em></h1><p>Тебе 16. У тебя нет громкого имени, большого контракта и места в основе. Пока.</p><div className="steps"><b>01</b> Создай футболиста <i/> <b>02</b> Выбери свой путь <i/> <b>03</b> Начни карьеру</div></div>
  <section className="creation-card"><div className="card-title"><div><small>ШАГ 01 / 01</small><h2>Твой футболист</h2></div><b className="age">16 ЛЕТ</b></div>
   <div className="form-grid"><label>Имя<input value={form.firstName} onChange={e=>setField('firstName',e.target.value)}/></label><label>Фамилия<input value={form.lastName} onChange={e=>setField('lastName',e.target.value)}/></label><label>Город<input value={form.city} onChange={e=>setField('city',e.target.value)}/></label><label>Позиция<select value={form.position} onChange={e=>setField('position',e.target.value as Position)}>{positions.map(x=><option key={x}>{x}</option>)}</select></label><label>Ведущая нога<select value={form.foot} onChange={e=>setField('foot',e.target.value)}><option>Правая</option><option>Левая</option><option>Обе</option></select></label><label>Первый клуб<select value={form.club} onChange={e=>setField('club',e.target.value)}>{clubs.map(x=><option key={x}>{x}</option>)}</select></label></div>
   <div className="form-section"><div className="section-heading"><b>ПРЕДЫСТОРИЯ</b><small>Влияет на стартовые навыки</small></div><div className="origin-grid">{origins.map((x,i)=><button type="button" key={x} className={form.origin===x?'origin selected':'origin'} onClick={()=>setField('origin',x)}><small>0{i+1}</small><b>{x}</b><span>{originText[x]}</span></button>)}</div></div>
   <div className="form-section"><div className="section-heading"><b>ХАРАКТЕР</b><small>По одной черте из каждой категории</small></div>{([['Игровая натура','gameplay'],['Отношение к команде','team'],['Характер и психология','mind']] as const).map(([label,key],i)=><label className="trait-select" key={key}><span>{label}</span><select value={form.traits[i]} onChange={e=>setForm(old=>({...old,traits:old.traits.map((v,j)=>j===i?e.target.value:v) as [string,string,string]}))}>{traits[key].map(([name])=><option key={name}>{name}</option>)}</select></label>)}</div>
   <div className="form-end"><small>Прогресс сохраняется на этом устройстве</small><button className="primary" onClick={create}>НАЧАТЬ КАРЬЕРУ ↗</button></div>{career&&<button className="back-link" onClick={()=>setNewCareer(false)}>← Вернуться к текущей карьере</button>}{notice&&<p className="notice">{notice}</p>}
  </section></div></main>
 return <main className="game-shell"><aside className="sidebar"><div className="game-logo"><span className="brand-symbol">П</span>ПОДКАТ<span className="lime">.</span></div><small className="side-label">КАРЬЕРА</small><nav>{nav.map(([key,icon,label])=><button key={key} className={tab===key?'nav-link active':'nav-link'} onClick={()=>setTab(key)}><span>{icon}</span>{label}</button>)}</nav><div className="side-bottom"><div className="club-mini"><div className="crest">{career.club[0]}</div><div><b>{career.club}</b><small>{career.squad}</small></div></div><button className="reset" onClick={reset}>Новая карьера ↗</button><small className="version">PODKAT CAREER · ALPHA 0.1</small></div></aside>
 <section className="game-main"><header className="topbar"><div><small>КАРЬЕРА / {nav.find(x=>x[0]===tab)?.[2].toUpperCase()}</small><h1>{tab==='overview'?'Центр карьеры':tab==='player'?'Мой футболист':tab==='club'?'Мой клуб':tab==='calendar'?'Календарь':'Тренировочная база'}</h1></div><div className="top-meta"><span>СЕЗОН 01</span><span>НЕДЕЛЯ {String(career.week).padStart(2,'0')}</span><b>{career.firstName[0]}{career.lastName[0]}</b></div></header>
 {notice&&<button className="notice-bar" onClick={()=>setNotice('')}>{notice}<b>×</b></button>}
 <div className="content">
 {tab==='overview'&&<><div className="welcome"><div><small className="kicker">ТВОЙ ПУТЬ НАЧИНАЕТСЯ ЗДЕСЬ</small><h2>Привет, {career.firstName}.</h2><p>Новая неделя — новый шанс стать лучше.</p></div><div className="overall"><b>{ovr}</b><small>ОБЩИЙ РЕЙТИНГ</small></div></div>
 <div className="dashboard"><article className="player-art"><small>ИГРОВОЙ ПРОФИЛЬ · № 27</small><div className="silhouette"><b>27</b><i/></div><div className="player-caption"><div><small>{career.position.toUpperCase()} · {career.age} ЛЕТ</small><h3>{career.firstName} {career.lastName}</h3><span>{career.city.toUpperCase()}</span></div><strong>{ovr}<small>OVR</small></strong></div></article>
 <div className="stack"><article className="panel"><div className="panel-head"><b>ТВОЯ КОМАНДА</b><span className="green">● АКТИВЕН</span></div><div className="club-name"><div className="crest big">{career.club[0]}</div><div><h3>{career.club}</h3><small>РОССИЙСКАЯ ПРЕМЬЕР-ЛИГА</small></div></div><div className="line-row"><span>Текущий статус</span><b>{career.squad}</b></div><div className="line-row"><span>Путь в основу</span><b>В процессе</b></div></article>
 <article className="panel"><div className="panel-head"><b>СЛЕДУЮЩИЙ ШАГ</b><span>НЕДЕЛЯ {career.week}</span></div><h3>{career.matchPlayed?'Неделя завершена':career.trained?'Тренировка выполнена':'Пора на тренировку'}</h3><p>{career.matchPlayed?'Матч уже сыгран. Начни следующую неделю, чтобы продолжить карьеру.':career.trained?'Теперь можно провести матч.':'Выбери навык и проведи индивидуальную тренировку.'}</p><div className="actions"><button className="primary small" onClick={()=>setTab('training')}>К ТРЕНИРОВКЕ ↗</button><button className="secondary" onClick={match} disabled={career.matchPlayed}>{career.matchPlayed?'МАТЧ СЫГРАН':'СЫГРАТЬ МАТЧ'}</button></div></article></div></div>
 <div className="metrics"><div><small>МАТЧИ</small><b>{career.appearances}</b></div><div><small>ГОЛЫ</small><b>{career.goals}</b></div><div><small>ПЕРЕДАЧИ</small><b>{career.assists}</b></div><div><small>ФОРМА</small><b>{career.form}<i>/100</i></b></div><div><small>МОРАЛЬ</small><b>{career.morale}<i>/100</i></b></div></div>
 <section className="panel activity"><div className="panel-head"><b>ПОСЛЕДНИЕ СОБЫТИЯ</b><button onClick={()=>setTab('calendar')}>ВЕСЬ КАЛЕНДАРЬ ↗</button></div>{career.events.slice(0,3).map(e=><Event key={e.id} event={e}/>)}</section></>}
 {tab==='player'&&<><div className="page-title"><small className="kicker">ЛИЧНОЕ ДЕЛО</small><h2>{career.firstName} {career.lastName}</h2><p>Твои навыки, характер и путь развития.</p></div><div className="profile-grid"><section className="panel profile"><div className="profile-avatar">{career.firstName[0]}{career.lastName[0]}</div><h3>{career.firstName} {career.lastName}</h3><p>{career.position} · {career.age} лет</p><b className="profile-ovr">{ovr}<small>ОБЩИЙ РЕЙТИНГ</small></b>{[['Город',career.city],['Происхождение',career.origin],['Ведущая нога',career.foot],['Клуб',career.club]].map(x=><div className="line-row" key={x[0]}><span>{x[0]}</span><b>{x[1]}</b></div>)}</section><section className="panel attributes"><div className="panel-head"><b>ИГРОВЫЕ ХАРАКТЕРИСТИКИ</b><span>1–100</span></div>{statNames.map(([key,label])=><div className="attribute" key={key}><span>{label}</span><div><i style={{width:career.stats[key]+'%'}}/></div><b>{career.stats[key]}</b></div>)}<div className="potential"><span>ПОТЕНЦИАЛ</span><b>СКРЫТ</b><small>Тренерский штаб пока оценивает твой потолок развития.</small></div></section></div><section className="panel traits-panel"><div className="panel-head"><b>ТВОЙ ХАРАКТЕР</b><span>3 ЧЕРТЫ</span></div><div className="trait-cards">{career.traits.map((x,i)=><div key={x}><small>0{i+1}</small><b>{x}</b></div>)}</div></section></>}
 {tab==='club'&&<><div className="page-title"><small className="kicker">РОССИЙСКАЯ ПРЕМЬЕР-ЛИГА</small><h2>{career.club}</h2><p>Твой первый клуб и ступень к профессиональному футболу.</p></div><div className="club-grid"><section className="panel club-profile"><div className="crest huge">{career.club[0]}</div><small>ТВОЙ КЛУБ</small><h3>{career.club}</h3><p>Российская Премьер-Лига</p><div className="line-row"><span>Текущая команда</span><b>{career.squad}</b></div><div className="line-row"><span>Возраст игрока</span><b>{career.age} лет</b></div><div className="line-row"><span>Статус</span><b className="green">Молодёжное соглашение</b></div></section><section className="panel squad"><div className="panel-head"><b>ТВОЯ ЛЕСТНИЦА В ОСНОВУ</b><span>ПУТЬ ИГРОКА</span></div>{[['01','Академия / молодёжка','Текущий этап. Учись и доказывай уровень.'],['02','Резервная команда','Следующая ступень после прогресса.'],['03','Основной состав','Борьба за дебют в РПЛ.']].map((x,i)=><div className={i===0?'squad-step current':'squad-step'} key={x[0]}><b>{x[0]}</b><div><strong>{x[1]}</strong><small>{x[2]}</small></div><span>{i===0?'ТЫ ЗДЕСЬ':'ЗАКРЫТО'}</span></div>)}</section></div><p className="info-note">Составы и клубная система в этой версии демонстрационные. Реальные данные будут добавлены после проверки источников.</p></>}
 {tab==='calendar'&&<><div className="page-title"><small className="kicker">СЕЗОН 01</small><h2>Твой календарь</h2><p>Неделя {career.week}. Матчи и события твоей карьеры.</p></div><div className="calendar-grid"><div className="week-card"><small>ТЕКУЩАЯ НЕДЕЛЯ</small><b>{String(career.week).padStart(2,'0')}</b><small>СЕЗОН 01</small></div><section className="panel calendar-next"><small>СЛЕДУЮЩЕЕ ДЕЙСТВИЕ</small><h3>{career.matchPlayed?'Неделя завершена':career.trained?'Матч молодёжной команды':'Индивидуальная тренировка'}</h3><p>{career.matchPlayed?'Матч этой недели уже завершён. Перейди к следующей неделе.':career.trained?'Тренировка уже проведена. Сыграй матч, чтобы завершить неделю.':'Сначала проведи тренировку, затем сыграй матч или перейди к следующей неделе.'}</p><div className="actions"><button className="primary small" onClick={match} disabled={career.matchPlayed}>{career.matchPlayed?'МАТЧ СЫГРАН':'СЫГРАТЬ МАТЧ ↗'}</button><button className="secondary" onClick={advance}>ПРОПУСТИТЬ НЕДЕЛЮ</button></div></section></div><section className="panel activity"><div className="panel-head"><b>ИСТОРИЯ СОБЫТИЙ</b><span>{career.events.length} СОБЫТИЙ</span></div>{career.events.map(e=><Event key={e.id} event={e}/>)}</section></>}
 {tab==='training'&&<><div className="page-title"><small className="kicker">ТРЕНИРОВОЧНЫЙ ЦЕНТР</small><h2>Становись сильнее.</h2><p>Выбери один навык для индивидуальной работы на этой неделе.</p></div><div className="training-grid"><section className="panel training-list"><div className="panel-head"><b>ИНДИВИДУАЛЬНАЯ ПРОГРАММА</b><span>НЕДЕЛЯ {career.week}</span></div>{statNames.map(([key,label])=><div className="training-row" key={key}><div><b>{label}</b><small>Текущий уровень: {career.stats[key]}</small></div><button disabled={career.trained||career.matchPlayed||career.stats[key]>=99} onClick={()=>train(key)}>{career.matchPlayed?'НЕДЕЛЯ ЗАВЕРШЕНА':career.trained?'ВЫПОЛНЕНО':'+1 ТРЕНИРОВКА'}</button></div>)}</section><aside className="panel training-side"><div className="training-icon">↗</div><small>ТВОЙ ПРОГРЕСС</small><h3>{career.matchPlayed?'Неделя завершена':career.trained?'Работа сделана':'Одна неделя. Один шаг вперёд.'}</h3><p>{career.matchPlayed?'Матч уже сыгран. Перейди в календарь и начни следующую неделю.':career.trained?'Ты уже провёл индивидуальную тренировку. Теперь можно сыграть матч.':'Каждая тренировка улучшает выбранный навык и немного поднимает форму и мораль.'}</p><div className="line-row"><span>Форма</span><b>{career.form}/100</b></div><div className="meter"><i style={{width:career.form+'%'}}/></div><div className="line-row"><span>Мораль</span><b>{career.morale}/100</b></div><div className="meter"><i style={{width:career.morale+'%'}}/></div><button className="primary full" onClick={match} disabled={career.matchPlayed}>{career.matchPlayed?'МАТЧ СЫГРАН':'ПЕРЕЙТИ К МАТЧУ ↗'}</button></aside></div></>}
 </div><footer className="game-footer"><span>ПОДКАТ · КАРЬЕРА ФУТБОЛИСТА</span><span>ДЕМО 0.1 · ПРОГРЕСС СОХРАНЯЕТСЯ ЛОКАЛЬНО</span></footer></section><nav className="mobile-nav">{nav.map(([key,icon,label])=><button key={key} className={tab===key?'active':''} onClick={()=>setTab(key)}><b>{icon}</b><small>{label}</small></button>)}</nav></main>
}
function Event({event}:{event:EventItem}){return <div className="event-row"><span className={'event-icon '+event.kind}>{event.kind==='match'?'⚽':event.kind==='training'?'↗':'✦'}</span><div><b>{event.title}</b><small>{event.description}</small></div><time>НЕД. {event.week}</time></div>}
export default App
