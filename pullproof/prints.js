import { ready } from './press.js'
// Each drawing is printed once per ink. Knockouts remove only the current ink.
export const inks = { Key: '#201f27', Cyan: '#35cde8', Magenta: '#fa4799', Yellow: '#ffce32' }
export const marks = [[94, 82], [406, 518]]
const tau = Math.PI * 2

function layer() {
  const canvas = document.createElement('canvas')
  canvas.width = 1000
  canvas.height = 1200
  const c = canvas.getContext('2d')
  c.scale(2, 2)
  return c
}

function tools(c) {
  function path(d, width) {
    const p = new Path2D(d)
    if (width) { c.lineWidth = width; c.stroke(p) }
    else c.fill(p, 'evenodd')
  }
  function dot(x, y, r, width) {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    if (width) { c.lineWidth = width; c.stroke() }
    else c.fill()
  }
  function type(str, x, y, w, h, family = 'Arial') {
    c.save()
    c.font = '900 100px ' + family
    c.translate(x, y)
    c.scale(w / c.measureText(str).width, h / c.measureText('H').actualBoundingBoxAscent)
    c.fillText(str, 0, 0)
    c.restore()
  }
  function local(x, y, angle, draw) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    draw()
    c.restore()
  }
  function cut(draw) {
    c.save()
    c.globalCompositeOperation = 'destination-out'
    draw()
    c.restore()
  }
  function star(x, y, r) {
    local(x, y, 0, () => {
      c.scale(r, r)
      path('M0 -1 Q.09 -.09 1 0 Q.09 .09 0 1 Q-.09 .09 -1 0 Q-.09 -.09 0 -1')
    })
  }
  function screen(x, y, w, h, r = 1.4) {
    for (let i = 0; i < w; i += 6)
      for (let j = 0; j < h; j += 6) dot(x+i, y+j+(i%12 ? 3 : 0), r)
  }
  return { c, dot, path, type, cut, local, star, screen, rect: c.fillRect.bind(c) }
}

function postcard({ c, dot, path, rect, cut, star, type, local, screen }, ink) {
  const bird = 'M44 354 Q127 319 175 258 Q134 208 111 117 Q199 144 242 232 Q308 172 445 175 Q362 203 306 270 Q259 332 207 312 L124 380 L159 310 Z'
  if (ink === 'Cyan') {
    dot(250, 253, 137)
    cut(() => {
      dot(277, 235, 82)
      for (let i=0; i<16; i++) rect(70, 267+i*8, 360, 1+i*.37)
    })
    screen(50, 215, 60, 84)
    screen(390, 239, 60, 84)
    path(bird, 13)
    for (let j=0; j<5; j++)
      for (let i=-1; i<7; i++) local(48+i*68+j%2*34, 376+j*18, 0, () => {
        path('M-34 0 Q-17 -21 0 0 T34 0 V14 Q17 35 0 14 T-34 14Z')
      })
    return
  }
  path(bird)
  cut(() => {
    path('M208 295 Q267 277 313 239 Q263 314 208 295')
    for (let i=0; i<6; i++) {
      path('M'+(118+10*i)+' '+(136+7*i)+' l'+(38+2*i)+' 65 l-8 -9Z')
      path('M'+(299+i*6)+' '+(225+i*4)+' l81 -37 l-50 18Z')
    }
  })
  dot(285, 239, 26)
  path('M300 225 L342 233 L304 242Z')
  cut(() => dot(293, 231, 4))
  for (const [x,y,r] of [[61,179,14],[85,146,7],[397,295,17],[366,324,8],[340,129,10]]) star(x,y,r)
  for (let i=0; i<6; i++) local(87+i*68,405,0,()=>path('M-34 0 Q-17 -21 0 0 T34 0', 4))
  rect(42,457,416,41)
  cut(() => type('P A R   A V I O N', 65,488,370,21))
  local(384, 367, -.19, () => {
    dot(0,0,49)
    cut(() => {
      dot(0,0,43,2)
      type('AIR', -29, -4, 58, 22)
      type('MAIL', -31, 22, 62, 20)
    })
  })
}

