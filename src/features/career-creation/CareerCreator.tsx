import { useEffect, useMemo, useState } from 'react'
import Avatar3D from './Avatar3D'

export type Position =
  | 'Вратарь'
  | 'Центральный защитник'
  | 'Левый защитник'
  | 'Правый защитник'
  | 'Опорный полузащитник'
  | 'Центральный полузащитник'
  | 'Атакующий полузащитник'
  | 'Левый вингер'
  | 'Правый вингер'
  | 'Центральный нападающий'

export type AvatarOptions = {
  hair: string
  hairColor: string
  skin: string
  face: string
  facialHair: string
  body: string
}

export type PlayerDraft = {
  firstName: string
  lastName: string
  nationality: string
  city: string
  position: Position | ''
  foot: 'Правая' | 'Левая' | ''
  club: string
  origin: string
  traits: [string, string, string]
  avatar: AvatarOptions
  skills: Record<string, number>
  seed: number
}

const DRAFT_KEY = 'podkat-career-creator-draft-v2'

export const FIELD_SKILLS: [string, string][] = [
  ['speed','Скорость'],['acceleration','Ускорение'],['shooting','Удар'],['shotPower','Сила удара'],
  ['finishing','Завершение атак'],['dribbling','Дриблинг'],['shortPassing','Короткий пас'],
  ['longPassing','Длинный пас'],['crossing','Навесы'],['tackling','Отбор мяча'],
  ['interceptions','Перехваты'],['positioning','Позиционная игра'],['marking','Опека'],
  ['heading','Игра головой'],['stamina','Выносливость'],['strength','Сила'],
  ['agility','Ловкость'],['balance','Баланс'],['jumping','Прыжки'],['weakFoot','Слабая нога']
]
export const GOALKEEPER_SKILLS: [string, string][] = [
  ['reflexes','Реакция'],['gkJumping','Прыжки'],['linePlay','Игра на линии'],
  ['comingOut','Выходы на мячи'],['oneOnOne','Игра один на один'],['handling','Ловля мяча'],
  ['parrying','Отбивание мяча'],['gkFootwork','Игра ногами'],['gkPositioning','Выбор позиции'],
  ['throwing','Пас рукой']
]

