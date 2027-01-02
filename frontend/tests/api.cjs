const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {records}=require('../docs/sample.json');
function client(protocol,search,fetch){
 const ctx={location:{protocol,search},fetch,URLSearchParams,setTimeout,clearTimeout,AbortController};
 return vm.runInNewContext(['store','api'].map(x=>fs.readFileSync('base/'+x+'.js','utf8')).join('\n')+';({archiveClient,useApi})',ctx);
}
async function main(){
 let calls=[],response=records, status=200;
 const mock=async(url,opts)=>{calls.push([url,opts.method,opts.body&&JSON.parse(opts.body)]);return {ok:status<300,status,json:async()=>response}};
 for(const [prot,params] of [['file:','?data=api'],['http:','']]){
  const c=client(prot,params,mock);assert.equal(c.useApi,false);assert.equal((await c.archiveClient.list()).length,12);
 }
 assert.equal(calls.length,0);
 const api=client('http:','?data=api',mock).archiveClient;
 let rows=await api.list();assert.equal(rows[0].herb,0);assert.deepEqual(calls[0].slice(0,2),['/api/specimens','GET']);
 const newItem={code:'TEST-01',herb:0,origin:'',place:'',source:'',date:'',traits:'',photos:[]};
 const draft={...newItem,herbId:1,status:'DRAFT',version:1,events:[{time:1,action:'创建'}]};delete draft.herb;
 response=draft;rows=await api.save(rows,newItem,'保存','');
 assert.equal(rows.length,13);assert.deepEqual(calls[1].slice(0,2),['/api/specimens','POST']);
 assert.equal(calls[1][2].action,'SAVE');assert.equal(calls[1][2].version,0);assert.equal(calls[1][2].herbId,1);
 const next={...rows[0],place:'101 室 A 柜 1 层',source:'课堂模拟',traits:'根',photos:[{plate:0,credit:'示意'}]};
 response={...draft,...next,version:2,status:'ARCHIVED'};delete response.herb;
 rows=await api.save(rows,next,'归档','');
 assert.equal(rows[0].status,'ARCHIVED');assert.equal(rows.length,13);
 assert.deepEqual(calls[2].slice(0,2),['/api/specimens/TEST-01','PUT']);assert.equal(calls[2][2].action,'ARCHIVE');
 assert.ok(!('events' in calls[2][2]));assert.ok(!('status' in calls[2][2]));
 response={...response,status:'DRAFT',version:3};rows=await api.save(rows,rows[0],'退回','核对来源');
 assert.deepEqual(calls[3],['/api/specimens/TEST-01/return','POST',{version:2,reason:'核对来源'}]);
 assert.equal(rows[0].version,3);
 response={message:'版本冲突'};status=409;await assert.rejects(api.save(rows,rows[0],'保存',''),/版本冲突/);
 status=200;response=[draft,draft];await assert.rejects(api.list(),/重复/);
 response=[{...draft,herbId:999}];await assert.rejects(api.list(),/响应格式/);
 response=[];assert.equal((await api.list()).length,0);
 console.log('PASS: offline isolation, list, create, archive, return, revision conflicts, invalid dictionary, duplicate and empty results (mock fetch)');
}
main().catch(e=>{console.error(e);process.exitCode=1});
