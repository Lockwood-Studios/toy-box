import { maps, folds, toggle, layout, trace } from './maps.js'
import { pen, print, walker, desk } from './print.js'

const get = s => document.querySelector(s)
const page=get('#page'), stage=get('#stage'), note=get('#note')
const reset=get('#reset'), next=get('#next')
const c=page.getContext('2d')
c.scale(1.5,1.5)
c.lineJoin=c.lineCap='round'
const {box,path,oval,label}=pen(c)
const paper='#fff0c9', gold='#ffca69', teal='#163f39'
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const windows=[]
let index, map, front, back, order, board, route, phase, started, motion, buttons
const hint = [
  'Tap the dashed crease to fold the trail toward home.',
  'Which edge joins the red trails? Tap again to unfold.',
  'Fold the trails together. The last fold sits on top.',
  'Keep the cabin in sight. You may not need every fold.',
  'Blue trails on the back replace the red ones. Try layering them.'
]

function start(i) {
  index=i
  map=maps[i]
  if (!i) windows.length=0
  front=print(map,i,false)
  back=print(map,i,true)
  get('small').textContent=i?'Map 0'+i+' / 04':'Practice fold'
  get('h2').textContent=map.name
  stage.querySelectorAll('button').forEach(b=>b.remove())
  buttons={}
  for (const side of map.folds) {
    const b=document.createElement('button')
    b.className=folds[side].axis==='x'?'fold':'fold horizontal'
    b.dataset.side=side
    b.onclick=()=>change(side)
    stage.append(b)
    buttons[side]=b
  }
  place('')
  phase='ready'
  started=performance.now()
  note.textContent=hint[i]
  next.hidden=true
  reset.hidden=false
  stamps(i-1)
  draw()
}

function stamps(count) {
  get('#stamps').innerHTML=[1,2,3,4].map(n=>
    '<i class="'+(count>=n?'done':n===index?'here':'')+'">'+(count>=n?'✓':n)+'</i>').join('')
  get('#stamps').setAttribute('aria-label',Math.max(count,0)+' of 4 maps complete')
}

function centre({x,y,w,h}) {
  return [550-(x+w/2)*100,450-(y+h/2)*100]
}

function place(value) {
  order=value
  board=layout(map,order)
  route=trace(board.cells)
  for(const [side,b] of Object.entries(buttons)) {
    const folded=order.includes(side)
    b.setAttribute('aria-label',(folded?'Unfold ':'Fold ')+folds[side].name+' edge')
    b.setAttribute('aria-pressed',folded)
  }
}

function change(side) {
  if (phase==='won' || phase==='cover') return
  const from=board
  const opening=order.includes(side)
  place(toggle(order,side))
  motion={side,from,opening}
  phase='folding'
  started=performance.now()
  note.textContent=opening?'Opening the map…':'Folding the '+folds[side].name+' edge…'
  draw()
}

reset.onclick=()=>start(index)
next.onclick=()=>{
  if (phase==='cover') start(0)
  else if (index===4) closeBook()
  else start(index+1)
}

function sheet({layers,rect}) {
  const x=rect.x*100,y=rect.y*100,w=rect.w*100,h=rect.h*100
  c.save()
  c.shadowColor='#071d20a6'; c.shadowBlur=26; c.shadowOffsetY=16
  box(x,y,w,h+5,'#bd9a67')
  c.restore()
  c.save()
  c.beginPath(); c.rect(x,y,w,h); c.clip()
  c.drawImage(front,0,0)
  for(const layer of layers.slice(1)) {
    const {line,axis,sign}=folds[layer.side], vert=axis==='x'
    c.save()
    c.beginPath(); c.rect(layer.x*100,layer.y*100,layer.w*100,layer.h*100); c.clip()
    c.translate(vert?line*200:0,vert?0:line*200)
    c.scale(vert?-1:1,vert?1:-1)
    c.drawImage(back,0,0)
    c.restore()
    // Raised lip and cast shadow on the receiving page.
    c.save()
    if(!vert) c.transform(0,1,1,0,0,0)
    c.translate((line+2*sign)*100,0); c.scale(sign,1)
    const shade=c.createLinearGradient(0,0,20,0)
    shade.addColorStop(0,'#55330cb0'); shade.addColorStop(1,'#55330c00')
    box(0,0,20,900,shade); box(-5,0,5,900,'#fffbddda')
    c.restore()
  }
  c.strokeStyle=paper; c.lineWidth=11; c.strokeRect(x,y,w,h)
  c.restore()
}

