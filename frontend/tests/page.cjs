// Optional DOM-level smoke test. Supply an existing jsdom with NODE_PATH.
const {JSDOM,VirtualConsole}=require("jsdom"), fs=require("fs"),assert=require("node:assert/strict");
const html=fs.readFileSync("dist/index.html","utf8"), records=require("../docs/sample.json").records;
const faults=[];const vc=new VirtualConsole().on("jsdomError",err=>faults.push(err.message));
async function page(url,failed=false){
 const calls=[];
 const dom=new JSDOM(html,{url,runScripts:"dangerously",virtualConsole:vc,beforeParse(w){
 w.URL.createObjectURL=()=> 'blob:placeholder';w.atob=s=>Buffer.from(s,'base64').toString('latin1');
 w.matchMedia=()=>({matches:false});w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
 w.fetch=async(path,opts)=>{calls.push([path,opts.method]);return {ok:!failed,json:async()=>failed?{message:"服务不可用"}:records}};
 }});
 const doc=dom.window.document, tick=()=>new Promise(ok=>setImmediate(ok));
 await tick(); assert.deepEqual(faults,[]);
 if(failed){assert.match(doc.querySelector('main').textContent,/服务不可用/);assert.equal(doc.querySelector('.stage'),null)}
 else{
 assert.ok(doc.querySelector('.stage'));doc.querySelector('[data-tab="manage"]').click();await tick();
 assert.match(doc.querySelector('main').textContent,/12 份标本/);doc.querySelector('[data-act="new"]').click();assert.ok(doc.querySelector('#editForm'));
 }
 assert.equal(calls.length,failed?1:url.startsWith('file:')?0:2);
 dom.window.close()
}
(async()=>{await page('file:///index.html');await page('http://localhost/?data=api');await page('http://localhost/?data=api',true);console.log('PASS: DOM smoke (offline, API fixture, unavailable API without fallback)')})().catch(e=>{console.error(e);process.exitCode=1});
