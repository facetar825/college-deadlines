const http = require('node:http')
const fs = require('node:fs')
process.chdir(__dirname)
const file = process.env.DATA || 'events.json'
const items = JSON.parse(fs.readFileSync(fs.existsSync(file)?file:'seed.json'))
function validDate(s){
  if(typeof s !== 'string' || !/^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)?$/.test(s) || !Number.isFinite(Date.parse(s))) return false
  return new Date(s.slice(0,10)).toISOString().startsWith(s.slice(0,10))
}
http.createServer(async(req,res)=>{
  function send(code,data){
    res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
    res.end(JSON.stringify(data))
  }
  const bad = ()=>send(400,{error:'Некорректные поля события'})
  const missing = ()=>send(404,{error:'Событие не найдено'})
  try{
    const path = req.url.split('?')[0]
    const method = req.method
    if(path==='/' && method==='GET'){
      res.setHeader('Content-Type','text/html; charset=utf-8')
      return res.end(fs.readFileSync('../client/index.html'))
    }
    const match = path.match(/^\/events(?:\/(\d+))?$/)
    if(!match) return missing()
    const detail = !!match[1]
    const index = items.findIndex(x=>x.id===Number(match[1]))
    if(detail && index<0) return missing()
    if(method==='GET') return send(200, detail?items[index]:{items})
    if(method!==(detail?'PATCH':'POST')) return send(405,{error:'Метод не поддерживается'})
    let raw='',data
    req.setEncoding('utf8')
    for await(const part of req){
      raw+=part
      if(raw.length>65536) return bad()
    }
    try{data=JSON.parse(raw)}catch{return bad()}
    if(!data || typeof data!=='object' || Array.isArray(data)) return bad()
    const fields = detail?['dueAt','status']:['title','subject','type','dueAt']
    const keys = Object.keys(data)
    if(!keys.length || keys.some(k=>!fields.includes(k))) return bad()
    if(('dueAt' in data || !detail) && !validDate(data.dueAt)) return bad()
    if(detail){
      if('status' in data && !['open','done'].includes(data.status)) return bad()
    }else{
      if(!['assignment','test','exam'].includes(data.type)) return bad()
      for(const k of ['title','subject']){
        if(typeof data[k]!=='string'|| !data[k].trim()) return bad()
        data[k]=data[k].trim()
      }
    }
    const event = detail?{...items[index],...data}:{id:items.reduce((m,x)=>Math.max(m,x.id),0)+1,...data,status:'open'}
    const next = items.slice()
    const at = detail?index:items.length
    next[at]=event
    fs.writeFileSync(file+'.tmp',JSON.stringify(next,null,2))
    fs.renameSync(file+'.tmp',file)
    items[at]=event
    send(detail?200:201,event)
  }catch(e){console.error(e);send(500,{error:'Ошибка сервера'})}
}).listen(Number(process.env.PORT||3000),'127.0.0.1',()=>console.log('Готово'))

