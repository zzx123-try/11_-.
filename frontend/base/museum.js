"use strict";
const shelfKey=useApi?"bc-api-favorites-1":"bc-handoff-local-favorites-1";
let saved=new Set();
try{saved=new Set(JSON.parse(localStorage.getItem(shelfKey)||'[]'))}catch{}
const cropMap=[[2,1,1],[2,1,0],[2,0,0],[3,0,0],[3,1,0],[2,0,1],[3,2,0],[3,0,1],[3,1,1],[3,2,1],[3,0,2]];
const lead=[0,1,5,6,4,3,8,7,9,10,2];
const book=(on)=>`<svg width="17" height="19" viewBox="0 0 24 24" fill="${on?"currentColor":"none"}" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M5 4Q5 3 6 3H18Q19 3 19 4V21L12 16L5 21Z"/></svg>`;
function resetPersonal(){saved.clear();compared=[];try{localStorage.removeItem(shelfKey)}catch{}}
function updateNav(){
 const front=mode==='public'&&variant==='home';
 document.body.classList.toggle('front',front);
 document.querySelector('meta[name="theme-color"]').content=front?'#101511':'#fafaf7';
 closeMenu();
 const key=mode==='public'?variant:mode;
 document.querySelectorAll('header [data-route],header [data-tab]').forEach(b=>{const active=(b.dataset.route||b.dataset.tab)===key;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active))});
 $('#identity').innerHTML=icon('CircleHelp',20);
 $('#identity').title='演示说明与重置';
}
function guideArt(r){
 const photo=editorial(r);
 if(photo)return `<span class="bc-cover"><img class="real-plate" loading="lazy" src="${photo.url}" alt="${photo.subject}参考摄影"></span>`;
 return drawing(r)
}
function drawing(r){
 if(!r.photos.length||r.photos[0].data)return art(r.photos[0]);
 const [n,x,y]=cropMap[r.herb];
 return `<span class="bc-cover" role="img" aria-label="${esc(herbs[r.herb].name)}药材 AI 示意图"><i class="sheet sheet-${n}" style="--n:${n};--x:${100*x/(n-1)}%;--y:${100*y/(n-1)}%"></i></span>`
}
function shelf(r){
 const h=herbs[r.herb],code=esc(r.code),on=saved.has(r.code),chosen=compared.includes(r.code);
 return `<article class="bc-item">
 <button data-open="${code}" class="bc-open" aria-label="查看${h.name} ${code}">${guideArt(r)}
 <span class="bc-title"><b>${h.name}</b><small>${code}</small></span><span class="result-kind">${editorial(r)?"参考摄影":coverType(r.photos[0])||"暂无图片"}</span>${exhibitData[r.herb]?`<em class="latin-name" lang="la">${exhibitData[r.herb].latin}</em>`:''}
 <span class="bc-place">${icon('MapPin',14)}${esc(r.origin)||"未记录"}<i></i>${h.part}</span></button>
 <button class="bc-save" aria-label="${on?'取消收藏':'收藏'}${h.name}" aria-pressed="${on}" data-savecode="${code}">${book(on)}</button>
 <button class="bc-pair" data-compare="${code}" aria-pressed="${chosen}">${icon(chosen?"Check":"Plus",14)} ${chosen?'已选':'对比'}</button></article>`
}
function lineup(found){
 const home=variant==="home";
 const sorted=found.slice().sort((a,b)=>lead.indexOf(a.herb)-lead.indexOf(b.herb));
 const list=home?sorted.slice(0,4):sorted;
 const pair=compared.map(c=>rows.find(r=>r.code===c));
 return `<div class="bc-grid ${!home&&view==="list"?"linear":""} ${!home&&list.length===1?"single-result":""}">${list.map(shelf).join("")}</div>
 ${list.some(r=>r.photos[0]&&!r.photos[0].data)?'<p class="cover-note">摄影为原植物或药材参考图，模拟档案与图片来源见详情。</p>':''}
 ${!list.length?`<div class="blank">${icon('BookOpen',34)}<h3>${variant==='saved'&&!saved.size?'还没有收藏的标本':'没有找到符合条件的标本'}</h3><button class="btn primary" data-route="atlas">查看全部标本</button></div>`:''}
 ${pair.length?`<aside class="pair-strip"><span>${pair.map(r=>herbs[r.herb].name+' '+esc(r.code)).join('　/　')}</span><button data-act="clearCompare">清空</button><button class="btn primary" ${pair.length<2?'disabled':''} data-act="compare">${pair.length===2?'并排对比':'再选一份'}</button></aside>`:""}`
}
function titleBlock(zh,en){return `<h2 class="bc-section">${zh}<span>${en}</span></h2>`}
function atlasShell(){
 const visible=rows.filter(r=>r.status==='ARCHIVED');
 const optionsFor=fn=>[...new Set(visible.map(fn).filter(Boolean))].map(v=>[v,v]);
 return `<section class="inset atlas"><div class="bc-row">${variant==='saved'?titleBlock('我的收藏','SAVED'):titleBlock('馆藏检索','COLLECTION')}<span id="count"></span></div>
 <div class="tools"><label class="search">${icon('Search',20)}<input id="query" type="search" value="${esc(filters.q)}" placeholder="搜索药名、学名、编号或产地" aria-label="搜索标本"></label>
 <button id="filterOpen" aria-haspopup="dialog"><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" fill="none" aria-hidden="true"><path d="M2 7h4m5 0h11M2 17h11m5 0h4"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/></svg><span>筛选</span></button>
 ${select("part","全部药用部位",optionsFor(r=>herbs[r.herb].part))}
 ${select("origin","全部产地",optionsFor(r=>r.origin))}
 <button class="erase" data-act="clear">重置</button>
 <div class="tabs">${['grid','list'].map((v,i)=>`<button data-view="${v}" aria-pressed="${view===v}" class="${view===v?'on':''}" aria-label="${i?'列表':'网格'}视图">${icon(i?'List':'LayoutGrid',19)}</button>`).join('')}</div></div>
 <div id="appliedFilters"></div><div id="results"></div></section>`
}

