(function(){
"use strict";
const params=new URLSearchParams(location.search),QA=params.get("qa")==="1";
window.variant="home";
window.featureIndex=0;window.previewCode="";window.compared=[];window.sortKey="code";window.sortDir=1;
let focusReturn=null,activeIndex=0,compareIndices=[0,0],viewer=null,zoom=1,panX=0,panY=0,dragPoint=null;
let differentOnly=false;let dialogKind="";let labelShown=false;let pairZoom=[1,1];
const oldRender=render,oldResults=results,oldModal=modal,oldDetail=detail,oldHelp=help;
mode='public'; view='grid';

const publicRows=()=>rows.filter(r=>r.status==="ARCHIVED").map(publicCopy);
const reconcile=()=>{compared=compared.filter(c=>publicRows().some(r=>r.code===c));if(!publicRows().some(r=>r.code===previewCode))previewCode=""};

const photoURL=p=>p?.key?leafURL(p):p?.exhibit===9?'assets/gallery/peony-full.jpg':exhibitData[p?.exhibit]?.url||p?.data||(p?.reference==='angelica'?'assets/angelica-reference.jpg':null)||`assets/plates/plate-${String(p?.plate??0).padStart(2,"0")}.jpg`;
const photoLabel=p=>p?.credit||"暂无来源";
art=function(p){
if(!p)return `<span class="art"><span>${icon("ImageOff")}　暂无图片</span></span>`;
if(!p.key&&!exhibitData[p.exhibit]&&p.reference!=='angelica'&&!(p.data&&/^data:image\/(jpeg|png);base64,/i.test(p.data))&&!(Number.isInteger(p.plate)&&p.plate>=0&&p.plate<12))return `<span class="art"><span>图片格式不可用</span></span>`;
return `<span class="art"><img src="${esc(photoURL(p))}" alt="${p.caption||exhibitData[p.exhibit]?.subject||(p.reference==='angelica'?'当归片授权参考图，非本馆实物':(p.data?'上传的教学档案图片':'植物插画示意，非实物照片'))}" draggable="false"></span>`;
};
document.addEventListener("error",e=>{if(e.target instanceof HTMLImageElement&&e.target.closest(".art")){const a=e.target.closest(".art");a.classList.add("img-failure");const src=e.target.getAttribute("src")||"";a.innerHTML=`<span>图片加载失败 <button type="button" data-img-retry="${esc(src)}">重试</button></span>`}},true);

render=function(){
document.body.dataset.variant=variant;document.body.dataset.mode=mode;reconcile();
if(mode==="manage"||mode==="log"){oldRender();updateNav();return}
updateNav();
if(!window.variants?.[variant]){main.textContent="方案尚未加载";return}
main.innerHTML=window.variants[variant].shell();
const count=$("#count");if(count)count.setAttribute("aria-live","polite");
const q=$("#query");if(q)q.oninput=e=>{filters.q=e.target.value;featureIndex=0;previewCode="";results()};
document.querySelectorAll("[data-filter]").forEach(s=>s.onchange=()=>{filters[s.dataset.filter]=s.value;featureIndex=0;previewCode="";results()});
results()
};
results=function(){
if(mode!=="public"){oldResults();return}
const root=$("#results");if(!root)return;
reconcile();
let found=visibleRecords(rows,"public",filters);if(variant==="folio")found=orderedLeaves(found);if(variant==="saved")found=found.filter(r=>saved.has(r.code));
const get=r=>sortKey==="name"?herbs[r.herb].name:r[sortKey]??"";
if(variant==="workbench")found=found.slice().sort((a,b)=>String(get(a)).localeCompare(String(get(b)),"zh-CN",{numeric:true})*sortDir);
if(!found.some(r=>r.code===previewCode))previewCode=found[0]?.code||"";
$("#count").textContent=found.length+" 份标本";syncFacets();
root.className="variant-results";root.innerHTML=window.variants[variant].results(variant==="workbench"?found.map(publicCopy):found);
document.querySelectorAll("[data-filter-part]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.filterPart===filters.part)));
document.querySelectorAll("[data-filter-origin]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.filterOrigin===filters.origin)));
};
modal=function(title,body,actions="",small=false){
if(!dialog.open)focusReturn=document.activeElement;
stopLoupe();oldModal(title,body,actions,small);
if(mode==="public")dialog.classList.add("public-detail",variant);
};
const zoomButton=(p,target,label="放大观察")=>p?`<button type="button" class="open-zoom" data-zoom="${target}" aria-label="${esc(label)}">${art(p)}<span class="zoom-label">放大观察 ⊕</span></button>`:art(p);
let recordPath=[];
function galleryPath(trigger){
 if(trigger.closest(".leaf-read"))return orderedLeaves(visibleRecords(rows,"public",filters)).map(r=>r.code);
 if(trigger.closest(".stage"))return plates().map(r=>r.code);
 const live=new Set(rows.filter(r=>r.status==="ARCHIVED").map(r=>r.code));
 const buttons=main.querySelectorAll('.specimen[data-open],.bc-open[data-open],.wb-table [data-preview],.wb-grid-select[data-preview]');
 return Array.from(new Set([...buttons].map(b=>b.dataset.open||b.dataset.preview))).filter(code=>live.has(code))
}
function labelPanel(r){
 const h=herbs[r.herb];
 return `<div id="recordLabel" class="paper-label" hidden>
 <div>本草藏馆　·　模拟馆藏标签</div><strong>${h.name}</strong><code>${esc(r.code)}</code>
 <p>${esc(r.origin||"产地未录")}　·　${h.part}　·　${esc(r.date||"日期未录")}</p></div>`
}
function photoField(r,index){
 const p=r.photos[index],guide=!leafFor(r)&&r.photos[0]&&!r.photos[0].data;
 return `<div class="plate-photo">
 <div class="image-frame">${zoomButton(p,"detail")}${p?magnifierMarkup():""}<p class="provenance">${esc(photoLabel(p))}</p></div>
 ${guide?`<div class="guide-frame" hidden>${drawing(r)}<p class="provenance">AI 生成的药材示意图，仅作导览。</p></div>`:''}
 <div class="filmstrip">${r.photos.map((pic,i)=>`<button type="button" aria-label="${shortTitle(pic)}，第 ${i+1} 张图" data-photo="${i}" class="still" aria-pressed="${index===i}">${art(pic)}<span class="still-title">${shortTitle(pic)}</span></button>`).join('')}
 ${guide?`<button class="guide-link" data-guide="on" aria-pressed="false">AI 示意图</button>`:''}</div></div>`
}
detail=function(code,index=0){
 if(mode!=="public"){dialogKind="admin";oldDetail(code,index);return}
 const r=publicRows().find(x=>x.code===code);if(!r){toast("该标本当前不可公开查看");return}
 const h=herbs[r.herb],ref=exhibitData[r.herb],key=esc(r.code),path=recordPath,pos=path.indexOf(code);
 if(!r.photos[index])index=0;
 active=r;activeIndex=index;dialogKind="detail";labelShown=false;
 const fields=[["药用部位",studies[r.herb]?.[1]||h.part],["标本产地",r.origin],["采集日期",r.date],["来源说明",r.source]];
 const actions=`<div class="record-nav">${pos>=0&&path.length>1?`<button data-turn="-1" aria-label="上一份档案" ${pos===0?'disabled':''}>${arrow(false)}</button><span>${serial(pos+1)} / ${serial(path.length)}</span><button data-turn="1" aria-label="下一份档案" ${pos===path.length-1?'disabled':''}>${arrow(true)}</button>`:''}</div>
 <button class="btn" data-pickdetail="${key}">${compared.includes(code)?"移出对比":"加入对比"}</button>`+button("close","返回浏览","",true);
 modal(`标本档案 <span>${key}</span>`,`<article class="plate-spread"><div class="mobile-record-intro"><div><h3>${h.name}</h3><p>${esc(studies[r.herb]?.[1]||h.part)} <span>·</span> ${esc(r.origin||"产地未记录")}</p></div><button class="detail-save" data-savecode="${key}" aria-label="${saved.has(code)?'取消收藏':'收藏'}${h.name}" aria-pressed="${saved.has(code)}">${book(saved.has(code))}</button></div>${photoField(r,index)}
 <section class="plate-text"><div class="plate-name"><h3>${h.name}</h3><button class="detail-save" data-savecode="${key}" aria-label="${saved.has(code)?'取消收藏':'收藏'}${h.name}" aria-pressed="${saved.has(code)}">${book(saved.has(code))}</button></div>
 ${ref?`<p lang="la">${ref.latin}</p>`:''}
 ${studyNote(r.herb)}${leafFor(r)?`<button class="to-leaf" data-to-leaf="${key}">翻阅${h.name}图鉴 ↗</button>`:""}
 <dl>${fields.map(([k,v])=>`<dt>${k}</dt><dd>${esc(v||"未记录")}</dd>`).join("")}</dl>
 <section class="description"><h4>性状描述</h4><p>${esc(r.traits||'未记录')}</p></section>
 <button class="fold-label" data-act="label" aria-expanded="false">${icon('Archive',16)} 档案标签 ${icon('ChevronDown',15)}</button>${labelPanel(r)}
 <div class="record-related"><button data-related-part="${esc(h.part)}">同类 · ${esc(h.part)}</button>${r.origin?`<button data-related-origin="${esc(r.origin)}">同产地 · ${esc(r.origin)}</button>`:''}</div>
 </section></article>`,actions);
 dialog.classList.add("plate-dialog");
 if(!dialog.contains(document.activeElement))dialog.querySelector(".close")?.focus({preventScroll:true});
};
function turnRecord(dir){
 const path=recordPath,next=path[path.indexOf(active.code)+dir];
 if(!next)return;
 detail(next);
 const b=dialog.querySelector('[data-turn="'+dir+'"]:enabled')||dialog.querySelector('[data-turn]:enabled');
 b?.focus({preventScroll:true});
}
dialog.addEventListener('keydown',e=>{
 if(observation||!dialog.classList.contains('plate-dialog')||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turnRecord(e.key==='ArrowLeft'?-1:1)}
});

function toggleCompare(code){
if(!publicRows().some(r=>r.code===code)){toast("标本不可公开查看");return}
if(compared.includes(code))compared=compared.filter(c=>c!==code);
else if(compared.length<2)compared=[...compared,code];
else{dialogKind="replace";modal("替换对比标本",`<p>已选两份标本。请选择要替换的一份。</p><div class="replace-list">${compared.map(c=>`<button type="button" class="btn" data-replace="${esc(c)}" data-with="${esc(code)}">替换 ${esc(c)}</button>`).join("")}</div>`,button("close","取消"),true);return}
results()
}
function startComparison(){
 differentOnly=false;
 const list=publicRows();
 compareIndices=compared.map(code=>materialIndex(list.find(r=>r.code===code)));
 pairZoom=[1,1];showComparison()
}
function showComparison(){
reconcile();const pair=compared.map(c=>publicRows().find(r=>r.code===c)).filter(Boolean);
if(pair.length!==2){if(dialog.open)dialog.close();results();toast("请选择两份已归档标本");return}
dialogKind="compare";
const fields=[["馆藏编号",r=>r.code],["药材名称",r=>herbs[r.herb].name],["标本产地",r=>r.origin],["药用部位",r=>studies[r.herb]?.[1]||herbs[r.herb].part],["性状描述",r=>r.traits],["采集日期",r=>r.date],["来源说明",r=>r.source],["展示图数",r=>r.photos.length+" 张"]];
modal("标本并排对照",`<div class="comparison"><div class="compare-gallery">${pair.map((r,i)=>{const idx=Math.min(r.photos.length-1,compareIndices[i]),p=r.photos[idx];return `<section class="compare-specimen"><div class="compare-name"><strong>${esc(herbs[r.herb].name)}</strong><code>${esc(r.code)}</code><button class="take-out" data-unpair="${esc(r.code)}" aria-label="移除${herbs[r.herb].name}">移除</button></div><div class="pair-zoom-stage" data-side="${i}">${zoomButton(p,"compare:"+i,"放大 "+r.code)}</div><div class="pair-zoom-tools"><button type="button" data-pair-step="${i}:-0.5" aria-label="缩小 ${esc(r.code)}">−</button><output data-pair-level="${i}">${Math.round(pairZoom[i]*100)}%</output><button type="button" data-pair-step="${i}:0.5" aria-label="放大并排 ${esc(r.code)}">+</button><button type="button" data-pair-step="${i}:0" aria-label="复位 ${esc(r.code)}">复位</button></div><div class="thumbs">${r.photos.map((photo,j)=>`<button class="thumb ${j===idx?"on":""}" data-compare-image="${i}:${j}" title="${shortTitle(photo)}" aria-label="${esc(r.code)} ${shortTitle(photo)} 第 ${j+1} 张图">${art(photo)}</button>`).join("")}</div><p class="hint">${esc(photoLabel(p))}</p></section>`}).join("")}</div><label class="diff-filter"><input type="checkbox" id="diffOnly" ${differentOnly?"checked":""}> 只看不同字段</label><div class="compare-field-table">${fields.map(([n,get])=>`<div class="compare-field" data-same="${get(pair[0])===get(pair[1])}" ${differentOnly&&get(pair[0])===get(pair[1])?'hidden':''}><b>${n}</b>${pair.map(r=>`<span>${esc(get(r)||"未记录")}</span>`).join("")}</div>`).join("")}</div></div>`,button("close","返回检索"));dialog.classList.add("compare-dialog");pairZoom.forEach((z,i)=>{const a=dialog.querySelector(`[data-side="${i}"] .art`);if(a)a.style.transform=`scale(${z})`})
}
dialog.addEventListener('change',e=>{
 if(e.target.id!=='diffOnly')return;
 differentOnly=e.target.checked;
 dialog.querySelectorAll('[data-same="true"]').forEach(row=>row.hidden=differentOnly)
});
function openViewer(target){if(target==="detail"){if(!active?.photos.length)return;viewer={type:"detail",r:active,index:activeIndex}}else{const side=Number(target.split(":")[1]),r=publicRows().find(x=>x.code===compared[side]);if(!r)return;viewer={type:"compare",r,index:compareIndices[side],side}}showViewer()}
function showViewer(){
if(!viewer)return;const {r,index}=viewer,p=r.photos[index];zoom=1;panX=panY=0;
modal("图像观察 · "+esc(r.code),`<section class="viewer"><div class="viewer-toolbar"><button class="btn" data-zoom-step="-0.5" aria-label="缩小">−</button><output id="zoomLevel">100%</output><button class="btn" data-zoom-step="0.5" aria-label="放大">+</button>${button("zoomReset","复位")}<span>${esc(herbs[r.herb].name)} · ${index+1} / ${r.photos.length}</span></div><div id="panStage" tabindex="0" aria-label="图像区域，可使用方向键拖动，滚轮缩放">${art(p)}</div><div class="viewer-toolbar"><button class="btn" data-viewer-photo="-1" ${index===0?"disabled":""}>上一图</button><button class="btn" data-viewer-photo="1" ${index===r.photos.length-1?"disabled":""}>下一图</button><span>${esc(photoLabel(p))}</span></div></section>`,button("viewerBack","返回档案"));dialog.classList.add("viewer-dialog");dialog.querySelector(".close")?.focus({preventScroll:true});
const stage=$("#panStage");
let basePinch=0,startZoom=1;
function fingerGap(e){return Math.hypot(e.touches[1].clientX-e.touches[0].clientX,e.touches[1].clientY-e.touches[0].clientY)}
stage.addEventListener("touchstart",e=>{if(e.touches.length===2){basePinch=fingerGap(e);startZoom=zoom;dragPoint=null}},{passive:true});
stage.addEventListener("touchmove",e=>{if(e.touches.length===2&&basePinch>0){e.preventDefault();dragPoint=null;updateZoom(startZoom*fingerGap(e)/basePinch)}},{passive:false});
stage.addEventListener("touchend",()=>{basePinch=0;dragPoint=null},{passive:true});
stage.addEventListener("dblclick",()=>updateZoom(zoom>1?1:2));
stage.addEventListener("wheel",e=>{e.preventDefault();updateZoom(zoom+(e.deltaY<0?.25:-.25))},{passive:false});
stage.addEventListener("pointerdown",e=>{stage.setPointerCapture(e.pointerId);dragPoint={x:e.clientX,y:e.clientY,px:panX,py:panY}});
stage.addEventListener("pointermove",e=>{if(dragPoint&&zoom>1){panX=dragPoint.px+e.clientX-dragPoint.x;panY=dragPoint.py+e.clientY-dragPoint.y;applyZoom()}});
stage.addEventListener("pointerup",()=>dragPoint=null);stage.addEventListener("pointercancel",()=>dragPoint=null);
stage.addEventListener("keydown",e=>{if(e.key==="ArrowLeft")panX-=30;else if(e.key==="ArrowRight")panX+=30;else if(e.key==="ArrowUp")panY-=30;else if(e.key==="ArrowDown")panY+=30;else if(e.key==="+")updateZoom(zoom+.5);else if(e.key==="-")updateZoom(zoom-.5);else return;e.preventDefault();applyZoom()});
}
function applyZoom(){const stage=$("#panStage");
if(!stage)return;const maxX=stage.clientWidth*(zoom-1)/2,maxY=stage.clientHeight*(zoom-1)/2;panX=Math.max(-maxX,Math.min(maxX,panX));panY=Math.max(-maxY,Math.min(maxY,panY));const a=stage.querySelector(".art");if(a)a.style.transform=`translate(${panX}px,${panY}px) scale(${zoom})`;$("#zoomLevel").textContent=Math.round(zoom*100)+"%"}
function updateZoom(v){zoom=Math.max(1,Math.min(4,v));applyZoom()}
function closeViewer(){if(!viewer)return;const v=viewer;viewer=null;if(v.type==="detail"){detail(v.r.code,v.index);dialog.querySelector(".open-zoom")?.focus({preventScroll:true})}else{compareIndices[v.side]=v.index;showComparison()}}
dialog.addEventListener("cancel",e=>{if(viewer){e.preventDefault();closeViewer()}});
dialog.addEventListener("close",()=>{viewer=null;dialogKind="";if(focusReturn&&!focusReturn.isConnected&&focusReturn.dataset?.open)focusReturn=main.querySelector((focusReturn.classList.contains("specimen")?".specimen":"")+'[data-open="'+CSS.escape(focusReturn.dataset.open)+'"]');if(focusReturn?.isConnected&&(document.activeElement===document.body||document.activeElement===focusReturn||dialog.contains(document.activeElement)))focusReturn.focus({preventScroll:true});focusReturn=null});
document.addEventListener("click",async e=>{const el=e.target.closest("button");if(!el||busy)return;
const d=el.dataset;
if(d.unpair){dialog.close();toggleCompare(d.unpair);toast("已移除，可再选一份标本");return}
if(d.turn){turnRecord(Number(d.turn));return}
if(dialog.open&&dialog.classList.contains("plate-dialog")&&(d.photo!==undefined||d.guide)){
 e.stopImmediatePropagation();
 stopLoupe();const guide=d.guide&&el.getAttribute("aria-pressed")!=="true";
 if(d.photo!==undefined){
  activeIndex=Number(d.photo);
  const p=active.photos[activeIndex];
  dialog.querySelector(".image-frame").innerHTML=zoomButton(p,"detail")+magnifierMarkup()+'<p class="provenance">'+esc(photoLabel(p))+'</p>';
 }
 const frame=dialog.querySelector(".guide-frame");if(frame)frame.hidden=!guide;
 dialog.querySelector(".image-frame").hidden=!!guide;
 dialog.querySelectorAll(".still").forEach(b=>b.setAttribute("aria-pressed",String(!guide&&Number(b.dataset.photo)===activeIndex)));
 dialog.querySelector(".guide-link")?.setAttribute("aria-pressed",String(!!guide));return
}
if(d.pickdetail){const c=d.pickdetail;dialog.close();toggleCompare(c);if(["home","folio"].includes(variant)&&!dialog.open&&compared.length===2){startComparison();return}if(!dialog.open)toast(compared.includes(c)?"已加入对比":"已移出对比");return}
const intercept=d.scheme||d.tab||d.feature||d.preview||d.sort||d.filterPart!==undefined||d.filterOrigin!==undefined||d.compare||d.replace||d.compareImage!==undefined||d.zoom||d.pairStep||d.imgRetry!==undefined||d.zoomStep||d.viewerPhoto||d.relatedPart||d.relatedOrigin||["compare","clearCompare","viewerBack","zoomReset","qaFail","label"].includes(d.act)||(d.open&&mode==="public")||(viewer&&d.act==="close");
if(!intercept)return;e.stopImmediatePropagation();
try{
if(d.tab){rows=await archiveClient.list();logAction="";mode=d.tab;filters=blank();view="list";render();window.scrollTo(0,0);return}
if(d.feature){const n=visibleRecords(rows,"public",filters).length;featureIndex=n?(featureIndex+(d.feature==="next"?1:-1)+n)%n:0;results();return}
if(d.preview&&matchMedia("(max-width:760px)").matches){recordPath=galleryPath(el);const r=publicRows().find(r=>r.code===d.preview);if(r)detail(r.code,materialIndex(r));return}
if(d.preview){previewCode=d.preview;results();document.querySelector(`[data-preview="${CSS.escape(previewCode)}"]`)?.focus({preventScroll:true});return}
if(d.sort){sortDir=sortKey===d.sort?-sortDir:1;sortKey=d.sort;results();return}
if(d.filterPart!==undefined||d.filterOrigin!==undefined||d.relatedPart||d.relatedOrigin){
if(d.relatedPart||d.relatedOrigin){dialog.close();filters=blank();variant="atlas";window.scrollTo(0,0)}
if(d.filterPart!==undefined)filters.part=d.filterPart;if(d.filterOrigin!==undefined)filters.origin=d.filterOrigin;if(d.relatedPart)filters.part=d.relatedPart;if(d.relatedOrigin)filters.origin=d.relatedOrigin;featureIndex=0;previewCode="";render();return}
if(d.open){rows=await archiveClient.list();reconcile();if(!publicRows().some(r=>r.code===d.open)){results();toast("该标本当前不可公开查看");return}recordPath=galleryPath(el);detail(d.open,Number(d.image)||0);if(d.directPhoto)openViewer("detail");else if(d.inspect)startLoupe();return}
if(d.compare){toggleCompare(d.compare);return}
if(d.replace){compared=compared.map(c=>c===d.replace?d.with:c);dialog.close();results();return}
if(d.compareImage!==undefined){const [side,i]=d.compareImage.split(":").map(Number);compareIndices[side]=i;showComparison();return}
if(d.zoom){if(observation){stopLoupe(true);return}openViewer(d.zoom);return}
if(d.pairStep){const [i,step]=d.pairStep.split(":").map(Number);pairZoom[i]=step===0?1:Math.max(1,Math.min(4,pairZoom[i]+step));const a=dialog.querySelector(`[data-side="${i}"] .art`);if(a)a.style.transform=`scale(${pairZoom[i]})`;dialog.querySelector(`[data-pair-level="${i}"]`).textContent=Math.round(pairZoom[i]*100)+"%";return}
if(d.imgRetry!==undefined){const a=el.closest(".art");if(a){a.classList.remove("img-failure");const img=document.createElement("img");img.alt="教学档案图片";img.src=d.imgRetry;a.replaceChildren(img)}return}
if(d.zoomStep){updateZoom(zoom+Number(d.zoomStep));return}
if(d.viewerPhoto){viewer.index=Math.max(0,Math.min(viewer.r.photos.length-1,viewer.index+Number(d.viewerPhoto)));showViewer();return}
switch(d.act){case "compare":rows=await archiveClient.list();reconcile();startComparison();break;case "clearCompare":compared=[];results();break;case "close":case "viewerBack":closeViewer();break;case "zoomReset":zoom=1;panX=0;panY=0;applyZoom();break;case "label":labelShown=!labelShown;$("#recordLabel").hidden=!labelShown;el.setAttribute("aria-expanded",String(labelShown));break;case "qaFail":if(QA){storage.failNext();toast("已安排下一次保存失败");dialog.close()}break;}
}catch(err){error(err.message)}
},true);
help=function(){oldHelp();if(QA)dialog.querySelector(".actions")?.insertAdjacentHTML("afterbegin",button("qaFail","模拟下次保存失败"))}
document.addEventListener("keydown",e=>{if(mode!=="public"||variant!=="workbench"||dialog.open||!["ArrowDown","ArrowUp"].includes(e.key)||!e.target.matches("[data-preview]"))return;const list=[...document.querySelectorAll("#results [data-preview]")],i=list.indexOf(e.target);if(i<0)return;e.preventDefault();const n=list[Math.max(0,Math.min(list.length-1,i+(e.key==="ArrowDown"?1:-1)))];if(n){previewCode=n.dataset.preview;results();document.querySelector(`[data-preview="${CSS.escape(previewCode)}"]`)?.focus({preventScroll:true})}});
startArchive();
})();
