// Local demo adapter. All seeded records and acquisition details are fictional.
const herbs=[
 ['当归','根','甘肃岷县','主根呈圆柱形，末端分出多条支根。'],
 ['菊花','花','安徽亳州','花瓣金黄，密集排列。'],
 ['人参','根','吉林抚松','主根较粗，分枝明显。'],
 ['丹参','根及根茎','山东临沂','根呈长圆柱形，表面红棕色。'],
 ['金银花','花','河南封丘','花蕾细长，色泽黄白。'],
 ['枸杞子','果实','宁夏中宁','红色果实，呈椭圆形。'],
 ['薄荷','地上部分','江苏南通','叶片对生，叶缘具锯齿。'],
 ['辛夷','花蕾','河南南召','花蕾呈长卵形，外被绒毛。'],
 ['黄芪','根','山西浑源','根条细长，断面浅黄。'],
 ['白芍','根','浙江磐安','根条匀整，表面浅色。'],
 ['生姜','根茎','山东莱芜','根茎分枝，切面淡黄色。']
].map(([name,part,origin,traits],id)=>({id,name,part,origin,traits}));
const places=['101 室 A 柜 1 层','101 室 B 柜 2 层','101 室 B 柜 3 层','102 室 A 柜 1 层','102 室 A 柜 2 层','102 室 C 柜 1 层'];
const illustration=plate=>({plate,credit:'AI 生成的植物示意图，非实物照片'});
function samples(){
 return [...herbs,herbs[0]].map((h,i)=>{
  const n=i===0?1:i===11?2:i+2, draft=[2,4].includes(n);
  const time=Date.UTC(2026,10,20-i,2,30);
  const events=[{action:'创建',time}];
  if(!draft)events.push({action:'归档',time:time+3600000});
  return {code:'TCM-'+String(n).padStart(3,'0'),herb:h.id,origin:n===2?'云南丽江':h.origin,place:places[n===2?1:i%6],source:'教学标本室模拟入藏',traits:h.traits,date:'2026-09-'+String(11+i),
   photos:n===2?[]:n===1?[illustration(0),{reference:'angelica',credit:'当归片授权参考图（非 TCM-001 实物），François Nguyen · CC BY 2.0；详见素材清单'}]:[illustration(i)],events,status:draft?'DRAFT':'ARCHIVED',version:1};
 });
}
function visibleRecords(records,mode,f){
 const q=f.q.trim().toLowerCase();
 return records.filter(r=>{
  const h=herbs[r.herb];
  return (mode!=='public'||r.status==='ARCHIVED')&&(!f.status||r.status===f.status)&&
   (!f.part||h.part===f.part)&&(!f.origin||r.origin===f.origin)&&
   [r.code,h.name,r.origin,h.latin||""].some(v=>v.toLowerCase().includes(q));
 });
}
function missingFields(r){
 const fields=[['code','编号'],['herb','药材'],['place','柜位'],['source','来源'],['traits','性状']];
 const missing=fields.filter(([k])=>!String(r[k]??'').trim()).map(([,label])=>label);
 if(!r.photos.length)missing.push('图片');
 else if(r.photos.some(p=>!(p.fresh?r.credit:p.credit)?.trim()))missing.push('图片来源');
 return missing;
}
function applyChange(rows,next,action,reason=''){
 const same=rows.find(r=>r.code===next.code);
 if(!next.version && same)throw Error('馆藏编号已存在，请换一个编号。');
 if(next.version && same?.version!==next.version)throw Error('记录已更新，请关闭窗口，刷新后重试。');
 if(!/^[A-Z0-9][A-Z0-9_-]{0,23}$/.test(next.code)||!herbs[next.herb])throw Error('请填写有效的馆藏编号并选择药材。');
 if(same?.status==='ARCHIVED'&&action!=='退回')throw Error('已归档的标本需先退回修订。');
 if(action==='退回'&&(!reason.trim()||same?.status!=='ARCHIVED'))throw Error('请填写退回原因。');
 if(action==='归档'){
  if(!next.photos.length)throw Error('缺少标本图片，请至少添加一张再归档。');
  if(!next.place||!next.source||!next.traits)throw Error('归档前请补全存放位置、来源说明和性状。');
 }
 if(next.photos.length>5||next.photos.some(p=>!p.credit.trim()))throw Error('最多保存 5 张图片，且每张都需要注明来源。');
 const events=[...same?.events||[]];
 if(!same)events.push({action:'创建',time:Date.now()});
 if(action!=='保存'||same)events.push({action,time:Date.now(),reason});
 const updated={...next,events,status:action==='归档'?'ARCHIVED':'DRAFT',version:(same?.version||0)+1};
 return [updated,...rows.filter(r=>r.code!==next.code)];
}
const storage=(()=>{
 let db,memory,failOnce=false;
 async function open(){
  db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open('bencao-handoff-local-v1',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('archive');
   req.onsuccess=()=>resolve(req.result);
   req.onerror=()=>reject(req.error);
  });
 }
 // Read and write in the same transaction for consistent version checks across tabs.
 function change(fn){
  if(failOnce){failOnce=false;return Promise.reject(Error('模拟保存失败，请检查后重试。'))}
  if(!db){memory=fn(memory??samples());return Promise.resolve(memory)}
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('archive','readwrite'),store=tx.objectStore('archive'),get=store.get('records');
   let result,cause;
   get.onsuccess=()=>{
    try{result=fn(get.result??samples());if(result!==get.result)store.put(result,'records')}
    catch(e){cause=e;tx.abort()}
   };
   tx.oncomplete=()=>resolve(result);
   tx.onabort=()=>reject(cause||Error('本次保存失败，请检查浏览器存储空间。'));
  });
 }
 return {open,change,persistent:()=>!!db,failNext:()=>{failOnce=true}};
})();
