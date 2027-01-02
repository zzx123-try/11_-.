"use strict";
// Editorial references only. The stored archive and user uploads are left intact.
const exhibitData=[
 ['angelica','Angelica sinensis','当归片','François Nguyen','Angelica sinensis (7).jpg','by/2.0'],
 ['chrysanthemum','Chrysanthemum × morifolium','菊花','Fanghong','ChrysanthemumMorifolium11.jpg','by-sa/3.0'],
 null,
 ['salvia','Salvia miltiorrhiza','丹参花','First Light','Salviamiltiorrhiza.jpg','by/3.0'],
 ['honeysuckle','Lonicera japonica','金银花','Mokkie','Japanese Honeysuckle (Lonicera japonica) 1.jpg','by-sa/3.0'],
 ['goji','Lycium barbarum','枸杞果实','Paul144（据版权信息推定）','Lycium barbarum at Wolfberry Farm Berries Closeup Ningxia 174.jpg','PD'],
 ['mint','Mentha canadensis','薄荷植株','Mjhuft','Mentha canadensis.jpg','by-sa/4.0'],
 ['magnolia','Magnolia denudata','玉兰花蕾','Sten Porse','Magnolia-denudata-flower-bud.jpg','by-sa/3.0'],
 ['astragalus','Astragalus membranaceus','黄芪片','Fumikas Sagisavas','Dried astragalus slices.jpg','CC0'],
 ['peony','Paeonia lactiflora','芍药花','Meneerke bloem','Paeonia lactiflora white2.jpg','PD'],
 ['ginger','Zingiber officinale','生姜根茎','Friday musa','Fresh ginger rhizome 01.jpg','by-sa/4.0'],
 ['peony-root','Paeonia lactiflora','白芍片','Fumikas Sagisavas','White peony slices.jpg','CC0'],
 ['angelica-sheet','Angelica sinensis','腊叶标本','Dr Aug. Henry · 1889 · Kew','Danggui Angelica sinensis herbier.jpg','by-sa/4.0'],
 ['honeysuckle-dry','Lonicera japonica','干花蕾','Peachyeung316','Dried Chrysanthemum and Dried Honeysuckles.jpg','by-sa/4.0'],
 ['chrysanthemum-dry','Chrysanthemum × morifolium','干菊花','Peachyeung316','Dried Chrysanthemum and Dried Honeysuckles.jpg','by-sa/4.0']
].map((item,id)=>{
 if(!item)return null;
 const [key,latin,subject,author,file,license]=item;
 const rights=license==='PD'?'公有领域':license==='CC0'?'CC0':'CC '+license.replace('/',' ').toUpperCase();
 const url=key==='angelica'?'assets/angelica-reference.jpg':'assets/gallery/'+key+'.webp';
 return {key,latin,subject,author,file,license,rights,url,id,credit:subject+'参考摄影 · '+author+' · '+rights+'，非本馆藏品实拍'};
});
const studies={
 9:[11,'干燥根','白芍取自芍药的根。放大一枚切片，先找靠近边缘的环纹，再看从中心向外放射的细纹。','湖南省中药饮片炮制规范 · 白芍','https://mpa.hunan.gov.cn/mpa/xhtml/img/zyyp2010.pdf#page=31'],
 0:[12,'干燥根','对照压制标本上的茎叶和花序，再看当归片。入药的部分是地下的根。','重庆市中药饮片炮制规范 · 当归','https://yaojianju.cq.gov.cn/zwgk_n2104/zfxxgkml/zcwjn2104/qtwjn2104/202303/P020230331403452641329.pdf#page=43'],
 4:[13,'花蕾或初开的花','从枝头找到细长的花蕾，再看干燥后的形态。金银花采收时多含苞，也可带初开的花。','康乐县人民政府 · 金银花简介及生长习性','https://www.gskanglexian.gov.cn/klx/tscy/ZYCCY/art/2022/art_40fbb96c73eb40b7bc30e3b7854d444e.html'],
 1:[14,'干燥头状花序','一朵菊花由许多小花组成。观察外缘和中央的差异，再看干燥后整个花序的形态。','重庆市中药饮片炮制规范 · 菊花','https://yaojianju.cq.gov.cn/zwgk_n2104/zfxxgkml/zcwjn2104/qtwjn2104/202303/P020230331403452641329.pdf#page=91']
};
function studyNote(id){
 const s=studies[id];
 return s?`<aside class="study"><p>${s[2]}</p><a href="${s[4]}" target="_blank" rel="noopener noreferrer">${s[3]} ↗</a></aside>`:'';
}
const plateSet=p=>studies[p.id]?[p,exhibitData[studies[p.id][0]]]:[p];
const shortTitle=p=>p?.caption?(p.caption+(p.generated?" · AI":"")):exhibitData[p?.exhibit]?.subject||(p?.data?'档案照片':'AI 插画');
function materialIndex(r){
 const dry=r.photos.findIndex(x=>x.key==='gouqi'||x.key==='jinyinhua'||x.exhibit===11||x.exhibit===14);
 return dry<0?0:dry;
}
function imageChoice(p,side){
 return `<div class="plate-choice" role="group" aria-label="切换观察对象">${plateSet(p).map((item,i)=>`<button type="button" data-sideview="${i}" aria-pressed="${i===side}"><img src="${item.url}" alt=""><span>${item.subject}</span></button>`).join('')}</div>`
}
let plateSide=0;
const editorial=r=>!r.photos[0]?.data&&r.photos.length?exhibitData[r.herb]:null;
function publicCopy(r){
 const p=editorial(r);
 const leaf=leafFor(r);
 const photos=p?[...plateSet(p).map(image=>({exhibit:image.id,credit:image.credit})),...r.photos.filter(x=>x.reference!=='angelica')]:r.photos;
 return leaf?{...r,photos:[...photos.filter(pic=>pic.plate==null),...leaf.images]}:{...r,photos};
}
function photoCredit(only){
 const link=(href,txt)=>`<a href="${href}" target="_blank" rel="noopener noreferrer">${txt}</a>`;
 const credits=(only?[only]:exhibitData.filter(Boolean)).map(p=>{
 const terms=p.license==='PD'?p.rights:link('https://creativecommons.org/'+(p.license==='CC0'?'publicdomain/zero/1.0':'licenses/'+p.license)+'/',p.rights);
 return `<li>${link('https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(p.file.replaceAll(' ','_')),p.subject)} · ${p.author}<br>Wikimedia Commons　${terms}</li>`
 }).join('');
 modal(only?'摄影说明':'图像与授权',`<div class="rights">${only?`<img src="${only.url}" alt="${only.subject}">`:''}<p>摄影展示原植物或药材，供观察形态。展签中的编号、产地和采集记录均为模拟档案，和照片的拍摄地点无关。</p><ul>${credits}</ul><p>照片经缩放、压缩，按版面裁切，沿用各自授权。干菊花和干花蕾取自同一张店铺照片的不同局部。档案中的植物插画和药材示意图由 AI 生成。</p>${only?'':folioRights()}${only?'':'<p>'+link('assets/Noto-LICENSE.txt','Noto 字体许可')+'　'+link('assets/LUCIDE-LICENSE.txt','Lucide 图标许可')+'</p>'}</div>`,button('close','关闭'),true)
}
const serial=n=>String(n).padStart(2,'0');
const arrow=next=>`<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="${next?'M9 5l7 7-7 7':'M15 5l-7 7 7 7'}"/></svg>`;
let currentPlate=0;
const plates=()=>[9,0,4,1].map(id=>rows.find(r=>r.status==='ARCHIVED'&&r.herb===id&&editorial(r))).filter(Boolean);
function stage(){
 const list=plates(), total=list.length;
 if(!total)return '<section class="no-plates"><h1>中药标本数字档案</h1><button data-route="atlas">浏览馆藏</button></section>';
 currentPlate%=total;
 const r=list[currentPlate],leadPhoto=editorial(r),p=plateSet(leadPhoto)[plateSide]||leadPhoto,h=herbs[r.herb];
 const code=esc(r.code);
 return `<section class="stage ${p.key}" aria-label="馆藏特写" aria-roledescription="轮播">
 <div class="negative"><img src="${p.url}" alt="${p.subject}参考摄影" fetchpriority="high"></div>
 <div class="wall">
 <div class="caption" aria-live="polite" aria-atomic="true">
 <div class="folio">馆藏特写<i></i><span>${code}</span></div>
 <h1><button data-open="${code}" data-image="${plateSide}" aria-label="查看${h.name}档案">${h.name}</button></h1>
 <p lang="la">${p.latin}</p>
 <div class="facts"><span>${esc(r.origin||'产地未录')}</span><i></i><span>药用部位　${studies[r.herb]?.[1]||h.part}</span></div>
 <div class="entry-actions"><button class="read-record" data-open="${code}" data-image="${plateSide}">查看标本档案 ${icon('Plus',18)}</button><button class="inspect" data-open="${code}" data-image="${plateSide}" data-inspect="true">${glassIcon} 局部观察</button></div>
 <div class="discover"><button class="discover-link" data-route="atlas">浏览馆藏 <span aria-hidden="true">↗</span></button><span class="photo-disclaimer">参考摄影 · 非本馆藏品实拍</span></div>
 </div>
 <div class="rail">
 ${total>1?`<div class="rail-left"><button data-cycle="-1" aria-label="上一件">${arrow(false)}</button><button data-cycle="1" aria-label="下一件">${arrow(true)}</button></div>
 <div class="line-index"><span>${serial(currentPlate+1)}</span><i style="--progress:${(currentPlate+1)/total*100}%"></i>${serial(total)}</div>`:''}
 ${imageChoice(leadPhoto,plateSide)}
 <button class="source" title="摄影说明" aria-label="查看${p.subject}摄影说明" data-credit="${p.id}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M2 7H7L9 4H15L17 7H22V20H2Z"/><circle cx="12" cy="13" r="4"/></svg></button>
 </div></div></section>`
}
function museumHome(){
 return `<div id="exhibition">${stage()}</div>
 <section class="inset catalogue"><div class="chapter"><h2>馆藏索引</h2><button data-route="atlas">查看全部馆藏 ${icon('LayoutGrid',16)}</button></div>
 <div class="genres"><button class="selected" data-genre="">全部</button>${[...new Set(rows.filter(r=>r.status==='ARCHIVED').map(r=>herbs[r.herb].part))].map(p=>`<button data-genre="${p}">${p}</button>`).join('')}<small id="count"></small></div>
 <div id="results"></div></section>`;
}
function catalogue(found){
 return found.map(r=>{
 const h=herbs[r.herb],p=editorial(r),code=esc(r.code),on=saved.has(r.code);
 return `<article class="entry-line"><button class="specimen" data-open="${code}">
 <span class="sign">${code}</span>${guideArt(r)}
 <span class="label"><strong>${h.name}</strong><em>${p?.latin||''}</em></span>
 <span class="region">${esc(r.origin)||'未登记'}</span><span class="organ">${h.part}</span>
 </button><button class="keep" data-savecode="${code}" aria-label="${on?'取消收藏':'收藏'}${h.name}" aria-pressed="${on}">${book(on)}</button></article>`
 }).join('')||'<p>暂无符合条件的标本</p>';
}
window.variants.home={shell:museumHome,results:catalogue};
let transitionNumber=0;
async function stepPlate(direction,side=0){
 const node=$('#exhibition'),total=plates().length;if(!node||!total||dialog.open)return;
 const ticket=++transitionNumber;
 const index=(currentPlate+direction+total)%total;
 const next=new Image();next.src=plateSet(editorial(plates()[index]))[side].url;
 try{await next.decode()}catch{if(!next.naturalWidth){toast("摄影加载失败，请重新切换展品");return}}
 if(ticket!==transitionNumber||!node.isConnected||dialog.open)return;
 const previous=node.querySelector('.stage:not(.leaving)'),focus=previous.contains(document.activeElement);
 currentPlate=index;plateSide=side;
 const oldProgress=previous.querySelector('.line-index i')?.style.getPropertyValue('--progress');
 node.insertAdjacentHTML('beforeend',stage());
 const incoming=node.lastElementChild;
 if(previous.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  previous.querySelector('.wall').remove();
  previous.classList.add('leaving');previous.setAttribute('aria-hidden','true');
  const rail=incoming.querySelector('.line-index i');
  if(rail&&oldProgress)rail.animate([{backgroundSize:oldProgress+' 100%'},{backgroundSize:rail.style.getPropertyValue('--progress')+' 100%'}],{duration:600,easing:'ease-out'});
  const fade=previous.animate([{opacity:1},{opacity:0}],{duration:710,easing:'cubic-bezier(.25,.65,.25,1)',fill:'forwards'});
  fade.finished.then(()=>previous.remove(),()=>previous.remove());
 }else previous.remove();
 if(focus)incoming.querySelector(direction?'[data-cycle="'+direction+'"]':'[data-sideview="'+side+'"]')?.focus({preventScroll:true})
}

