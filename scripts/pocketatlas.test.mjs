import test from 'node:test'
import assert from 'node:assert/strict'
import { maps, ink, layout, toggle, trace } from '../pocketatlas/maps.js'

function* orders(folds, order = '') {
  yield order
  for (const side of folds) {
    if (!order.includes(side)) yield* orders(folds, order+side)
  }
}

const solutions = ['L','R','LT','RB','RTL']
maps.forEach((map,i) => test(map.name, () => {
  for (const back of [false,true]) {
    const cells = ink(map, back)
    assert.equal(new Set(cells.map(c=>c.x+10*c.y)).size, cells.length)
    for (const c of cells) assert.equal(c.ports.length, c.start || c.home ? 1 : 2)
  }
  const winners = []
  for (const order of orders(map.folds)) {
    const {cells,rect} = layout(map,order)
    const route = trace(cells)
    for (const c of cells.values()) {
      assert.ok(c.x>=rect.x && c.x<rect.x+rect.w && c.y>=rect.y && c.y<rect.y+rect.h)
    }
    assert.equal(new Set(route).size, route.length)
    if (route.at(-1)?.home) {
      winners.push(order)
      assert.ok(route.some(c=>c.side))
      if (map.back) assert.deepEqual([...new Set(route.filter(c=>c.blue).map(c=>c.side))], ['R','T','L'])
    }
    for (const side of order) assert.equal(toggle(order,side),order.replace(side,''))
    assert.equal([...order].reduce(toggle,order),'')
  }
  assert.deepEqual(winners, [solutions[i]])
}))

test('a neighbouring trail must face the walker', () => {
  const start = {x:1,y:1,start:true,ports:['E']}
  const end = {x:2,y:1,home:true,ports:['E']}
  const cells = new Map([[11,start],[12,end]])
  assert.deepEqual(trace(cells),[start])
  end.ports = ['W']
  assert.deepEqual(trace(cells),[start,end])
  cells.delete(12)
  cells.set(13,{...end,x:3})
  assert.deepEqual(trace(cells),[start])
})

test('the last walk cannot use the front print alone', () => {
  const map = {...maps.at(-1), back:null}
  for (const order of orders(map.folds)) assert.ok(!trace(layout(map,order).cells).at(-1)?.home)
})
