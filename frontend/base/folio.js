// The botanical catalogue only supplies illustrations. Record metadata always comes from the archive.
const leafFor = r => folios.find(f => f.name === herbs[r.herb].name);
const leafURL = photo => "assets/folio/"+photo.key+".jpg";
const orderedLeaves = records => records.filter(leafFor).sort((a,b)=>folios.indexOf(leafFor(a))-folios.indexOf(leafFor(b))||a.code.localeCompare(b.code));
herbs.forEach(h=>h.latin=exhibitData[h.id]?.latin||"");
let leafPhoto=-1, leafCode="";
function folioRights(){
 return '<h3>本草图鉴</h3><p>八幅图版和干菊花模拟图由 AI 生成。参考摄影来自 Wikimedia Commons，经缩放和压缩，枸杞子另有裁切。</p><ul>'+folios.flatMap(f=>f.images).filter(p=>!p.generated).map(p=>`<li><a href="${esc(p.source)}" target="_blank" rel="noopener noreferrer">${p.caption}</a> · <a href="${esc(p.licenseUrl)}" target="_blank" rel="noopener noreferrer">${esc(p.credit)}</a></li>`).join("")+"</ul>";
}
function leafShell(){
 const parts=[...new Set(orderedLeaves(rows.filter(r=>r.status==="ARCHIVED")).map(r=>herbs[r.herb].part))];
 return `<section class="leaves"><div class="leaf-tools"><h1>本草图鉴</h1><span id="count"></span>
 <label>${icon("Search",17)}<input id="query" type="search" aria-label="检索图鉴" placeholder="药名、学名、编号或产地" value="${esc(filters.q)}"></label>
 <select data-filter="part" aria-label="按药用部位筛选">${option("","全部部位",filters.part)}${parts.map(p=>option(p,p,filters.part)).join("")}</select></div>
 <div id="results"></div></section>`;
}
function leafResults(found){
 if(!found.length)return `<div class="blank"><h3>没有匹配的图版</h3><button class="btn" data-route="folio">重置条件</button> <button class="btn" data-route="atlas">查看全部馆藏</button></div>`;
 const r=found.find(r=>r.code===leafCode)||found[0];
 if(leafCode!==r.code)leafPhoto=-1;
 leafCode=r.code;
 const f=leafFor(r),n=found.indexOf(r),images=f.images,plate=images.at(-1);
 const photo=images[leafPhoto]||plate;
 const imageIdx=publicCopy(r).photos.indexOf(photo),c=esc(r.code);
 const chosen=compared.includes(r.code);
 return `<div class="leaf-grid"><div class="leaf-index" style="position:relative" aria-label="图鉴目录">${found.map((a,i)=>`<button data-leaf="${esc(a.code)}" aria-pressed="${a===r}"><small>${serial(i+1)}</small>${herbs[a.herb].name}<span>${found.some(t=>t!==a&&t.herb===a.herb)?esc(a.code):herbs[a.herb].part}</span></button>`).join("")}</div>
 <article class="leaf-read"><div class="leaf-picture">
 <button class="leaf-enlarge ${photo===plate?'botanical':''}" data-open="${c}" data-direct-photo="true" data-image="${imageIdx}" aria-label="放大${f.name}${photo.caption}"><img src="${leafURL(photo)}" alt="${f.name} · ${photo.caption}"><span>${photo.generated?'AI 示意':'参考摄影'}　⊕</span></button>
 <div class="leaf-heading"><small>图版 ${"一二三四五六七八"[folios.indexOf(f)]}</small><h2 aria-live="polite">${f.name}</h2><b>本草</b></div></div>
 <div class="leaf-notes"><code>${c}</code><em lang="la">${f.latin}</em><p>${f.note}</p>
 <div class="leaf-info"><span>部位　${herbs[r.herb].part}</span><span>产地　${esc(r.origin)||"未记录"}</span></div>
 <div class="leaf-tabs">${[plate,...images.slice(0,-1)].map(pic=>`<button data-leaf-image="${images.indexOf(pic)}" aria-pressed="${photo===pic}">${pic.caption}${pic.generated?' · AI':''}</button>`).join("")}</div>
 <button class="leaf-credit" data-folio-credit>${esc(photo.credit)} ↗</button>
 <div class="leaf-links"><button data-open="${c}" data-image="${imageIdx}">查阅档案 ↗</button><button data-compare="${c}" aria-pressed="${chosen}">${chosen?'移出对比':'加入对比'}</button>${compared.length===2?'<button data-act="compare">并排对比</button>':''}</div>
 <div class="leaf-pager"><button data-page="-1" aria-label="上一页" ${n===0?'disabled':''}>${arrow(false)}</button><span>${serial(n+1)}　/　${serial(found.length)}</span><button data-page="1" aria-label="下一页" ${n===found.length-1?'disabled':''}>${arrow(true)}</button></div>
 </div></article></div>`;
}
window.variants.folio={shell:leafShell,results:leafResults};
function moveLeaf(dir){
 const list=orderedLeaves(visibleRecords(rows,"public",filters));
 const next=list[list.findIndex(x=>x.code===leafCode)+dir];
 if(!next)return;
 leafCode=next.code;leafPhoto=-1;results();
 const active=main.querySelector('[data-leaf][aria-pressed=true]');
 revealLeaf(active);
 (main.querySelector(`[data-page="${dir}"]:enabled`)||main.querySelector('[data-page]:enabled'))?.focus({preventScroll:true});
}
document.addEventListener("click",e=>{
 const d=e.target.closest("button")?.dataset;if(!d||busy)return;
 if(d.folioCredit!==undefined){photoCredit();return}if(d.toLeaf){leafCode=d.toLeaf;dialog.close();visit("folio");return}
 if(variant!=="folio"||mode!=="public"||dialog.open)return;
 if(d.page)return moveLeaf(+d.page);
 if(d.leaf){leafCode=d.leaf;leafPhoto=-1;results();const b=main.querySelector('[data-leaf][aria-pressed=true]');b?.focus({preventScroll:true});revealLeaf(b)}
 if(d.leafImage!==undefined){leafPhoto=+d.leafImage;results();main.querySelector('[data-leaf-image][aria-pressed=true]')?.focus({preventScroll:true})}
});
document.addEventListener("keydown",e=>{
 if(variant!=="folio"||mode!=="public"||dialog.open||e.target.matches("input,select,textarea")||e.metaKey||e.altKey||e.ctrlKey)return;
 if(["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();moveLeaf(e.key==="ArrowRight"?1:-1)}
});
function revealLeaf(button){
 if(!button)return;
 const list=button.parentElement;
 list.scrollLeft=button.offsetLeft-(list.clientWidth-button.clientWidth)/2;
}