const countries = [
  'Россия','Беларусь','Украина','Казахстан','Узбекистан','Азербайджан','Грузия','Армения',
  'Молдова','Литва','Латвия','Эстония','Кыргызстан','Таджикистан','Туркменистан'
]
const cities: Record<string,string[]> = {
  'Россия':['Москва','Санкт-Петербург','Новосибирск','Екатеринбург','Казань','Нижний Новгород','Красноярск','Челябинск','Самара','Уфа','Ростов-на-Дону','Краснодар','Омск','Воронеж','Пермь','Волгоград','Саратов','Тюмень','Тольятти','Ижевск','Барнаул','Ульяновск','Иркутск','Хабаровск','Ярославль','Владивосток','Махачкала','Томск','Оренбург','Кемерово','Новокузнецк','Рязань','Астрахань','Набережные Челны','Пенза','Липецк','Киров','Чебоксары','Тула','Калуга','Курск','Ставрополь','Сочи','Тверь','Брянск','Иваново','Белгород','Сургут','Архангельск','Вологда','Смоленск','Кострома','Тамбов','Мурманск','Псков','Орёл','Великий Новгород','Череповец','Новороссийск','Якутск','Комсомольск-на-Амуре','Благовещенск','Петрозаводск','Грозный','Владикавказ','Нальчик','Элиста','Йошкар-Ола','Саранск','Абакан','Кызыл','Горно-Алтайск','Биробиджан','Анадырь','Магадан','Южно-Сахалинск'],
  'Беларусь':['Минск','Брест','Гомель','Гродно','Витебск','Могилёв','Бобруйск','Барановичи','Борисов','Пинск','Орша','Мозырь','Новополоцк','Солигорск','Лида','Молодечно','Полоцк','Жлобин','Светлогорск','Речица','Слуцк','Жодино','Кобрин','Волковыск','Калинковичи','Сморгонь'],
  'Украина':['Киев','Харьков','Одесса','Днепр','Донецк','Запорожье','Львов','Кривой Рог','Николаев','Мариуполь','Винница','Херсон','Полтава','Чернигов','Черкассы','Житомир','Сумы','Ровно','Ивано-Франковск','Тернополь','Луцк','Ужгород','Кропивницкий','Черновцы','Каменское','Кременчуг','Белая Церковь','Бровары','Павлоград','Умань'],
  'Казахстан':['Алматы','Астана','Шымкент','Караганда','Актобе','Тараз','Павлодар','Усть-Каменогорск','Семей','Атырау','Костанай','Кызылорда','Уральск','Петропавловск','Актау','Темиртау','Туркестан','Кокшетау','Талдыкорган','Экибастуз','Рудный','Жезказган','Балхаш','Жанаозен','Сатпаев'],
  'Узбекистан':['Ташкент','Самарканд','Наманган','Андижан','Бухара','Нукус','Фергана','Карши','Коканд','Маргилан','Термез','Джизак','Навои','Ургенч','Чирчик','Ангрен','Алмалык','Бекабад','Гулистан','Каттакурган','Шахрисабз','Хива','Зарафшан'],
  'Азербайджан':['Баку','Гянджа','Сумгаит','Мингечевир','Ленкорань','Шеки','Ширван','Нахичевань','Евлах','Хачмаз','Барда','Закаталы','Габала','Гёйчай','Сальян','Агджабеди','Физули','Губа','Кусары','Джалилабад'],
  'Грузия':['Тбилиси','Батуми','Кутаиси','Рустави','Гори','Зугдиди','Поти','Хашури','Самтредиа','Сенаки','Зестафони','Телави','Озургети','Мцхета','Ахалцихе','Кобулети','Марнеули','Боржоми','Сачхере','Чиатура'],
  'Армения':['Ереван','Гюмри','Ванадзор','Вагаршапат','Капан','Раздан','Абовян','Армавир','Гавар','Арташат','Иджеван','Горис','Алаверди','Степанаван','Севан','Дилижан','Масис','Аштарак','Чаренцаван','Ехегнадзор'],
  'Молдова':['Кишинёв','Бельцы','Комрат','Кагул','Оргеев','Унгены','Сороки','Бендеры','Тирасполь','Рыбница','Дубоссары','Чадыр-Лунга','Единцы','Дрокия','Хынчешты','Страшены','Яловены','Каушаны','Флорешты','Калараш'],
  'Литва':['Вильнюс','Каунас','Клайпеда','Шяуляй','Паневежис','Алитус','Мариямполе','Мажейкяй','Йонава','Утена','Кедайняй','Тельшяй','Висагинас','Таураге','Укмерге','Плунге','Кретинга','Шилуте','Радвилишкис','Паланга'],
  'Латвия':['Рига','Даугавпилс','Лиепая','Елгава','Юрмала','Вентспилс','Резекне','Валмиера','Огре','Екабпилс','Тукумс','Салдус','Кулдига','Талси','Добеле','Краслава','Лудза','Балви','Цесис','Сигулда'],
  'Эстония':['Таллин','Тарту','Нарва','Пярну','Кохтла-Ярве','Вильянди','Маарду','Раквере','Силламяэ','Курессааре','Выру','Валга','Йыхви','Пылва','Пайде','Хаапсалу','Кейла','Тапа','Эльва'],
  'Кыргызстан':['Бишкек','Ош','Джалал-Абад','Каракол','Токмок','Нарын','Балыкчы','Кара-Балта','Узген','Кызыл-Кия','Талас','Баткен','Исфана','Кант','Кара-Суу','Сулюкта','Майлуу-Суу','Кочкор-Ата','Ноокат','Чолпон-Ата'],
  'Таджикистан':['Душанбе','Худжанд','Бохтар','Куляб','Истаравшан','Турсунзаде','Исфара','Канибадам','Пенджикент','Вахдат','Гиссар','Хорог','Яван','Дангара','Шахритус','Фархор','Адрасман','Табошар','Нурек','Рогун'],
  'Туркменистан':['Ашхабад','Туркменабат','Дашогуз','Мары','Балканабат','Теджен','Байрамали','Туркменбаши','Серхетабат','Керки','Атамырат','Гекдепе','Аннау','Магданлы','Бабадайхан','Сакар','Фарап','Газачак','Йолотен','Серахс']
}
const names: Record<string,{first:string[],last:string[]}> = {
  'Россия':{first:['Александр','Максим','Артём','Иван','Даниил','Матвей','Егор','Михаил'],last:['Соколов','Волков','Кузнецов','Попов','Лебедев','Морозов','Новиков','Фёдоров']},
  'Беларусь':{first:['Артём','Дмитрий','Никита','Илья','Максим','Егор'],last:['Ковалёв','Козлов','Новик','Мороз','Савицкий','Павлов']},
  'Украина':{first:['Андрей','Максим','Дмитрий','Богдан','Назар','Артём'],last:['Шевченко','Коваленко','Бондаренко','Ткаченко','Мельник','Бойко']},
  'Казахстан':{first:['Алихан','Нурасыл','Данияр','Арман','Ержан','Тимур'],last:['Садыков','Оспанов','Нурланов','Касымов','Ахметов','Ибраев']},
  'Узбекистан':{first:['Азиз','Бекзод','Жасур','Сардор','Шерзод','Дилшод'],last:['Каримов','Рахимов','Юсупов','Турсунов','Абдуллаев','Ибрагимов']},
  'Азербайджан':{first:['Эльвин','Рашад','Турал','Кямран','Орхан','Нихад'],last:['Мамедов','Алиев','Гасанов','Гулиев','Гурбанов','Исмаилов']},
  'Грузия':{first:['Георгий','Лука','Ника','Сандро','Давид','Ираклий'],last:['Беридзе','Кварацхелия','Мамардашвили','Ломидзе','Гоголадзе','Двали']},
  'Армения':{first:['Арман','Тигран','Арам','Давид','Гор','Эрик'],last:['Саргсян','Арутюнян','Григорян','Петросян','Мкртчян','Аванесян']},
  'Молдова':{first:['Андрей','Влад','Дан','Ион','Михай','Алекс'],last:['Попеску','Русу','Чеботарь','Морару','Кожокару','Драган']},
  'Литва':{first:['Матас','Лукас','Домантас','Довидас','Паулюс','Йонас'],last:['Казлаускас','Янкаускас','Петраускас','Станкявичюс','Вайткус','Жукаускас']},
  'Латвия':{first:['Янис','Маркус','Рихардс','Эмилс','Артурс','Кришс'],last:['Берзиньш','Калныньш','Озолс','Лиепиньш','Яунземс','Балодис']},
  'Эстония':{first:['Мартин','Робин','Сандер','Кевин','Расмус','Карл'],last:['Тамм','Саар','Сепп','Каск','Лепик','Мяги']},
  'Кыргызстан':{first:['Бекзат','Нурбек','Эрлан','Адилет','Азамат','Тилек'],last:['Осмонов','Сыдыков','Токтосунов','Иманалиев','Жумабеков','Абдылдаев']},
  'Таджикистан':{first:['Фаррух','Далер','Шахром','Комрон','Рустам','Сомон'],last:['Рахмонов','Шарипов','Назаров','Саидов','Холматов','Каримзода']},
  'Туркменистан':{first:['Мердан','Арслан','Бегенч','Довлет','Сердар','Ахмет'],last:['Атаев','Бердыев','Мередов','Аннадурдыев','Сапаров','Оразов']}
}
const positions: Position[] = ['Вратарь','Центральный защитник','Левый защитник','Правый защитник','Опорный полузащитник','Центральный полузащитник','Атакующий полузащитник','Левый вингер','Правый вингер','Центральный нападающий']
const clubs = ['Зенит','Краснодар','Спартак','Динамо','Локомотив','ЦСКА','Ростов','Рубин','Крылья Советов','Акрон']
const origins = [
  {name:'Сын футбольной звезды',desc:'Футбол с детства, сильная школа и давление известной фамилии.',impact:'Короткий пас +7 · Длинный пас +4 · Позиционная игра +5 · Дриблинг +3',goalkeeperImpact:'Выбор позиции +6 · Игра ногами +4'},
  {name:'Парень из деревни',desc:'Закалённый характер, выносливость и путь через труд.',impact:'Выносливость +9 · Сила +7 · Скорость +4 · Короткий пас −3',goalkeeperImpact:'Прыжки +5 · Выходы на мячи +3'},
  {name:'Уличный талант',desc:'Фантазия, дриблинг и импровизация, но меньше тактической школы.',impact:'Дриблинг +10 · Ловкость +7 · Ускорение +4 · Позиционная игра −5',goalkeeperImpact:'Игра ногами +5 · Реакция +3'},
  {name:'Выпускник академии',desc:'Системная подготовка, пас и понимание игры.',impact:'Короткий пас +6 · Длинный пас +5 · Позиционная игра +7 · Перехваты +3',goalkeeperImpact:'Выбор позиции +7 · Ловля мяча +4 · Пас рукой +3'},
  {name:'Спортивная семья',desc:'Дисциплина, режим и физическая подготовка.',impact:'Выносливость +6 · Баланс +5 · Ловкость +4 · Сила +2',goalkeeperImpact:'Игра ногами +4 · Реакция +3 · Прыжки +2'},
  {name:'Поздно обнаруженный талант',desc:'Необычные способности, которые ещё предстоит раскрыть.',impact:'Завершение атак +6 · Сила +4 · Короткий пас −2',goalkeeperImpact:'Реакция +5 · Игра один на один +4'}
]
const traitGroups = [
  {title:'Игровая натура',items:[['Командный диспетчер','Видит поле и чаще ищет обостряющую передачу.'],['Индивидуалист','Чаще идёт в обводку и берёт игру на себя.'],['Хладнокровный завершитель','Лучше сохраняет спокойствие в голевых моментах.'],['Авантюрист','Не боится рискованных решений.']]},
  {title:'Отношение к команде',items:[['Лидер','Берёт ответственность и поддерживает партнёров.'],['Командный игрок','Лучше взаимодействует с партнёрами.'],['Душа раздевалки','Помогает атмосфере и сплочённости.'],['Одиночка','Сильнее концентрируется на личной цели.']]},
  {title:'Характер и психология',items:[['Хладнокровный','Сохраняет спокойствие под давлением.'],['Вспыльчивый','Эмоционален, может завести команду.'],['Самоуверенный','Не боится сложных решений.'],['Несгибаемый','Быстрее приходит в себя после неудач.']]}
] as const