function specimen({ c, path, dot, type, cut, star, rect, screen }, ink) {
  const key = ink === 'Key'
  if (key) {
    type('SPECIMEN   Nº 01', 43,125,154,15,'monospace')
    type('DISPLAY   /   96 PT', 299,125,157,15,'monospace')
    star(250,118,17)
    rect(42,480,416,4)
    rect(42,491,416,2)
    c.translate(7,9)
  }
  const glyphs = [
    'M51 141H236V192H177V294H109V192H51Z',
    'M248 141H321L349 198L377 141H447L379 246V294H314V246Z',
    'M51 306H164A60 60 0 0 1 164 426H119V459H51Z M119 350V383H142A16.5 16.5 0 0 0 142 350Z',
    'M249 306H444V349H317V364H426V401H317V416H444V459H249Z'
  ]
  for (const [i,d] of glyphs.entries()) {
    if (key) path(d, 6)
    else if ((i===0 || i===3) === (ink==='Magenta')) path(d)
    else {
      c.save()
      c.clip(new Path2D(d),'evenodd')
      if (i<2) {
        for (let x=-120; x<470; x+=11) path('M'+x+' 300l180 -180',5)
      } else screen(45,304,405,156,2.3)
      c.restore()
    }
  }
  if (!key) {
    dot(238,296,35)
    cut(() => star(238,296,31))
  }
}

function koi({ c, local, path, cut, dot, type, screen, rect }, ink) {
  const key = ink==='Key'
  if (key) {
    type('K O I    G A R D E N', 94,493,312,22,'Georgia')
    rect(45,481,38,2)
    rect(417,481,38,2)
  } else {
    dot(250,281,179,5)
    dot(250,281,169,2)
  }
  for (let i=0; i<2; i++) local(250,281,i*Math.PI, () => {
    const body = 'M-94 68 Q-126 -64 2 -110 Q86 -141 86 -83 Q84 -37 15 -35 Q-55 -32 -94 68Z'
    const tail = 'M-94 66 Q-87 77 -42 106 Q-85 108 -101 85 Q-119 108 -149 100 Q-108 83 -94 66'
    const fins = 'M-28 -81 Q-75 -114 -105 -66 L-42 -51Z M4 -56 Q-54 6 12 -6 L28 -49Z'
    if (key) {
      path(body,4)
      path(tail)
      path(fins,3)
      dot(55,-95,7)
      cut(()=>dot(57,-97,2))
      path('M34 -109 Q5 -92 34 -60 M84 -78 Q110 -84 110 -52 M83 -74 Q98 -71 94 -48',3)
      for(let j=0; j<5; j++) path('M-93 69l'+(10+j*6)+' '+(31-j*3),1.7)
    } else if ((ink==='Cyan') === (i===0)) {
      path(body)
      path(fins)
      cut(() => {
        dot(-51,-26,23)
        dot(20,-111,18)
        for(let j=0;j<5;j++) path('M-86 17 Q-74 -17 -46 -25 M-36 -72l'+(-29-j*6)+' '+(-23+j*6),2)
      })
      dot(135,0,11,3)
      dot(114,25,5)
      dot(139,40,7,2)
      path('M-166 -140 A38 38 0 1 0 -135 -109 L-169 -105Z')
    } else {
      dot(-10,-69,22)
      dot(65,-64,14)
      path(tail,7)
      c.save()
      c.clip(new Path2D(body))
      screen(-101,-90,70,133,2)
      c.restore()
    }
  })
}

function alpine({ path, dot, cut, rect, type, local, screen }, ink) {
  const peaks = 'M40 335L129 207L164 242L232 148L327 266L373 211L460 336V389H40Z'
  if (ink==='Yellow') {
    dot(294,239,136)
    cut(()=>{ for(let i=0;i<8;i++) rect(119,221+i*13,338,i+1) })
    rect(42,342,416,13)
    type('ALPINE', 49,492,402,66)
  } else if (ink==='Cyan') {
    path(peaks)
    cut(()=>path('M90 254L129 207L161 242L134 232L127 245L120 234Z M154 258L232 147L312 248L248 202L237 221L213 200Z M338 255L373 210L404 252L371 237Z'))
    cut(()=>path('M42 316 H320 A16 16 0 0 1 336 332V347H42Z'))
    rect(42,375,416,37)
    screen(40,122,89,72)
  } else if (ink==='Magenta') {
    path('M232 148L210 264L168 316L327 266Z M129 207L122 270L68 310L164 242Z M373 211L370 274L436 301Z')
    rect(42,316,278,31)
    dot(320,331,16)
    type('ALPINE', 49,492,402,66)
    cut(()=>{ for(let i=0;i<5;i++) rect(42,431+i*6,416,2) })
  } else {
    path(peaks,3)
    rect(42,348,416,68)
    cut(()=>{ for(let i=0;i<6;i++) dot(74+i*71,407,29) })
    for(let i=0;i<13;i++) rect(49+i*21,322,14,12)
    path('M42 316 H320 A16 16 0 0 1 336 332V347H42 M127 316V348 M228 316V348',4)
    for (const [x,y,s] of [[45,355,1.3],[81,360,.72],[371,360,.91],[407,360,1.5],[445,360,1.1]]) {
      local(x,y,0,()=>path('M0 -'+(88*s)+' L-30 0H30Z'))
    }
    type('ALPINE', 54,498,402,66)
    cut(()=>type('ALPINE', 49,492,402,66))
    type('EXPRESS', 47,123,99,16)
  }
}

