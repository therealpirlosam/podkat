import {describe,expect,it} from 'vitest'
import type {Career} from '../../domain/career/model'
import {createDefaultLifeState} from '../../domain/career/lifeState'
import {createMatchNews,createPressNews,createSocialNews} from './newsFeed'

function makeCareer(overrides:Partial<Career>={}):Career{
 return {...({week:4,firstName:'Алексей',lastName:'Иванов',club:'ФК Калуга',appearances:1,lifeState:createDefaultLifeState()} as unknown as Career),...overrides}
}
const match=(overrides:Partial<NonNullable<Career['lastMatch']>>={})=>({id:1,week:4,opponent:'Сатурн',homeIsPlayer:true,homeScore:2,awayScore:1,outcome:'win',minutesPlayed:75,rating:7.6,playerGoals:0,playerAssists:0,timeline:[],...overrides} as NonNullable<Career['lastMatch']>)
describe('career news feed',()=>{
 it('creates a contextual debut story with the real match score',()=>{
  const updated=createMatchNews(makeCareer(),match())
  expect(updated.lifeState?.newsFeed[0]).toMatchObject({category:'match',importance:'major',headline:'Дебют Алексей Иванов: первый матч за ФК Калуга',body:expect.stringContaining('2 : 1')})
 })
 it('creates a goal headline when the player scores',()=>{
  const updated=createMatchNews(makeCareer({appearances:4}),match({playerGoals:2}))
  expect(updated.lifeState?.newsFeed[0].headline).toContain('оформил дубль')
 })
 it('does not claim a personal performance when the player did not play',()=>{
  const updated=createMatchNews(makeCareer({appearances:3}),match({minutesPlayed:0,rating:null}))
  expect(updated.lifeState?.newsFeed[0].body).toContain('остался вне игры')
 })
 it('creates a social article from the actual latest post',()=>{
  const career=makeCareer({lifeState:{...createDefaultLifeState(),socialPosts:[{id:'post-4',week:4,type:'personal',caption:'Слова громкие',tone:'provocative',likes:20,comments:[{author:'Фанат',text:'Ждём игру'}],followersChange:3,summary:'Резкая публикация'}]}})
  const updated=createSocialNews(career)
  expect(updated.lifeState?.newsFeed[0]).toMatchObject({category:'social',headline:'Слова громкие',comments:[{author:'Фанат',text:'Ждём игру'}]})
 })
 it('records press stories and prevents duplicate articles',()=>{
  const career=makeCareer()
  const once=createPressNews(career,'Игрок ответил журналистам','Спорт сегодня','Взять ответственность','Признал ошибки','press-4')
  const twice=createPressNews(once,'Игрок ответил журналистам','Спорт сегодня','Взять ответственность','Признал ошибки','press-4')
  expect(once.lifeState?.newsFeed).toHaveLength(1)
  expect(twice.lifeState?.newsFeed).toHaveLength(1)
 })
 it('keeps only the latest sixty news items',()=>{
  const newsFeed=Array.from({length:60},(_,i)=>({id:'old-'+i,week:i,category:'club' as const,source:'Клуб',headline:'Новость',body:'Текст',likes:1,comments:[],importance:'normal' as const}))
  const updated=createMatchNews(makeCareer({lifeState:{...createDefaultLifeState(),newsFeed}}),match())
  expect(updated.lifeState?.newsFeed).toHaveLength(60)
  expect(updated.lifeState?.newsFeed[0].id).toBe('news-match-4')
 })
})
