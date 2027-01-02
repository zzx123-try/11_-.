const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict");
const read=f=>fs.readFileSync("base/"+f+".js","utf8");
const context={window:{variants:{}},document:{addEventListener(){}},URL,console};
const api=vm.runInNewContext(["store","folio-data","gallery","folio"].map(read).join("\n")+
`\n;({folios,samples,publicCopy,leafFor,leafURL,orderedLeaves,visibleRecords,materialIndex,applyChange})`,context);
const {folios,samples,publicCopy,leafFor,leafURL,orderedLeaves,visibleRecords,materialIndex,applyChange}=api;
const raw=samples(),before=JSON.stringify(raw);
const published=(q="",r=raw)=>visibleRecords(r,"public",{q});
const list=orderedLeaves(published());
assert.equal(published().length,10);
assert.equal(list.length,8);
assert.equal(list[0].code,'TCM-011');
assert.equal(published('PAEONIA')[0].code,'TCM-011');
assert.equal(published('薄荷')[0].origin,'江苏南通');
assert.equal(published('黄芪')[0].origin,'山西浑源');
const keys=new Set();
for(const r of list){
 const copy=publicCopy(r);
 for (const p of leafFor(r).images){
  assert.ok(copy.photos.includes(p));assert.ok(p.generated||p.licenseUrl&&p.source);
  assert.ok(fs.existsSync('base/'+leafURL(p)));keys.add(p.key);
 }
 assert.ok(!copy.photos[materialIndex(copy)].generated)
}
assert.equal(keys.size,18);
assert.equal(JSON.stringify(raw),before);
const withdrawn=applyChange(raw,list[0],"退回","复核");
assert.equal(orderedLeaves(published("",withdrawn)).length,7);
const archived=applyChange(withdrawn,withdrawn[0],"归档");
assert.equal(orderedLeaves(published("",archived)).length,8);
const upload={...raw[0],photos:[{data:"data:image/jpeg;base64,AAA",credit:"示例"}]};
assert.equal(publicCopy(upload).photos[0].data,upload.photos[0].data);
const built=fs.readFileSync('dist/index.html','utf8');
assert.ok(!/<script src=|<link rel="stylesheet"/.test(built));
for(const k of keys)assert.ok(built.includes('"assets/folio/'+k+'.jpg":"data:image/jpeg;base64,'));
console.log('PASS · 10 archived, 8 illustrated, 18 embedded images, Latin search, origins retained, draft visibility, re-archive and uploaded photo priority');
