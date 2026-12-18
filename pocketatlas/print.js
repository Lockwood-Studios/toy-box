import { directions, ink } from './maps.js'

const cream = '#fff0c7', dark = '#183c36', red = '#ca4124'
export function pen(c) {
  function draw(path,fill,stroke,width) {
    if (fill) { c.fillStyle=fill; c.fill(path) }
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(path) }
  }
  return {
    path:(d,...args)=>draw(new Path2D(d),...args),
    oval(x,y,rx,ry,...args) {
      const p=new Path2D()
      p.ellipse(x,y,rx,ry,0,0,Math.PI*2)
      draw(p,...args)
    },
    box(x,y,w,h,color) { c.fillStyle=color; c.fillRect(x,y,w,h) },
    label(text,x,y,font,color) {
      c.font=font; c.fillStyle=color; c.textAlign='center'; c.fillText(text,x,y)
    }
  }
}

function seed(n) {
  return () => {
    n = (Math.imul(n,1664525)+1013904223)>>>0
    return n/4294967296
  }
}

function terrain(c,i,trail) {
  const rand = seed(20+i), {path,oval,box,label} = pen(c)
  const woods = ['#a3b86e','#adc580','#cfaa5f','#95bb85','#98aea1'][i]
  box(0,0,900,700,['#f6e0ad','#f4d695','#f6d8a8','#f5dfae','#f3daba'][i])
  // Irregular nested survey contours share a centre and phase.
  for (let j=0;j<15;j++) {
    const x=rand()*950, y=rand()*770, phase=rand()*6
    for(let k=9;k>0;k--){
      let line=''
      for (let t=0;t<6.31;t+=.08) {
        const r=(50+12*k)*(1+.18*Math.sin(3*t+phase)+.07*Math.cos(7*t-phase))
        line+=(t?'L':'M')+(x+r*1.4*Math.cos(t))+' '+(y+r*Math.sin(t))
      }
      path(line+'Z',k===5 && j%2 ? woods+'a5':null,'#94512438',1.5)
    }
  }
  const rivers = [
    'M230 -30C190 145 450 95 403 228S196 410 342 534S401 623 339 730',
    'M-20 280Q151 219 214 327T433 360T718 374T922 308',
    'M614 -10Q690 99 560 178T479 387T416 615L437 740',
    'M-20 400C225 610 249 201 372 318S647 615 925 357',
    'M145 -5Q290 138 204 246T275 458T305 740'
  ]
  const river = rivers[i]
  const width = i===3 ? 125 : 48
  for(const [color,w] of [['#357974',width+9],[cream,width+5],['#65b6b0',width],['#83c9b9',width*.72]]) path(river,null,color,w)
  c.setLineDash([14,13,36,18])
  path(river,null,'#e1f5cc',2)
  c.setLineDash([])
  // Sample the river before drawing the little woodcuts.
  const water = new Path2D(river)
  c.lineWidth=width+26
  const trees=[], peaks=[]
  for(let j=0;j<850;j++) {
    const x=rand()*900, y=rand()*700
    if (trail.some(a=>Math.hypot(x-a.x*100-50,y-a.y*100-50)<65) ||
        c.isPointInStroke(water,x,y) || (x>758 && y<134)) continue
    const ridge=Math.sin(x/128+i*4)*62+144+i*34
    if(Math.abs(y-ridge)<62 && peaks.every(p=>Math.hypot(x-p.x,y-p.y)>76)) {
      peaks.push({x,y,s:.65+rand()*.65})
    } else if(Math.sin(x/52+y/85)+Math.cos(y/56-i)>.44 &&
              trees.every(p=>Math.hypot(x-p.x,y-p.y)>27)) {
      trees.push({x,y,s:.46+rand()*.64})
    } else if(j%4===0) {
      path('M'+x+' '+y+'l-3 -6m7 5l2 -8m3 10l5 -4',null,'#9274378a',2)
    }
  }
  const byHeight=(a,b)=>a.y-b.y
  for(const {x,y,s} of peaks.sort(byHeight)) {
    c.save(); c.translate(x,y); c.scale(s,s)
    path('M-62 33L-7 -51L0 -55L60 33Z','#cc925e','#7b5536',3)
    path('M-1 -50L58 33H-20Z','#9c6949')
    path('M-32 -12L-6 -52L0 -54L29 -13L8 -21L4 -7L-8 -21L-13 -14L-16 -22Z',cream)
    for(let a=0;a<5;a++) path('M'+(9+a*6)+' '+(a*8-15)+'l-9 39',null,'#613a2a88',2)
    c.restore()
  }
  for(const {x,y,s} of trees.sort(byHeight)) {
    c.save(); c.translate(x,y); c.scale(s,s)
    oval(1,19,19,5,'#4f612847')
    box(-2,4,5,18,'#704425')
    path('M0 -35L-14 -7L-8 -8L-19 12Q0 18 19 12L8 -8L14 -7Z',rand()>.5?'#28604a':'#437646')
    path('M0 -34L-14 -7L-8 -8L-19 12L-1 14Z','#a5b74d8a')
    c.restore()
  }
  // Cartographer's north rose.
  c.save(); c.translate(825,80)
  oval(0,0,39,39,'#fff0c7a1',dark,2)
  oval(0,0,33,33,null,dark,1)
  for(let j=0;j<4;j++) {
    path('M-8 0L0 -46L8 0Z',dark)
    path('M0 0V-39L6 0Z',cream)
    c.rotate(Math.PI/2)
  }
  oval(0,0,6,6,red)
  label('N',0,-49,'bold 20px Georgia',dark)
  c.restore()
}

