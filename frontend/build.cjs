const fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'base',n),'utf8');
const media={};
for(const f of fs.readdirSync('base/assets',{recursive:true})){
 const k='assets/'+f.split(path.sep).join('/');
 const type={woff:'font/woff',webp:'image/webp',jpg:'image/jpeg',txt:'text/plain;charset=utf-8'}[k.split('.').pop()];
 if(type)media[k]=`data:${type};base64,${fs.readFileSync('base/'+k).toString('base64')}`
}
const out=read('index.html').replace(/<link rel="preload"[^>]+>/g,'')
.replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,n)=>'<style>'+read(n).replace(/url\(["'](assets\/[^"']+)["']\)/g,(_,k)=>'url("'+media[k]+'")')+'</style>')
.replace('</head>',()=>`<script>const resources=${JSON.stringify(media)};
function resource(path){let data=resources[path];if(!data)return path;
if(data.startsWith('blob:'))return data;
const [type,b64]=data.split(','); const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
return resources[path]=URL.createObjectURL(new Blob([bytes],{type:type.slice(5,-7)}))}</script></head>`)
.replace(/<script src="([^"]+)"><\/script>/g,(_,n)=>{
 let code=read(n);
 if(n==='gallery.js')code=code.replace('rights,url,id','rights,url:resource(url),id').replace(/link\('(assets\/[^']+\.txt)'/g,"link(resource('$1')");
 if(n==='folio.js')code=code.replace('"assets/folio/"+photo.key+".jpg"','resource("assets/folio/"+photo.key+".jpg")');
 if(n==='shared.js')code=code.replace('const photoURL=p=>','const photoURL=p=>resource(').replace('.jpg`;','.jpg`);');
 return '<script>'+code+'</script>'
});
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index.html',out);
for(const [,code] of out.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(code);
console.log('Inline package compiled',out.length,Object.keys(media).length);
