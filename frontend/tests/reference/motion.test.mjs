// Traces to: L2-024, L2-026, L2-050, L2-072
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createHash} from 'node:crypto'
import {unpackTables, validatePacked} from '../../tools/recovery/motion.mjs'
import * as movement from '../../src/motion/data/movement.js'
import {SETS} from '../../src/motion/data/actions.js'

test('all movement and eight action sets preserve card order and packed bytes including every nibble span', () => {
  const expected=unpackTables()
  assert.equal(SETS.length,8)
  const hash = text => createHash('sha256').update(Buffer.from(text,'base64')).digest('hex')
  for (const [i, table] of [movement,...SETS].entries()) {
    assert.deepEqual(table.CARDS, expected[i].CARDS)
    assert.equal(table.STORE.length, expected[i].STORE.length)
    assert.equal(hash(table.STORE), hash(expected[i].STORE))
    assert.equal(validatePacked(table, 'set '+i), table.CARDS.length)
    assert.throws(()=>validatePacked({...table,STORE:table.STORE.slice(0,-8)},'set '+i), new RegExp('set '+i))
  }
})
