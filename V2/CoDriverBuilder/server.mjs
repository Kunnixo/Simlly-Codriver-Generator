import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const execFileAsync=promisify(execFile), here=path.dirname(fileURLToPath(import.meta.url));
const v2=path.resolve(here,'..'), soundDir='Plugins/Pacenote/sounds/polish/male/MaciekHandwerker';
const stateDir=path.join(here,'recordings'), outDir=path.join(here,'export');
fs.mkdirSync(stateDir,{recursive:true});fs.mkdirSync(outDir,{recursive:true});
const ffmpeg=process.env.FFMPEG_PATH||'ffmpeg';
const safe=(root,rel)=>{const p=path.resolve(root,rel);if(p!==root&&!p.startsWith(root+path.sep))throw Error('Nieprawidłowa ścieżka');return p;};
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(path.join(dir,x.name)):[path.join(dir,x.name)]);}

const files=walk(v2).filter(f=>!f.startsWith(here+path.sep)&&['.ogg','.wav'].includes(path.extname(f).toLowerCase()));
const configFiles=walk(path.join(v2,'Plugins/Pacenote/config/pacenotes')).filter(f=>/pl-Handwerker\.ini$/i.test(f));
const referenced=new Set();for(const f of configFiles){const s=fs.readFileSync(f,'utf8');for(const m of s.matchAll(/^Snd\d+\s*=\s*(.+)$/gmi))referenced.add(m[1].trim().toLowerCase());}
const catalogPath=path.join(v2,'Katalog_V2/katalog.json');let catalog=[];try{catalog=JSON.parse(fs.readFileSync(catalogPath,'utf8'));}catch{}
const translationByPath=new Map(catalog.map(x=>[x.file.toLowerCase(),x.translation]));
const normalName=n=>n.toLowerCase().replace(/\.[^.]+$/,'').replace(/^_+|_+$/g,'');
const groupKey=rel=>{
 const name=path.posix.basename(rel), parent=path.posix.dirname(rel);
 if(rel.startsWith(soundDir.replaceAll('\\','/')+'/'))return 'voice:'+normalName(name);
 if(rel.startsWith('Audio/Speech/Broken/'))return parent.toLowerCase()+':'+normalName(name);
 if(rel.startsWith('Audio/Number/')||rel.startsWith('Audio/Speech/Number/'))return 'audio:number:'+normalName(name);
 return parent.toLowerCase()+':'+normalName(name);
};
const groupsByKey=new Map();
for(const abs of files){const rel=path.relative(v2,abs).replaceAll('\\','/'),key=groupKey(rel);if(!groupsByKey.has(key))groupsByKey.set(key,{key,files:[],required:false});groupsByKey.get(key).files.push(rel);}
for(const g of groupsByKey.values()){
 const stems=new Set(g.files.map(f=>path.posix.basename(f).toLowerCase()));
 g.required=[...referenced].some(ref=>{const base=path.posix.basename(ref).toLowerCase();return stems.has(base)||[...stems].some(n=>normalName(n)===normalName(base));});
 g.files.sort((a,b)=>a.localeCompare(b,'pl'));
 const preferred=g.files.find(f=>f.startsWith(soundDir.replaceAll('\\','/')+'/'))||g.files[0];
 g.label=translationByPath.get(preferred.toLowerCase())||path.posix.basename(preferred).replace(/\.[^.]+$/,'').replace(/^_+|_+$/g,'').replaceAll('_',' ');
 g.id='g_'+createHash('sha1').update(g.key).digest('hex').slice(0,14);
 g.original=preferred;
}
const groups=[...groupsByKey.values()].sort((a,b)=>Number(b.required)-Number(a.required)||a.label.localeCompare(b.label,'pl'));
const groupsById=new Map(groups.map(g=>[g.id,g]));

