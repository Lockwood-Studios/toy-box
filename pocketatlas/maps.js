// Two digits give column and row. A compass letter at an open end points
// out of that cell. The first stroke starts the walk, the last ends at home.
export const maps = [
  {
    name: 'Pine Hollow', folds: 'L',
    lines: ['65 55 54 44 W', 'W 04 03 13 12 02 W', 'W 42 52 62 61']
  },
  {
    name: 'Otter Bend', folds: 'LR',
    lines: ['25 35 45 E', 'E 85 75 74 84 83 82 E', 'W 03 13 14 S', 'E 42 41 31 21']
  },
  {
    name: 'Juniper Pass', folds: 'TL',
    lines: ['75 65 55 45 W', 'W 05 15 14 04 03 W', 'N 30 31 41 40 50 60 N', 'N 64 74 84']
  },
  {
    name: 'Heron Marsh', folds: 'TBR',
    lines: ['02 12 S', 'S 16 15 25 35 36 46 45 55 65 66 S', 'S 72 71 81 82 E', 'N 30 31 41 51 N', 'E 42 41']
  },
  {
    name: 'Moonrise Peak', folds: 'LTR',
    lines: ['46 45 E', 'W 05 04 14 13 03 W', 'N 31 41 51 61 E', 'E 83 73 72 N', 'W 44'],
    // Indexed by the front stroke they replace, in original sheet coordinates.
    back: { 1: 'W 03 02 12 13 14 04 W', 2: 'N 50 60 61 51 41 40 W', 3: 'E 85 75 74 84 N' }
  }
]

export const directions = { N:[0,-1], E:[1,0], S:[0,1], W:[-1,0] }
const opposite = { N:'S', S:'N', W:'E', E:'W' }
export const folds = {
  L: { axis:'x', line:2, sign:1, name:'left' },
  R: { axis:'x', line:7, sign:-1, name:'right' },
  T: { axis:'y', line:2, sign:1, name:'top' },
  B: { axis:'y', line:5, sign:-1, name:'bottom' }
}
export const toggle = (order, side) => order.includes(side) ? order.replace(side,'') : order + side

function bearing(cell, next) {
  if (!next || directions[next]) return next
  return Object.keys(directions).find(d =>
    directions[d][0] === next[0]-cell[0] && directions[d][1] === next[1]-cell[1])
}

export function ink(map, reverse = false) {
  const cells = []
  map.lines.forEach((front, i) => {
    const line = (reverse && map.back?.[i] || front).split(' ')
    line.forEach((key, j) => {
      if (directions[key]) return
      const ports = [bearing(key, line[j-1]), bearing(key, line[j+1])].filter(Boolean)
      cells.push({ x:+key[0], y:+key[1], ports, start:i===0 && j===0,
        home:i===map.lines.length-1 && j===line.length-1,
        blue:Boolean(reverse && map.back?.[i]) })
    })
  })
  return cells
}

const keyOf = ({x,y}) => x+10*y

// Only the top print is walkable. At an overlap the most recent flap
// covers the earlier print. Replaying the remaining folds restores it.
export function layout(map, order) {
  const rect = { x:0, y:0, w:9, h:7 }
  const layers = [{ ...rect, side:'' }]
  const front = ink(map), back = ink(map,true)
  const cells = new Map(front.map(c => [keyOf(c), c]))
  for (const side of order) {
    const {axis, line, sign} = folds[side]
    const size = axis==='x' ? 'w' : 'h'
    if (sign===1) rect[axis] = line
    rect[size] -= 2
    const panel = { ...rect, [axis]:line+(sign<0 ? -2 : 0), [size]:2, side }
    layers.push(panel)
    const inside = (c,r) => c.x>=r.x && c.y>=r.y && c.x<r.x+r.w && c.y<r.y+r.h
    for (const [k,c] of cells) {
      if (!inside(c,rect) || inside(c,panel)) cells.delete(k)
    }
    for (const original of back) {
      const cell = { ...original, [axis]:2*line-1-original[axis], side }
      if (!inside(cell,panel)) continue
      cell.ports = cell.ports.map(d => directions[d][+(axis==='y')] ? opposite[d] : d)
      cells.set(keyOf(cell),cell)
    }
  }
  return { rect, cells, layers }
}

export function trace(cells) {
  let cell = [...cells.values()].find(c => c.start)
  const route = [], visited = new Set()
  let entry
  while (cell && !visited.has(cell)) {
    visited.add(cell)
    route.push(cell)
    if (cell.home) break
    const exit = cell.ports.find(d => d!==entry)
    if (!exit) break
    const [dx,dy] = directions[exit]
    entry = opposite[exit]
    cell = cells.get(keyOf({x:cell.x+dx,y:cell.y+dy}))
    if (!cell?.ports.includes(entry)) break
  }
  return route
}