function creases([ox,oy]) {
  const r=board.rect
  for(const [side,b] of Object.entries(buttons)) {
    const {axis,line,sign}=folds[side]
    const vert=axis==='x', folded=order.includes(side)
    const a=line*100, lo=100*(vert?r.y:r.x), len=100*(vert?r.h:r.w)
    // Keep tabs clear of one another when two folded edges meet.
    const after=vert ? order.includes('T') : !map.folds.includes('B')
    const tab=after?lo+len+36:lo-36
    const x=vert?a:tab, y=vert?tab:a
    // One native button per crease. Only its round tab sits above crossing strips.
    const long=len+91
    const mid=lo+len/2+(after?45.5:-45.5)
    b.style.setProperty('--x',(ox+(vert?a:mid))/11+'%')
    b.style.setProperty('--y',(oy+(vert?mid:a))/9+'%')
    b.style.setProperty('--width',(vert?78:long)/11+'%')
    b.style.setProperty('--height',(vert?long:78)/9+'%')
    b.style.setProperty('--tab',50+100*(tab-mid)/long+'%')
    c.save()
    if(!vert) c.transform(0,1,1,0,0,0)
    box(a-7,lo,14,len,'#fff8d6c9')
    c.setLineDash([13,13])
    path('M'+a+' '+lo+'v'+len,null,teal,5)
    c.restore()
    c.save(); c.translate(x,y)
    oval(0,4,37,37,'#0a272979')
    oval(0,0,34,34,folded?teal:gold,paper,4)
    if (!vert) c.rotate(Math.PI/2)
    c.scale(sign*(folded?-1:1),1)
    path('M-16 0H15M3 -13L16 0L3 13',null,folded?paper:teal,6)
    c.restore()
  }
}

function foldFrame(t) {
  const {side,from,opening}=motion
  const base=opening?from:board
  const open=opening?board:from
  const {axis,line,sign}=folds[side]
  const vert=axis==='x', pivot=line*100
  const k=Math.cos(Math.PI*(opening?1-t:t))
  // Render the unturned part first, then project the flap around its hinge.
  c.save()
  const r=base.rect
  c.beginPath(); c.rect(r.x*100-1,r.y*100-1,r.w*100+2,r.h*100+7); c.clip()
  sheet(open)
  c.restore()
  if(Math.abs(k)<.001) return
  c.save()
  c.translate(vert?pivot:0,vert?0:pivot)
  c.scale(vert?k:1,vert?1:k)
  c.translate(vert?-pivot:0,vert?0:-pivot)
  const a=open.rect
  const x=vert?pivot-(sign>0?200:0):a.x*100, y=vert?a.y*100:pivot-(sign>0?200:0)
  const w=vert?200:a.w*100,h=vert?a.h*100:200
  c.beginPath(); c.rect(x,y,w,h); c.clip()
  if(k>0) sheet(open)
  else c.drawImage(back,0,0)
  c.globalAlpha=(1-Math.abs(k))*.45
  box(x,y,w,h,k>0?'#fff':'#402406')
  c.restore()
}

function hike(elapsed) {
  if (!route.length) return
  let face=1
  const pace=reduce.matches?105:235
  for (let i=0;i<route.length-1;i++) {
    const a=route[i], b=route[i+1]
    const seam=a.side!==b.side
    const duration=seam?pace*2.8:pace
    const dx=b.x-a.x, dy=b.y-a.y
    if (dx) face=dx
    if(elapsed<duration) {
      const t=elapsed/duration
      const brace=seam?Math.sin(t*Math.PI)**3:0
      // Slow down at the lip so the leading hand meets the paper.
      const step=t+(seam?.075*Math.sin(2*Math.PI*t):0)
      walker(c,50+100*(a.x+dx*step),50+100*(a.y+dy*step),face,
        Math.sin(t*Math.PI*2),brace)
      return
    }
    elapsed-=duration
  }
  const last=route.at(-1)
  if (!last.home) {
    walker(c,50+100*last.x,50+100*last.y,face,0,0)
    note.textContent=!order?hint[index]:map.back?'Trail ends here. Try changing which blue trail lies on top.':
      'Trail ends here. Tap a crease again to unfold it.'
    phase='stuck'
    return
  }
  phase='won'
  if(index) windows.push(snapshot())
  stamps(index)
  note.textContent=index?map.name+' • Home safe!':'Home safe! Your atlas is ready.'
  next.textContent=index===4?'Close atlas →':index?'Next map →':'Start the atlas →'
  next.hidden=false; reset.hidden=true
  Object.values(buttons).forEach(b=>b.hidden=true)
  // Draw a tiny flag when the hiker has entered the cabin.
  const x=last.x*100+50,y=last.y*100+50
  path('M'+x+' '+(y-58)+'v-47',null,teal,4)
  path('M'+x+' '+(y-105)+'l36 10 -36 12Z','#e04d28')
}