function json(res,obj,status=200){const b=Buffer.from(JSON.stringify(obj));res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Content-Length':b.length,'Cache-Control':'no-store'});res.end(b);}
function sendFile(res,p,type){res.writeHead(200,{'Content-Type':type,'Content-Length':fs.statSync(p).size,'Cache-Control':'no-store'});fs.createReadStream(p).pipe(res);}
function status(){const recorded=new Set();for(const g of groups)if(fs.existsSync(path.join(stateDir,g.id+'.ogg')))recorded.add(g.id);const required=groups.filter(g=>g.required),done=required.filter(g=>recorded.has(g.id));return{recorded:[...recorded],requiredTotal:required.length,requiredDone:done.length,total:groups.length,allRequiredDone:required.length>0&&required.length===done.length};}

// Small dependency-free ZIP writer (STORE method, UTF-8 filenames).
const crcTable=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);t[n]=c>>>0;}return t;})();
function crc32(buf){let c=0xffffffff;for(const b of buf)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function makeZip(entries){const local=[],central=[];let offset=0;for(const {name,data} of entries){const n=Buffer.from(name,'utf8'),d=Buffer.from(data),crc=crc32(d),lh=Buffer.alloc(30);lh.writeUInt32LE(0x04034b50,0);lh.writeUInt16LE(20,4);lh.writeUInt16LE(0x800,6);lh.writeUInt16LE(0,8);lh.writeUInt32LE(crc,14);lh.writeUInt32LE(d.length,18);lh.writeUInt32LE(d.length,22);lh.writeUInt16LE(n.length,26);local.push(lh,n,d);const ch=Buffer.alloc(46);ch.writeUInt32LE(0x02014b50,0);ch.writeUInt16LE(20,4);ch.writeUInt16LE(20,6);ch.writeUInt16LE(0x800,8);ch.writeUInt16LE(0,10);ch.writeUInt32LE(crc,16);ch.writeUInt32LE(d.length,20);ch.writeUInt32LE(d.length,24);ch.writeUInt16LE(n.length,28);ch.writeUInt32LE(offset,42);central.push(ch,n);offset+=lh.length+n.length+d.length;}const centralSize=central.reduce((a,b)=>a+b.length,0),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(centralSize,12);end.writeUInt32LE(offset,16);return Buffer.concat([...local,...central,end]);}

async function exportZip(){
 const current=status();if(!current.allRequiredDone)throw Error(`Przed eksportem nagraj wszystkie wymagane grupy (${current.requiredDone}/${current.requiredTotal}).`);
 const replacements=new Map();for(const g of groups)if(fs.existsSync(path.join(stateDir,g.id+'.ogg'))){const wav=fs.readFileSync(path.join(stateDir,g.id+'.ogg'));for(const rel of g.files)replacements.set(rel,wav);}
 const sourceRoots=['Audio','Plugins'], entries=[];
 for(const root of sourceRoots){const base=path.join(v2,root);for(const abs of walk(base)){const rel=path.relative(v2,abs).replaceAll('\\','/'),data=replacements.get(rel)||fs.readFileSync(abs);entries.push({name:rel,data});}}
 const zip=makeZip(entries),dest=path.join(outDir,'Wlasny_Pilot_V2.zip');fs.writeFileSync(dest,zip);return{path:dest,bytes:zip.length,files:entries.length};
}

const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.ogg':'audio/ogg','.wav':'audio/wav','.png':'image/png'};
const server=http.createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://127.0.0.1');
  if(req.method==='GET'&&u.pathname==='/api/manifest'){return json(res,{groups:groups.map(({id,label,files,required,original})=>({id,label,files,required,original})),...status()});}
  if(req.method==='GET'&&u.pathname==='/api/status')return json(res,status());
  if(req.method==='GET'&&u.pathname==='/api/source'){const rel=u.searchParams.get('file')||'';const abs=safe(v2,rel);if(!files.includes(abs)||!fs.existsSync(abs))return json(res,{error:'Brak pliku'},404);return sendFile(res,abs,mime[path.extname(abs).toLowerCase()]||'application/octet-stream');}
  if(req.method==='GET'&&u.pathname==='/api/take'){const id=u.searchParams.get('id')||'';if(!groupsById.has(id))return json(res,{error:'Nieznana grupa'},404);const abs=path.join(stateDir,id+'.ogg');if(!fs.existsSync(abs))return json(res,{error:'Brak nagrania'},404);return sendFile(res,abs,'audio/ogg');}
  if(req.method==='POST'&&u.pathname.startsWith('/api/record/')){
   const id=u.pathname.split('/').pop(),g=groupsById.get(id);if(!g)return json(res,{error:'Nieznana grupa'},404);
   const chunks=[];for await(const c of req)chunks.push(c);const body=Buffer.concat(chunks);if(body.length<1500||body.length>40*1024*1024)return json(res,{error:'Nagranie jest puste lub przekracza 40 MB'},400);
   const start=Math.max(0,Math.min(300,Number(u.searchParams.get('start'))||0)),end=Math.max(0,Math.min(300,Number(u.searchParams.get('end'))||0));if(end<=start)return json(res,{error:'Nieprawidłowy zakres przycięcia'},400);
   const mimeIn=(req.headers['content-type']||'').toLowerCase(),ext=mimeIn.includes('ogg')?'.ogg':mimeIn.includes('mp4')?'.m4a':'.webm',tmp=path.join(os.tmpdir(),`codriver-${id}-${Date.now()}${ext}`),dest=path.join(stateDir,id+'.ogg');fs.writeFileSync(tmp,body);
   try{await execFileAsync(ffmpeg,['-hide_banner','-loglevel','error','-y','-i',tmp,'-af',`atrim=start=${start}:end=${end},asetpts=PTS-STARTPTS`,'-ac','1','-ar','44100','-c:a','libvorbis','-q:a','5',dest],{timeout:120000});}catch(e){fs.rmSync(dest,{force:true});return json(res,{error:'Nie udało się przekonwertować nagrania. Sprawdź dostępność FFmpeg.',details:String(e.stderr||e.message).slice(0,500)},500);}finally{fs.rmSync(tmp,{force:true});}
   return json(res,{ok:true,id,bytes:fs.statSync(dest).size,...status()});
  }
  if(req.method==='POST'&&u.pathname==='/api/export'){
   const result=await exportZip();return json(res,{ok:true,download:'/api/download',...result,...status()});
  }
  if(req.method==='GET'&&u.pathname==='/api/download'){const p=path.join(outDir,'Wlasny_Pilot_V2.zip');if(!fs.existsSync(p))return json(res,{error:'Najpierw utwórz paczkę pilota'},404);return sendFile(res,p,'application/zip');}
  const rel=u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1)),abs=safe(here,rel);if(!abs.startsWith(here+path.sep)||!fs.existsSync(abs)||!fs.statSync(abs).isFile())return json(res,{error:'Nie znaleziono'},404);return sendFile(res,abs,mime[path.extname(abs)]||'application/octet-stream');
 }catch(e){return json(res,{error:e.message||'Błąd serwera'},500);}
});
const port=Number(process.env.PORT)||8765;server.listen(port,'127.0.0.1',()=>console.log(`CoDriver Builder działa: http://127.0.0.1:${port}\nFFmpeg: ${ffmpeg}\nWymagane grupy: ${groups.filter(x=>x.required).length}`));