const traitImpacts: Record<string,{outfield:string;goalkeeper:string}> = {
  'Командный диспетчер': {outfield:'Короткий пас +3',goalkeeper:'Игра ногами +3 · Пас рукой +2'},
  'Индивидуалист': {outfield:'Дриблинг +3 · Короткий пас −2',goalkeeper:'Реакция +2 · Выбор позиции −1'},
  'Хладнокровный завершитель': {outfield:'Завершение атак +3',goalkeeper:'Игра один на один +3 · Реакция +2'},
  'Авантюрист': {outfield:'Дриблинг +2 · Навесы +2 · Позиционная игра −2',goalkeeper:'Выходы на мячи +3'},
  'Лидер': {outfield:'Позиционная игра +2',goalkeeper:'Выбор позиции +2 · Пас рукой +2'},
  'Командный игрок': {outfield:'Короткий пас +2',goalkeeper:'Выбор позиции +2 · Пас рукой +2'},
  'Душа раздевалки': {outfield:'Выносливость +1',goalkeeper:'Пас рукой +2 · Реакция +1'},
  'Одиночка': {outfield:'Удар +2 · Короткий пас −2',goalkeeper:'Реакция +2 · Выбор позиции −1'},
  'Хладнокровный': {outfield:'Завершение атак +1 · Позиционная игра +2',goalkeeper:'Игра один на один +3 · Реакция +2'},
  'Вспыльчивый': {outfield:'Сила +2 · Отбор мяча +1',goalkeeper:'Выходы на мячи +2 · Выбор позиции −1'},
  'Самоуверенный': {outfield:'Удар +2 · Дриблинг +1',goalkeeper:'Игра один на один +2'},
  'Несгибаемый': {outfield:'Выносливость +2 · Сила +1',goalkeeper:'Реакция +2'}
}