function snapshot() {
  const {x,y,w,h}=board.rect
  const [ox,oy]=centre(board.rect)
  const image=document.createElement('canvas')
  image.width=w*60; image.height=h*60
  const p=image.getContext('2d')
  p.drawImage(page,(ox+x*100)*1.5,(oy+y*100)*1.5,w*150,h*150,0,0,image.width,image.height)
  p.scale(.6,.6)
  const trail=new Path2D()
  for(const a of route) trail.lineTo((a.x-x)*100+50,(a.y-y)*100+50)
  p.lineCap=p.lineJoin='round'
  for(const [color,width] of [[paper,26],['#cc4021',15]]) {
    p.strokeStyle=color; p.lineWidth=width; p.stroke(trail)
  }
  return image
}

function closeBook() {
  phase='cover'
  get('small').textContent='Atlas complete'
  get('h2').textContent='Four walks home'
  note.textContent='All four paths, tucked away.'
  next.textContent='Walk again ↺'
  c.clearRect(0,0,1100,900)
  c.save()
  c.translate(550,450); c.rotate(-.032)
  c.shadowBlur=30; c.shadowColor='#071c21'; c.shadowOffsetY=19
  box(-396,-397,794,814,'#702e24')
  c.shadowColor='transparent'
  box(-374,-394,762,800,paper)
  box(-396,-410,793,806,'#ac4130')
  box(-373,-410,14,806,'#782720')
  for (const m of [0,8]) {
    c.strokeStyle=gold; c.lineWidth=2; c.strokeRect(-337+m,-380+m,703-m*2,747-m*2)
  }
  label('✦   Pocket Atlas   ✦',15,-285,'bold 63px Georgia',paper)
  windows.forEach((img,i)=>{
    const x=-285+i%2*318,y=-234+Math.floor(i/2)*288
    box(x-6,y-6,294,222,gold)
    box(x,y,282,210,'#512d28')
    const s=Math.min(282/img.width,210/img.height)
    c.drawImage(img,x+141-img.width*s/2,y+105-img.height*s/2,img.width*s,img.height*s)
    label(maps[i+1].name,x+141,y+249,'italic 29px Georgia',paper)
  })
  c.restore()
  if(!reduce.matches) page.animate([{transform:'perspective(900px) rotateY(-86deg)'},{transform:'none'}],{duration:650,easing:'ease-out'})
}

let frame
function draw() {
  cancelAnimationFrame(frame)
  const elapsed=performance.now()-started
  c.clearRect(0,0,1100,900)
  c.save()
  const offset=centre(board.rect)
  if(phase==='folding') {
    const t=reduce.matches?1:Math.min(1,elapsed/450)
    const before=centre(motion.from.rect)
    c.translate(...offset.map((v,i)=>before[i]+(v-before[i])*t))
    foldFrame(t)
    if(t>=1) {
      phase='walking'; started=performance.now()
      note.textContent=route.length?'Testing the trail…':'Hiker under a fold! Tap again to uncover.'
      if(!route.length) phase='stuck'
    }
  } else c.translate(...offset)
  if(phase!=='folding') {
    sheet(board)
    if (phase==='walking') hike(performance.now()-started)
    else if(phase==='ready') walker(c,route[0].x*100+50,route[0].y*100+50,-1,0,0)
    if(phase!=='won') creases(offset)
  }
  c.restore()
  if(phase==='folding' || phase==='walking') frame=requestAnimationFrame(draw)
}
new ResizeObserver(() => desk(get('#desk'))).observe(get('main'))
start(0)
