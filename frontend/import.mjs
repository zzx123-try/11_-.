import {collection} from './tests/edition.ts';
import {readFileSync,writeFileSync} from 'node:fs';
const credits=JSON.parse(readFileSync('base/assets/folio/credits.json','utf8'));
const pages=collection.map(({name,latin,images,labels,note})=>({name,latin,note,images:images.map((key,i)=>{
 const info=credits.find(c=>c.local===key+'.jpg');
 const generated=info.artist==='AI-generated';
 return {key,caption:labels[i],generated,credit:generated?(key.startsWith('plate-')?'AI 绘制 · 植物图版':'AI 模拟 · 干菊花')+'，仅供示意':info.artist+' · '+info.license+' · 参考摄影',...generated?{}:{source:info.source,licenseUrl:info.licenseUrl}}
})}));
writeFileSync('base/folio-data.js','const folios = '+JSON.stringify(pages,null,2)+';\n');
