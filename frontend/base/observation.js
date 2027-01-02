'use strict';
// Match the actual image crop. Only the pixels inside the lens are magnified.
const glassIcon='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="10" cy="10" r="7.2"/><path d="M15.3 15.3L21 21M7 10H13M10 7V13"/></svg>';
function magnifierMarkup(){
 return `<button class="loupe-switch" type="button" aria-pressed="false">${glassIcon}局部观察</button>
 <div class="loupe-controls" hidden><span>放大倍率</span>${[1.5,2,3].map(value=>`<button type="button" data-power="${value}" aria-pressed="${value===2}">${value}×</button>`).join('')}</div>`
}
let observation=null;
function stopLoupe(restore=false){
 if(!observation)return;
 const {frame,observer,control,surface,glass}=observation;
 observation=null;
 observer.disconnect();frame.classList.remove('observing');
 frame.querySelector('.loupe-controls').hidden=true;
 control.setAttribute('aria-pressed','false');control.innerHTML=glassIcon+'局部观察';
 surface.remove();glass.remove();
 if(restore&&control.isConnected)control.focus({preventScroll:true})
}
function startLoupe(){
 const frame=dialog.querySelector('.image-frame'),img=frame?.querySelector('.art img');
 if(!img||frame.hidden||observation)return;
 const control=frame.querySelector('.loupe-switch'),host=frame.querySelector('.open-zoom');
 const glass=document.createElement('div'),lensImage=document.createElement('img');
 const surface=document.createElement('div');
 surface.className='lens-surface';surface.tabIndex=0;
 surface.setAttribute('role','application');
 surface.setAttribute('aria-label','局部观察，拖动或用方向键移动放大镜，Esc 退出');
 glass.className='glass';glass.setAttribute('aria-hidden','true');
 lensImage.src=img.currentSrc||img.src;lensImage.draggable=false;
 glass.append(lensImage);frame.append(surface,glass);
 control.setAttribute('aria-pressed','true');control.innerHTML=icon('X',18)+'退出观察';
 frame.querySelector('.loupe-controls').hidden=false;frame.classList.add('observing');
 let cx=.5,cy=.5,power=2;
 const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
 function paint(){
  if(!frame.isConnected||!img.naturalWidth)return;
  const w=host.clientWidth,h=host.clientHeight;
  if(!w||!h)return;
  surface.style.height=h+'px';
  const css=getComputedStyle(img),[ax,ay]=css.objectPosition.split(' ').map(v=>parseFloat(v)/100);
  const ratio=(css.objectFit==='cover'?Math.max:Math.min)(w/img.naturalWidth,h/img.naturalHeight);
  const iw=img.naturalWidth*ratio,ih=img.naturalHeight*ratio;
  const ox=(w-iw)*ax,oy=(h-ih)*ay;
  const radius=glass.offsetWidth/2;
  const x=clamp(cx*w,Math.max(0,ox),Math.min(w,ox+iw)),y=clamp(cy*h,Math.max(0,oy),Math.min(h,oy+ih));
  const mx=clamp(x,radius+3,w-radius-3),my=clamp(y,radius+3,h-radius-3);
  glass.style.transform='translate3d('+(mx-radius)+'px,'+(my-radius)+'px,0)';
  lensImage.style.width=iw*power+'px';lensImage.style.height=ih*power+'px';
  lensImage.style.transform='translate3d('+(radius+(ox-x)*power)+'px,'+(radius+(oy-y)*power)+'px,0)';
  glass.style.visibility='visible'
 }
 function move(e){
  const rect=surface.getBoundingClientRect();
  cx=clamp((e.clientX-rect.left)/rect.width,0,1);cy=clamp((e.clientY-rect.top)/rect.height,0,1);paint()
 }
 surface.onpointerdown=e=>{surface.setPointerCapture(e.pointerId);move(e)};
 surface.onpointermove=e=>{if(e.pointerType==='mouse'||surface.hasPointerCapture(e.pointerId))move(e)};
 surface.onkeydown=e=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!delta)return;
  e.stopPropagation();e.preventDefault();
  cx=clamp(cx+.035*delta[0],0,1);cy=clamp(cy+.035*delta[1],0,1);paint()
 };
 const observer=new ResizeObserver(paint);observer.observe(host);
 observation={frame,surface,control,observer,glass,setPower(n){
  power=n;frame.querySelectorAll('[data-power]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.power===n)));paint()
 }};
 observation.setPower(2);
 if(!img.complete)img.addEventListener('load',paint,{once:true});
 img.addEventListener('error',()=>{if(observation?.frame===frame)stopLoupe()},{once:true});
 surface.focus({preventScroll:true})
}
dialog.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button)return;
 if(button.matches('.loupe-switch')){observation?stopLoupe(true):startLoupe();return}
 if(button.hasAttribute('data-power')){observation?.setPower(+button.dataset.power);observation?.surface.focus({preventScroll:true})}
},true);
dialog.addEventListener('cancel',e=>{if(observation){e.preventDefault();stopLoupe(true)}});
dialog.addEventListener('close',()=>stopLoupe());
// The mobile filter sheet has its own draft until Apply.
function filterSheet(){
 const records=rows.filter(r=>r.status==='ARCHIVED'&&(variant!=='saved'||saved.has(r.code)));
 const draft={...filters};
 const series=(name,label,values)=>`<fieldset><legend>${label}</legend><div>${['',...new Set(values.filter(Boolean))].map(value=>`<button type="button" data-facet="${name}" data-choice="${esc(value)}" aria-pressed="${value===draft[name]}">${esc(value)||'全部'}</button>`).join('')}</div></fieldset>`;
 modal('筛选标本',`<div class="facets">${series('part','药用部位',records.map(r=>herbs[r.herb].part))}${series('origin','标本产地',records.map(r=>r.origin))}</div>`,
 '<button class="btn" data-clear-sheet>重置</button><button class="btn primary" data-apply-sheet></button>');
 dialog.classList.add('filter-sheet');
 const apply=dialog.querySelector('[data-apply-sheet]');
 function refresh(){
  const n=visibleRecords(records,'public',draft).length;
  apply.textContent='查看 '+n+' 份标本';
  dialog.querySelectorAll('[data-facet]').forEach(b=>b.setAttribute('aria-pressed',String(draft[b.dataset.facet]===b.dataset.choice)))
 }
 dialog.querySelectorAll('[data-facet]').forEach(b=>b.onclick=()=>{draft[b.dataset.facet]=b.dataset.choice;refresh()});
 dialog.querySelector('[data-clear-sheet]').onclick=()=>{draft.origin='';draft.part='';refresh()};
 apply.onclick=()=>{Object.assign(filters,draft);dialog.close();syncFacets();results()};
 refresh()
}
function syncFacets(){
 const summary=$('#appliedFilters');if(!summary)return;
 const activeKeys=['part','origin'].filter(k=>filters[k]);
 summary.innerHTML=activeKeys.map(k=>`<button data-remove-filter="${k}" aria-label="移除筛选${esc(filters[k])}">${esc(filters[k])}${icon('X',15)}</button>`).join('');
 const trigger=$('#filterOpen');trigger.classList.toggle('used',!!activeKeys.length);
 trigger.querySelector('span').textContent=activeKeys.length?'筛选 '+activeKeys.length:'筛选';
 main.querySelectorAll('select[data-filter]').forEach(s=>s.value=filters[s.dataset.filter])
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||busy)return;
 if(b.id==='filterOpen')filterSheet();
 if(b.dataset.removeFilter){filters[b.dataset.removeFilter]='';results();$('#filterOpen').focus({preventScroll:true})}
});