let originTouch;
document.addEventListener('touchstart',e=>{originTouch=e.touches.length===1&&e.target.closest('.stage')?e.touches[0]:null},{passive:true});
document.addEventListener('touchend',e=>{
 if(!originTouch)return;
 const offset=e.changedTouches[0].clientX-originTouch.clientX,dy=e.changedTouches[0].clientY-originTouch.clientY;
 if(Math.abs(offset)>50&&Math.abs(offset)>Math.abs(dy)*1.8)stepPlate(offset<0?1:-1);
 originTouch=null;
},{passive:true});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&document.body.classList.contains('nav-open')){closeMenu();$('#menu').focus();return}
 if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&['ArrowRight','ArrowLeft'].includes(e.key)&&$('.stage:not(.leaving)')?.getBoundingClientRect().bottom>100)stepPlate(e.key==='ArrowRight'?1:-1)
});
function setMenu(open){
 document.body.classList.toggle('nav-open',open);
 $('#menu').setAttribute('aria-expanded',String(open));
 $('#menu svg path').setAttribute('d',open?'M4 4L21 21M4 21L21 4':'M1 8H24M1 16H24');
}
function closeMenu(){if(document.body.classList.contains('nav-open'))setMenu(false)}
document.addEventListener('click',e=>{
 if(!e.target.closest('#menu'))closeMenu();
},true);
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b||busy)return;
 const d=b.dataset;
 if(b.id==='menu')setMenu(!document.body.classList.contains('nav-open'));
 if(b.id==='quickSearch'){await visit('atlas');$('#query')?.focus()}
 if(b.id==='showCredit')photoCredit();
 if(d.credit!==undefined)photoCredit(exhibitData[+d.credit]);
 if(d.cycle)stepPlate(+d.cycle);
 if(d.sideview!==undefined)stepPlate(0,+d.sideview);
 if(d.genre!==undefined){
 filters.part=d.genre;results();document.querySelectorAll('[data-genre]').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',String(x===b))})
 }
});
document.addEventListener('error',e=>{if(e.target.matches?.('.negative img')){e.target.hidden=true;e.target.closest('.stage').querySelector('.source').textContent='摄影加载失败 · 查看来源'}},true);
