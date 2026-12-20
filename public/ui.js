import {missing,csv,states} from './plan.js'
const $=id=>document.getElementById(id)
const base=location.hostname.endsWith('github.io')?'https://jiaoqile-26.helpfuldeck8.chatgpt.site':''
const link=k=>location.href.split('#')[0]+'#'+k
const add=(parent,tag,label,action)=>{
 const el=document.createElement(tag)
 el.textContent=label
 if(action)el.onclick=action
 parent.append(el)
 return el
}
const date=new Date(Date.now()+172800000).toISOString().slice(0,10)
$('create').elements.due.value=date
let key=location.hash.slice(1),data,manager='',local=null,timer
function toast(s){
 const m=$('msg')
 ;($('box').open?$('box'):document.body).append(m)
 m.hidden=false;m.textContent=s;clearTimeout(timer);timer=setTimeout(()=>m.hidden=true,4400)
}
window.onunhandledrejection=e=>toast(e.reason.message)
function practice(){
 local={title:'数据库实验三 · 查询与统计',due:date,rows:['陈晓','林一','赵雨','周可','王宁','李明','宋欣','杨晨'].map((name,i)=>{
  const state=['待补交','未交','待核验','未交'][i]||'已收齐'
  return {name,state,id:i,pass:'p'+i,body:state==='未交'?'':'按院系分组统计人数',version:state==='未交'?0:1,note:i===0?'请补充查询结果及行数。':''}
 })}
 manager=key='practice'
 refresh()
}
async function request(path,body){
 if(local){
  const me=local.rows.find(r=>r.pass===key)
  if(path==='view')return {...local,role:me?'student':'owner',rows:me?[me]:local.rows}
  if(path==='submit'){me.body=body.body;me.version++;me.state='待核验'}
  if(path==='review')Object.assign(local.rows[body.id],body)
  return {}
 }
 let res
 try{res=await fetch(base+'/api/'+path,{method:body?'POST':'GET',body:JSON.stringify(body),headers:{Authorization:key,'Content-Type':'application/json'},signal:AbortSignal.timeout(12000)})}
 catch{throw Error('云端连接失败，请检查网络或返回首页选择本机演练')}
 if(!res.headers.get('content-type')?.includes('application/json'))throw Error('网关未返回数据，请尝试本机演练')
 const v=await res.json()
 if(!res.ok)throw Error(v.error)
 return v
}
async function start(path,body={}){
 local=null
 const v=await request(path,body)
 key=manager=v.key
 localStorage.lastBoard=key
 await refresh()
}
$('demo').onclick=()=>start('demo')
$('offline').onclick=practice
$('create').onsubmit=e=>{
 e.preventDefault()
 const b=Object.fromEntries(new FormData(e.target))
 b.names=b.names.split(/\r?\n/).map(n=>n.trim()).filter(Boolean)
 start('create',b)
}
$('home').onclick=()=>location.replace(location.origin+location.pathname+'?home='+Date.now())
if(localStorage.lastBoard)add($('resume'),'button','继续上次收交',()=>{local=null;key=localStorage.lastBoard;refresh()})
async function refresh(){
 data=await request('view')
 const admin=data.role==='owner'
 if(admin)manager=key
 $('mode').textContent=(local?'本机演练 · 不同步 / ':'云端 / ')+(admin?'班委管理':'个人提交')
 $('landing').hidden=true;$('board').hidden=false
 $('title').textContent=data.title
 $('due').textContent=data.due+' 截止 · 允许补交'
 $('admin').hidden=!admin;$('student').hidden=admin
 $('tip').hidden=!!local
 if(admin)return draw()
 const r=data.rows[0]
 $('who').textContent=r.name+' · '+r.state
 $('feedback').textContent=r.state==='待补交'?'退回原因：'+r.note:r.state==='待核验'?'已提交，请等待班委核验。':r.state==='已收齐'?'班委已确认收齐。':'仅展示你的个人记录。'
 const input=$('student').elements.body
 input.value=r.body
 input.disabled=$('send').hidden=!['未交','待补交'].includes(r.state)
 $('back').hidden=!manager
}
$('student').onsubmit=async e=>{
 e.preventDefault()
 const body=e.target.elements.body.value.trim()
 if(!body)return toast('请填写作业内容')
 await request('submit',{body});await refresh()
}
$('back').onclick=()=>{key=manager;refresh()}
$('reload').onclick=refresh
function popup(title){
 $('caption').textContent=title
 $('detail').replaceChildren();$('actions').replaceChildren()
 $('box').showModal()
}
$('close').onclick=()=>$('box').close()
async function copy(text){
 try{await navigator.clipboard.writeText(text);toast('已复制')}
 catch{prompt('请手动复制',text)}
}
$('save').onclick=()=>copy(link(manager))
function review(r){
 popup(r.name+' · 第 '+r.version+' 次提交')
 add($('detail'),'p',r.body)
 if(r.state!=='待核验')return
 const note=add($('detail'),'input','')
 note.placeholder='退回时填写原因';note.maxLength=120
 async function decide(state){
  if(state==='待补交'&&!note.value.trim())return toast('请填写退回原因')
  await request('review',{id:r.id,version:r.version,state,note:state==='待补交'?note.value.trim():''})
  $('box').close();await refresh()
 }
 add($('actions'),'button','退回补交',()=>decide('待补交'))
 add($('actions'),'button','确认收齐',()=>decide('已收齐')).className='primary'
}
function draw(){
 const rows=data.rows
 $('stats').replaceChildren()
 const count=s=>rows.filter(r=>r.state===s).length
 for(const [label,n] of [['已收齐',count('已收齐')+' / '+rows.length],['待核验',count('待核验')],['待补交',count('待补交')],['未交',count('未交')]]){
  const btn=add($('stats'),'button',label,()=>{$('filter').value=label;draw()})
  add(btn,'b',n)
 }
 $('rows').replaceChildren()
 for(const r of rows){
  if(!r.name.toLowerCase().includes($('search').value.trim().toLowerCase())||($('filter').selectedIndex&&$('filter').value!==r.state))continue
  const row=add($('rows'),'div','');row.className='row'
  add(row,'strong',r.name)
  add(row,'em',r.state).className='s'+states.indexOf(r.state)
  add(row,'span',r.version?'第 '+r.version+' 次提交':'暂无记录')
  const tools=add(row,'div','')
  if(r.version)add(tools,'button',r.state==='待核验'?'核验':'查看',()=>review(r))
  if(!local)add(tools,'button','复制入口',()=>copy(link(r.pass)))
  add(tools,'button','个人视图',()=>{key=r.pass;refresh()})
 }
 if(!$('rows').children.length)add($('rows'),'p','没有匹配记录')
}
$('filter').onchange=$('search').oninput=draw
$('remind').onclick=()=>{
 const rows=missing(data.rows)
 popup('需要跟进 · '+rows.length+' 人')
 const text=[data.title+'（'+data.due+' 截止）',...['未交','待补交'].map(s=>s+'：'+(rows.filter(r=>r.state===s).map(r=>r.name).join('、')||'无'))].join('\n')
 add($('detail'),'p',text)
 add($('actions'),'button','复制提醒',()=>copy(text)).className='primary'
}
$('export').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([csv(data.rows)],{type:'text/csv;charset=utf-8'}))
 a.download='收交名单.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
if(key)refresh()

