import { useEffect, useRef, type PointerEvent } from 'react'
import * as THREE from 'three'
import type { AvatarOptions } from './CareerCreator'

type Props = { value: AvatarOptions; club: string; large?: boolean }

const kits: Record<string, [string, string]> = {
  'Зенит':['#54a9df','#f2f5f8'],'Краснодар':['#171717','#e7e0ce'],'Спартак':['#c92b35','#f4f0e9'],
  'Динамо':['#1786d0','#f4f4f4'],'Локомотив':['#168b50','#e9eee8'],'ЦСКА':['#c72f3c','#234d91'],
  'Ростов':['#2878b9','#e8d8a8'],'Рубин':['#8e1e35','#e9e2d5'],'Крылья Советов':['#2b8a52','#f1f1e8'],
  'Акрон':['#c22d34','#ece7dc']
}
const skinTones: Record<string, string> = { 'Светлый':'#e4c3a6','Средний':'#c99570','Смуглый':'#986747','Тёмный':'#68432f' }
const hairTones: Record<string, string> = { 'Тёмный':'#24201d','Русый':'#82613d','Светлый':'#c5a36d','Рыжий':'#9b4e2d' }

function material(color: string, roughness = .78) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02 })
}
function addMesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, mat: THREE.Material, x:number,y:number,z:number, sx=1,sy=1,sz=1) {
  const mesh = new THREE.Mesh(geometry, mat)
  mesh.position.set(x,y,z); mesh.scale.set(sx,sy,sz)
  mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh)
  return mesh
}
function sphere(parent: THREE.Object3D, mat: THREE.Material, x:number,y:number,z:number,sx:number,sy:number,sz:number) {
  return addMesh(parent,new THREE.SphereGeometry(1,24,18),mat,x,y,z,sx,sy,sz)
}
function limb(parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, radius:number, mat:THREE.Material) {
  const direction = new THREE.Vector3().subVectors(b,a)
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius*.88,radius,direction.length(),14),mat)
  mesh.position.copy(a).add(b).multiplyScalar(.5)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize())
  mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh)
  sphere(parent,mat,a.x,a.y,a.z,radius,radius,radius)
  sphere(parent,mat,b.x,b.y,b.z,radius*.92,radius*.92,radius*.92)
  return mesh
}
function buildPlayer(scene: THREE.Scene, value: AvatarOptions, club: string) {
  const group = new THREE.Group()
  scene.add(group)
  const [primary,secondary] = kits[club] || ['#a98a52','#f1e7d0']
  const skin = material(skinTones[value.skin] || skinTones['Средний'])
  const hair = material(hairTones[value.hairColor] || hairTones['Тёмный'])
  const shirt = material(primary,.62), trim = material(secondary,.55)
  const shorts = material(primary,.72), socks = material('#e9e5dc'), boots = material('#171614',.48)
  const dark = material('#201b19',.58), white = material('#f4eee3',.42), iris = material('#30231d',.3)
  const faceWidth = value.face === 'Узкое' ? .88 : value.face === 'Широкое' ? 1.13 : 1
  const bodyWidth = value.body === 'Стройное' ? .88 : value.body === 'Мощное' ? 1.16 : 1

  // Athletic torso, tapered at the waist and broader at the shoulders.
  const torso = new THREE.LatheGeometry([
    new THREE.Vector2(.27*bodyWidth,1.22),new THREE.Vector2(.31*bodyWidth,1.34),
    new THREE.Vector2(.29*bodyWidth,1.55),new THREE.Vector2(.39*bodyWidth,1.88),
    new THREE.Vector2(.36*bodyWidth,2.02),new THREE.Vector2(.25*bodyWidth,2.08)
  ],24)
  addMesh(group,torso,shirt,0,0,0)
  // Collar and shoulder seams.
  const collar = new THREE.Mesh(new THREE.TorusGeometry(.105,.025,8,24),trim)
  collar.position.set(0,2.055,0); collar.rotation.x=Math.PI/2; group.add(collar)
  sphere(group,shirt,-.36*bodyWidth,1.91,0,.19,.16,.19)
  sphere(group,shirt,.36*bodyWidth,1.91,0,.19,.16,.19)
  // Sleeves and forearms.
  limb(group,new THREE.Vector3(-.39*bodyWidth,1.9,0),new THREE.Vector3(-.52*bodyWidth,1.58,0),.105,shirt)
  limb(group,new THREE.Vector3(.39*bodyWidth,1.9,0),new THREE.Vector3(.52*bodyWidth,1.58,0),.105,shirt)
  limb(group,new THREE.Vector3(-.52*bodyWidth,1.58,0),new THREE.Vector3(-.57*bodyWidth,1.27,.015),.075,skin)
  limb(group,new THREE.Vector3(.52*bodyWidth,1.58,0),new THREE.Vector3(.57*bodyWidth,1.27,.015),.075,skin)
  // Shorts, thighs, socks and boots.
  const shortsGeo = new THREE.CylinderGeometry(.31*bodyWidth,.34*bodyWidth,.34,24)
  addMesh(group,shortsGeo,shorts,0,1.12,0,1,1,.78)
  limb(group,new THREE.Vector3(-.16,1.0,0),new THREE.Vector3(-.19,.58,0),.115,skin)
  limb(group,new THREE.Vector3(.16,1.0,0),new THREE.Vector3(.19,.58,0),.115,skin)
  limb(group,new THREE.Vector3(-.19,.58,0),new THREE.Vector3(-.2,.19,.015),.075,socks)
  limb(group,new THREE.Vector3(.19,.58,0),new THREE.Vector3(.2,.19,.015),.075,socks)
  sphere(group,trim,-.2,.47,.006,.078,.025,.078); sphere(group,trim,.2,.47,.006,.078,.025,.078)
  sphere(group,boots,-.2,.105,.07,.095,.075,.17); sphere(group,boots,.2,.105,.07,.095,.075,.17)
  // Neck and head with a defined jaw.
  addMesh(group,new THREE.CylinderGeometry(.105,.12,.2,18),skin,0,2.12,0)
  sphere(group,skin,0,2.43,.015,.285*faceWidth,.37,.265)
  sphere(group,skin,0,2.29,.055,.225*faceWidth,.19,.235)
  sphere(group,skin,-.29*faceWidth,2.43,0,.055,.085,.045)
  sphere(group,skin,.29*faceWidth,2.43,0,.055,.085,.045)
  // Eyes, brows and nose are placed on the front of the face.
  for (const side of [-1,1]) {
    sphere(group,white,side*.105*faceWidth,2.47,.247,.052,.026,.018)
    sphere(group,iris,side*.105*faceWidth,2.47,.265,.018,.019,.012)
    const brow = addMesh(group,new THREE.BoxGeometry(.105,.018,.025),hair,side*.105*faceWidth,2.525,.25)
    brow.rotation.z=side*-.08
  }
  sphere(group,skin,0,2.405,.285,.038,.075,.045)
  const mouth = addMesh(group,new THREE.BoxGeometry(.09,.012,.012),dark,0,2.325,.268)
  mouth.rotation.z=0
  // Hair silhouette and selectable cuts.
  if (value.hair !== 'Бритая') {
    sphere(group,hair,0,2.69,-.005,.292, value.hair==='Кудри'?.19:.115,.27)
    if (value.hair==='Кудри') {
      for(let i=0;i<9;i++){
        const angle=i/9*Math.PI*2
        sphere(group,hair,Math.cos(angle)*.23,2.68,Math.sin(angle)*.19,.075,.075,.075)
      }
    } else if (value.hair==='Средняя') {
      sphere(group,hair,0,2.56,-.19,.29,.2,.13)
    } else if (value.hair==='Ёжик') {
      for(let i=0;i<7;i++) sphere(group,hair,(i-3)*.065,2.78,.005,.035,.07,.035)
    }
  } else {
    sphere(group,hair,0,2.69,-.01,.285,.055,.26)
  }
  // Facial hair follows the jaw.
  if (value.facialHair==='Короткая борода') {
    sphere(group,hair,0,2.23,.09,.22,.115,.18)
  } else if (value.facialHair==='Лёгкая щетина') {
    const stubble = material(hairTones[value.hairColor] || '#24201d')
    stubble.transparent=true; stubble.opacity=.48
    sphere(group,stubble,0,2.255,.12,.205,.07,.15)
  } else if (value.facialHair==='Усы') {
    sphere(group,hair,-.055,2.345,.275,.065,.022,.025)
    sphere(group,hair,.055,2.345,.275,.065,.022,.025)
  }
  // Club-coloured side details.
  for(const side of [-1,1]){
    const stripe=addMesh(group,new THREE.BoxGeometry(.025,.55,.012),trim,side*.285*bodyWidth,1.66,.205)
    stripe.rotation.z=side*-.08
  }
  group.position.y=-.12
  return group
}

