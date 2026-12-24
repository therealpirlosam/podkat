import type { AvatarOptions } from './CareerCreator'

type Props = { value: AvatarOptions; club: string; large?: boolean }

const kits: Record<string, [string, string]> = {
  'Зенит':['#54a9df','#f2f5f8'],'Краснодар':['#171717','#e7e0ce'],'Спартак':['#c92b35','#f4f0e9'],
  'Динамо':['#1786d0','#f4f4f4'],'Локомотив':['#168b50','#e9eee8'],'ЦСКА':['#c72f3c','#234d91'],
  'Ростов':['#2878b9','#e8d8a8'],'Рубин':['#8e1e35','#e9e2d5'],'Крылья Советов':['#2b8a52','#f1f1e8'],
  'Акрон':['#c22d34','#ece7dc']
}
const skinTones: Record<string, [string,string,string]> = {
  'Светлый':['#f0d0b4','#d79e7d','#f8dfc9'],'Средний':['#c99570','#9d684e','#e2b18c'],
  'Смуглый':['#a87350','#754832','#c48b65'],'Тёмный':['#80543c','#573626','#a87554']
}
const hairTones: Record<string,string> = {'Тёмный':'#211b19','Русый':'#755334','Светлый':'#c3a06a','Рыжий':'#984b2c'}

