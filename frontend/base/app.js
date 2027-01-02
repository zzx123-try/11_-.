'use strict';
const $=s=>document.querySelector(s);
const main=$('#main'),dialog=$('#modal');
const icon=(n,size=18)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="none">${icons[n]}</svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const option=(v,l,s)=>`<option value="${esc(v)}" ${String(v)===String(s)?'selected':''}>${esc(l)}</option>`;
const button=(act,text,symbol='',primary=false)=>`<button type="button" class="btn ${primary?'primary':''}" data-act="${act}">${symbol?icon(symbol):''}${text}</button>`;
const when=t=>new Date(t).toLocaleString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
const names={manage:'标本档案',public:'馆藏检索',log:'操作记录'};
const blank=()=>({q:'',part:'',status:'',origin:''});
let rows=[],mode='manage',view='grid',filters=blank(),active=null,photos=[],busy=false,noticeTimer;
function toast(t){clearTimeout(noticeTimer);$('#toast').textContent=t;$('#toast').hidden=false;noticeTimer=setTimeout(()=>$('#toast').hidden=true,2800)}
function art(p){
 if(!p)return `<span class="art"><span>${icon('ImageOff')}　暂无图片</span></span>`;
 if(p.data)return `<span class="art"><img src="${esc(p.data)}" alt="上传的标本图片"></span>`;
 return `<span class="art"><span class="plate" style="--x:${p.plate%4*100/3}%;--y:${Math.floor(p.plate/4)*50}%"></span></span>`;
}
function badge(r){return r.status==='DRAFT'?'<span class="badge draft">草稿</span>':'<span class="badge">已归档</span>'}
function select(key,title,choices){
 return `<div class="filter"><select aria-label="${title}" data-filter="${key}">${option('',title,filters[key])}${choices.map(x=>option(x[0],x[1],filters[key])).join('')}</select>${icon('ChevronDown')}</div>`;
}
let statsOpen=false,logAction='';
const actionTypes=['创建','保存','退回','归档'];
function showStats(){
 const archived=rows.filter(r=>r.status==='ARCHIVED');
 const groups=new Map();
 for(const r of archived){
  const k=herbs[r.herb].part;
  groups.set(k,(groups.get(k)||0)+1);
 }
 const placesUsed=new Set(archived.map(r=>r.place).filter(Boolean)).size;
 const missing=rows.filter(r=>r.status==='DRAFT'&&!r.photos.length).length;
 return `<section class="measure" id="breakdown" ${statsOpen?'':'hidden'}>
 <div><h2>已归档标本</h2><strong>${archived.length}</strong><span> / ${rows.length} 份</span>
 <p>已使用 ${placesUsed} 个柜位　·　${missing} 份草稿缺图</p></div>
 <div class="bars" aria-label="已归档标本按药用部位统计">${[...groups].sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<button data-stat="${k}" aria-label="查看${k}，已归档 ${n} 份"><span>${k}</span><i><b style="width:${100*n/archived.length}%"></b></i><span>${n}</span></button>`).join('')||'暂无已归档标本'}</div></section>`
}
function render(){
 const log=mode==='log';
 const parts=[...new Set(herbs.map(h=>h.part))];
 const statuses=[['','全部'],['ARCHIVED','已归档'],['DRAFT','草稿']];
 main.innerHTML=`<section class="register">
 <div class="register-title"><div><h1>${names[mode]}</h1>${useApi?'<small style="color:#325c4c">接口联调</small>':''}<span id="count" aria-live="polite"></span></div>
 ${log?'':button('new','新建档案','Plus',true)}</div>
 ${log?'':`<div class="register-tabs">${statuses.map(([status,label])=>`<button data-state="${status}" aria-pressed="${filters.status===status}">${label}<span>${rows.filter(r=>!status||r.status===status).length}</span></button>`).join('')}
 <button id="stats" aria-expanded="${statsOpen}" aria-controls="breakdown"><svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21V12M11 21V3M18 21V8"/></svg>馆藏统计</button></div>${showStats()}`}
 <div class="tools"><label class="search">${icon('Search',20)}<input id="query" aria-label="搜索标本" type="search" placeholder="搜索药名、编号或产地" value="${esc(filters.q)}"></label>
 ${log?`<div class="filter"><select id="logAction" aria-label="操作类型">${option('','全部操作',logAction)}${actionTypes.map(x=>option(x,x,logAction)).join('')}</select>${icon('ChevronDown')}</div>`:select('part','药用部位',parts.map(x=>[x,x]))}
 <button class="erase" data-act="clear">重置</button>
 ${log?'':`<div class="tabs">${['list','grid'].map((x,i)=>`<button aria-label="${i?'网格':'列表'}视图" aria-pressed="${x===view}" data-view="${x}" class="${x===view?'on':''}">${icon(i?'LayoutGrid':'List',19)}</button>`).join('')}</div>`}
 </div><section id="results" aria-label="查询结果"></section></section>`;
 $('#query').oninput=e=>{filters.q=e.target.value;results()};
 document.querySelectorAll('[data-filter]').forEach(s=>s.onchange=()=>{filters[s.dataset.filter]=s.value;results()});
 if(log)$('#logAction').onchange=e=>{logAction=e.target.value;results()};
 else $('#stats').onclick=e=>{statsOpen=!statsOpen;$('#breakdown').hidden=!statsOpen;e.currentTarget.setAttribute('aria-expanded',String(statsOpen))};
 results()
}
function entryStatus(r){
 if(r.status==='ARCHIVED')return '<span class="stamp">已归档</span>';
 const pending=missingFields(r);
 return `<span class="stamp draft">草稿<small>${pending.length?'缺'+pending.join('、'):'可归档'}</small></span>`
}
function coverType(p){return !p?"":p.data?(/AI[\s生成绘制]|人工智能/i.test(p.credit||"")?"上传 AI 示意":/参考图|参考摄影|非本馆实物|非实物/.test(p.credit||"")?"上传参考图":"档案上传"):p.reference||p.exhibit!==undefined||p.key&&!p.generated?"参考摄影":"AI 示意图"}
function entryRow(r){
 const h=herbs[r.herb],code=esc(r.code);
 const cover=r.photos.length?art(r.photos[0]):`<span class="no-picture">${icon('ImageOff',20)}</span>`;
 return `<button class="register-item" data-open="${code}">${cover}<span class="register-name"><strong>${h.name}</strong><small>${code}</small>${r.photos.length?`<span class="source-kind">${coverType(r.photos[0])}</span>`:""}</span>
 <span class="unit">${h.part}</span><span class="from">${esc(r.origin||'产地未录')}</span><span class="cabinet">${esc(r.place||'未分配')}</span>
 <span class="images">${r.photos.length} 张</span>${entryStatus(r)}</button>`
}
function results(){
 const root=$('#results'),found=visibleRecords(rows,mode,filters);
 let total=found.length;
 if(mode==='log'){
  const logs=found.flatMap(r=>r.events.slice().reverse().map(e=>({...e,r}))).filter(e=>!logAction||logAction===e.action).sort((a,b)=>b.time-a.time);
  total=logs.length;
  $('#count').textContent=total+' 条记录';
  root.className='event-list';
  root.innerHTML=logs.map((e,i)=>{
   const stamp=new Date(e.time),day=stamp.toLocaleDateString('zh-CN',{month:"long",day:"numeric",year:"numeric"});
   const divider=!i||new Date(logs[i-1].time).toDateString()!==stamp.toDateString();
   return `${divider?`<h2>${day}</h2>`:''}<button data-open="${esc(e.r.code)}" class="event"><time>${stamp.toLocaleTimeString('zh-CN',{hour12:false})}</time><span>${esc(e.action)}</span><strong>${herbs[e.r.herb].name}</strong><small>${esc(e.r.code)}</small><span>管理员</span>${e.reason?`<p>${esc(e.reason)}</p>`:''}</button>`
  }).join('')
 }else{
  $('#count').textContent=total+' 份标本';
  root.className='register-'+view;
  root.innerHTML=(view==='list'?'<div class="column-head"><span>标本 / 馆藏编号</span><span>药用部位</span><span>产地</span><span>存放位置</span><span>图片</span><span>归档状态</span></div>':'')+found.map(entryRow).join('')
 }
 if(!total)root.innerHTML=`<div class="empty">${icon('Search',32)}<p>没有符合条件的记录</p>${button('clear','清空筛选')}</div>`
}
function fieldReview(){
 const form=$('#editForm');if(!form)return;
 const pending=missingFields({...Object.fromEntries(Array.from(form.elements).filter(el=>el.name).map(el=>[el.name,el.value])),photos});
 const validCode=/^[A-Z0-9][A-Z0-9_-]{0,23}$/i.test(form.elements.code.value.trim());
 if(!validCode&&!pending.includes('编号'))pending.unshift('有效编号');
 $('#review').textContent=pending.length?'归档待补　'+pending.join('、'):'归档资料已齐全';
 $('#review').classList.toggle('ready',!pending.length);
 const credit=form.elements.credit; if(credit){credit.required=photos.some(p=>p.fresh);credit.setAttribute('aria-invalid',String(credit.required&&!credit.value.trim()));}
 const action=dialog.querySelector('[data-act=file]');if(action){action.classList.toggle('primary',!pending.length);dialog.querySelector('[data-act=save]')?.classList.toggle('primary',pending.length>0&&!pending.includes('图片来源')&&validCode&&!!form.elements.herb.value);}
}

function modal(title,body,actions='',small=false){
 dialog.className=small?'small':'';
 dialog.innerHTML=`<div class="heading"><h2 id="dialogTitle">${title}</h2><button aria-label="关闭" data-act="close" class="close">${icon('X',23)}</button></div><div class="inside">${body}</div><div class="error" role="alert"></div>${actions?`<div class="actions">${actions}</div>`:''}`;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function error(msg){const el=dialog.open?$('.error'):null;if(el){el.textContent=msg;el.scrollIntoView({block:'nearest'})}else toast(msg)}
function detail(code,index=0){
 const r=rows.find(x=>x.code===code);
 if(!r||(mode==='public'&&r.status!=='ARCHIVED'))return;
 active=r;
 const h=herbs[r.herb],admin=mode!=='public',photo=r.photos[index];
 const attrs=[['馆藏编号',r.code],['药用部位',h.part],['标本产地',r.origin],['采集日期',r.date],['存放位置',r.place],['来源说明',r.source],['性状描述',r.traits]];
 modal('标本档案　'+esc(r.code),`<div class="detail ${photo?"":"missing-photo"}"><div>${art(photo)}
 ${r.photos.length>1?`<div class="thumbs">${r.photos.map((p,i)=>`<button aria-label="第 ${i+1} 张图" data-photo="${i}" class="thumb ${index===i?'on':''}">${art(p)}</button>`).join('')}</div>`:''}
 <p class="hint">${photo?esc(photo.credit):'尚未上传图片。归档前需补充至少一张图片及来源。'}</p></div>
 <div><div class="row"><h3>${h.name}</h3>${badge(r)}</div>${r.status==='DRAFT'&&missingFields(r).length?`<p class="draft-check" role="status">归档待补：${missingFields(r).join("、")}。先编辑草稿，资料齐全后归档。</p>`:""}<dl>${attrs.map(([k,v])=>`<dt>${k}</dt><dd>${esc(v||'未记录')}</dd>`).join('')}</dl></div></div>
 ${admin?`<div class="history"><h3>操作记录</h3>${r.events.slice().reverse().map(e=>`<p><small>${when(e.time)}</small>管理员　${e.action}${e.reason?'　'+esc(e.reason):''}</p>`).join('')}</div>`:''}`,
 admin?(r.status==='DRAFT'?button('edit','编辑草稿','Pencil',missingFields(r).length>0)+button('archive','确认归档','Archive',missingFields(r).length===0):button('return','退回修订','Undo2')):button('close','返回检索'));
}
function editor(r){
 active=r;photos=r?r.photos.map(p=>({...p})):[];
 const v=r||{code:'TCM-'+String(Math.max(...rows.map(x=>Number(x.code.match(/^TCM-(\d{1,6})$/)?.[1]||0)))+1).padStart(3,'0')};
 const field=(key,title,max,extra='')=>`<label>${title}<input name="${key}" value="${esc(v[key])}" maxlength="${max}" ${extra}></label>`;
 modal(r?'编辑草稿':'新建档案',`<form class="fields" id="editForm"><p class="full" id="review" aria-live="polite"></p>
 ${field('code','馆藏编号 *',24,r?'readonly':'required')}
 <label>药材名称 *<select name="herb" required>${option('','请选择药材',v.herb)}${herbs.map(h=>option(h.id,h.name+'（'+h.part+'）',v.herb)).join('')}</select></label>
 ${field('origin','标本产地',80)}${field('date','采集日期',10,'type="date"')}
 <label>存放位置<select name="place">${option('','暂未分配',v.place)}${places.map(x=>option(x,x,v.place)).join('')}</select></label>
 ${field('source','来源说明',100)}
 <label class="full">性状描述<textarea name="traits" maxlength="500">${esc(v.traits)}</textarea></label>
 <div class="full"><div class="row"><label class="btn upload">${icon('Upload')}上传图片<input type="file" id="files" aria-label="上传图片" accept="image/jpeg,image/png" multiple></label><span id="pcount"></span></div>
 <label id="creditRow" class="credit-field" hidden>本次新增图片的来源 <span class="required-mark">必填</span><input name="credit" maxlength="120" placeholder="作者 / 来源 / 许可；参考图请注明非实物" aria-describedby="creditHint"><small id="creditHint">注明作者、来源与授权；教学参考摄影或 AI 图版须注明非本馆实物。</small></label>
 <div class="thumbs" id="shots"></div><p class="hint">支持 JPG、PNG，单张不超过 2 MiB，最多 5 张。拖动或用左右键排序，第一张为封面。</p></div>
 </form><p class="hint">* 为保存草稿所需。归档还需柜位、来源、性状和至少一张图片。</p>`,
 button('close','取消')+button('save','保存草稿')+button('file','保存并归档','Check',true));
 $('#editForm').onsubmit=e=>e.preventDefault();$('#editForm').oninput=fieldReview;$('#editForm').onchange=fieldReview;
 $('#files').onchange=upload;
 showShots();
}
function reorderPhoto(from,to){
 if(busy||from===to||from<0||from>=photos.length||to<0||to>=photos.length)return;
 const before=new Map([...$('#shots').children].map((card,i)=>[photos[i],card.getBoundingClientRect()]));
 photos.splice(to,0,photos.splice(from,1)[0]);
 showShots();
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  [...$('#shots').children].forEach((card,i)=>{
   const a=before.get(photos[i]),b=card.getBoundingClientRect();
   card.animate?.([{transform:'translate('+(a.x-b.x)+'px,'+(a.y-b.y)+'px)'},{transform:'none'}],{duration:220,easing:'ease-out'})
  })
 }
 $('#shots').children[to].querySelector('.grip')?.focus({preventScroll:true});
 $('#pcount').textContent='已移至第 '+(to+1)+' 张'+(to===0?'，设为封面':'')+' · 共 '+photos.length+' 张'
}
function showShots(){
 const tray=$('#shots');
 tray.innerHTML=photos.map((p,i)=>`<div class="photo-chip">
 <button type="button" class="grip" aria-label="第 ${i+1} 张${i?'，设为封面':'，封面'}，用左右键排序">${art(p)}<span>${i?'设为封面':'封面'}</span></button>
 <button type="button" data-remove="${i}" aria-label="删除第 ${i+1} 张图片" class="remove">${icon('X',15)}</button>
 ${photos.length>1?`<div class="reorder"><button type="button" aria-label="前移第 ${i+1} 张" data-shift="-1" ${!i?'disabled':''}>${arrow(false)}</button><button type="button" aria-label="后移第 ${i+1} 张" data-shift="1" ${i===photos.length-1?'disabled':''}>${arrow(true)}</button></div>`:''}</div>`).join('');
 [...tray.children].forEach((card,i)=>{
  const grip=card.querySelector('.grip');
  card.querySelectorAll('[data-shift]').forEach(b=>b.onclick=()=>reorderPhoto(i,i+Number(b.dataset.shift)));
  let start=null,over=-1,drag=false;
  grip.onclick=e=>{if(!drag||e.detail===0)reorderPhoto(i,0)};
  grip.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();reorderPhoto(i,i+(e.key==='ArrowLeft'?-1:1))}};
  grip.onpointerdown=e=>{if(e.button!==0||photos.length<2)return;start=[e.clientX,e.clientY];drag=false;grip.setPointerCapture(e.pointerId)};
  grip.onpointermove=e=>{
   if(!start)return;
   if(!drag&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<7)return;
   drag=true;card.classList.add('moving');
   over=[...tray.children].findIndex(c=>{const r=c.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom});
   [...tray.children].forEach((c,j)=>c.classList.toggle('drop',over===j&&i!==j))
  };
  grip.onpointerup=grip.onpointercancel=e=>{
   if(!start)return;start=null;
   [...tray.children].forEach(c=>c.classList.remove('moving','drop'));
   if(drag&&e.type==='pointerup')reorderPhoto(i,over);
   over=-1
  }
 });
 $('#pcount').setAttribute('aria-live','polite');$('#pcount').textContent=photos.length+' / 5 张';
 $('#creditRow').hidden=!photos.some(p=>p.fresh);fieldReview();
}

function freeze(v){busy=v;dialog.querySelectorAll('button,input,select,textarea').forEach(b=>{if(v){b.dataset.disabledBefore=String(b.disabled);b.disabled=true}else if(b.hasAttribute('data-disabled-before')){b.disabled=b.dataset.disabledBefore==='true';delete b.dataset.disabledBefore}})}
function hasUnsavedEdit(){const form=$('#editForm');if(!form)return false;const f=Object.fromEntries(new FormData(form));if(photos.some(p=>p.fresh)||photos.length!==(active?.photos?.length||0)||photos.some((p,i)=>JSON.stringify(p)!==JSON.stringify(active?.photos?.[i])))return true;return ['code','herb','origin','date','place','source','traits'].some(k=>k==='code'&&!active?false:String(f[k]??'')!==String(active?.[k]??''));}
function allowDiscard(){return !hasUnsavedEdit()||window.confirm('尚有未保存的修改，确定放弃并关闭？');}
dialog.oncancel=e=>{if(busy||!allowDiscard())e.preventDefault()};
async function upload(e){
 const files=[...e.target.files];e.target.value='';freeze(true);
 try{
  if(files.length+photos.length>5)throw Error('最多只能上传 5 张。');
  const added=[];
  for(const f of files){
   if(f.size>2097152||!['image/jpeg','image/png'].includes(f.type))throw Error('请选择不超过 2 MiB 的 JPG 或 PNG。');
   const data=await new Promise((ok,no)=>{let reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>no(Error('读取失败'));reader.readAsDataURL(f)});
   let img=new Image();img.src=data;await img.decode().catch(()=>{throw Error('图片无法解码，请更换文件。')});
   if(img.width*img.height>24000000)throw Error('图片分辨率过大，请选择 2400 万像素以内的图片。');
   added.push({data,fresh:true});
  }
  photos.push(...added);showShots();$('.error').textContent='';
 }catch(e){error(e.message)}finally{freeze(false)}
}
async function update(action){
 let next=active,reason='';
 if($('#editForm')){
  const form=$('#editForm');
  if(!form.reportValidity()){const invalid=form.querySelector(':invalid');if(invalid){invalid.scrollIntoView({block:'center',behavior:'instant'});invalid.focus({preventScroll:true});}return;}
  if(form.elements.credit.required&&!form.elements.credit.value.trim()){error('请填写本次新增图片的来源。');form.elements.credit.scrollIntoView({block:'center',behavior:'instant'});form.elements.credit.focus({preventScroll:true});return;}
  const {credit,...fields}=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]));
  next={...active,...fields,code:fields.code.toUpperCase(),herb:Number(fields.herb),photos:photos.map(p=>p.fresh?{data:p.data,credit}:p)};
 }
 if(action==='退回')reason=$('#reason').value.trim();
 freeze(true);
 try{
  rows=await archiveClient.save(rows,next,action,reason);
  dialog.close();mode='manage';filters=blank();render();window.scrollTo(0,0);
  toast(next.code+' '+({'归档':'已归档','保存':'已保存为草稿','退回':'已退回草稿'}[action]));
 }finally{freeze(false)}
}
function help(){
 if(useApi){modal('接口联调', '<p>档案读写通过同源 /api/specimens 完成。收藏只存于本浏览器。联调模式仅用于小组内测试，未提供身份验证，请勿录入个人信息。</p>',button('close','知道了','',true),true);return}
 modal('本草藏馆',`<p>中药标本数字档案系统 · 教学演示</p>
 <p>本草图鉴收录八味药材，图版和参考摄影可互相切换。馆藏检索与对比研习共用同一份清单。</p><p>在档案管理中搜索 002，打开当归草稿。先试一次无图归档，再编辑补图、填写图片来源并归档。到馆藏检索查“当归”，应出现两份标本。</p>
 <p>馆藏检索仅显示已归档记录。此处的角色切换用于演示，未接入身份验证和学校数据库。</p>
 <p>${storage.persistent()?'更改只保存在此浏览器中，切换浏览器或清除网站数据后无法同步。':'本地存储不可用，此会话刷新即丢失。'}请勿录入敏感信息。样例均为虚构，插画不可用作鉴别依据。</p>`,button('reset','恢复示例数据','RotateCcw')+button('close','知道了','',true),true);
}
document.addEventListener('click',async e=>{
 const el=e.target.closest('button');if(!el||busy)return;
 const d=el.dataset;
 try{
  if(d.state!==undefined){filters.status=d.state;render();main.querySelector('[data-state="'+d.state+'"]').focus({preventScroll:true});return}
  if(d.stat){filters={...blank(),status:'ARCHIVED',part:d.stat};statsOpen=false;render();$('#query').focus({preventScroll:true});return}
  if(d.tab){mode=d.tab;filters=blank();rows=await archiveClient.list();render();return}
  if(d.view){view=d.view;render();return}
  if(d.open)return detail(d.open);
  if(d.photo!==undefined)return detail(active.code,+d.photo);
  if(d.remove!==undefined){photos.splice(+d.remove,1);showShots();return}
  switch(d.act){
   case 'clear':logAction='';filters=blank();render();break;
   case 'close':if(allowDiscard())dialog.close();break;
   case 'help':help();break;
   case 'reset':modal('恢复示例数据','<p>恢复初始的 12 份标本，会清除本浏览器中你新增或修改的档案及照片。此操作无法撤销。</p>',button('close','取消')+button('restore','确认恢复','',true),true);break;
   case 'restore':if(useApi)return;rows=await storage.change(()=>samples());mode='manage';filters=blank();dialog.close();resetPersonal();render();toast('已恢复示例数据');break;
   case 'new':editor(null);break;
   case 'edit':editor(active);break;
   case 'save':await update('保存');break;
   case 'archive':case 'file':await update('归档');break;
   case 'return':modal('退回修订','<label>退回原因<textarea placeholder="例如：需要核对柜位" id="reason" maxlength="200"></textarea></label><p class="hint">退回后，馆藏检索将暂时隐藏这份标本。</p>',button('close','取消')+button('reopen','确认退回','',true),true);break;
   case 'reopen':await update('退回');break;
  }
 }catch(e){error(e.message)}
});
async function startArchive(){
 if(!useApi)try{await storage.open()}catch{ toast('本地存储不可用，刷新后更改会丢失') }
 if(useApi){
   document.title='接口联调 · '+document.title;
   const footer=document.querySelector('footer');
   footer.firstChild.textContent='本草藏馆　 /　接口联调　·　教学数据，请勿录入敏感信息　';
 }
 try{
   rows=await archiveClient.list();render();$('header').removeAttribute('inert');
 }catch(e){
   document.body.classList.remove('front');
   main.innerHTML='<section style="max-width:540px;margin:14vh auto;padding:24px"><h1>暂时无法打开馆藏</h1><p role="alert" style="margin:22px 0"></p><button class="btn primary">重新连接</button></section>';
   main.querySelector('p').textContent=e.message;
   main.querySelector('button').onclick=()=>location.reload();
 }
}