export default function Avatar3D({value,club,large=false}:Props) {
  const host=useRef<HTMLDivElement>(null)
  const player=useRef<THREE.Group|null>(null)
  const renderer=useRef<THREE.WebGLRenderer|null>(null)
  const scene=useRef<THREE.Scene|null>(null)
  const camera=useRef<THREE.OrthographicCamera|null>(null)
  const drag=useRef<{x:number;rotation:number}|null>(null)

  useEffect(()=>{
    if(!host.current)return
    let currentRenderer:THREE.WebGLRenderer
    try {
      currentRenderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
    } catch { return }
    currentRenderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6))
    currentRenderer.setClearColor(0x000000,0)
    currentRenderer.outputColorSpace=THREE.SRGBColorSpace
    currentRenderer.toneMapping=THREE.ACESFilmicToneMapping
    currentRenderer.toneMappingExposure=1.15
    currentRenderer.domElement.setAttribute('aria-label','Трёхмерная модель футболиста. Проведи пальцем, чтобы повернуть.')
    currentRenderer.domElement.style.display='block'
    currentRenderer.domElement.style.width='100%'
    currentRenderer.domElement.style.height='100%'
    host.current.appendChild(currentRenderer.domElement)
    const currentScene=new THREE.Scene()
    const currentCamera=new THREE.OrthographicCamera(-1.35,1.35,1.55,-1.55,.1,30)
    currentCamera.position.set(0,1.45,7)
    currentCamera.lookAt(0,1.25,0)
    currentScene.add(new THREE.HemisphereLight(0xffe8c2,0x29231b,2.1))
    const key=new THREE.DirectionalLight(0xffedcf,3.2);key.position.set(-3,5,5);currentScene.add(key)
    const fill=new THREE.DirectionalLight(0x9eb7d3,1.15);fill.position.set(3,2,-3);currentScene.add(fill)
    const rim=new THREE.PointLight(0xc7a45d,1.8,8);rim.position.set(0,3,-2);currentScene.add(rim)
    const model=buildPlayer(currentScene,value,club)
    const width=Math.max(host.current.clientWidth,80),height=Math.max(host.current.clientHeight,80)
    currentCamera.left=-1.35*width/height;currentCamera.right=1.35*width/height
    currentCamera.updateProjectionMatrix();currentRenderer.setSize(width,height,false)
    currentRenderer.render(currentScene,currentCamera)
    renderer.current=currentRenderer;scene.current=currentScene;camera.current=currentCamera;player.current=model
    const resize=()=>{
      if(!host.current)return
      const w=Math.max(host.current.clientWidth,80),h=Math.max(host.current.clientHeight,80)
      currentCamera.left=-1.35*w/h;currentCamera.right=1.35*w/h;currentCamera.top=1.55;currentCamera.bottom=-1.55
      currentCamera.updateProjectionMatrix();currentRenderer.setSize(w,h,false);currentRenderer.render(currentScene,currentCamera)
    }
    const observer=new ResizeObserver(resize);observer.observe(host.current)
    return ()=>{
      observer.disconnect()
      currentScene.traverse(object=>{if(object instanceof THREE.Mesh){object.geometry.dispose();const mats=Array.isArray(object.material)?object.material:[object.material];mats.forEach(m=>m.dispose())}})
      currentRenderer.dispose()
      if(host.current?.contains(currentRenderer.domElement))host.current.removeChild(currentRenderer.domElement)
      renderer.current=null;scene.current=null;camera.current=null;player.current=null
    }
  },[value.hair,value.hairColor,value.skin,value.face,value.facialHair,value.body,club])

  const rotate=(event:PointerEvent<HTMLDivElement>)=>{
    if(!player.current||!renderer.current||!scene.current||!camera.current)return
    if(event.type==='pointerdown'){
      drag.current={x:event.clientX,rotation:player.current.rotation.y}
      event.currentTarget.setPointerCapture(event.pointerId)
    } else if(event.type==='pointermove'&&drag.current){
      player.current.rotation.y=drag.current.rotation+(event.clientX-drag.current.x)*.012
      renderer.current.render(scene.current,camera.current)
    } else if(event.type==='pointerup'||event.type==='pointercancel'){
      drag.current=null
    }
  }
  return <div ref={host} className={large?'avatar-art avatar-large avatar-3d':'avatar-art avatar-3d'} onPointerDown={rotate} onPointerMove={rotate} onPointerUp={rotate} onPointerCancel={rotate} title="Проведи пальцем или мышью, чтобы повернуть футболиста" />
}
