const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const err=(n,error)=>json({error},n)
const id=()=>crypto.randomUUID()
const page=n=>new Response('<meta charset=utf-8><main style="margin:12%;font:24px sans-serif">'+n+(n===404?' 页面不存在':' 暂时无法访问')+' · <a href="/">返回交齐了</a></main>',{status:n,headers:{'Content-Type':'text/html;charset=utf-8'}})
let ready
async function init(db){
 for(const sql of [
 'CREATE TABLE IF NOT EXISTS boards(id TEXT PRIMARY KEY,owner TEXT UNIQUE,title TEXT,due TEXT)',
 'CREATE TABLE IF NOT EXISTS entries(id TEXT PRIMARY KEY,board TEXT,name TEXT,pass TEXT UNIQUE,body TEXT,state TEXT,note TEXT,version INTEGER,updated TEXT)',
 'CREATE INDEX IF NOT EXISTS roster ON entries(board)'])await db.prepare(sql).run()
}
async function route(r,db,p){
 if(r.method==='OPTIONS')return new Response(null,{status:204})
 if(p!=='/health'&&!p.startsWith('/api/')){
  const f=p==='/'?'/index.html':p
  if(!Object.hasOwn(assets,f))return page(404)
  return new Response(assets[f],{headers:{'Content-Type':(f.endsWith('js')?'text/javascript':f.endsWith('css')?'text/css':'text/html')+';charset=utf-8','Referrer-Policy':'no-referrer'}})
 }
 if(!ready)ready=init(db).catch(e=>{ready=null;throw e})
 await ready
 const q=(sql,...args)=>db.prepare(sql).bind(...args)
 if(p==='/health'){
  await db.prepare('SELECT id FROM boards LIMIT 1').first()
  return json({status:'ok',database:'ok',time:new Date().toISOString()})
 }
 const post=r.method==='POST'
 let b={}
 if(post){
  if(!r.headers.get('Content-Type')?.startsWith('application/json'))return err(400,'请发送 JSON')
  try{b=await r.json()}catch{return err(400,'格式不正确')}
  if(!b||typeof b!=='object')return err(400,'格式不正确')
 }
 const demo=p==='/api/demo'
 const now=new Date().toISOString()
 if(post&&(demo||p==='/api/create')){
  const {title,due,names}=demo?{title:'数据库实验三 · 查询与统计',due:new Date(Date.now()+172800000).toISOString().slice(0,10),names:['陈晓','林一','赵雨','周可','王宁','李明','宋欣','杨晨']}:b
  if(typeof title!=='string'||!title.trim()||title.length>60||!/^\d{4}-\d\d-\d\d$/.test(due)||!Number.isFinite(Date.parse(due))||new Date(due).toISOString().slice(0,10)!==due)return err(400,'请核对标题和日期')
  if(!Array.isArray(names)||!names.length||names.length>80||names.some(s=>typeof s!=='string'||!s.trim()||s.length>32)||new Set(names.map(s=>s.trim())).size!==names.length)return err(400,'请填写 1 至 80 人，重名请添加学号区分')
  const board=id(),key=id()
  const stmts=[q('INSERT INTO boards VALUES (?,?,?,?)',board,key,title.trim(),due)]
  names.forEach((name,i)=>{
   const state=demo?['待补交','未交','待核验','未交'][i]||'已收齐':'未交'
   const sent=state!=='未交'
   stmts.push(q('INSERT INTO entries VALUES (?,?,?,?,?,?,?,?,?)',id(),board,name.trim(),id(),sent?'实验记录：按院系统计学生人数，使用 GROUP BY 进行分组。':'',state,i===0&&demo?'请补充查询结果及行数。':'',Number(sent),sent?now:''))
  })
  if(db.batch)await db.batch(stmts)
  else for(const s of stmts)await s.run()
  return json({key})
 }
 const key=r.headers.get('Authorization')||''
 if(!key)return err(403,'请使用专属链接')
 const owner=await q('SELECT * FROM boards WHERE owner=?',key).first()
 const me=owner?null:await q('SELECT * FROM entries WHERE pass=?',key).first()
 if(!me&&!owner)return err(403,'入口无效，请重新获取链接')
 if(!post&&p==='/api/view'){
  const {title,due}=owner||await q('SELECT title,due FROM boards WHERE id=?',me.board).first()
  const rows=owner?(await q('SELECT * FROM entries WHERE board=? ORDER BY rowid',owner.id).all()).results:[me]
  return json({role:owner?'owner':'student',title,due,rows})
 }
 if(post&&p==='/api/submit'){
  if(!me)return err(403,'请使用个人入口')
  if(typeof b.body!=='string'||!b.body.trim()||b.body.length>2000)return err(400,'请输入 1 至 2000 字')
  const change=await q("UPDATE entries SET body=?,state='待核验',version=version+1,updated=? WHERE pass=? AND state IN ('未交','待补交')",b.body.trim(),now,key).run()
  return change.meta.changes?json({ok:true}):err(409,'已提交，请刷新查看')
 }
 if(post&&p==='/api/review'){
  if(!owner)return err(403,'仅班委可核验')
  if(!['已收齐','待补交'].includes(b.state)||typeof b.id!=='string'||!Number.isInteger(b.version))return err(400,'状态无效')
  const note=b.state==='待补交'?String(b.note||'').trim():''
  if(b.state==='待补交'&&(!note||note.length>120))return err(400,'请填写退回原因，最多 120 字')
  const change=await q("UPDATE entries SET state=?,note=? WHERE board=? AND id=? AND version=? AND state='待核验'",b.state,note,owner.id,b.id,b.version).run()
  return change.meta.changes?json({ok:true}):err(409,'提交版本或状态已变化，请刷新')
 }
 return err(404,'接口不存在')
}
export default {async fetch(r,{DB}){
 const p=new URL(r.url).pathname
 let res
 try{res=await route(r,DB,p)}catch(e){console.error(e.name);res=p.startsWith('/api/')||p==='/health'?err(500,'服务暂不可用'):page(500)}
 res.headers.set('Access-Control-Allow-Origin','*')
 res.headers.set('Access-Control-Allow-Headers','authorization,content-type')
 res.headers.set('Access-Control-Allow-Methods','GET,POST,OPTIONS')
 console.log(r.method,p,res.status)
 return res
}}
