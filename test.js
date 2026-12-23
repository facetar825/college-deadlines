const fs=require('node:fs'), {spawn}=require('node:child_process'),assert=require('node:assert/strict')
const base='http://127.0.0.1:39167', data='test-'+process.pid+'.json'
const good={title:'Курсовая работа',subject:'Программирование',type:'assignment',dueAt:'2027-02-01T10:00:00Z'}
const change={status:'done',dueAt:'2027-02-03T11:00:00Z'}
const cases=[
 ['Список','GET','',200],['Поиск','GET','/1',200],['Нет события','GET','/999999',404],
 ['Создание','POST','',201,good],['Нет названия','POST','',400,{...good,title:''}],
 ['Изменение','PATCH','/{{id}}',200,change],['Проверка','GET','/{{id}}',200],
 ['Ошибка статуса','PATCH','/{{id}}',400,{status:'closed'}],['Нет записи','PATCH','/999999',404,change],
 ['Несуществующая дата','POST','',400,{...good,dueAt:'2027-02-30T12:00Z'}],
 ['Повторное чтение','GET','/{{id}}',200]]
let child
async function start(){
 child=spawn(process.execPath,['server/server.js'],{env:{...process.env,PORT:'39167',DATA:require('node:path').resolve(data)},stdio:['ignore','pipe','inherit']})
 await require('node:events').once(child.stdout,'data')
}
async function stop(){
 const exit=require('node:events').once(child,'exit')
 child.kill();await exit
}
async function run(){
 const collection={info:{name:'Дедлайны колледжа',schema:'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'},variable:[{key:'baseUrl',value:'http://127.0.0.1:3000'},{key:'id',value:'1'}],item:[]}
 let log='# Проверки HTTP через Node.js\n\nТестовая база из seed.json. Перед последним запросом сервер перезапущен.\n',id
 await start()
 for(const [name,method,path,code,body] of cases){
  if(name==='Повторное чтение'){await stop();await start()}
  const url='/events'+path, actual=url.replace('{{id}}',id)
  const res=await fetch(base+actual,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  const json=await res.json()
  assert.equal(res.status,code)
  if(code===201){id=json.id;assert.equal(json.status,'open')}
  if(!path && method==='GET')assert.equal(json.items.length,3)
  if(path.includes('{{id}}') && code===200)assert.deepEqual(json,{id,...good,...change})
  const exec=['pm.test("HTTP '+code+'",()=>pm.response.to.have.status('+code+'));']
  if(code===201)exec.push('pm.collectionVariables.set("id",pm.response.json().id);','pm.test("open",()=>pm.expect(pm.response.json().status).to.eql("open"));')
  if(path.includes('{{id}}')&&code===200)exec.push('pm.test("done",()=>pm.expect(pm.response.json().status).to.eql("done"));')
  collection.item.push({name,request:{method,url:'{{baseUrl}}'+url,header:[{key:'Content-Type',value:'application/json'}],body:body?{mode:'raw',raw:JSON.stringify(body,null,2)}:undefined},event:[{listen:'test',script:{type:'text/javascript',exec}}]})
  const entry=collection.item.at(-1)
  entry.response=[{name,originalRequest:entry.request,status:res.statusText,code:res.status,header:[{key:'Content-Type',value:'application/json'}],body:JSON.stringify(json,null,2)}]
  log+='\n## '+name+' — '+method+' '+actual+'\n\n'+(body?'Запрос\n\n    '+JSON.stringify(body)+'\n\n':'')+'Ожидался '+code+', получен '+res.status+'\n\n    '+JSON.stringify(json,null,2).replaceAll('\n','\n    ')+'\n'
 }
 fs.writeFileSync('docs/testing.md',log+fs.readFileSync('docs/client-tests.md','utf8'))
 fs.writeFileSync('postman/college.postman_collection.json',JSON.stringify(collection,null,2))
 console.log('OK',cases.length)
}
run().finally(()=>{child?.kill();fs.rmSync(data,{force:true})})