const originPhotos = [
  // Curated Pexels photos matched to each backstory; direct CDN avoids the unavailable Unsplash host.
  'https://images.pexels.com/photos/4933849/pexels-photo-4933849.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/9040075/pexels-photo-9040075.png?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/17791559/pexels-photo-17791559.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/37926436/pexels-photo-37926436/free-photo-of-young-soccer-players-practicing-on-sunny-field.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/8033809/pexels-photo-8033809.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/37980267/pexels-photo-37980267/free-photo-of-teenager-playing-soccer-on-sunny-field.jpeg?auto=compress&cs=tinysrgb&w=1200'
]
const CAREER_ART_SPRITE = '/podkat/assets/career-art.svg'
const traitImages: Record<string,string> = {"Командный диспетчер":"dispatcher","Индивидуалист":"solo","Хладнокровный завершитель":"finisher","Авантюрист":"risk","Лидер":"leader","Командный игрок":"team","Душа раздевалки":"locker","Одиночка":"lone","Хладнокровный":"calm","Вспыльчивый":"fire","Самоуверенный":"confidence","Несгибаемый":"resilience"}

const defaultAvatar: AvatarOptions = {hair:'Короткая',hairColor:'Тёмный',skin:'Средний',face:'Обычное',facialHair:'Без бороды',body:'Атлетичное'}
const avatarOptions = {
  hair:['Короткая','Кудри','Средняя','Бритая'],
  hairColor:['Тёмный','Русый','Светлый','Рыжий'],
  skin:['Светлый','Средний','Смуглый','Тёмный'],
  face:['Обычное','Узкое','Широкое','Выразительные скулы'],
  body:['Стройное','Атлетичное','Мощное']
}

function blankDraft(): PlayerDraft {
  return {firstName:'',lastName:'',nationality:'',city:'',position:'',foot:'',club:'',origin:'',traits:['','',''],avatar:{...defaultAvatar},skills:{},seed:Math.floor(Math.random()*1_000_000_000)}
}