function cabin(c,x,y) {
  const {path,oval,box} = pen(c)
  c.save(); c.translate(x,y)
  oval(2,4,46,12,'#52371d52')
  path('M-32 2V-34L-8 -57L34 -33V2Z',cream,dark,4)
  box(14,-65,12,28,dark)
  path('M-43 -32L-10 -63H17L45 -32H13L-10 -52L-35 -27Z',red,dark,4)
  box(12,-29,20,29,'#d99859')
  box(-19,-20,15,21,dark)
  box(16,-22,11,12,dark)
  box(19,-20,6,8,'#ffcf59')
  c.restore()
}

export function print(map,i,reverse) {
  const sheet=document.createElement('canvas')
  sheet.width=900; sheet.height=700
  const c=sheet.getContext('2d'), {path,box,oval} = pen(c)
  const cells=ink(map,reverse)
  c.lineJoin=c.lineCap='round'
  terrain(c,i,cells)
  if(reverse) box(0,0,900,700,map.back?'#8fbee844':'#ffeab32a')
  for(let n=1;n<9;n++) box(100*n-1,0,2,700,'#453a2233')
  for(let n=1;n<7;n++) box(0,100*n-1,900,2,'#453a2233')
  for (const cell of cells) {
    const {x,y,ports,blue} = cell
    const color=blue?'#1651a0':red
    c.save(); c.translate(100*x+50,100*y+50)
    for(const d of ports) {
      const [dx,dy]=directions[d]
      c.save(); c.rotate(Math.atan2(dy,dx))
      const open=!cells.some(a=>a.x===x+dx && a.y===y+dy)
      box(0,-13,50,26,cream)
      box(0,-8,50,16,color)
      box(13,-2,16,4,cream)
      if(open) path('M28 -16L48 0L28 16Z',color,cream,4)
      c.restore()
    }
    oval(0,0,13,13,cream)
    for(const d of ports) {
      const [dx,dy]=directions[d]
      path('M0 0l'+dx*9+' '+dy*9,null,color,16)
    }
    if(cell.start) oval(0,0,17,17,dark,cream,5)
    if(cell.home) cabin(c,0,0)
    c.restore()
  }
  const rand=seed(i+1)
  for(let n=0;n<62000;n++) box(rand()*900,rand()*700,rand()*3,1,rand()>.5?'#6f432016':'#ffffef21')
  return sheet
}