export default function Avatar3D({value,club,large=false}:Props) {
  const [skin,shadowSkin,lightSkin]=skinTones[value.skin]||skinTones['Средний']
  const hair=hairTones[value.hairColor]||hairTones['Тёмный']
  const [kit,trim]=kits[club]||['#a98a52','#f1e7d0']
  const faceScale=value.face==='Узкое'?.91:value.face==='Широкое'?1.09:1
  const hairStyle=value.hair==='Ёжик'?'Короткая':value.hair
  const stubbleDots=[[119,250],[126,259],[134,266],[143,270],[151,274],[121,265],[130,275],[141,280],[150,283],[210,274],[219,270],[228,266],[237,259],[241,250],[230,275],[219,280],[210,283],[200,288],[160,298],[169,302],[180,304],[191,302],[200,298],[154,291],[206,291]]
  const curlPoints=Array.from({length:17},(_,i)=>({x:91+i*11,y:92+(i%3)*5,r:9+(i%2)*2}))
  const showBeard=value.facialHair==='Короткая борода'
  const showStubble=value.facialHair==='Лёгкая щетина'
  const showMoustache=value.facialHair==='Усы'
  return <div className={large?'avatar-art avatar-large avatar-3d':'avatar-art avatar-3d'} role="img" aria-label="Статичный портрет футболиста">
    <svg viewBox="0 0 360 420" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <linearGradient id="portrait-bg" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#382c1e"/><stop offset=".52" stopColor="#171513"/><stop offset="1" stopColor="#090909"/></linearGradient>
        <radialGradient id="portrait-glow" cx=".5" cy=".35" r=".65"><stop stopColor="#c7a45d" stopOpacity=".3"/><stop offset="1" stopColor="#c7a45d" stopOpacity="0"/></radialGradient>
        <linearGradient id="skin-grad" x1=".12" y1=".1" x2=".9" y2=".9"><stop stopColor={lightSkin}/><stop offset=".52" stopColor={skin}/><stop offset="1" stopColor={shadowSkin}/></linearGradient>
        <linearGradient id="hair-grad" x1=".15" y1="0" x2=".85" y2="1"><stop stopColor={hair} /><stop offset=".55" stopColor={hair}/><stop offset="1" stopColor="#100e0d"/></linearGradient>
        <linearGradient id="shirt-grad" x1="0" y1="0" x2="1" y2="1"><stop stopColor={trim}/><stop offset=".22" stopColor={kit}/><stop offset=".72" stopColor={kit}/><stop offset="1" stopColor={trim}/></linearGradient>
        <linearGradient id="lip-grad" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#8e5148"/><stop offset="1" stopColor="#542f2c"/></linearGradient>
        <filter id="portrait-shadow" x="-30%" y="-20%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
      </defs>
      <rect width="360" height="420" fill="url(#portrait-bg)"/>
      <rect width="360" height="420" fill="url(#portrait-glow)"/>
      <ellipse cx="180" cy="400" rx="118" ry="24" fill="#000" opacity=".55" filter="url(#portrait-shadow)"/>
      {/* shoulders and neck */}
      <path d="M37 420 Q45 342 113 323 L145 307 H215 L247 323 Q315 342 323 420Z" fill="url(#shirt-grad)"/>
      <path d="M37 420 Q45 342 113 323 L145 307 H215 L247 323 Q315 342 323 420" fill="none" stroke={trim} strokeOpacity=".55" strokeWidth="3"/>
      <path d="M145 287 L145 342 Q180 371 215 342 L215 287Z" fill="url(#skin-grad)"/>
      <path d="M145 319 Q180 347 215 319" fill="none" stroke={shadowSkin} strokeWidth="5" opacity=".45"/>
      <path d="M146 339 Q180 365 214 339 L230 420 H130Z" fill="url(#shirt-grad)"/>
      <path d="M155 342 L180 367 L205 342" fill="none" stroke={trim} strokeWidth="5" opacity=".85"/>
      {/* ears */}
      <g transform={`translate(180 0) scale(${faceScale} 1) translate(-180 0)`}>
        <path d="M91 174 Q62 155 63 190 Q65 224 99 230 L111 204Z" fill="url(#skin-grad)"/>
        <path d="M269 174 Q298 155 297 190 Q295 224 261 230 L249 204Z" fill="url(#skin-grad)"/>
        <path d="M78 187 Q91 180 98 201 M282 187 Q269 180 262 201" fill="none" stroke={shadowSkin} strokeWidth="5" strokeLinecap="round" opacity=".65"/>
        {/* face silhouette */}
        <path d="M93 133 Q96 75 180 73 Q264 75 267 133 L258 225 Q248 284 211 310 Q180 333 149 310 Q112 284 102 225Z" fill="url(#skin-grad)"/>
        <path d="M102 223 Q113 282 149 310 Q180 333 211 310 Q247 282 258 223 Q248 289 211 316 Q180 341 149 316 Q111 289 102 223Z" fill={shadowSkin} opacity=".32"/>
        {/* temples and cheek shaping */}
        <path d="M104 190 Q113 225 137 238 Q119 241 106 224Z M256 190 Q247 225 223 238 Q241 241 254 224Z" fill={shadowSkin} opacity=".24"/>
        <path d="M116 225 Q139 243 158 235 M244 225 Q221 243 202 235" fill="none" stroke={lightSkin} strokeWidth="8" opacity=".22" strokeLinecap="round"/>
        {/* brows */}
        <path d="M118 171 Q137 157 158 168" fill="none" stroke={hair} strokeWidth="9" strokeLinecap="round"/>
        <path d="M202 168 Q223 157 242 171" fill="none" stroke={hair} strokeWidth="9" strokeLinecap="round"/>
        {/* eyes */}
        <path d="M119 190 Q138 174 158 190 Q139 205 119 190Z" fill="#f2e7d8"/>
        <path d="M202 190 Q222 174 241 190 Q221 205 202 190Z" fill="#f2e7d8"/>
        <ellipse cx="139" cy="190" rx="7.5" ry="9" fill="#49352c"/><ellipse cx="221" cy="190" rx="7.5" ry="9" fill="#49352c"/>
        <ellipse cx="140" cy="190" rx="3.7" ry="6" fill="#171412"/><ellipse cx="222" cy="190" rx="3.7" ry="6" fill="#171412"/>
        <circle cx="142" cy="186" r="2.4" fill="#fff"/><circle cx="224" cy="186" r="2.4" fill="#fff"/>
        <path d="M117 189 Q138 171 160 188 M200 188 Q222 171 243 189" fill="none" stroke={shadowSkin} strokeWidth="3" opacity=".6"/>
        {/* nose bridge, tip and nostrils */}
        <path d="M180 190 Q173 218 166 237 Q180 250 194 237 Q187 218 180 190Z" fill={shadowSkin} opacity=".45"/>
        <path d="M180 194 Q176 221 171 235 Q180 242 189 235" fill="none" stroke={lightSkin} strokeWidth="4" strokeLinecap="round" opacity=".55"/>
        <path d="M166 239 Q180 247 194 239" fill="none" stroke={shadowSkin} strokeWidth="3" strokeLinecap="round"/>
        {/* lips */}
        <path d="M157 267 Q169 260 180 265 Q191 260 203 267 Q194 281 180 280 Q166 281 157 267Z" fill="url(#lip-grad)"/>
        <path d="M162 268 Q180 272 198 268" fill="none" stroke="#e1a18c" strokeWidth="2" opacity=".65"/>
        <path d="M164 285 Q180 291 196 285" fill="none" stroke={shadowSkin} strokeWidth="2" opacity=".45"/>
        {/* facial hair */}
        {showStubble&&<g opacity=".62">{stubbleDots.map(([x,y],i)=><circle key={i} cx={x} cy={y} r={i%4===0?1.8:1.25} fill={hair}/>)}</g>}
        {showBeard&&<><path d="M111 245 Q116 271 136 283 Q151 293 164 294 Q180 300 196 294 Q209 293 224 283 Q244 271 249 245 Q251 282 228 307 Q207 328 180 331 Q153 328 132 307 Q109 282 111 245Z" fill="url(#hair-grad)"/><path d="M120 265 Q130 289 151 302 M240 265 Q230 289 209 302" fill="none" stroke="#ffffff" strokeOpacity=".13" strokeWidth="3" strokeLinecap="round"/><path d="M153 257 Q165 250 178 256 Q180 259 180 262 Q183 258 185 256 Q197 250 207 257 Q201 269 188 267 Q183 265 180 262 Q177 265 172 267 Q159 269 153 257Z" fill="url(#hair-grad)"/></>}
        {showMoustache&&<path d="M155 257 Q165 249 178 256 Q180 258 180 261 Q183 258 185 256 Q197 249 205 257 Q199 267 188 266 Q183 264 180 261 Q177 264 172 266 Q161 267 155 257Z" fill="url(#hair-grad)"/>}
        <path d="M157 267 Q169 260 180 265 Q191 260 203 267 Q194 281 180 280 Q166 281 157 267Z" fill="url(#lip-grad)"/><path d="M162 268 Q180 272 198 268" fill="none" stroke="#e1a18c" strokeWidth="2" opacity=".65"/>
        {/* hair styles */}
        {hairStyle==='Бритая'&&<path d="M99 143 Q94 78 180 70 Q266 78 261 143 Q246 115 220 111 Q180 102 140 111 Q114 115 99 143Z" fill={hair} opacity=".62"/>}
        {hairStyle==='Короткая'&&<><path d="M94 157 Q82 91 127 69 Q180 39 233 69 Q278 91 266 157 Q249 123 223 116 Q180 104 137 116 Q111 123 94 157Z" fill="url(#hair-grad)"/><path d="M112 125 Q145 103 180 108 Q218 103 248 125" fill="none" stroke="#ffffff" strokeOpacity=".1" strokeWidth="5"/></>}
        
        {hairStyle==='Средняя'&&<><path d="M91 177 Q79 105 117 72 Q156 36 212 52 Q273 67 272 151 L263 205 Q249 176 248 143 Q225 119 199 119 Q161 111 135 128 Q116 143 108 181Z" fill="url(#hair-grad)"/><path d="M111 128 Q128 97 164 93 Q192 87 213 102" fill="none" stroke="#ffffff" strokeOpacity=".12" strokeWidth="5"/></>}
        {hairStyle==='Кудри'&&<><path d="M91 155 Q82 91 128 67 Q180 36 232 67 Q278 91 269 155Z" fill={hair}/>{curlPoints.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r={p.r} fill={hair} stroke="#ffffff" strokeOpacity=".08" strokeWidth="2"/>)}<path d="M102 130 Q180 78 258 130" fill="none" stroke="#ffffff" strokeOpacity=".1" strokeWidth="5"/></>}
      </g>
      {/* jersey details */}
      <path d="M64 382 Q180 405 296 382" fill="none" stroke={trim} strokeOpacity=".6" strokeWidth="4"/>
      <path d="M85 355 L110 420 M275 355 L250 420" stroke={trim} strokeOpacity=".35" strokeWidth="3"/>
      <circle cx="180" cy="392" r="5" fill={trim} opacity=".75"/>
    </svg>
  </div>
}