function loadDraft(): PlayerDraft {
  try {
    const saved=JSON.parse(localStorage.getItem(DRAFT_KEY)||'null')
    if(!saved)return blankDraft()
    return {...blankDraft(),...saved,avatar:{...defaultAvatar,...saved.avatar,hair:saved.avatar?.hair==='Ёжик'?'Короткая':saved.avatar?.hair||defaultAvatar.hair,body:'Атлетичное'}}
  } catch { return blankDraft() }
}
function rand<T>(items: readonly T[]): T { return items[Math.floor(Math.random()*items.length)] }
function createSkills(d: PlayerDraft): Record<string,number> {
  const values: Record<string,number> = {}
  const seed=d.seed||[d.nationality,d.position,d.origin].join('|').split('').reduce((sum,ch)=>sum+ch.charCodeAt(0),0)
  FIELD_SKILLS.forEach(([key],i)=>values[key]=35+((seed+i*7)%21))
  GOALKEEPER_SKILLS.forEach(([key],i)=>values[key]=35+((seed+i*5)%16))
  const bump=(key:string,n:number)=>values[key]=Math.max(20,Math.min(85,(values[key]||40)+n))
  if(d.origin==='Парень из деревни'){bump('stamina',9);bump('strength',7);bump('speed',4);bump('shortPassing',-3)}
  if(d.origin==='Спортивная семья'){bump('stamina',6);bump('balance',5);bump('agility',4);bump('strength',2)}
  if(d.origin==='Сын футбольной звезды'){bump('shortPassing',7);bump('longPassing',4);bump('positioning',5);bump('dribbling',3)}
  if(d.origin==='Уличный талант'){bump('dribbling',10);bump('agility',7);bump('acceleration',4);bump('positioning',-5)}
  if(d.origin==='Выпускник академии'){bump('shortPassing',6);bump('longPassing',5);bump('positioning',7);bump('interceptions',3)}
  if(d.origin==='Поздно обнаруженный талант'){bump('finishing',6);bump('strength',4);bump('shortPassing',-2)}
  if(d.position==='Центральный нападающий'){bump('finishing',7);bump('shooting',5);bump('speed',3)}
  if(d.position.includes('вингер')){bump('speed',6);bump('acceleration',6);bump('dribbling',5);bump('crossing',3)}
  if(d.position.includes('полузащитник')){bump('shortPassing',6);bump('longPassing',4);bump('positioning',4)}
  if(d.position.includes('защитник')){bump('tackling',8);bump('marking',7);bump('heading',4);bump('strength',3)}
  if(d.position==='Вратарь'){
    GOALKEEPER_SKILLS.forEach(([key],i)=>values[key]=35+((seed+i*5)%16))
    if(d.origin==='Парень из деревни'){bump('gkJumping',5);bump('comingOut',3)}
    if(d.origin==='Спортивная семья'){bump('gkFootwork',4);bump('reflexes',3);bump('gkJumping',2)}
    if(d.origin==='Сын футбольной звезды'){bump('gkPositioning',6);bump('gkFootwork',4)}
    if(d.origin==='Уличный талант'){bump('gkFootwork',5);bump('reflexes',3)}
    if(d.origin==='Выпускник академии'){bump('gkPositioning',7);bump('handling',4);bump('throwing',3)}
    if(d.origin==='Поздно обнаруженный талант'){bump('reflexes',5);bump('oneOnOne',4)}
  }
  if(d.traits.includes('Командный диспетчер'))bump('shortPassing',3)
  if(d.traits.includes('Индивидуалист')){bump('dribbling',3);bump('shortPassing',-2)}
  if(d.traits.includes('Хладнокровный завершитель'))bump('finishing',3)
  if(d.traits.includes('Авантюрист')){bump('dribbling',2);bump('crossing',2);bump('positioning',-2)}
  if(d.traits.includes('Командный игрок'))bump('shortPassing',2)
  if(d.traits.includes('Лидер'))bump('positioning',2)
  if(d.traits.includes('Душа раздевалки'))bump('stamina',1)
  if(d.traits.includes('Одиночка')){bump('shooting',2);bump('shortPassing',-2)}
  if(d.traits.includes('Хладнокровный')){bump('finishing',1);bump('positioning',2)}
  if(d.traits.includes('Вспыльчивый')){bump('strength',2);bump('tackling',1)}
  if(d.traits.includes('Самоуверенный')){bump('shooting',2);bump('dribbling',1)}
  if(d.traits.includes('Несгибаемый')){bump('stamina',2);bump('strength',1)}
  if(d.position==='Вратарь'){
    if(d.traits.includes('Командный диспетчер')){bump('gkFootwork',3);bump('throwing',2)}
    if(d.traits.includes('Командный игрок')||d.traits.includes('Лидер')){bump('gkPositioning',2);bump('throwing',2)}
    if(d.traits.includes('Хладнокровный')||d.traits.includes('Хладнокровный завершитель')){bump('oneOnOne',3);bump('reflexes',2)}
    if(d.traits.includes('Авантюрист'))bump('comingOut',3)
    if(d.traits.includes('Несгибаемый'))bump('reflexes',2)
    if(d.traits.includes('Душа раздевалки')){bump('throwing',2);bump('reflexes',1)}
    if(d.traits.includes('Одиночка')){bump('reflexes',2);bump('gkPositioning',-1)}
    if(d.traits.includes('Вспыльчивый')){bump('comingOut',2);bump('gkPositioning',-1)}
    if(d.traits.includes('Самоуверенный'))bump('oneOnOne',2)
  }
  values.weakFoot = 20+(seed%21)
  return values
}
export function calculateOvr(skills:Record<string,number>,position:Position|''):number {
  const keys = position==='Вратарь'?GOALKEEPER_SKILLS.map(x=>x[0]):position==='Опорный полузащитник'?['tackling','interceptions','positioning','shortPassing','stamina','strength','marking','speed']:position==='Центральный нападающий'?['finishing','shooting','shotPower','speed','acceleration','dribbling','heading','weakFoot']:position.includes('защитник')?['tackling','interceptions','positioning','marking','heading','strength','speed','stamina']:position.includes('полузащитник')?['shortPassing','longPassing','dribbling','positioning','stamina','agility','tackling','speed']:['speed','acceleration','dribbling','crossing','finishing','shortPassing','agility','weakFoot']
  const avg=keys.reduce((sum,key)=>sum+(skills[key]||40),0)/keys.length
  const raw=avg<=55?50+(avg-35)*0.5:60+(avg-55)*0.975
  return Math.max(40,Math.min(99,Math.round(raw)))
}
export function Avatar({value,club,large=false}:{value:AvatarOptions;club:string;large?:boolean}) {
  return <Avatar3D value={value} club={club} large={large}/>
}