// A hiker in a wool cap, with a pack, swinging feet and a bracing hand.
export function walker(c,x,y,face,stride,brace) {
  const {oval,path,box}=pen(c)
  c.save(); c.translate(x,y); c.scale(face,1)
  oval(0,3,28,8,'#34251866')
  c.translate(0,-Math.abs(stride)*4-brace*8)
  for(const s of [-1,1]) {
    const foot=s*(7+stride*8)
    path('M'+s*6+' -22L'+foot+' -3h6',null,'#202926',10)
  }
  c.translate(0,brace*13); c.rotate(brace*.28)
  path('M-15 -46Q0 -58 11 -44L16 -18Q0 -13 -17 -18Z','#f8aa21','#302722',4)
  path('M-14 -46Q-35 -49 -29 -22H-14Z','#995226','#302722',4)
  box(-28,-39,14,5,'#f4b755')
  oval(1,-56,16,16,'#ffc07e','#302722',4)
  oval(10,-56,2.7,3.7,dark)
  path('M-19 -61Q-18 -85 1 -84Q18 -83 18 -64L23 -61L21 -57Z','#e84020','#302722',4)
  oval(-5,-85,6,6,cream,'#302722',3)
  path('M-15 -45Q3 -39 15 -45',null,red,8)
  const reach=6+stride*10+brace*25
  path('M-6 -36L'+reach+' '+(-22+brace*13),null,'#302722',12)
  path('M-6 -36L'+reach+' '+(-22+brace*13),null,'#ffbb37',6)
  oval(reach,-22+brace*13,6,6,'#ffcc92','#302722',3)
  c.restore()
}

// Desk details stay outside the play area.
export function desk(canvas) {
  const w=canvas.clientWidth,h=canvas.clientHeight
  canvas.width=w*2; canvas.height=h*2
  const c=canvas.getContext('2d')
  c.scale(2,2)
  const {path,oval,box,label}=pen(c)
  for(const [x,y] of [[.02*w,.82*h],[.96*w,.17*h]]) {
    c.save(); c.translate(x,y); c.rotate(-.65)
    for(let n=0;n<16;n++) {
      let d=''
      for(let j=0;j<=128;j++) {
        const a=j*Math.PI/64
        const r=(70+n*14)*(1+.12*Math.sin(a*3)+.06*Math.cos(a*5+n*.1))
        d+=(j?'L':'M')+(1.23*r*Math.cos(a))+' '+(.81*r*Math.sin(a))
      }
      path(d,null,'#fff3b711',1)
    }
    c.restore()
  }
  if(w<880 || h<540)return
  const s=Math.min(1,(w-Math.min(1000,h*1.22-270))/650)
  c.save(); c.translate(w*.115,h*.69); c.scale(s,s); c.rotate(-.25)
  c.shadowColor='#071a1cbb'; c.shadowBlur=24; c.shadowOffsetY=12
  oval(0,-103,16,16,null,'#ad7839',7)
  oval(0,0,94,94,'#986632')
  c.shadowColor='transparent'
  oval(0,-4,92,92,'#dfad61','#f1cf89',3)
  oval(0,-4,81,81,'#163b38','#72461e',6)
  c.translate(0,-4)
  oval(0,0,53,53,null,'#ddb577',1)
  for(let j=0;j<60;j++) {
    box(-1,68,2,j%5?5:10,'#e2bd7d')
    c.rotate(Math.PI/30)
  }
  for(let j=0;j<4;j++) {
    label('NESW'[j],0,-53,'bold 16px Georgia',cream)
    path('M-5 0L0 -44L5 0Z','#d5b97d')
    c.rotate(Math.PI/2)
  }
  c.rotate(.61)
  path('M-10 0L0 -56L10 0Z','#e05030')
  path('M-10 0L0 56L10 0Z',cream)
  oval(0,0,7,7,'#d8a458','#764424',2)
  c.restore()
  c.save(); c.translate(w*.888,h*.49); c.scale(s,s); c.rotate(.31)
  c.shadowColor='#0a2021'; c.shadowBlur=16; c.shadowOffsetY=9
  path('M-14 -163H14V147L0 200L-14 147Z','#ffbe47')
  c.shadowColor='transparent'
  box(5,-140,9,287,'#ce6e24')
  box(-14,-140,7,287,'#ffe08a')
  path('M-14 147L-6 143L4 148L14 144L0 200Z','#edcb98')
  path('M-5 181L5 181L0 200Z','#162e2d')
  box(-14,-174,28,26,'#e88568')
  box(-15,-150,30,26,'#cdb587')
  for(let y=-148;y<-124;y+=5)box(-15,y,30,2,'#776952')
  c.restore()
}
