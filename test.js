import test from 'node:test'
import assert from 'node:assert/strict'
import {missing} from './public/plan.js'
test('reminders include outstanding revisions and exclude pending reviews',()=>{
 const rows=['未交','待核验','待补交','已收齐'].map(state=>({state}))
 assert.deepEqual(missing(rows),[rows[0],rows[2]])
})
import worker from './dist/server/index.js'
import {database} from './local.js'
const DB=database()
async function call(p,key='',body,status=200){
 const r=await worker.fetch(new Request('http://localhost/api/'+p,{method:body?'POST':'GET',headers:{Authorization:key,'Content-Type':'application/json'},body:JSON.stringify(body)}),{DB})
 assert.equal(r.status,status)
 return r.json()
}
const form={title:'实验一',due:'2026-12-25',names:['甲','乙']}
async function board(){
 const {key}=await call('create','',form)
 return {key,rows:(await call('view',key)).rows}
}
test('reject duplicate names and invalid dates',async()=>{
 await call('create','',{...form,names:['甲',' 甲']},400)
 await call('create','',{...form,due:'2026-02-31'},400)
})
test('private links isolate students and reviewers',async()=>{
 const {rows}=await board()
 assert.equal((await call('view',rows[0].pass)).rows.length,1)
 await call('view','invalid',undefined,403)
 await call('review',rows[0].pass,{},403)
 await call('submit',rows[0].pass,{body:'记录'})
 await call('review',(await board()).key,{id:rows[0].id,state:'已收齐',version:1},409)
})
test('return, resubmit, reject stale approval and lock accepted work',async()=>{
 const {rows,key}=await board()
 const {pass,id}=rows[0],ok={id,state:'已收齐',version:1}
 await call('submit',pass,{body:' '},400)
 await call('submit',pass,{body:'第一版'})
 await call('review',key,{...ok,state:'待补交'},400)
 await call('review',key,{...ok,state:'待补交',note:'请补图'})
 await call('submit',pass,{body:'补交版'})
 await call('review',key,ok,409)
 await call('review',key,{...ok,version:2})
 await call('submit',pass,{body:'覆盖'},409)
 assert.equal((await call('view',pass)).rows[0].state,'已收齐')
})
test('demo creates eight rows and three reminders',async()=>{
 const {key}=await call('demo','',{})
 const {rows}=await call('view',key)
 assert.equal(rows.length,8)
 assert.equal(missing(rows).length,3)
})
