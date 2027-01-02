'use strict';
window.variants=window.variants||{};
window.variants.workbench=(()=>{
  const fmt=r=>`${esc(herbs[r.herb].name)} · ${esc(r.code)}`;
  const viewButton=(v,label,sym)=>`<button data-view="${v}" aria-label="${label}视图" type="button" class="wb-view ${view===v?'is-on':''}" aria-pressed="${view===v}">${icon(sym,16)}<span>${label}</span></button>`;
  const pick=r=>`<button type="button" data-compare="${esc(r.code)}" class="wb-pick ${compared.includes(r.code)?'is-picked':''}" aria-pressed="${compared.includes(r.code)}" aria-label="${compared.includes(r.code)?'取消对比':'选择对比'} ${fmt(r)}">${compared.includes(r.code)?'✓ 已选':'+ 对比'}</button>`;
  const detail=r=>`<button type="button" class="wb-open" data-open="${esc(r.code)}" aria-label="查看详情 ${fmt(r)}">查看详情</button>`;
  const shell=()=>{
    const archived=rows.filter(r=>r.status==='ARCHIVED');
    const parts=[...new Set(archived.map(r=>herbs[r.herb].part))];
    const origins=[...new Set(archived.map(r=>r.origin).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh-CN'));
    return `<div class="wb-frame"><aside class="wb-sidebar"><div class="wb-side-brand"><div><h1>对比研习</h1></div></div>
      <div class="wb-side-kicker"><span>检索条件</span><button class="wb-text-link" data-act="clear">清空筛选</button></div>
      <label class="wb-filter-label">药用部位</label>${select('part','全部药用部位',parts.map(x=>[x,x]))}
      <label class="wb-filter-label">标本产地</label>${select('origin','全部产地',origins.map(x=>[x,x]))}
      <div class="wb-side-kicker wb-part-head">部位索引</div>
      <div class="wb-quick"><button data-filter-part="" class="${!filters.part?'is-on':''}" aria-pressed="${!filters.part}"><span>全部标本</span><small>${archived.length}</small></button>${parts.map(p=>`<button data-filter-part="${esc(p)}" class="${filters.part===p?'is-on':''}" aria-pressed="${filters.part===p}"><span>${esc(p)}</span><small>${archived.filter(r=>herbs[r.herb].part===p).length}</small></button>`).join('')}</div>
      <div class="wb-side-foot"><span class="wb-dot"></span>教学演示<br><small>仅展示已归档的模拟记录</small></div></aside>
      <section class="wb-main"><div class="wb-head"><div><h2>馆藏标本</h2><p>选取两份标本，并排查看图像、性状与采集记录。</p></div><div class="wb-head-number"><strong>${String(archived.length).padStart(2,'0')}</strong><small>已归档馆藏</small></div></div>
      <div class="wb-toolbar"><label class="wb-search search">${icon('Search',19)}<input id="query" aria-label="搜索标本" type="search" placeholder="搜索编号、药名、产地" value="${esc(filters.q)}"></label><div class="wb-views" role="group" aria-label="视图切换">${viewButton('list','列表','List')}${viewButton('grid','图文','LayoutGrid')}</div></div>
      <div class="wb-subhead"><p id="count" aria-live="polite"></p><span>${view==="list"?"可按列名排序":""}</span></div>
      <section id="results" aria-label="查询结果"></section></section></div>`;
  };
  const sort=(key,label)=>`<button type="button" data-sort="${key}" aria-label="按${label}排序">${label} <span aria-hidden="true">${sortKey===key?(sortDir===1?'↑':'↓'):'↕'}</span></button>`;
  const preview=r=>{
    if(!r)return `<aside class="wb-preview"><div class="wb-preview-label">标本预览</div><p class="wb-muted">选择记录后查看档案。</p></aside>`;
    const h=herbs[r.herb];
    return `<aside class="wb-preview" aria-label="标本预览"><div class="wb-preview-label"><span>标本预览</span><span class="wb-status"><i></i>已归档</span></div><button class="wb-hero" data-open="${esc(r.code)}" data-image="${materialIndex(r)}" aria-label="打开标本详情 ${fmt(r)}">${art(r.photos[materialIndex(r)])}<span>观察图像</span></button><p class="wb-credit">${esc(r.photos[materialIndex(r)]?.credit||'暂无图片')} · ${r.photos.length} 张</p><div class="wb-preview-title"><span class="wb-code">${esc(r.code)}</span><h3>${esc(h.name)}</h3></div><dl><dt>药用部位</dt><dd>${esc(h.part)}</dd><dt>产地</dt><dd>${esc(r.origin||'未记录')}</dd><dt>采集日期</dt><dd>${esc(r.date||'未记录')}</dd></dl><div class="wb-traits"><small>性状描述</small><p>${esc(r.traits||'未记录')}</p></div><div class="wb-preview-actions">${detail(r)}${pick(r)}</div></aside>`;
  };
  const table=(found,selectedCode)=>`<div class="wb-table" role="region" aria-label="馆藏列表"><table><thead><tr><th scope="col">${sort('name','药名')}</th><th scope="col">${sort('code','馆藏编号')}</th><th scope="col">部位</th><th scope="col">${sort('origin','产地')}</th><th scope="col">${sort('date','采集日期')}</th><th scope="col">操作</th></tr></thead><tbody>${found.map(r=>`<tr class="${r.code===selectedCode?'is-active':''}"><td><button class="wb-row-select" data-preview="${esc(r.code)}" aria-pressed="${r.code===selectedCode}"><span class="wb-row-image">${art(r.photos[materialIndex(r)])}</span><strong>${esc(herbs[r.herb].name)}</strong></button></td><td class="wb-code">${esc(r.code)}</td><td><span class="wb-part">${esc(herbs[r.herb].part)}</span></td><td>${esc(r.origin||'—')}</td><td class="wb-date">${esc(r.date||'—')}</td><td><div class="wb-row-actions">${pick(r)}<button class="wb-icon-open" data-open="${esc(r.code)}" aria-label="查看详情 ${fmt(r)}" title="查看详情">${icon('BookOpen',16)}</button></div></td></tr>`).join('')}</tbody></table></div>`;
  const cards=(found,selectedCode)=>`<div class="wb-card-grid">${found.map(r=>`<article class="wb-grid-card ${r.code===selectedCode?'is-active':''}"><button class="wb-grid-select" data-preview="${esc(r.code)}" aria-pressed="${r.code===selectedCode}">${art(r.photos[materialIndex(r)])}<span><small class="wb-code">${esc(r.code)}</small><strong>${esc(herbs[r.herb].name)}</strong><small>${esc(r.origin)} · ${esc(herbs[r.herb].part)}</small></span></button><div class="wb-grid-actions">${detail(r)}${pick(r)}</div></article>`).join('')}</div>`;
  const results=found=>{
    const current=found.find(r=>r.code===previewCode)||found[0];
    const selected=compared.map(code=>rows.find(r=>r.code===code&&r.status==='ARCHIVED')).filter(Boolean);
    return `<div class="wb-results"><section class="wb-listing"><div class="wb-batch" aria-live="polite"><div><strong>对比清单 <span>${selected.length}/2</span></strong><p>${selected.map(r=>fmt(r)).join('、')||'选择两份记录，逐项检视差异。'}</p></div><div class="wb-batch-actions"><button type="button" data-act="clearCompare" ${selected.length===0?'disabled':''}>清空</button><button class="wb-compare-go" type="button" data-act="compare" ${selected.length!==2?'disabled':''}>并排对比</button></div></div>
    ${!found.length?`<div class="wb-empty">${icon('Search',28)}<h3>未发现匹配记录</h3><p>试试其他药名，或清空当前筛选。</p><button class="wb-open" data-act="clear">清空筛选</button></div>`:view==='list'?table(found,current?.code):cards(found,current?.code)}
    </section>${preview(current)}</div>`;
  };
  return {shell,results};
})();
