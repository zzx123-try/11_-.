// Opt in explicitly. Offline HTML remains local and never silently switches to HTTP.
const useApi = /^https?:$/.test(location.protocol) &&
  new URLSearchParams(location.search).get('data') === 'api';

const archiveClient = (() => {
  const endpoint = '/api/specimens';
  async function request(path='', method='GET', body) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 15000);
    try {
      const res = await fetch(endpoint + path, {
        method, signal:ctl.signal, cache:'no-store', credentials:'same-origin',
        headers:body ? {'Content-Type':'application/json'} : {},
        body:body ? JSON.stringify(body) : undefined
      });
      let payload;
      try { payload = await res.json() }
      catch { throw Error('接口没有返回 JSON，请检查 /api/specimens 的地址和代理设置。') }
      if (!res.ok) throw Error(payload?.message || '接口请求失败，HTTP '+res.status);
      return payload;
    } catch (err) {
      if (err.name==='AbortError'||err instanceof TypeError)
        throw Error('无法连接档案服务。请检查服务后刷新核对，避免重复提交。');
      throw err;
    } finally { clearTimeout(timer) }
  }
  function decode(r) {
    if (!r || !/^[A-Z0-9][A-Z0-9_-]{0,23}$/.test(r.code) ||
        !Number.isInteger(r.herbId) || !herbs[r.herbId-1] ||
        !Number.isInteger(r.version) || r.version<1 ||
        !['DRAFT','ARCHIVED'].includes(r.status) ||
        !['origin','date','place','source','traits'].every(k=>typeof r[k]==='string') ||
        !Array.isArray(r.photos) || !Array.isArray(r.events) ||
        r.events.some(e=>!['创建','保存','归档','退回'].includes(e.action)||!Number.isSafeInteger(e.time)))
      throw Error('档案响应格式不符，请核对编号、药材字典、状态和日志。');
    const photos = r.photos.map(p=>{
      if(typeof p.credit==='string'&&p.credit.trim()){
        if(typeof p.data==='string' && /^data:image\/(jpeg|png);base64,[a-zA-Z0-9+/]+=*$/.test(p.data))
          return {data:p.data,credit:p.credit};
        if(p.reference==='angelica') return {reference:'angelica',credit:p.credit};
        if(Number.isInteger(p.plate)&&p.plate>=0&&p.plate<12) return {plate:p.plate,credit:p.credit};
      }
      throw Error('图片格式或来源不符合约定。');
    });
    return {code:r.code,herb:r.herbId-1,origin:r.origin,place:r.place,source:r.source,
      traits:r.traits,date:r.date,photos,events:r.events,status:r.status,version:r.version};
  }
  async function list(){
    if(!useApi) return storage.change(rs=>rs);
    const records = await request();
    if(!Array.isArray(records))throw Error('列表必须返回 JSON 数组。');
    const result = records.map(decode);
    if(new Set(result.map(x=>x.code)).size!==result.length)throw Error('接口返回了重复的馆藏编号。');
    return result;
  }
  async function save(records, next, action, reason) {
    if(!useApi) return storage.change(rs=>applyChange(rs,next,action,reason));
    const path='/'+encodeURIComponent(next.code);
    const {code,herb,origin,place,source,traits,date,photos,version}=next;
    const body={code,herbId:herb+1,origin,place,source,traits,date,photos,
                action:action==='归档'?'ARCHIVE':'SAVE',version:version||0};
    const updated=decode(action==='退回'
      ? await request(path+'/return','POST',{version,reason})
      : await request(version?path:'',version?'PUT':'POST',body));
    if(updated.code!==code||updated.version!==(version||0)+1)
      throw Error('保存回执不匹配，请刷新核对档案。');
    return [updated,...records.filter(r=>r.code!==code)];
  }
  return { list,save };
})();
