import { jobs, start, select, move, ready, release, reset } from './press.js'
import { inks, prepare } from './prints.js'

const find = selector => document.querySelector(selector)
const canvas = find('#print')
const tabs = find('#tabs')
const next = find('#next')
const status = find('#status')
const guide = find('#guide')
const book = []
let sheet, draw, drag

function button(text, action) {
  const b = document.createElement('button')
  b.textContent = text
  b.onclick = action
  return b
}

function begin(index) {
  sheet = start(index)
  draw = prepare(sheet)
  find('h2').textContent = sheet.job.title
  find('#number').textContent = index ? 'Poster 0'+index+' / 04' : 'Practice postcard'
  find('#dots').replaceChildren(...jobs.map((_,i)=>{
    const dot = document.createElement('i')
    dot.className = i===index ? 'current' : i<index ? 'done' : ''
    return dot
  }))
  tabs.replaceChildren(...sheet.plates.map(p=>{
    const tab = button(p.name, ()=>{
      if (drag) return
      select(sheet,p)
      update()
    })
    const swatch = document.createElement('i')
    swatch.style.setProperty('--color',inks[p.name])
    tab.prepend(swatch)
    return tab
  }))
  find('#controls').hidden = false
  find('#signed').hidden = true
  canvas.className = ''
  find('#ticket').style.minHeight = ''
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label',sheet.job.title+'. Drag the selected ink or use arrows and Enter.')
  guide.textContent = index
    ? 'Pick an ink. Drag on the sheet to match crosses. Release when ✓ appears.'
    : 'Drag on the sheet to match cyan crosses to black. Release when ✓ appears.'
  update()
  window.studioFeedback?.event('job_started',{index})
}

function paint(message) {
  draw(canvas)
  const p = sheet.active
  const hit = ready(sheet)
  const fraction = hit ? 1 : Math.max(.04,1-Math.hypot(p.x,p.y)/100)
  find('.meter div').style.transform = 'scaleX('+fraction+')'
  const text = hit ? (drag ? 'Release to print!' : 'Tap or press Enter') : message || 'Align '+p.name.toLowerCase()
  if (status.textContent!==text) status.textContent = text
}

function update(message) {
  for (const [i,p] of sheet.plates.entries()) {
    const tab = tabs.children[i]
    tab.disabled = p.seated
    tab.firstChild.textContent = p.seated ? '✓' : ''
    tab.setAttribute('aria-pressed',p===sheet.active)
  }
  paint(message)
}

function animatePrint(roll) {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    canvas.animate(roll ? [{clipPath:'inset(0 0 97%)'},{clipPath:'inset(0)'}]
      : [{transform:'scale(.985)'},{transform:'scale(1)'}],{duration:roll?800:180,easing:'ease-out'})
  }
}

function drop() {
  if (!release(sheet)) return paint('Closer · drag again')
  if (sheet.active) {
    update('Next · '+sheet.active.name)
    animatePrint(false)
    return
  }
  draw(canvas)
  canvas.className = 'finished'
  canvas.tabIndex = -1
  canvas.setAttribute('aria-label',sheet.job.title+' completed')
  const proof = document.createElement('canvas')
  proof.width = canvas.width
  proof.height = canvas.height
  proof.getContext('2d').drawImage(canvas,0,0)
  book.push(proof)
  window.studioFeedback?.event('job_printed',{index:sheet.index})
  if (book.length===jobs.length) return gallery()
  find('#ticket').style.minHeight = find('#ticket').offsetHeight+'px'
  find('#controls').hidden = true
  find('#signed').hidden = false
  next.textContent = sheet.index ? 'Next poster →' : 'First poster →'
  next.focus({preventScroll:true})
  animatePrint(false)
}

next.onclick = () => {
  begin(sheet.index+1)
  canvas.focus({preventScroll:true})
}

find('#reset').onclick = () => {
  if (drag) return
  reset(sheet)
  update()
}

function track(e) {
  if (drag?.id!==e.pointerId) return
  const scale = 500/canvas.getBoundingClientRect().width
  move(sheet,drag.x+(e.clientX-drag.left)*scale,drag.y+(e.clientY-drag.top)*scale)
  paint()
}

canvas.onpointerdown = e => {
  if (drag || !sheet.active || e.button!==0) return
  canvas.setPointerCapture(e.pointerId)
  const {x,y} = sheet.active
  drag = {id:e.pointerId,left:e.clientX,top:e.clientY,x,y}
  paint()
}
canvas.onpointermove = track
canvas.onpointerup = e => {
  if (drag?.id!==e.pointerId) return
  track(e)
  drag = null
  drop()
}
function cancel() {
  if (!drag) return
  move(sheet,drag.x,drag.y)
  drag = null
  paint()
}
canvas.onpointercancel = canvas.onlostpointercapture = e => {
  if (drag?.id===e.pointerId) cancel()
}
window.addEventListener('blur',cancel)
window.addEventListener('resize',()=>{
  cancel()
  find('#ticket').style.minHeight = ''
})
canvas.onkeydown = e => {
  if (!sheet.active || drag) return
  if (e.key==='Enter' || e.key===' ') {
    e.preventDefault()
    if (!e.repeat) drop()
    return
  }
  const step = e.shiftKey ? 1 : 5
  const delta = { ArrowLeft:[-step,0], ArrowUp:[0,-step], ArrowRight:[step,0], ArrowDown:[0,step] }[e.key]
  if (!delta) return
  e.preventDefault()
  move(sheet,sheet.active.x+delta[0],sheet.active.y+delta[1])
  paint()
}

function gallery() {
  find('main').className = 'gallery'
  find('#folio').hidden = false
  const nav = find('nav')
  function show(index) {
    canvas.getContext('2d').drawImage(book[index],0,0)
    canvas.setAttribute('aria-label',jobs[index].title)
    find('#caption').textContent = 'Set complete  /  '+jobs[index].title
    Array.from(nav.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
  }
  nav.replaceChildren(...book.map((proof,i)=>{
    const tab = button('',()=>show(i))
    tab.setAttribute('aria-label',jobs[i].title)
    tab.append(proof)
    return tab
  }))
  show(book.length-1)
  animatePrint(true)
  nav.lastChild.focus({preventScroll:true})
}

find('#again').onclick = () => {
  book.length = 0
  find('nav').replaceChildren()
  find('main').className = ''
  find('#folio').hidden = true
  begin(0)
  canvas.focus({preventScroll:true})
}

begin(0)
