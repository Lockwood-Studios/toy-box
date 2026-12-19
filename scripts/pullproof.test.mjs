import test from 'node:test'
import assert from 'node:assert/strict'
import { jobs, start, move, select, ready, reset, release } from '../pullproof/press.js'

function orders(list) {
  if (!list.length) return [[]]
  return list.flatMap(i => orders(list.filter(j => j !== i)).map(rest => [i, ...rest]))
}

for (const [index, job] of jobs.entries()) {
  test(job.title + ' seats in every order', () => {
    assert.equal(Object.keys(job.inks).length, [1, 2, 2, 3, 3][index])
    for (const order of orders(Object.keys(job.inks))) {
      const sheet = start(index)
      for (const name of order) {
        assert.ok(sheet.active && !sheet.active.seated)
        const p = sheet.plates.find(p => p.name === name)
        select(sheet, p)
        assert.equal(sheet.active, p)
        assert.equal(ready(sheet), false)
        move(sheet, -500, 500)
        assert.deepEqual([p.x, p.y], [-76, 64])
        assert.equal(release(sheet), false)
        reset(sheet)
        assert.deepEqual([p.x, p.y], job.inks[name])
        move(sheet, job.limit, 1)
        assert.equal(release(sheet), false)
        assert.equal(p.y, 1)
        move(sheet, 0, -job.limit)
        assert.equal(ready(sheet), true)
        assert.ok(release(sheet))
        select(sheet, p)
        assert.notEqual(sheet.active, p)
        reset(sheet, p)
        assert.deepEqual([p.x, p.y, p.seated], [0, 0, true])
      }
      assert.equal(sheet.active, undefined)
      assert.equal(release(sheet), false)
      assert.ok(start(index).plates.every(p => !p.seated))
    }
  })
}
