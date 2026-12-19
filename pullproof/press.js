// Positions and tolerances are in sheet units, independent of pixel density.
export const jobs = [
  { title: 'Sea mail', limit: 17, inks: { Cyan: [56, -39] } },
  { title: 'Type specimen', limit: 13, inks: { Magenta: [-47, 34], Cyan: [58, -31] } },
  { title: 'Koi garden', limit: 11, inks: { Cyan: [-54, -48], Magenta: [41, 57] } },
  { title: 'Alpine line', limit: 9, inks: { Yellow: [58, 53], Cyan: [-67, 27], Magenta: [34, -49] } },
  { title: 'Night market', limit: 8, inks: { Magenta: [63, -43], Yellow: [-49, -57], Cyan: [-36, 55] } }
]

export function start(index) {
  const job = jobs[index]
  const plates = Object.keys(job.inks).map(name => ({ name, seated: false }))
  const sheet = { index, job, plates, active: plates[0] }
  plates.forEach(p => reset(sheet, p))
  return sheet
}

export function reset(sheet, plate = sheet.active) {
  if (!plate || plate.seated) return
  const [x, y] = sheet.job.inks[plate.name]
  Object.assign(plate, { x, y })
}

export function select(sheet, plate) {
  if (sheet.plates.includes(plate) && !plate.seated) sheet.active = plate
}

export function move(sheet, x, y) {
  if (!sheet.active) return
  // Keep both pairs of marks on the paper even after dragging off the desk.
  sheet.active.x = Math.max(-76, Math.min(76, x))
  sheet.active.y = Math.max(-64, Math.min(64, y))
}

export function ready({ active, job }) {
  return !!active && Math.hypot(active.x, active.y) <= job.limit
}

export function release(sheet) {
  if (!ready(sheet)) return false
  Object.assign(sheet.active, { x: 0, y: 0, seated: true })
  sheet.active = sheet.plates.find(p => !p.seated)
  return true
}