function market({ c, dot, local, path, star, cut, type, rect, screen }, ink) {
  const k = ink==='Key', m = ink==='Magenta', y = ink==='Yellow', b = ink==='Cyan'
  if (b || m) {
    rect(42,102,416,329)
    cut(()=>{
      dot(250,200,79)
      rect(42,268,416,152)
      if (m) screen(51,114,409,60,1.6)
      for (let i=0;i<19;i++) star(54+i*22,127+(i*53%117),i%3?4:10)
    })
  }
  if (y) dot(250,200,79)
  if (k) {
    type('NIGHT',181,192,138,40)
    type('MARKET',179,232,142,31)
    path('M42 130Q129 235 250 105 Q371 235 458 130',4)
    rect(42,420,416,78)
    cut(()=>{
      type('NOODLES',62,468,111,23)
      type('OPEN   LATE',332,468,108,23)
      for(let j=0;j<3;j++) rect(52,478+j*6,396,2)
    })
  }
  for (let side=0;side<2;side++) local(side?500:0,0,0,()=>{
    if (side) c.scale(-1,1)
    if (k) {
      rect(47,200,14,222)
      rect(151,272,11,148)
      rect(43,355,120,6)
      rect(43,393,120,6)
      for(let i=0;i<4;i++) {
        rect(68+i*21,330,14,26)
        rect(72+i*21,321,6,14)
        dot(75+i*21,383,12,3)
      }
    }
    if (y || m) rect(56,276,96,144)
    if (m) cut(()=>rect(57,306,96,87))
    if (b) {
      rect(62,363,87,30)
      for(let i=0;i<4;i++) dot(75+i*21,337,10)
    }
    for(let i=0;i<6;i++) {
      const x=27+i*26
      if (k || (i%2 ? b : m)) {
        const d='M'+x+' 260 h26 l-14 38 q-13 20 -26 0Z'
        path(d,k?3:0)
      }
    }
    for(let j=0;j<3;j++) local(66+j*44,[152,165,163][j],0,()=>{
      if (k) {
        rect(-2,0,4,24)
        rect(-10,14,20,8)
        rect(-10,70,20,8)
        rect(-2,78,4,10)
      }
      if (b || m || y) cut(()=>rect(-20,21,40,50))
      const lamp = 'M-10 21Q-28 46 -10 71H10Q28 46 10 21Z'
      if (k || y || (m && j!==1)) path(lamp,k?3:0)
      if (k) for(let i=0;i<4;i++) path('M-15 '+(33+9*i)+'q15 4 30 0',1.5)
    })
  })
  // Lucky cat behind a bowl.
  const cat = 'M177 400V326L188 263L225 291Q250 284 275 291L312 263L323 326V400Z'
  if (b || m || y) cut(()=>path(cat))
  if (k) {
    path(cat,5)
    path('M186 302L192 275L209 294Z M290 294L309 275L314 302Z')
    path('M198 330Q211 305 224 330 M276 330Q289 305 302 330 M236 343Q244 356 250 342Q256 356 264 343',5)
    path('M241 332H259L250 344Z')
    for(let i=0;i<3;i++) path('M202 '+(342+i*6)+'l-37 '+(i*6-5)+' M298 '+(342+i*6)+'l37 '+(i*6-5),3)
  }
  if (m) {
    dot(207,343,10)
    dot(293,343,10)
    path('M229 288H271L250 318Z')
  }
  for (const x of [186,314]) {
    if (k || y) dot(x,385,21,k?4:0)
    if (k) for(let i=-1;i<=1;i++) rect(x+9*i-1,371,3,13)
  }
  const bowl='M164 398H336Q322 468 250 468Q178 468 164 398Z'
  if (k) {
    cut(()=>path(bowl))
    path(bowl,5)
    rect(214,465,72,8)
    rect(166,409,168,4)
    path('M187 420l17 16 15 -16 16 16 15 -16 15 16 15 -16 16 16 16 -16',4)
    path('M272 398l66 -89 M279 398l78 -69',5)
  }
  if (b || m) path(bowl)
  if (m) cut(()=>rect(165,398,170,48))
  if (y || k) for(let i=0;i<8;i++) dot(204+13*i,390,9,k?3:0)
}

