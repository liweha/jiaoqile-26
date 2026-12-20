import test from 'node:test'
import assert from 'node:assert/strict'
import {missing} from './public/plan.js'
test('reminders include outstanding revisions and exclude pending reviews',()=>{
 const rows=['未交','待核验','待补交','已收齐'].map(state=>({state}))
 assert.deepEqual(missing(rows),[rows[0],rows[2]])
})