export default function CareerCreator({onCreate,onStartOver=()=>{}}:{onCreate:(draft:PlayerDraft)=>void;onStartOver?:()=>void}) {
  const [draft,setDraft]=useState<PlayerDraft>(()=>loadDraft())
  const [step,setStep]=useState(()=>{try{return Number(JSON.parse(localStorage.getItem(DRAFT_KEY)||'{}').step)||1}catch{return 1}})
  const [screen,setScreen]=useState<'landing'|'wizard'>('landing')
  const [message,setMessage]=useState('')
  const [hasDraft,setHasDraft]=useState(()=>!!localStorage.getItem(DRAFT_KEY))
  const [citySearch,setCitySearch]=useState('')
  const [cityOpen,setCityOpen]=useState(false)
  const cityList=useMemo(()=>draft.nationality?cities[draft.nationality]||[]:[],[draft.nationality])
  const filteredCities=useMemo(()=>cityList.filter(city=>city.toLocaleLowerCase('ru').includes(citySearch.trim().toLocaleLowerCase('ru'))),[cityList,citySearch])
  const skills=useMemo(()=>createSkills(draft),[draft])
  const ovr=useMemo(()=>Math.max(50,Math.min(60,calculateOvr(skills,draft.position))),[skills,draft.position])
  useEffect(()=>{if(screen==='wizard'){const hasProgress=!!(draft.firstName.trim()||draft.lastName.trim()||draft.nationality||draft.city||draft.position||draft.foot||draft.club||draft.origin||draft.traits.some(Boolean)||step>1);if(hasProgress){localStorage.setItem(DRAFT_KEY,JSON.stringify({...draft,step}));setHasDraft(true)}else{localStorage.removeItem(DRAFT_KEY);setHasDraft(false)}}},[draft,step,screen])
  const update=<K extends keyof PlayerDraft>(key:K,value:PlayerDraft[K])=>setDraft(old=>({...old,[key]:value}))
  const randomize=()=>{
    const country=rand(countries)
    const n=names[country]
    const next:PlayerDraft={firstName:rand(n.first),lastName:rand(n.last),nationality:country,city:rand(cities[country]),position:rand(positions),foot:rand(['Правая','Левая'] as const),club:rand(clubs),origin:rand(origins).name,traits:traitGroups.map(group=>group.items[Math.floor(Math.random()*group.items.length)][0]) as [string,string,string],avatar:{hair:rand(avatarOptions.hair),hairColor:rand(avatarOptions.hairColor),skin:rand(avatarOptions.skin),face:rand(avatarOptions.face),facialHair:'Без бороды',body:'Атлетичное'},skills:{},seed:Math.floor(Math.random()*1_000_000_000)}
    setDraft(next);setCitySearch('');setCityOpen(false);setMessage('Сгенерирован новый футболист. Можно изменить любые данные вручную.')
  }
  const startFresh=()=>{
    if(hasDraft&&!window.confirm('Ты действительно хочешь начать заново? Все данные незавершённой карьеры будут потеряны.'))return
    localStorage.removeItem(DRAFT_KEY);setHasDraft(false);setDraft(blankDraft());setStep(1);setMessage('');setScreen('wizard');onStartOver()
  }
  const begin=()=>{setDraft(blankDraft());setStep(1);setMessage('');setScreen('wizard')}
  const continueDraft=()=>{try{const saved=JSON.parse(localStorage.getItem(DRAFT_KEY)||'{}');setStep(Number(saved.step)||1)}catch{setStep(1)}setMessage('');setScreen('wizard')}
  const validStep1=!!(draft.firstName.trim()&&draft.lastName.trim()&&draft.nationality&&cityList.includes(draft.city)&&draft.position&&draft.foot&&draft.club)
  const validStep2=!!draft.origin
  const validStep3=draft.traits.every(Boolean)
  const missing=[!draft.firstName.trim()&&'имя',!draft.lastName.trim()&&'фамилия',!draft.nationality&&'страна',(!draft.city||!cityList.includes(draft.city))&&'город из списка выбранной страны',!draft.position&&'позиция',!draft.foot&&'ведущая нога',!draft.club&&'стартовый клуб'].filter(Boolean)
  const next=()=>{if(step===1&&!validStep1){setMessage('Заполни обязательные поля: '+missing.join(', ')+'.');return}if(step===2&&!validStep2){setMessage('Выбери предысторию.');return}if(step===3&&!validStep3){setMessage('Выбери по одной черте в каждой категории.');return}setMessage('');setStep(s=>Math.min(4,s+1))}
  const back=()=>{setMessage('');setStep(s=>Math.max(1,s-1))}
  const finish=()=>{const complete={...draft,skills};onCreate(complete);localStorage.removeItem(DRAFT_KEY);setHasDraft(false);setScreen('landing')}
  if(screen==='landing')return <main className="podkat-landing">
    <div className="stadium-lights"></div><div className="landing-top"><div className="landing-logo"><span>П</span>ПОДКАТ</div><small>CAREER MODE</small></div>
    <div className="landing-content"><small className="landing-kicker">ТВОЯ ИСТОРИЯ НАЧИНАЕТСЯ ЗДЕСЬ</small><h1>КАРЬЕРА<br/><em>ФУТБОЛИСТА</em></h1><p>От первого дворового матча до легенды большого футбола</p>
      {hasDraft&&<div className="landing-actions"><button className="gold-button" onClick={continueDraft}>ПРОДОЛЖИТЬ НЕЗАВЕРШЁННУЮ КАРЬЕРУ ↗</button><button className="outline-button" onClick={startFresh}>НАЧАТЬ ЗАНОВО</button></div>}
      {!hasDraft&&<button className="gold-button landing-start" onClick={begin}>НАЧАТЬ КАРЬЕРУ ФУТБОЛИСТА ↗</button>}
    </div>
    <div className="landing-bottom"><span>РОССИЙСКАЯ ПРЕМЬЕР-ЛИГА</span><span>ТВОЙ ПУТЬ. ТВОИ ПРАВИЛА.</span></div>
  </main>
  return <main className="creator-screen">
    <header className="creator-header"><div className="landing-logo"><span>П</span>ПОДКАТ</div><small>СОЗДАНИЕ КАРЬЕРЫ</small><button onClick={()=>setScreen('landing')}>ВЫЙТИ</button></header>
    <div className="creator-layout"><aside className="creator-aside"><small className="landing-kicker">НОВАЯ ГЛАВА</small><h1>Стань тем,<br/><em>кем тебя<br/>запомнят.</em></h1><p>Тебе 16 лет. Профессиональная карьера начинается с одного решения.</p><div className="creator-step-list">{['Твой футболист','Твоя история','Твой характер','Карточка игрока'].map((label,i)=><div className={step===i+1?'current':step>i+1?'done':''} key={label}><b>{step>i+1?'✓':'0'+(i+1)}</b><span>{label}</span></div>)}</div></aside>
      <section className="creator-panel"><div className="creator-panel-head"><div><small>ЭТАП {String(step).padStart(2,'0')} / 04</small><h2>{['Твой футболист','Твоя история','Твой характер','Твоя карточка'][step-1]}</h2></div><span className="age-pill">ВОЗРАСТ · 16</span></div>
      {step===1&&<><div className="creator-fields"><label>Имя<input value={draft.firstName} onChange={e=>update('firstName',e.target.value)} placeholder="Введи имя"/></label><label>Фамилия<input value={draft.lastName} onChange={e=>update('lastName',e.target.value)} placeholder="Введи фамилию"/></label><label>Страна<select value={draft.nationality} onChange={e=>{update('nationality',e.target.value);update('city','');setCitySearch('')}}><option value="">Выбери страну…</option>{countries.map(x=><option key={x}>{x}</option>)}</select></label><label className="city-field">Город<div className="city-picker"><input value={cityOpen?citySearch:draft.city} disabled={!draft.nationality} autoComplete="off" onFocus={()=>{setCitySearch('');setCityOpen(true)}} onChange={e=>{setCitySearch(e.target.value);update('city','');setCityOpen(true)}} onKeyDown={e=>{if(e.key==='Escape')setCityOpen(false);if(e.key==='Enter'&&filteredCities.length===1){e.preventDefault();update('city',filteredCities[0]);setCitySearch('');setCityOpen(false)}}} placeholder={draft.nationality?'Найди и выбери город…':'Сначала выбери страну'}/>{cityOpen&&draft.nationality&&<div className="city-options" role="listbox">{filteredCities.length?filteredCities.map(city=><button type="button" role="option" aria-selected={draft.city===city} key={city} onMouseDown={e=>e.preventDefault()} onClick={()=>{update('city',city);setCitySearch('');setCityOpen(false)}}>{city}</button>):<span>Ничего не найдено</span>}</div>}</div><small>{draft.nationality?(draft.city?'Город выбран. Чтобы изменить, начни поиск.':'Начни вводить название и выбери город из списка'):'Список городов зависит от страны'}</small></label><label>Игровая позиция<select value={draft.position} onChange={e=>update('position',e.target.value as Position)}><option value="">Выбери позицию…</option>{positions.map(x=><option key={x}>{x}</option>)}</select></label><label>Ведущая нога<select value={draft.foot} onChange={e=>update('foot',e.target.value as 'Правая'|'Левая'|'')}><option value="">Выбери…</option><option>Правая</option><option>Левая</option></select></label><label className="wide">Стартовый клуб РПЛ<select value={draft.club} onChange={e=>update('club',e.target.value)}><option value="">Выбери клуб…</option>{clubs.map(x=><option key={x}>{x}</option>)}</select></label></div><button className="random-button" onClick={randomize}>✦ СЛУЧАЙНЫЕ ДАННЫЕ</button></>}
      {step===2&&<div className="origin-choices">{origins.map((x,i)=><button type="button" className={draft.origin===x.name?'origin-choice selected':'origin-choice'} onClick={()=>update('origin',x.name)} key={x.name}><div className="origin-visual-wrap"><img className="origin-visual" src={originPhotos[i]} alt="" loading="lazy" decoding="async"/></div><div className="origin-copy"><small>0{i+1}</small><b>{x.name}</b><span>{x.desc}</span><small className="origin-impact">{draft.position==='Вратарь'?(x.goalkeeperImpact||x.impact):x.impact}</small><i>{draft.origin===x.name?'ВЫБРАНО':'ВЫБРАТЬ'}</i></div></button>)}</div>}
      {step===3&&<div className="trait-choices">{traitGroups.map((group,i)=><section key={group.title}><div className="trait-category-head"><b>0{i+1} / {group.title}</b><small>ВЫБЕРИ ОДНУ ЧЕРТУ</small></div><div className="trait-options">{group.items.map(([name,desc])=><button type="button" className={draft.traits[i]===name?'trait-option selected':'trait-option'} onClick={()=>setDraft(old=>({...old,traits:old.traits.map((v,j)=>j===i?name:v) as [string,string,string]}))} key={name}><svg className="trait-visual" viewBox="0 0 64 64" aria-hidden="true"><use href={`${CAREER_ART_SPRITE}#trait-${traitImages[name]}`} xlinkHref={`${CAREER_ART_SPRITE}#trait-${traitImages[name]}`}/></svg><b>{name}</b><span>{desc}</span><small className="trait-impact">{draft.position==='Вратарь'?'ВРАТАРЬ':'ПОЛЕВОЙ'} · {draft.position==='Вратарь'?traitImpacts[name].goalkeeper:traitImpacts[name].outfield}</small></button>)}</div></section>)}</div>}
      {step===4&&<div className="final-preview"><div className="final-player-card"><div className="final-card-top"><span>ПОДКАТ / PLAYER CARD</span><b>ВОЗРАСТ · 16 ЛЕТ</b></div><Avatar value={draft.avatar} club={draft.club} large/><div className="final-player-name"><small>{draft.position.toUpperCase()} · {draft.nationality.toUpperCase()}</small><h3>{draft.firstName} {draft.lastName}</h3><span>{draft.city} · {draft.foot.toLowerCase()} нога</span></div><div className="final-player-bottom"><div><small>СТАРТОВЫЙ КЛУБ</small><b>{draft.club}</b></div><strong>{ovr}<small>OVR</small></strong></div></div><div className="avatar-editor"><div className="avatar-editor-head"><b>ВНЕШНОСТЬ ИГРОКА</b><small>НАСТРОЙ АВАТАР</small></div>{([['hair','Причёска',avatarOptions.hair],['hairColor','Цвет волос',avatarOptions.hairColor],['skin','Цвет кожи',avatarOptions.skin],['face','Черты лица',avatarOptions.face]] as [keyof AvatarOptions,string,string[]][]).map(([key,label,options])=><label key={key}>{label}<select value={draft.avatar[key]} onChange={e=>update('avatar',{...draft.avatar,[key]:e.target.value})}>{options.map(x=><option key={x}>{x}</option>)}</select></label>)}</div><div className="final-details"><div><small>ПРЕДЫСТОРИЯ</small><b>{draft.origin}</b></div><div><small>ЧЕРТЫ ХАРАКТЕРА</small><b>{draft.traits.join(' · ')}</b></div><div><small>ПОТЕНЦИАЛ РАЗВИТИЯ</small><b>ОТКРОЕТСЯ В КАРЬЕРЕ</b></div></div></div>}
      {message&&<p className="creator-message">{message}</p>}
      <div className="creator-actions">{step>1&&<button className="back-button" onClick={back}>← НАЗАД</button>}<span>{step===1?'Все поля обязательны':step===2?'Выбери свою историю':step===3?'По одной черте из каждой категории':'Проверь игрока перед стартом'}</span>{step<4?<button className="gold-button" onClick={next}>ДАЛЕЕ ↗</button>:<button className="gold-button" onClick={finish}>НАЧАТЬ КАРЬЕРУ ↗</button>}</div>
      </section>
    </div>
  </main>
}