const prints = [postcard, specimen, koi, alpine, market]

function paper() {
  const c = layer()
  let seed = 81
  function random() {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0
    return seed / 4294967296
  }
  const texture = c.createImageData(1000,1200)
  for (let i=0; i<texture.data.length; i+=4) {
    texture.data.fill(random()>.45?255:0,i,i+3)
    texture.data[i+3] = random()*27
  }
  c.putImageData(texture,0,0)
  for (let i=0;i<13500;i++) {
    c.strokeStyle = random()>.45?'#fff5d832':'#50260014'
    c.lineWidth = random()*.8
    const x=random()*500, y=random()*600
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(x+random()*8-4,y+random()*5-2.5)
    c.stroke()
  }
  return c.canvas
}

const grain = paper()

function separation(index, name) {
  const c = layer()
  c.fillStyle = c.strokeStyle = inks[name]
  c.beginPath()
  c.rect(42,102,416,396)
  c.clip()
  prints[index](tools(c),name)
  return c.canvas
}

function furniture(c, sheet) {
  c.fillStyle = c.strokeStyle = inks.Key
  for (const x of [42,458]) for (const y of [102,498]) {
    c.fillRect(x+(x===42?-20:6),y,14,1)
    c.fillRect(x,y+(y===102?-20:6),1,14)
  }
  c.font='bold 12px monospace'
  c.fillText('P / P    '+ (sheet.index ? '0'+sheet.index+'   —   POSTER' : '00   —   POSTCARD'),31,34)
  c.fillText('FIRST EDITION     •     1 / 1',31,574)
  c.fillText('✳',455,574)
  for (const [i,plate] of [...sheet.plates,{name:'Key'}].entries()) {
    c.fillStyle=inks[plate.name]
    c.fillRect(450-i*21,22,19,13)
  }
}

function target(c,x,y,color,aligned) {
  c.save()
  c.translate(x,y)
  const {dot,path} = tools(c)
  c.fillStyle='#fff9e7'
  if (aligned) {
    c.fillStyle='#007453'
    dot(0,0,17)
    c.strokeStyle='white'
    path('M-9 0L-2 7L10 -7',4)
  } else {
    if (color==='Key') dot(0,0,16)
    for (const [tone,width] of [['#fffaec',5],[color==='Yellow'?'#db8100':inks[color],2.8]]) {
      c.strokeStyle=tone
      dot(0,0,11,width)
      path('M-17 0H17M0 -17V17',width)
    }
  }
  c.restore()
}

export function prepare(sheet) {
  const key = separation(sheet.index,'Key')
  const colors = sheet.plates.map(p=>separation(sheet.index,p.name))
  return canvas => {
    const c = canvas.getContext('2d')
    c.save()
    c.scale(canvas.width/500,canvas.height/600)
    c.fillStyle='#fff6df'
    c.fillRect(0,0,500,600)
    furniture(c,sheet)
    c.globalCompositeOperation='multiply'
    sheet.plates.forEach((p,i)=>c.drawImage(colors[i],p.x,p.y,500,600))
    c.drawImage(key,0,0,500,600)
    c.globalCompositeOperation='source-over'
    const p=sheet.active
    if (p) for (const [x,y] of marks) {
      const hit=ready(sheet)
      target(c,x,y,'Key',hit)
      if (!hit) target(c,x+p.x,y+p.y,p.name,false)
    }
    c.drawImage(grain,0,0,500,600)
    c.restore()
  }
}