window.variants.atlas=window.variants.saved={shell:atlasShell,results:lineup};
async function visit(page,patch={}){
 try{
 const before=mode==="public"&&variant!=='home'&&variant!=='saved'&&variant!=='folio'&&page==="workbench"?filters:blank();
 rows=await archiveClient.list();
 if(page==="folio")leafPhoto=-1;mode="public";variant=page;view=variant==="workbench"?"list":"grid";filters={...before,...patch};previewCode="";render();window.scrollTo(0,0)
 }catch(e){toast(e.message)}
}
document.addEventListener('submit',e=>{if(e.target.id==='herbSearch'){e.preventDefault();visit('atlas',{q:e.target.elements.search.value.trim()})}});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||busy)return;
 const d=b.dataset;
 if(d.route)visit(d.route);
 if(d.term)visit('atlas',{q:d.term});
 if(d.partjump)visit('atlas',{part:d.partjump});
 if(d.savecode){
 const c=d.savecode;if(saved.has(c))saved.delete(c);else saved.add(c);
 try{localStorage.setItem(shelfKey,JSON.stringify([...saved]));toast(saved.has(c)?'已加入我的收藏':'已移出收藏')}catch{toast('收藏仅在本次打开时有效')}
 if(b.classList.contains('detail-save')){
 dialog.querySelectorAll('.detail-save').forEach(control=>{
  if(control.dataset.savecode!==c)return;
  control.setAttribute('aria-pressed',String(saved.has(c)));
  control.setAttribute('aria-label',(saved.has(c)?'取消收藏':'收藏')+herbs[active.herb].name);
  control.innerHTML=book(saved.has(c));
 })
 }
 results()
 }
});
