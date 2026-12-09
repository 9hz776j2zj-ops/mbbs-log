const APPV='2.8';
/* Final MBBS Study Log — offline app. Everything is stored on this device. */
{
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const INT=[1,3,7,15,30,60],UNI=['MKCG','SCB'],UNI3=['MKCG','SCB','Both'],MB=1048576;
const pad=n=>String(n).padStart(2,'0');
const ds=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ds(new Date());
const addD=(s,n)=>{const [y,m,d]=s.split('-').map(Number);return ds(new Date(y,m-1,d+n))};
const nice=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString(undefined,{day:'numeric',month:'short'})};
const size=b=>b>=1073741824?(b/1073741824).toFixed(2)+' GB':b>=MB?(b/MB).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB';

/* ---------- native (Android app) helpers; harmless in a browser ---------- */
const CAP=window.Capacitor;
const NATIVE=!!(CAP&&CAP.isNativePlatform&&CAP.isNativePlatform());
const plug=n=>NATIVE?((CAP.Plugins&&CAP.Plugins[n])||(CAP.registerPlugin&&CAP.registerPlugin(n))):null;
const READER=new URLSearchParams(location.search).has('reader');
const STANDALONE=NATIVE||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;

let SUBJ=[],ORD=[],CH=[],QS=[],QK=new Map();
const sOf=(k,p)=>{const q=QK.get(k);return q?q.s:p.s};
const THEMES=[
 ['Pastel mint',{hd:'#cdeee0',hdi:'#17352b',tl:'#2f7d62',btn:'#a8e0c8',bti:'#10291f',tl2:'#e3f6ee',hot:'#d9667a',hot2:'#fde4e8'},{hd:'#1d3a30',hdi:'#dff5ea',tl:'#9fdcc2',btn:'#9fdcc2',bti:'#0f2219',tl2:'#1a3229',hot:'#f39aaa',hot2:'#3d1c23'}],
 ['Pastel lavender',{hd:'#e3dcf7',hdi:'#2a2140',tl:'#6a55b0',btn:'#cbbff0',bti:'#221a38',tl2:'#f0ecfb',hot:'#d9728f',hot2:'#fde6ee'},{hd:'#2c2547',hdi:'#ece6fb',tl:'#c4b6f2',btn:'#c4b6f2',bti:'#1b1530',tl2:'#2a2440',hot:'#f2a0b8',hot2:'#3d1c28'}],
 ['Pastel peach',{hd:'#ffe1cf',hdi:'#3d2416',tl:'#b3623a',btn:'#ffc9a8',bti:'#3a2012',tl2:'#fff0e6',hot:'#c94f6d',hot2:'#fde3ea'},{hd:'#45291c',hdi:'#ffeadc',tl:'#ffbf99',btn:'#ffbf99',bti:'#2e1a0e',tl2:'#3a2519',hot:'#f29ab0',hot2:'#3d1c25'}],
 ['Pastel sky blue',{hd:'#d6e9fb',hdi:'#172b40',tl:'#3f72a8',btn:'#b5d6f5',bti:'#10243a',tl2:'#e9f3fd',hot:'#d9708a',hot2:'#fde5ec'},{hd:'#1c3048',hdi:'#e3f0fc',tl:'#a9cdf2',btn:'#a9cdf2',bti:'#102030',tl2:'#1b2c40',hot:'#f2a0b4',hot2:'#3d1c26'}],
 ['Pastel pink',{hd:'#fbdde8',hdi:'#3f1a28',tl:'#b2486f',btn:'#f6bfd3',bti:'#3a1222',tl2:'#fdedf3',hot:'#7d63c9',hot2:'#ece6fb'},{hd:'#48202f',hdi:'#fde6ef',tl:'#f4b3cb',btn:'#f4b3cb',bti:'#33121f',tl2:'#3a1d29',hot:'#c3b2f5',hot2:'#2a2244'}],
 ['Pastel lemon',{hd:'#f7f0c6',hdi:'#3a3414',tl:'#7a7a2e',btn:'#e9e09a',bti:'#2f2a0c',tl2:'#fbf7e0',hot:'#d06a5a',hot2:'#fde6e1'},{hd:'#3a3518',hdi:'#faf4d4',tl:'#e6dc8f',btn:'#e6dc8f',bti:'#29250a',tl2:'#34301a',hot:'#f3a395',hot2:'#3d211c'}]];
const thIdx=()=>Math.min(5,Math.max(0,S.set.th|0));
function applyTheme(){const t=THEMES[thIdx()],r=document.documentElement.style;for(const k in t[1])r.setProperty('--'+k,`light-dark(${t[1][k]},${t[2][k]})`);
 const m=document.querySelector('meta[name=theme-color]');if(m)m.content=matchMedia('(prefers-color-scheme: dark)').matches?t[2].hd:t[1].hd;}

/* ---------- on-device database (IndexedDB) ---------- */
let idbP=null;
function idb(){return idbP||(idbP=new Promise((res,rej)=>{const r=indexedDB.open('mbbsApp',1);
 r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('kv');d.createObjectStore('files');d.createObjectStore('text')};
 r.onsuccess=()=>res(r.result);r.onerror=()=>{idbP=null;rej(r.error)}}));}
async function iget(st,k){const d=await idb();return new Promise((res,rej)=>{const q=d.transaction(st).objectStore(st).get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}
async function iput(st,k,v){const d=await idb();return new Promise((res,rej)=>{const t=d.transaction(st,'readwrite');t.objectStore(st).put(v,k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}
async function idel(st,k){try{const d=await idb();await new Promise(res=>{const t=d.transaction(st,'readwrite');t.objectStore(st).delete(k);t.oncomplete=res;t.onerror=res})}catch(e){}}

/* ---------- state ---------- */
const blank=()=>({p:{},v:{},c:{},f:{},a:{},hl:{},bm:{},n:{},m:{},bx:{},vn:{},vl:{},qb:{},set:{uni:2,rt:'20:00',th:0,rem:0}});
let S=blank();
const ui={v:'today',sub:0,uni:2,typ:0,st:0,sort:0,q:'',open:new Set(),lim:200,psub:0,puni:2};
let saveT=null,persisted=null;
function save(){if(READER){try{parent.__mbbs.save()}catch(e){}return}clearTimeout(saveT);saveT=setTimeout(()=>{iput('kv','state',S).catch(()=>toast('Could not save — storage is full'));try{localStorage.setItem('mbbsState',JSON.stringify({...S,f:{}}))}catch(e){}},250);}
async function loadState(){let x=null;try{x=await iget('kv','state')}catch(e){}
 if(!x){try{x=JSON.parse(localStorage.getItem('mbbsState')||'null')}catch(e){}}
 if(x&&x.p)S={...blank(),...x,set:{...blank().set,...(x.set||{})}};if(READER){try{S=parent.__mbbs.S()}catch(e){}}ui.uni=S.set.uni??2;}

/* ---------- book storage: private app folder (OPFS) with IndexedDB fallback ---------- */
async function bookDir(){const root=await navigator.storage.getDirectory();return root.getDirectoryHandle('books',{create:true})}
async function storeBook(id,file,onp){
 let quota=false;
 try{if(!navigator.storage||!navigator.storage.getDirectory)throw 0;
  const dir=await bookDir(),fh=await dir.getFileHandle(id,{create:true});if(!fh.createWritable)throw 0;
  const w=await fh.createWritable(),rd=file.stream().getReader();let n=0;
  try{for(;;){const {done,value}=await rd.read();if(done)break;await w.write(value);n+=value.length;onp(n/file.size)}await w.close();}
  catch(e){try{await w.abort()}catch(_){}if(e&&e.name==='QuotaExceededError')quota=true;throw e}
  return 'o';
 }catch(e){
  try{const dir=await bookDir();await dir.removeEntry(id)}catch(_){}
  if(quota)throw new Error('not enough free space on this device');
  await iput('files',id,file);onp(1);return 'i';}}
async function getBook(id){const f=S.f[id];if(!f)return null;
 if(f.w==='o'){try{const dir=await bookDir(),fh=await dir.getFileHandle(id);return await fh.getFile()}catch(e){return null}}
 return await iget('files',id).catch(()=>null);}
async function dropBook(id){try{const dir=await bookDir();await dir.removeEntry(id)}catch(e){}await idel('files',id);await idel('text',id);}

/* ---------- PDF engine (pdf.js, bundled) ---------- */
let pdfP=null;
function pdfjs(){return pdfP||(pdfP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='pdf.min.js';
 s.onload=()=>{const L=window.pdfjsLib;L.GlobalWorkerOptions.workerSrc='pdf.worker.min.js';res(L)};s.onerror=()=>{pdfP=null;rej(new Error('viewer'))};document.head.appendChild(s)}));}
const docs=new Map();
async function openDoc(fid){if(docs.has(fid))return docs.get(fid);
 const p=(async()=>{const file=await getBook(fid);if(!file)throw new Error('missing');const L=await pdfjs();
  /* read the book in 1 MB slices so even 2 GB files never load into memory at once */
  const tr=new L.PDFDataRangeTransport(file.size,null);
  tr.requestDataRange=(b,e)=>{file.slice(b,e).arrayBuffer().then(buf=>tr.onDataRange(b,new Uint8Array(buf)))};
  return L.getDocument({range:tr,length:file.size,rangeChunkSize:MB,disableAutoFetch:true,disableStream:true,isEvalSupported:false,
   standardFontDataUrl:'./',cMapUrl:'cmaps/',cMapPacked:true}).promise;})();
 docs.set(fid,p);p.catch(()=>docs.delete(fid));
 if(docs.size>3){const [k,v]=docs.entries().next().value;docs.delete(k);v.then(d=>d.destroy()).catch(()=>{})}
 return p;}
/* rebuild page text that a PDF stores in pieces: no space between pieces of one word */
function pageText(items){let out='',px=null,py=0,ps=0;
 for(const it of items){const str=it.str||'';if(!str){if(it.hasEOL)out+=' ';continue}
  const t=it.transform||[1,0,0,1,0,0],x=t[4],y=t[5],sz=Math.hypot(t[2],t[3])||it.height||10;
  if(px===null)out+=str;else{const sameLine=Math.abs(y-py)<Math.max(sz,ps)*.5,gap=x-px;
   out+=(sameLine&&gap>-sz*.3&&gap<sz*.12&&!/\s$/.test(out)&&!/^\s/.test(str))?str:' '+str}
  px=x+(it.width||0);py=y;ps=sz;if(it.hasEOL){out+=' ';px=null}}
 return out}
const TXV=5;
/* section headings of a page: lines in a bigger font than the body text, or short ALL-CAPS lines */
function headsOf(items){const L=[],tot={};
 for(const it of items){const s=(it.str||'').trim();if(!s)continue;const t=it.transform||[1,0,0,1,0,0],sz=Math.round((Math.hypot(t[2],t[3])||it.height||10)*2)/2;tot[sz]=(tot[sz]||0)+s.length;
  let ln=L.find(l=>Math.abs(l.y-t[5])<Math.max(l.sz,sz)*.5);if(!ln){ln={y:t[5],sz,s:'',n:0};L.push(ln)}ln.s+=' '+s;ln.n+=s.length;if(sz>ln.sz)ln.sz=sz}
 const top=Object.entries(tot).sort((a,b)=>b[1]-a[1])[0],body=top?+top[0]:10;
 return L.filter(l=>{const tx=l.s.trim();if(tx.length<3||tx.length>120||!/[a-z]{3}/i.test(tx))return false;
  return l.sz>=body*1.18||(tx.length<=80&&tx===tx.toUpperCase()&&/[A-Z]{4}/.test(tx))}).sort((a,b)=>b.y-a.y).slice(0,8).map(l=>norm(l.s).trim()).filter(Boolean).join(' | ')}
/* headings of page i, leaving out running headers that repeat on many pages */
function headOf(pages,i){const H=pages.hd;if(!H||!H[i])return'';
 if(!pages.hf){const m=new Map();for(const x of H)if(x)for(const h of new Set(x.split(' | ')))m.set(h,(m.get(h)||0)+1);pages.hf=m}
 const lim=Math.max(4,H.length*.03),k=H[i].split(' | ').filter(h=>pages.hf.get(h)<=lim);return k.length?' '+k.join(' | ')+' ':''}
/* older books get their headings found in the background, once */
const hdQ=new Set();
function queueHeads(fid){if(hdQ.has(fid)||READER)return;hdQ.add(fid);rdQ=rdQ.then(()=>hdPass(fid)).catch(()=>{}).finally(()=>hdQ.delete(fid))}
async function hdPass(fid){const f=S.f[fid];if(!f)return;const t=await iget('text',fid).catch(()=>null);if(!t||!t.done)return;if(!Array.isArray(t.hd))t.hd=[];
 t.v=TXV;const N=t.p.length;if(t.hd.length>=N){f.hd=1;save();return}
 let d;try{d=await openDoc(fid)}catch(e){return}const jid='h'+fid;jobs.set(jid,{n:f.n,s:f.s,u:f.u,msg:'Finding topic headings (one time)…',short:'Topics…',pc:0});jobBar();
 let lock=null;try{lock=await navigator.wakeLock.request('screen')}catch(e){}
 try{for(let i=t.hd.length+1;i<=N;i++){if(!S.f[fid])return;let h='';try{const pg=await d.getPage(i);h=headsOf((await pg.getTextContent()).items);pg.cleanup()}catch(e){}t.hd.push(h);
   if(i%40===0||i===N){await iput('text',fid,t).catch(()=>{});setJob(jid,i/N*100,`Finding topic headings (one time) · page ${i} of ${N}`,`Topics ${Math.round(i/N*100)}%`)}}
  f.hd=1;save();TXC.delete(fid)}
 finally{try{lock&&lock.release()}catch(e){}jobs.delete(jid);jobBar();if(ui.v==='books')render()}}
/* lines of a page in reading order by position (used for index / contents tables) */
function pageLines(items){const L=[];
 for(const it of items){const str=(it.str||'').trim();if(!str)continue;const t=it.transform||[1,0,0,1,0,0],y=t[5],sz=Math.hypot(t[2],t[3])||it.height||10;
  let ln=L.find(l=>Math.abs(l.y-y)<Math.max(l.sz,sz)*.55);if(!ln){ln={y,sz,it:[]};L.push(ln)}ln.it.push({x:t[4],s:str})}
 return L.sort((a,b)=>b.y-a.y).map(l=>{l.it.sort((a,b)=>a.x-b.x);return [Math.round(l.y*10)/10,Math.round(l.sz*10)/10,norm(l.it.map(o=>o.s).join(' ')),l.it.map(o=>[Math.round(o.x),o.s])]})}
const norm=s=>' '+s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' ';
/* page text index: built once per book, saved as it goes so a long book can resume */
const idx=new Map();
function textOf(fid,onp){let j=idx.get(fid);if(j){if(onp)j.ls.add(onp);return j.p}
 j={ls:new Set(onp?[onp]:[])};idx.set(fid,j);
 j.p=(async()=>{let t=await iget('text',fid).catch(()=>null);
  if(t&&t.v===4&&t.done){t.v=TXV;await iput('text',fid,t).catch(()=>{});const f=S.f[fid];if(f){f.tv=TXV;save()}}
  if(t&&t.v!==TXV)t=null;if(t&&t.done){t.p.rows=t.r||{};t.p.hd=t.hd||null;if(!t.hd||t.hd.length<t.p.length)queueHeads(fid);return t.p}if(!t||!t.p)t={p:[],done:false,v:TXV,r:{},hd:[]};if(!t.hd)t.hd=[];
  const d=await openDoc(fid),N=d.numPages;let lock=null;try{lock=await navigator.wakeLock.request('screen')}catch(e){}
  try{for(let i=t.p.length+1;i<=N;i++){let tx=' ';try{const pg=await d.getPage(i);const tc=await pg.getTextContent();tx=norm(pageText(tc.items));t.hd[i-1]=headsOf(tc.items);if(tocLike(tx)){(t.r||(t.r={}))[i-1]=pageLines(tc.items)}pg.cleanup()}catch(e){if(!t.err)t.err=e.message||String(e)}t.p.push(tx);
    if(i%25===0)await iput('text',fid,t).catch(()=>{});if(i%5===0||i===N)j.ls.forEach(f=>f(i,N));}}
  finally{try{lock&&lock.release()}catch(e){}}
  t.done=true;await iput('text',fid,t).catch(()=>{});
  for(let i=0;i<N;i++)if(t.hd[i]==null)t.hd[i]='';await iput('text',fid,t).catch(()=>{});
  const f=S.f[fid];if(f){f.pg=N;f.tv=TXV;f.hd=1;f.tp=t.p.filter(x=>x.length>40).length;f.nt=f.tp?1:0;save()}
  t.p.rows=t.r||{};t.p.hd=t.hd;return t.p;})();
 j.p.finally(()=>idx.delete(fid));return j.p;}
const STOP=new Set('describe discuss write short note notes what how will you your case patient brief briefly enumerate mention define definition classify classification list explain outline various different types type causes cause clinical features feature management manage managed investigations investigation diagnosis diagnose diagnosed treatment treat complications complication etiology aetiology etiopathogenesis aetiopathogenesis pathogenesis pathology signs sign symptoms symptom year years old male female presented presents with and the for its about give mark marks which are this that from into role use uses used indications indication principles principle importance significance factors factor approach methods method their than does have has been after before during between under over also should would can could down detail details following'.split(' '));
function terms(x){const w=norm(x).trim().split(' ').filter(t=>t.length>=3&&!STOP.has(t)&&!/^\d+$/.test(t));
 return [...new Set(w.map(t=>t.length>5&&t.endsWith('s')?t.slice(0,-1):t))];}
function count(h,n,cap){let c=0,i=h.indexOf(n);while(i>=0&&c<cap){c++;i=h.indexOf(n,i+n.length)}return c}
/* how much of the question itself is printed on the page, in order (runs of 3+ consecutive words) */
const ABBR=[[/\bc\s*\/\s*fs?\b|\bc\.f\.?s?\b/gi,'clinical features'],[/\bmx\b/gi,'management'],[/\b[rt]x\b/gi,'treatment'],[/\bd\s*\/\s*d\b|\bddx?\b/gi,'differential diagnosis'],
 [/\bdx\b/gi,'diagnosis'],[/\bix\b/gi,'investigations'],[/\bhx\b/gi,'history'],[/\bsx\b/gi,'symptoms'],[/\bc\s*\/\s*o\b/gi,'complaint of'],[/\bk\s*\/\s*c\s*\/\s*o\b/gi,'known case of'],[/\bpt\b/gi,'patient'],[/\s&\s/g,' and ']];
const expand=x=>ABBR.reduce((a,[r,t])=>a.replace(r,t),x);
function qWords(x){return norm(x.replace(/\([^)]*\)/g,' ')).trim().split(' ').filter(Boolean)}
function phrase(p,w){const n=w.length;if(n<3)return p.includes(' '+w.join(' ')+' ')?1:0;let cov=0,i=0;
 while(i<n){let j=i;while(j<n&&p.includes(' '+w.slice(i,j+1).join(' ')+' '))j++;const r=j-i;if(r>=3)cov+=r;i+=Math.max(r,1)}
 return cov/n;}
function tocLike(p){const t=p.trim().split(' ');if(/ (index|contents) /.test(p.slice(0,300)))return true;
 return (t.length>=60&&t.filter(x=>/^\d+$/.test(x)).length/t.length>.08)||t.filter(x=>/^q\d+$/.test(x)).length>=14}
/* an index / contents row for this question: "8  Q1, Q3  What is deaf mutism…" or "What is deaf mutism …… 8" */
function partMap(pages){if(pages.pm)return pages.pm;const m=new Map();
 pages.forEach((p,i)=>{const a=p.match(/ part (\d{1,2}[a-z]?) /),b=p.match(/ page (\d{1,4}) of \d{1,4} /);if(a&&b){const k=a[1]+'|'+b[1];if(!m.has(k))m.set(k,i+1)}});
 return pages.pm=m}
function partRef(txt,pm){if(!pm||!pm.size)return 0;const re=/ (\d{1,2}[a-z]) p (\d{1,4}) /g;let x;while((x=re.exec(txt))){const pg=pm.get(x[1]+'|'+x[2]);if(pg)return pg;re.lastIndex--}return 0}
function idxRows(rows,qw,N,pm){const n=qw.length;if(n<3||!Array.isArray(rows))return 0;const ok=x=>/^\d{1,4}$/.test(x||'')&&+x>=1&&+x<=N;
 for(let r=0;r<rows.length;r++){const [y,sz,line]=rows[r];
  for(let i=0;i<=Math.min(2,n-3);i++){const s3=' '+qw.slice(i,i+3).join(' ')+' ',pos=line.indexOf(s3);if(pos<0)continue;
   /* the question may wrap onto following lines (skipping lines that hold only other columns) */
   let txt=line,k=r;while(k+1<rows.length&&k-r<3&&rows[r][0]-rows[k+1][0]<sz*4){k++;txt+=rows[k][2].slice(1)}
   let j=i+3;while(j<n&&txt.startsWith(' '+qw.slice(i,j+1).join(' ')+' ',pos))j++;
   if(j-i<Math.min(5,n-i))continue;
   const run=' '+qw.slice(i,j).join(' ')+' ';let used=r,acc=line;while(used<k&&!acc.includes(run)){used++;acc+=rows[used][2].slice(1)}
   /* "5A p 31" style references (part 5A, page 31 of that part) */
   if(pm&&pm.size){let end=used;while(end+1<rows.length&&end-r<8&&!/^ (q\d+|\d+) /.test(rows[end+1][2]))end++;
    /* rebuild each table cell of this row column by column, so a wrapped "5A p / 31" reads as one */
    const cols=[];for(let m=r;m<=end;m++)for(const [x,st] of (rows[m][3]||[])){let c=cols.find(c=>Math.abs(c.x-x)<6);if(!c)cols.push(c={x,t:''});c.t+=' '+st}
    for(const c of cols.sort((a,b)=>a.x-b.x)){const pr=partRef(norm(c.t),pm);if(pr)return pr}
    let blk='';for(let m=r;m<=used;m++)blk+=rows[m][2];const pr=partRef(blk,pm);if(pr)return pr}
   const tk=line.trim().split(' '),qcol=/^q\d+$/.test(tk[1]||'');
   /* contents list: "3. question ....... 4" → number at the end of the question's line */
   if(!qcol&&ok(tk[tk.length-1])&&!(ok(tk[0])&&tk.length<=3))return +tk[tk.length-1];
   /* table with a page column: the page number nearest to this row */
   let best=0,bd=1e9;for(let m=Math.max(0,r-4);m<=Math.min(rows.length-1,r+4);m++){const [y2,,l2]=rows[m],f=l2.trim().split(' ')[0];if(!ok(f))continue;
    if(m!==r&&/[a-z]{3}/.test(l2)&&!/^\s*\d+( q\d+)+/.test(l2)&&m!==r)continue;
    const lo=rows[used][0],hi=y,dd=y2>hi?y2-hi:y2<lo?lo-y2:0;if(dd<bd||(dd===bd&&m>=r)){bd=dd;best=+f}}
   if(best&&bd<sz*2.5)return best;}}
 return 0}
function idxTarget(p,qw,N){const n=qw.length;if(n<3)return 0;
 for(let i=0;i<=Math.min(2,n-3);i++){const pos=p.indexOf(' '+qw.slice(i,i+3).join(' ')+' ');if(pos<0)continue;
  let j=i+3;while(j<n&&p.includes(' '+qw.slice(i,j+1).join(' ')+' ',pos))j++;
  if(j-i<Math.min(5,n-i))continue;
  const bq=p.slice(Math.max(0,pos-80),pos+1).match(/ (\d{1,4})((?: q\d+)+) $/);if(bq&&+bq[1]>=1&&+bq[1]<=N)return +bq[1];
  if(j===n){const run=' '+qw.slice(i,j).join(' ')+' ',e=p.indexOf(run,pos)+run.length-1,a=p.slice(e,e+12).match(/^ (\d{1,4}) /);if(a&&+a[1]>=1&&+a[1]<=N)return +a[1]}
  const before=p.slice(Math.max(0,pos-80),pos+1),m=before.match(/ (\d{1,4})((?: q\d+)+)? $/);
  if(m&&+m[1]>=1&&+m[1]<=N)return +m[1];}
 return 0}
function search(pages,tk,x){const N=pages.length;if(!N||!tk.length)return[];
 const idf={};for(const t of tk){let df=0;for(const p of pages)if(p.includes(' '+t))df++;idf[t]=df?Math.log((N+1)/(df+.5)):0}
 const w=norm(x).trim().split(' ').filter(t=>t.length>=3),bi=[];for(let i=0;i<w.length-1;i++)if(!STOP.has(w[i])||!STOP.has(w[i+1]))bi.push(' '+w[i]+' '+w[i+1]+' ');
 const qa=qWords(x),qb=qWords(expand(x)),same=qa.join(' ')===qb.join(' '),qw=qb,res=[],ix=new Map();
 const ph2=p=>same?phrase(p,qa):Math.max(phrase(p,qa),phrase(p,qb)),own=pages.map(ph2);
 /* the main topic: the rarest question word that is still in the book; pages where its section begins win over passing mentions */
 const idfSum=tk.reduce((a,t)=>a+(idf[t]||0),0)||1,key=tk.filter(t=>idf[t]>0).sort((a,b)=>idf[b]-idf[a])[0],has=i=>!!key&&i>=0&&i<N&&pages[i].includes(' '+key),run=new Array(N+1).fill(0);
 if(key)for(let i=N-1;i>=0;i--)run[i]=has(i)?run[i+1]+1:0;
 pages.forEach((p,i)=>{let sc=0,hit=0,head=0;
  for(const t of tk){if(!idf[t])continue;const c=count(p,' '+t,5);if(c){hit++;sc+=idf[t]*(1+Math.log(c));if(p.slice(0,220).includes(' '+t))sc+=idf[t]*.6}}
  for(const b of bi)if(p.includes(b))sc+=2;
  if(!hit)return;
  sc*=(.4+.6*hit/tk.length);
  /* topic heading on this page (e.g. "ADDISON'S DISEASE"), not just the word somewhere in the text */
  const hs=headOf(pages,i);if(hs){let hv=0;for(const t of tk)if(idf[t]&&hs.includes(' '+t))hv+=idf[t];const r=hv/idfSum;if(r>=.45){sc+=40+140*r*r;head=1}}
  /* start of a run of pages about the main topic */
  if(has(i))sc+=(has(i-1)?1.5:6)*Math.min(run[i],8);
  /* the page that prints this exact question wins over pages that only share its words */
  let ph=own[i];
  /* question split across the bottom of this page and the top of the next */
  if(ph<.6&&i+1<N&&own[i+1]<.6)ph=Math.max(ph,ph2(p.slice(-300)+pages[i+1].slice(0,300))*.95);
  if(ph>=.6){let b=1000*ph**3;if(tocLike(p))b*=.4;sc+=b}
  const toc=tocLike(p);if(toc){sc*=.5;const rw=pages.rows&&pages.rows[i],pm=partMap(pages),t=rw!=null?(idxRows(rw,qa,N,pm)||(same?0:idxRows(rw,qb,N,pm))):(idxTarget(p,qa,N)||(same?0:idxTarget(p,qb,N)));if(t&&t!==i+1)ix.set(t,Math.max(ix.get(t)||0,1))}
  res.push([i+1,sc,ph,0,toc,head])});
 /* the book's own index says where the answer is: trust it */
 const hasEx=pages.some((p,i)=>own[i]>=.85&&!tocLike(p)),B=hasEx?400:3000;
 for(const [pg] of ix){const r=res.find(x=>x[0]===pg);if(r){r[1]+=B;r[3]=1}else res.push([pg,B,own[pg-1]||0,1])}
 return res.sort((a,b)=>b[1]-a[1]).slice(0,5);}

/* ---------- helpers ---------- */
function allQ(){const out=[...QS];for(const [id,c] of Object.entries(S.c))out.push({k:'u'+id,s:c.s,t:c.t,x:c.x,ch:[-1,-1],y:[[],[]],own:1});return out;}
const inUni=(q,u)=>q.own||u===2||q.ch[u]>=0;
const yrs=q=>[...new Set([...q.y[0],...q.y[1]])].sort().reverse();
function dayStats(d){const r=SUBJ.map(()=>({l:0,s:0,v:0,r:0}));
 for(const [k,p] of Object.entries(S.p)){const s=sOf(k,p);if(!r[s])continue;if(p.d===d)r[s][p.t?'s':'l']++;if(p.rv)r[s].r+=p.rv.filter(x=>x===d).length;}
 (S.v[d]||[]).forEach((n,i)=>{if(r[i])r[i].v=n||0});return r;}
const dueList=()=>{const t=today();return Object.entries(S.p).filter(([k,p])=>p.due&&p.due<=t).sort((a,b)=>a[1].due<b[1].due?-1:1)};
function streak(){let n=0,d=today();const act=x=>dayStats(x).some(o=>o.l||o.s||o.v||o.r);if(!act(d))d=addD(d,-1);while(act(d)){n++;d=addD(d,-1)}return n;}
const qText=k=>{const q=QK.get(k);if(q)return q;const c=S.c[k.slice(1)];return c?{k,s:c.s,t:c.t,x:c.x,ch:[-1,-1],y:[[],[]],own:1}:null};
const filesFor=s=>Object.entries(S.f).filter(([id,f])=>f.s===s);
/* PYQ answer PDFs come first; textbooks are only for what the answers do not cover.
   Set on each book in Books; until then: a name like "PYQ"/"answers"/"questions", or the first book added for the subject, counts as answers. */
function isAns(id){const f=S.f[id];if(!f)return false;if(f.k)return f.k==='a';
 if(/pyq|answer|\bans\b|question|q ?bank|solved|chapter ?wise/i.test(f.n))return true;
 const fs=filesFor(f.s);if(fs.some(([i,g])=>g.k==='a'||(!g.k&&/pyq|answer|\bans\b|question|q ?bank|solved|chapter ?wise/i.test(g.n))))return false;
 return fs.map(([i,g])=>[i,g.t||'',i]).sort((a,b)=>a[1].localeCompare(b[1])||a[2].localeCompare(b[2]))[0][0]===id}
let last=null;
function toast(m,undo){$('#tmsg').textContent=m;$('#toast').style.display='flex';$('#tundo').style.display=undo?'':'none';last=undo;clearTimeout(toast.t);toast.t=setTimeout(()=>$('#toast').style.display='none',5000);}
$('#tundo').onclick=()=>{if(last)last();$('#toast').style.display='none'};
function mark(k,on){const q=qText(k);if(!q)return;const prev=S.p[k]?{...S.p[k]}:null;
 if(on)S.p[k]={d:today(),st:0,due:addD(today(),INT[0]),rv:[],s:q.s,t:q.t};else delete S.p[k];
 save();render();vActs();
 toast(on?'Marked studied · first revision '+nice(S.p[k].due):'Removed from studied',()=>{if(prev)S.p[k]=prev;else delete S.p[k];save();render();vActs()});}
function revise(k,ok){const p=S.p[k];if(!p)return;const prev={...p,rv:[...(p.rv||[])]},t=today();p.rv=[...(p.rv||[]),t];
 if(ok){p.st=(p.st||0)+1;if(p.st>=INT.length){p.due=null;p.m=1}else p.due=addD(t,INT[p.st])}else{p.st=0;p.due=addD(t,1)}
 save();render();vActs();toast(ok?(p.m?'Mastered — no more reminders':'Next revision '+nice(p.due)):'Back to day 1 · due tomorrow',()=>{S.p[k]=prev;save();render();vActs()});}
function vid(i,dlt){const t=today();const a=[...(S.v[t]||[])].map(x=>x||0);while(a.length<SUBJ.length)a.push(0);a[i]=Math.max(0,a[i]+dlt);S.v[t]=a;save();render();}

/* ---------- reminders ---------- */
async function scheduleReminder(quiet){
 const LN=plug('LocalNotifications');if(!LN)return false;
 try{await LN.cancel({notifications:[{id:1}]})}catch(e){}
 if(!S.set.rem)return true;
 let perm=await LN.checkPermissions().catch(()=>({display:'denied'}));
 if(perm.display!=='granted'&&!quiet)perm=await LN.requestPermissions().catch(()=>({display:'denied'}));
 if(perm.display!=='granted')return false;
 const [h,m]=(S.set.rt||'20:00').split(':').map(Number);
 await LN.schedule({notifications:[{id:1,title:'Time to revise',body:'Open MBBS Log and clear today’s revision list.',schedule:{on:{hour:h,minute:m},allowWhileIdle:true}}]});
 return true;}
function badge(n){try{if(n)navigator.setAppBadge&&navigator.setAppBadge(n);else navigator.clearAppBadge&&navigator.clearAppBadge()}catch(e){}}

/* ---------- save a file (backup, calendar) ---------- */
async function saveFile(name,text,mime){
 if(NATIVE){const FS=plug('Filesystem'),SH=plug('Share');
  const r=await FS.writeFile({path:name,data:text,directory:'CACHE',encoding:'utf8'});
  await SH.share({title:name,files:[r.uri]});return;}
 const url=URL.createObjectURL(new Blob([text],{type:mime})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);}

/* ---------- views ---------- */
function header(){const t=today(),r=dayStats(t),due=dueList().length,sum=k=>r.reduce((a,o)=>a+o[k],0);
 $('#date').textContent=new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'});
 $('#chips').innerHTML=`${due?`<button class="chip hot" id="gorev">${due} to revise →</button>`:''}<span class="chip"><b>${sum('l')}</b> LQ · <b>${sum('s')}</b> SN · <b>${sum('v')}</b> videos today</span>
 <span class="chip">Streak <b>${streak()}</b></span><span class="chip">Offline · on this device</span>`;
 const g=$('#gorev');if(g)g.onclick=()=>location.hash='revise';
 document.querySelectorAll('#nav a').forEach(a=>{a.classList.toggle('on',a.dataset.v===ui.v);const n=a.querySelector('.n');if(n)n.remove();
  if(a.dataset.v==='revise'&&due)a.insertAdjacentHTML('beforeend',`<span class="n">${due}</span>`)});badge(due);}
function seg(key,labels,cur){return `<div class="seg" role="group">${labels.map((l,i)=>`<button data-seg="${key}" data-i="${i}" class="${i===cur?'on':''}" aria-pressed="${i===cur}">${esc(l)}</button>`).join('')}</div>`;}

let installEvt=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(ui.v==='today')render()});
function installCard(){if(STANDALONE)return'';const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 return `<div class="card"><h2>Install the app</h2><p class="small" style="margin:0 0 10px">${ios?'On iPad: tap the Share button in Safari, then <b>Add to Home Screen</b>. Open MBBS Log from your home screen — it then works fully offline and keeps your books.'
 :'Install it so it opens like an app and works offline.'}</p>${installEvt?'<button class="btn pri" id="inst">Install MBBS Log</button>':ios?'':'<p class="small muted" style="margin:0">In Chrome, open the ⋮ menu and choose <b>Install app</b>.</p>'}</div>`}
function vToday(){const t=today(),r=dayStats(t),u=ui.uni,due=dueList().length,sum=k=>r.reduce((a,o)=>a+o[k],0);
 const tot=SUBJ.map(()=>({l:0,s:0,dl:0,ds:0})),seen=new Set();
 for(const q of allQ()){if(!inUni(q,u)||seen.has(q.k))continue;seen.add(q.k);const o=tot[q.s];if(q.t){o.s++;if(S.p[q.k])o.ds++}else{o.l++;if(S.p[q.k])o.dl++}}
 return `${backupCard()}<div class="tg">${examCard()}${pomCard()}</div><div class="tot"><div><b>${sum('l')}</b><span>Long questions today</span></div><div><b>${sum('s')}</b><span>Short notes today</span></div>
 <div><b>${sum('v')}</b><span>Videos today</span></div><div><b>${sum('r')}</b><span>Revisions today${due?` · <span style="color:var(--hot)">${due} due</span>`:''}</span></div></div>
 <div class="ctrl"><span class="small muted">Coverage from</span>${seg('uni',['MKCG','SCB','Both'],u)}</div>
 <div class="reg">${ORD.map(i=>{const n=SUBJ[i],o=tot[i],a=r[i],all=o.l+o.s,pl=all?o.dl/all*100:0,ps=all?o.ds/all*100:0;
 return `<div class="row"><button class="nm" data-go="${i}">${esc(n)} ›</button>
 <div><span class="lbl">LQ today</span><div class="big ${a.l?'':'z'}">${a.l}</div></div>
 <div><span class="lbl">SN today</span><div class="big ${a.s?'':'z'}">${a.s}</div></div>
 <div><span class="lbl">Videos today</span><div class="step"><button data-vd="${i}" data-d="-1" aria-label="One less ${esc(n)} video">−</button><span class="big">${a.v}</span><button data-vd="${i}" data-d="1" aria-label="One more ${esc(n)} video">+</button></div></div>
 <div class="cv"><div class="bar"><i style="width:${pl}%"></i><i style="width:${ps}%"></i></div><div class="cov">LQ ${o.dl}/${o.l} · SN ${o.ds}/${o.s} · ${all?Math.round((o.dl+o.ds)/all*100):0}%</div></div></div>`}).join('')}</div>
 <div class="stack" style="margin-top:18px">${installCard()}${remind()}${vPal()}</div>`;}
function remind(){return `<div class="card"><h2>Daily revision reminder</h2><p class="small" style="margin:0 0 12px">Studied questions come back after 1, 3, 7, 15, 30 and 60 days.${NATIVE?' Turn on a daily notification so you open Revise every day.':' Add a daily alarm to your calendar so you open Revise every day.'}</p>
 <div class="ctrl"><label class="small" for="rt">Remind me at</label><input type="time" id="rt" value="${esc(S.set.rt||'20:00')}">
 ${NATIVE?`<button class="btn ${S.set.rem?'':'pri'}" id="remtog">${S.set.rem?'Turn off notification':'Turn on daily notification'}</button>`:'<button class="btn pri" id="ics">Add to calendar</button>'}<span class="small muted" id="icsm">${NATIVE&&S.set.rem?'On · every day at '+esc(S.set.rt):''}</span></div></div>`;}
function vPal(){const cur=thIdx();return `<div class="card" id="colours"><h2>App colours</h2><div class="pal">${THEMES.map((t,i)=>`<button data-th="${i}" class="${cur===i?'on':''}" aria-pressed="${cur===i}"><div class="sw"><i style="background:${t[1].hd}"></i><b style="background:${t[1].hot}"></b></div><span>${t[0]}</span></button>`).join('')}</div></div>`}

function filtered(){const u=ui.uni,s=ui.sub,t=ui.typ,qq=ui.q.trim().toLowerCase();
 return allQ().filter(q=>q.s===s&&q.t===t&&inUni(q,u)&&(!ui.st||(ui.st===1?!S.p[q.k]:ui.st===2?!!S.p[q.k]:ui.st===4?!!S.qb[q.k]:yrs(q).length>=3))&&(!qq||q.x.toLowerCase().includes(qq)));}
function qRow(q){const p=S.p[q.k],y=yrs(q),t=today();
 return `<div class="q ${p?'done':''} ${V.k===q.k?'sel':''}"><input type="checkbox" data-k="${esc(q.k)}" ${p?'checked':''} aria-label="Studied"><button class="t" data-open="${esc(q.k)}">${esc(q.x)}</button>
 <div class="meta">${y.length>1?`<span class="tag rep">Asked ${y.length}×</span>`:''}${y.length?`<span>${esc(y.join(', '))}</span>`:''}
 ${q.own?'<span class="tag">My question</span>':UNI.filter((_,i)=>q.ch[i]>=0).map(x=>`<span class="tag">${x}</span>`).join('')}
 ${S.a[q.k]?'<span class="tag rep">Answer saved</span>':''}
 ${p?(p.m?'<span class="tag rep">Mastered</span>':`<span class="${p.due<=t?'tag due':''}">Studied ${nice(p.d)} · revise ${p.due<=t?'today':nice(p.due)}</span>`):''}<button class="tag nbt star ${S.qb[q.k]?'has':''}" data-star="${esc(q.k)}" aria-pressed="${!!S.qb[q.k]}">${S.qb[q.k]?'★ Starred':'☆ Star'}</button><button class="tag nbt ${S.n[q.k]?'has':''}" data-note="${esc(q.k)}">${S.n[q.k]?'✎ Note':'+ Note'}</button><button class="tag nbt ${VO.k===q.k?'recon':''}" data-rec="${esc(q.k)}">${recLabel(q.k)}</button></div>${voiceRow(q.k)}
 ${ui.nk===q.k?`<div class="qnote"><textarea data-nt="${esc(q.k)}" rows="5" placeholder="Your own note for this question: key points, mnemonics, page numbers…">${esc(noteOf(q.k))}</textarea><div class="ctrl" style="margin:6px 0 0"><button class="btn sm pri" data-ndone="1">Done</button><span class="small muted">Saved as you type</span></div></div>`:S.n[q.k]?`<button class="npv" data-note="${esc(q.k)}">${esc(noteOf(q.k).slice(0,220))}${noteOf(q.k).length>220?'…':''}</button>`:''}</div>`;}
function fixTyp(){if(!allQ().some(q=>q.s===ui.sub&&q.t===ui.typ))ui.typ=ui.typ?0:1}
function vQuestions(){const list=filtered(),u=ui.uni,all=allQ().filter(q=>q.s===ui.sub&&q.t===ui.typ&&inUni(q,u)),done=all.filter(q=>S.p[q.k]).length,nf=filesFor(ui.sub).length;
 let body='';
 if(!list.length)body=`<div class="empty">${all.length?'No questions match. Try another filter or add your own below.':'These papers have no '+(ui.typ?'short notes':'long questions')+' for '+esc(SUBJ[ui.sub])+'. Switch type above or add your own below.'}</div>`;
 else if(ui.sort||ui.q){const l=[...list].sort((a,b)=>yrs(b).length-yrs(a).length||(yrs(b)[0]||'').localeCompare(yrs(a)[0]||''));
  body=`<div class="flat">${l.slice(0,ui.lim).map(qRow).join('')}</div>`+(l.length>ui.lim?`<p><button class="btn" id="more">Show more (${l.length-ui.lim} left)</button></p>`:'');}
 else{const g=new Map();for(const q of list){const ci=q.own?'own':(q.ch[0]>=0&&u!==1?'0:'+q.ch[0]:'1:'+q.ch[1]);if(!g.has(ci))g.set(ci,[]);g.get(ci).push(q)}
  body=[...g].map(([ci,qs])=>{const nm=ci==='own'?'My questions':CH[+ci.split(':')[1]][1],un=ci==='own'?'':UNI[+ci[0]],d=qs.filter(q=>S.p[q.k]).length,op=ui.open.has(ci);
   return `<details class="ch" data-ci="${ci}" ${op?'open':''}><summary>${esc(nm)}${u===2&&un?` <span class="tag">${un}</span>`:''}<span class="ct">${d}/${qs.length}</span></summary>${op?qs.map(qRow).join(''):''}</details>`}).join('');}
 return `<div class="subs">${ORD.map(i=>`<button data-sub="${i}" class="${i===ui.sub?'on':''}">${esc(SUBJ[i])}</button>`).join('')}</div>
 <div class="ctrl">${seg('typ',['Long questions','Short notes'],ui.typ)}${seg('uni',['MKCG','SCB','Both'],u)}</div>
 <div class="ctrl">${seg('st',['All','To study','Studied','Asked 3+ times','★ Starred'],ui.st)}${seg('sort',['By chapter','Most asked'],ui.sort)}<input type="search" id="qs" placeholder="Search questions" value="${esc(ui.q)}" style="flex:1 1 200px"></div>
 <p class="small muted" style="margin:2px 0 12px">${esc(SUBJ[ui.sub])}: <b style="color:var(--ink)">${done} of ${all.length}</b> studied. Tap a question to open its answer${nf?` in your ${nf} ${esc(SUBJ[ui.sub])} book${nf>1?'s':''}`:` — <a href="#books" data-psub="${ui.sub}">add a ${esc(SUBJ[ui.sub])} book</a> first`}; tick the box when studied.</p>
 ${body}
 ${notesCard()}${voiceCard()}
 <div class="card" style="margin-top:16px"><h2>Add a question</h2><form id="addf" class="ctrl"><select id="addt" aria-label="Type"><option value="0">Long question</option><option value="1" ${ui.typ?'selected':''}>Short note</option></select>
 <input type="text" id="addx" placeholder="Question text" required style="flex:1 1 240px"><button class="btn pri">Add</button></form></div>`;}

function vRevise(){const due=dueList(),t=today(),up=[];for(let i=1;i<=7;i++){const d=addD(t,i);up.push([d,Object.values(S.p).filter(p=>p.due===d).length])}
 const mx=Math.max(1,...up.map(x=>x[1])),mast=Object.values(S.p).filter(p=>p.m).length,active=Object.values(S.p).filter(p=>!p.m).length;
 const grp=SUBJ.map(()=>[]);due.forEach(([k,p])=>{const s=sOf(k,p);grp[s]&&grp[s].push([k,p])});
 return `<h2>${due.length?due.length+' due for revision':'All caught up'}</h2>
 <p class="small muted" style="margin:-4px 0 14px">${active} in the revision cycle · ${mast} mastered. Tap a question to open its answer page.</p>
 ${due.length?ORD.map(i=>[grp[i],i]).map(([g,i])=>g.length?`<h2 style="font-size:19px;margin:16px 0 8px">${esc(SUBJ[i])} <span class="muted small">${g.length}</span></h2>
 ${g.map(([k,p])=>{const q=qText(k);if(!q)return'';return `<div class="rv"><div><button class="t" data-open="${esc(k)}"><span class="tag">${p.t?'SN':'LQ'}</span> ${esc(q.x)}</button>
 <div class="small muted">Revision ${(p.st||0)+1} of ${INT.length} · studied ${nice(p.d)}${p.due<t?` · <span style="color:var(--hot)">overdue since ${nice(p.due)}</span>`:''}${S.a[k]?' · answer saved':''}</div></div>
 <div class="acts"><button class="btn sm pri" data-rv="${esc(k)}" data-ok="1">Revised</button><button class="btn sm" data-rv="${esc(k)}" data-ok="0">Forgot</button></div></div>`}).join('')}`:'').join('')
 :`<div class="empty">Nothing due today. Tick questions as you study them and they come back here on schedule.</div>`}
 ${starSec()}
 <div class="card" style="margin-top:18px"><h2>Coming up this week</h2>${up.map(([d,n])=>`<div class="hb"><span>${nice(d)}</span><div class="bar"><i style="width:${n/mx*100}%"></i></div><span style="text-align:right">${n}</span></div>`).join('')}</div>`;}

/* ---------- Books library ---------- */
const jobs=new Map();let est=null;
async function refreshUsage(){try{if(navigator.storage&&navigator.storage.estimate)est=await navigator.storage.estimate()}catch(e){}
 try{if(navigator.storage&&navigator.storage.persisted)persisted=await navigator.storage.persisted()}catch(e){}
 if(ui.v==='books'&&!busyInput())render();}
const busyInput=()=>{const a=document.activeElement;return a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&a.type!=='checkbox'&&a.type!=='file'};
/* ---------- scribble board: one notebook per subject, kept on this device ---------- */
/* ---------- scribble notebooks: one per subject, full-screen editor (pen, highlighter, eraser, paper styles) ---------- */
const INK=['#1f2933','#e03131','#1971c2','#2f9e44','#9c36b5','#f08c00','#0c8599','#c2255c'];
const SIZES=[0.5,0.8,1.2,1.8,2.6,4,6];          // pen sizes (px on a 800 px wide page)
const HSIZES=[8,12,18,26];                      // highlighter sizes
const ESIZES=[8,16,28,44];                      // eraser sizes
const PAPERS=[['ruled','Ruled'],['grid','Grid'],['dots','Dotted'],['blank','Blank']];
const BRATIO=1.414,REFW=800;
const BD={cache:{},si:null,pg:0,undo:[],redo:[],open:false,pen:false,
 tool:'p',col:INK[0],sz:2,hsz:1,esz:1,hcol:'#ffd43b',finger:true,
 z:1,x:0,y:0,W:0};
try{Object.assign(BD,JSON.parse(localStorage.getItem('mbbsBoardTools')||'{}'),{open:false,z:1,x:0,y:0})}catch(e){}
const saveTools=()=>{try{localStorage.setItem('mbbsBoardTools',JSON.stringify({tool:BD.tool,col:BD.col,sz:BD.sz,hsz:BD.hsz,esz:BD.esz,hcol:BD.hcol,finger:BD.finger,pen:BD.pen}))}catch(e){}};
async function boardOf(si){if(BD.cache[si])return BD.cache[si];let b=null;try{b=await iget('kv','board:'+si)}catch(e){}
 if(!b||!Array.isArray(b.pages)||!b.pages.length)b={pages:[{st:[],bg:'ruled'}]};return BD.cache[si]=b}
let bdT=null;function saveBoard(si){clearTimeout(bdT);bdT=setTimeout(()=>iput('kv','board:'+si,BD.cache[si]).catch(()=>toast('Could not save the notebook — storage is full')),400)}

/* drawing: coordinates are fractions of the page width, so pages look the same on phone and iPad */
function paper(g,bg,W,H){g.fillStyle='#fffdf8';g.fillRect(0,0,W,H);
 const s=W*.032;g.lineWidth=Math.max(1,W/900);
 if(bg==='ruled'){g.strokeStyle='#dbe6ee';for(let y=W*.09;y<H;y+=s){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}g.strokeStyle='#f3c4c4';g.beginPath();g.moveTo(W*.08,0);g.lineTo(W*.08,H);g.stroke()}
 else if(bg==='grid'){g.strokeStyle='#e3eaf0';for(let y=s;y<H;y+=s){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}for(let x=s;x<W;x+=s){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}}
 else if(bg==='dots'){g.fillStyle='#c5d0d8';const r=Math.max(1,W/700);for(let y=s;y<H;y+=s)for(let x=s;x<W;x+=s){g.beginPath();g.arc(x,y,r,0,7);g.fill()}}}
function stroke(g,st,W){const p=st.p,q=st.q,n=p.length/2;if(!n)return;const col=st.k||INK[st.c]||INK[0],w=st.w*W;
 g.save();g.strokeStyle=col;g.fillStyle=col;g.lineCap=st.t==='h'?'butt':'round';g.lineJoin='round';if(st.t==='h'){g.globalAlpha=.32;g.globalCompositeOperation='multiply'}
 const X=i=>p[2*i]*W,Y=i=>p[2*i+1]*W;
 if(n===1){g.beginPath();g.arc(X(0),Y(0),w/2,0,7);g.fill();g.restore();return}
 if(!q||st.t==='h'){g.lineWidth=w;g.beginPath();g.moveTo(X(0),Y(0));for(let i=1;i<n-1;i++)g.quadraticCurveTo(X(i),Y(i),(X(i)+X(i+1))/2,(Y(i)+Y(i+1))/2);g.lineTo(X(n-1),Y(n-1));g.stroke()}
 else{let mx=X(0),my=Y(0);for(let i=1;i<n;i++){const nx=i<n-1?(X(i)+X(i+1))/2:X(i),ny=i<n-1?(Y(i)+Y(i+1))/2:Y(i);
   g.lineWidth=w*(.35+.9*(q[i]??.5));g.beginPath();g.moveTo(mx,my);g.quadraticCurveTo(X(i),Y(i),nx,ny);g.stroke();mx=nx;my=ny}}
 g.restore()}
function paintPage(g,page,W,H){paper(g,page.bg||'ruled',W,H);for(const st of page.st)stroke(g,st,W)}

/* ---- notebook shelf (Board tab) ---- */
function vBoard(){return `<h2>Notebooks</h2><p class="small muted" style="margin:-4px 0 14px">One notebook per subject for difficult words, spellings and diagrams. Works with Apple Pencil: once the pencil is used, your hand and fingers only move and zoom the page.</p>
 <div class="shelf">${ORD.map(i=>{const b=BD.cache[i];return `<button class="nb" data-nb="${i}"><canvas data-th="${i}" width="150" height="212"></canvas><b>${esc(SUBJ[i])}</b><span class="small muted">${b?b.pages.length+' page'+(b.pages.length>1?'s':''):'…'}</span></button>`}).join('')}</div>`}
async function initBoard(){for(const i of ORD){const b=await boardOf(i);if(ui.v!=='board')return;const c=document.querySelector(`canvas[data-th="${i}"]`);if(!c)continue;
 const g=c.getContext('2d');paintPage(g,b.pages[0],c.width,c.height);const s=c.parentElement.querySelector('span');if(s)s.textContent=b.pages.length+' page'+(b.pages.length>1?'s':'')}}
$('#main').addEventListener('click',e=>{const b=e.target.closest('[data-nb]');if(b&&ui.v==='board')openNB(+b.dataset.nb)});

/* ---- full-screen editor ---- */
const bed=$('#bed'),stage=$('#bstage'),bpage=$('#bpage'),bcv=$('#bcv'),blive=$('#blive');
async function openNB(si,pg=0){BD.si=si;const b=await boardOf(si);BD.pg=Math.min(pg,b.pages.length-1);BD.undo=[];BD.redo=[];BD.open=true;
 bed.classList.add('on');document.body.classList.add('noscroll');bTop();fitWidth();}
function closeNB(){BD.open=false;bed.classList.remove('on');document.body.classList.remove('noscroll');$('#bov').classList.remove('on');if(ui.v==='board')render()}
const curPage=()=>BD.cache[BD.si].pages[BD.pg];
function fitWidth(){const sw=stage.clientWidth,pad=sw>700?28:10;BD.W=sw-pad*2;BD.z=1;BD.x=pad;BD.y=pad;layout();paintAll()}
function fitPage(){const sw=stage.clientWidth,sh=stage.clientHeight,pad=14,W=Math.min(sw-pad*2,(sh-pad*2)/BRATIO);BD.W=W;BD.z=1;BD.x=(sw-W)/2;BD.y=pad;layout();paintAll()}
function layout(){const w=BD.W*BD.z,h=w*BRATIO;bpage.style.width=w+'px';bpage.style.height=h+'px';bpage.style.transform=`translate(${BD.x}px,${BD.y}px)`;}
function paintAll(){const w=BD.W*BD.z,h=w*BRATIO;let d=Math.min(3,devicePixelRatio||1);const max=16e6;if(w*h*d*d>max)d=Math.sqrt(max/(w*h));
 for(const c of [bcv,blive]){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 const g=bcv.getContext('2d');g.setTransform(1,0,0,1,0,0);paintPage(g,curPage(),bcv.width,bcv.height);blive.getContext('2d').clearRect(0,0,blive.width,blive.height);
 const info=$('#bpgn');if(info)info.textContent=`${BD.pg+1} / ${BD.cache[BD.si].pages.length}`;}
function bTop(){const b=BD.cache[BD.si],t=BD.tool,sizes=t==='h'?HSIZES:t==='e'?ESIZES:SIZES,si=t==='h'?BD.hsz:t==='e'?BD.esz:BD.sz,col=t==='h'?BD.hcol:BD.col;
 const ico={p:'<path d="M4 20l4-1 11-11-3-3L5 16z"/>',h:'<path d="M15 4l5 5-9 9H6v-5zM4 21h9"/>',e:'<path d="M8 20h12M5 15l9-9 5 5-8 8H8z"/>'};
 $('#btop').innerHTML=`<div class="brow"><button class="bi" id="bclose" aria-label="Close notebook">✕</button><b class="bt">${esc(SUBJ[BD.si])}</b>
  <button class="bi" id="bprev" aria-label="Previous page">‹</button><span id="bpgn" class="small">${BD.pg+1} / ${b.pages.length}</span><button class="bi" id="bnext" aria-label="Next page">›</button>
  <button class="bi" id="badd" aria-label="New page" title="New page">＋</button><button class="bi" id="bovw" aria-label="All pages" title="All pages">▦</button>
  <span class="bsp"></span><button class="bi" id="bundo" aria-label="Undo" ${BD.undo.length?'':'disabled'}>↶</button><button class="bi" id="bredo" aria-label="Redo" ${BD.redo.length?'':'disabled'}>↷</button></div>
 <div class="brow">${['p','h','e'].map(k=>`<button class="bi tool ${t===k?'on':''}" data-tool="${k}" aria-label="${{p:'Pen',h:'Highlighter',e:'Eraser'}[k]}"><svg viewBox="0 0 24 24">${ico[k]}</svg></button>`).join('')}
  <span class="bdiv"></span>${t==='e'?'':(t==='h'?HLC:INK).map(c=>`<button class="bdot ${c===col?'on':''}" data-col="${c}" style="background:${c}" aria-label="Colour"></button>`).join('')+`<label class="bdot pick" aria-label="Any colour"><input type="color" id="bcol" value="${col}"></label>`}
  <span class="bdiv"></span>${sizes.map((s,i)=>`<button class="bsz ${i===si?'on':''}" data-sz="${i}" aria-label="Size ${i+1}"><i style="width:${Math.round(t==='p'?3+s*2.2:4+s*.4)}px;height:${Math.round(t==='p'?3+s*2.2:4+s*.4)}px;${t!=='e'?'background:'+col:''}"></i></button>`).join('')}
  <span class="bdiv"></span><select id="bpaper" aria-label="Paper">${PAPERS.map(([k,n])=>`<option value="${k}" ${(curPage().bg||'ruled')===k?'selected':''}>${n}</option>`).join('')}</select>
  <button class="bi" id="bfit" title="Fit whole page">⤢</button><button class="btn sm ${BD.finger&&!BD.pen?'pri':''}" id="bfing" title="Draw with finger">${BD.pen?'Pencil only':BD.finger?'Finger draws':'Finger moves'}</button></div>`;}
$('#btop').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const bk=BD.cache[BD.si];
 if(b.id==='bclose')return closeNB();
 if(b.id==='bprev'&&BD.pg>0){BD.pg--;bTop();fitWidth()}
 else if(b.id==='bnext'&&BD.pg<bk.pages.length-1){BD.pg++;bTop();fitWidth()}
 else if(b.id==='badd'){bk.pages.splice(BD.pg+1,0,{st:[],bg:curPage().bg||'ruled'});BD.pg++;saveBoard(BD.si);bTop();fitWidth();toast('New page added')}
 else if(b.id==='bovw')overview();
 else if(b.id==='bundo'||b.id==='bredo'){const from=b.id==='bundo'?BD.undo:BD.redo,to=b.id==='bundo'?BD.redo:BD.undo;const u=from.pop();if(!u)return;
  const pg=bk.pages[u.pg];if(!pg)return;to.push({pg:u.pg,st:pg.st.slice()});pg.st=u.st;BD.pg=u.pg;saveBoard(BD.si);bTop();paintAll()}
 else if(b.dataset.tool){BD.tool=b.dataset.tool;saveTools();bTop()}
 else if(b.dataset.col){if(BD.tool==='h')BD.hcol=b.dataset.col;else BD.col=b.dataset.col;saveTools();bTop()}
 else if(b.dataset.sz!=null){if(BD.tool==='h')BD.hsz=+b.dataset.sz;else if(BD.tool==='e')BD.esz=+b.dataset.sz;else BD.sz=+b.dataset.sz;saveTools();bTop()}
 else if(b.id==='bfit'){if(BD.z===1&&Math.abs(BD.W-(stage.clientWidth-(stage.clientWidth>700?56:20)))<2)fitPage();else fitWidth()}
 else if(b.id==='bfing'){if(BD.pen){BD.pen=false;BD.finger=true;toast('Finger drawing on (pencil-only mode off)')}else BD.finger=!BD.finger;saveTools();bTop()}});
$('#btop').addEventListener('change',e=>{if(e.target.id==='bcol'){if(BD.tool==='h')BD.hcol=e.target.value;else BD.col=e.target.value;saveTools();bTop()}
 if(e.target.id==='bpaper'){curPage().bg=e.target.value;saveBoard(BD.si);paintAll()}});
function overview(){const bk=BD.cache[BD.si],ov=$('#bov');
 ov.innerHTML=`<div class="ovh"><b>${esc(SUBJ[BD.si])} · ${bk.pages.length} pages</b><span class="bsp"></span><button class="btn sm" id="ovadd">＋ Page</button><button class="btn sm pri" id="ovx">Done</button></div>
 <div class="ovg">${bk.pages.map((p,i)=>`<div class="ovp ${i===BD.pg?'on':''}"><button data-ovp="${i}"><canvas data-ovc="${i}" width="180" height="254"></canvas></button><div class="small">${i+1} <button class="lnk" data-ovd="${i}">Delete</button></div></div>`).join('')}</div>`;
 ov.classList.add('on');bk.pages.forEach((p,i)=>{const c=ov.querySelector(`[data-ovc="${i}"]`);paintPage(c.getContext('2d'),p,c.width,c.height)})}
$('#bov').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const bk=BD.cache[BD.si];
 if(b.id==='ovx'){$('#bov').classList.remove('on');return}
 if(b.id==='ovadd'){bk.pages.push({st:[],bg:'ruled'});saveBoard(BD.si);overview();return}
 if(b.dataset.ovp){BD.pg=+b.dataset.ovp;$('#bov').classList.remove('on');bTop();fitWidth();return}
 if(b.dataset.ovd){const i=+b.dataset.ovd;if(bk.pages.length===1){bk.pages[0]={st:[],bg:bk.pages[0].bg};}else{if(!confirm('Delete page '+(i+1)+'?'))return;bk.pages.splice(i,1)}
  BD.pg=Math.min(BD.pg,bk.pages.length-1);BD.undo=[];BD.redo=[];saveBoard(BD.si);overview();bTop();paintAll()}});

/* ---- input: pencil draws; fingers move and zoom (palm rejection once a pencil is seen) ---- */
{const P=new Map();let cur=null,gest=null;
 const pt=e=>{const r=bpage.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.width]};
 const live=()=>{const g=blive.getContext('2d');g.clearRect(0,0,blive.width,blive.height);if(cur&&cur.st)stroke(g,cur.st,blive.width)};
 const eraseAt=q=>{const pg=curPage(),r=ESIZES[BD.esz]/REFW,before=pg.st.length;
  const near=st=>{const p=st.p;for(let i=0;i<p.length;i+=2){const ax=p[i],ay=p[i+1],bx=p[i+2]??ax,by=p[i+3]??ay,dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy;let t=L?((q[0]-ax)*dx+(q[1]-ay)*dy)/L:0;t=Math.max(0,Math.min(1,t));
    if(Math.hypot(ax+t*dx-q[0],ay+t*dy-q[1])<r+st.w/2)return true}return false};
  pg.st=pg.st.filter(st=>!near(st));if(pg.st.length!==before){paintAll();cur.changed=true}
  const g=blive.getContext('2d'),W=blive.width;g.clearRect(0,0,W,blive.height);g.strokeStyle='#868e96';g.lineWidth=Math.max(1,W/600);g.beginPath();g.arc(q[0]*W,q[1]*W,r*W,0,7);g.stroke()};
 const startGesture=()=>{const ts=[...P.values()];gest={x0:BD.x,y0:BD.y,s:1,pts:ts.map(p=>({x:p.x,y:p.y}))};
  if(ts.length>=2){gest.m0={x:(ts[0].x+ts[1].x)/2,y:(ts[0].y+ts[1].y)/2};gest.d0=Math.hypot(ts[0].x-ts[1].x,ts[0].y-ts[1].y)||1}};
 const moveGesture=()=>{const ts=[...P.values()],r=stage.getBoundingClientRect();if(!gest)return;
  if(ts.length>=2&&gest.m0){const m={x:(ts[0].x+ts[1].x)/2,y:(ts[0].y+ts[1].y)/2},d=Math.hypot(ts[0].x-ts[1].x,ts[0].y-ts[1].y);
   const s=Math.min(5/BD.z,Math.max(.4/BD.z,d/gest.d0)),px=(gest.m0.x-r.left-gest.x0),py=(gest.m0.y-r.top-gest.y0);
   gest.s=s;BD.x=m.x-r.left-px*s;BD.y=m.y-r.top-py*s;bpage.style.transform=`translate(${BD.x}px,${BD.y}px) scale(${s})`}
  else if(ts.length===1){const a=gest.pts[0];BD.x=gest.x0+ts[0].x-a.x;BD.y=gest.y0+ts[0].y-a.y;bpage.style.transform=`translate(${BD.x}px,${BD.y}px) scale(${gest.s})`}};
 const endGesture=()=>{if(!gest)return;if(Math.abs(gest.s-1)>.01){BD.z*=gest.s;gest=null;layout();paintAll()}else{gest=null;layout()}};
 const drawsWith=e=>e.pointerType==='pen'||e.pointerType==='mouse'||(e.pointerType==='touch'&&!BD.pen&&BD.finger&&!(e.width>40||e.height>40));
 stage.addEventListener('pointerdown',e=>{if(e.target.closest('#bov'))return;e.preventDefault();
  if(e.pointerType==='pen'&&!BD.pen){BD.pen=true;saveTools();bTop();toast('Apple Pencil detected — your hand and fingers will only move the page')}
  if(drawsWith(e)&&!cur&&P.size===0){try{stage.setPointerCapture(e.pointerId)}catch(_){}
   const q=pt(e),pg=curPage();BD.undo.push({pg:BD.pg,st:pg.st.slice()});if(BD.undo.length>60)BD.undo.shift();BD.redo=[];
   if(BD.tool==='e'){cur={id:e.pointerId,er:true};eraseAt(q);return}
   const h=BD.tool==='h',st={k:h?BD.hcol:BD.col,w:(h?HSIZES[BD.hsz]:SIZES[BD.sz])/REFW,p:[+q[0].toFixed(4),+q[1].toFixed(4)]};
   if(h)st.t='h';if(e.pointerType==='pen'&&!h)st.q=[+(e.pressure||.5).toFixed(2)];cur={id:e.pointerId,st,t0:Date.now(),touch:e.pointerType==='touch',lx:e.clientX,ly:e.clientY};live();return}
  if(e.pointerType==='touch'){
   /* a second finger while a finger stroke has just begun: it was a pinch, not writing */
   if(cur&&cur.st&&cur.touch&&Date.now()-cur.t0<350&&cur.st.p.length<24){BD.undo.pop();P.set(cur.id,{x:cur.lx,y:cur.ly});cur=null;live()}
   if(cur)return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});startGesture()}},{passive:false});
 stage.addEventListener('pointermove',e=>{if(cur&&e.pointerId===cur.id){const ce=e.getCoalescedEvents?e.getCoalescedEvents():null,evs=ce&&ce.length?ce:[e];
   cur.lx=e.clientX;cur.ly=e.clientY;for(const ev of evs){const q=pt(ev);if(cur.er){eraseAt(q);continue}const p=cur.st.p,lx=p[p.length-2],ly=p[p.length-1];if(Math.hypot(q[0]-lx,q[1]-ly)<.0012/BD.z)continue;
    p.push(+q[0].toFixed(4),+q[1].toFixed(4));if(cur.st.q)cur.st.q.push(+(ev.pressure||.5).toFixed(2))}if(!cur.er)live();return}
  if(P.has(e.pointerId)){P.set(e.pointerId,{x:e.clientX,y:e.clientY});moveGesture()}},{passive:false});
 const up=e=>{if(cur&&e.pointerId===cur.id){if(cur.st){curPage().st.push(cur.st);const g=bcv.getContext('2d');stroke(g,cur.st,bcv.width);saveBoard(BD.si)}
   else if(cur.changed)saveBoard(BD.si);else BD.undo.pop();cur=null;live();bTop();return}
  if(P.delete(e.pointerId)){if(P.size===0)endGesture();else{endGesture();startGesture()}}};
 stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
 /* trackpad / mouse wheel: scroll and ctrl-zoom */
 stage.addEventListener('wheel',e=>{e.preventDefault();if(e.ctrlKey){const r=stage.getBoundingClientRect(),s=Math.exp(-e.deltaY/200),nz=Math.min(5,Math.max(.4,BD.z*s)),k=nz/BD.z,mx=e.clientX-r.left,my=e.clientY-r.top;
   BD.x=mx-(mx-BD.x)*k;BD.y=my-(my-BD.y)*k;BD.z=nz;layout();clearTimeout(BD.wt);BD.wt=setTimeout(paintAll,150)}else{BD.x-=e.deltaX;BD.y-=e.deltaY;layout()}},{passive:false});
 addEventListener('resize',()=>{if(BD.open)fitWidth()});}
for(const g of ['gesturestart','gesturechange'])bed.addEventListener(g,e=>e.preventDefault());
async function allBoards(){const o={};for(let i=0;i<SUBJ.length;i++){const b=await boardOf(i);if(b.pages.some(p=>p.st.length))o[i]=b}return o}
function openBookAt(id,pg,tk){Object.assign(V,{k:null,c:[],ci:0,tk:tk||[],searched:true,n:0});V.tok++;$('#vq').textContent=(S.f[id]||{}).n||'';showV();vSrc();vActs();showPage(id,pg,tk&&tk.length?1:0);}
function vBookmarks(){const all=Object.entries(S.bm);if(!all.length)return'';const f=ui.bmf??-1;
 const list=all.filter(([k,b])=>f<0||b.c===f).sort((a,b)=>b[1].t-a[1].t);
 return `<div class="card" style="margin-bottom:16px"><h2 style="margin-top:0">Bookmarks</h2>
 <div class="subs" style="margin-bottom:10px"><button data-bmf="-1" class="${f<0?'on':''}">All ${all.length}</button>${BMT.map(([n,c],i)=>{const k=all.filter(([,b])=>b.c===i).length;return k?`<button data-bmf="${i}" class="${f===i?'on':''}"><i class="bdot" style="background:${c}"></i>${n} ${k}</button>`:''}).join('')}</div>
 ${list.map(([k,b])=>{const i=k.lastIndexOf('|');return `<div class="bmrow"><i class="bdot" style="background:${(BMT[b.c]||BMT[0])[1]}"></i><button class="t" data-bko="${esc(k)}"><b>${esc(k.slice(0,i))}</b> · page ${k.slice(i+1)} <span class="muted small">${(BMT[b.c]||BMT[0])[0]}</span></button><button class="btn sm" data-bkd="${esc(k)}" aria-label="Remove bookmark">✕</button></div>`}).join('')}</div>`}
function vBooks(){const groups=ORD.map(i=>[i,filesFor(i)]).filter(g=>g[1].length);
 const used=Object.values(S.f).reduce((a,f)=>a+(f.sz||0),0),free=est&&est.quota?Math.max(0,est.quota-(est.usage||0)):null;
 const cell=(i,u)=>{const fs=filesFor(i).filter(([id,f])=>f.u===u),sz=fs.reduce((a,[id,f])=>a+(f.sz||0),0),busy=[...jobs.entries()].filter(([id,j])=>j.s===i&&j.u===u);
  return `<button data-slot="${i}:${u}">${fs.length?`${fs.length} · ${size(sz)} <span class="muted">+ Add</span>`:busy.length?'':'<span class="muted">+ Add</span>'}${busy.map(([id,j])=>`<div class="small muted" data-jm="${id}">${esc(j.short||'')}</div>`).join('')}</button>`};
 return bookSearchCard()+vBookmarks()+`<h2>Your books</h2><p class="small muted" style="margin:-4px 0 14px">Add answer books and notes (PDF) for each subject and university. They are kept inside this app on this device and work without internet. Tap a question and the app opens the best-matching page. Set each book as <b>PYQ answers</b> (searched first) or <b>Reference book</b> (used only after your answers).</p>
 <div class="card"><div class="ctrl"><label class="small" for="psub">Subject</label><select id="psub">${ORD.map(i=>`<option value="${i}" ${i===ui.psub?'selected':''}>${esc(SUBJ[i])}</option>`).join('')}</select>${seg('puni',UNI3,ui.puni)}</div>
 <button class="drop" id="pfbtn" style="display:block;width:100%;cursor:pointer;font:inherit;color:inherit">
 <b>Add PDF books</b><div class="small muted">for ${esc(SUBJ[ui.psub])} · ${UNI3[ui.puni]}. Choose one or many; up to 2 GB each or more, as long as the device has space.</div></button>
 ${jobs.size?`<div style="margin-top:12px">${[...jobs.entries()].map(([id,j])=>`<div class="file"><div><div class="nm">${esc(j.n)}</div><div class="small muted" data-jmsg="${id}">${esc(j.msg)}</div></div><div></div><div class="prog"><i data-jpc="${id}" style="width:${j.pc||0}%"></i></div></div>`).join('')}</div>`:''}
 </div>
 <div class="tot" style="margin-top:16px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
 <div><span>Books in the app</span><b>${size(used)}</b></div>
 <div><span>Free space the app can still use</span><b>${free===null?'—':size(free)}</b>${persisted===false?'<div class="small muted">Install the app (Today tab) so your books are never cleared.</div>':persisted?'<div class="small muted">Protected from automatic clearing.</div>':''}</div></div>
 <h2 style="font-size:19px;margin:6px 0 8px">By subject and university</h2>
 <div class="grid" style="margin-bottom:18px"><div class="h">Subject</div><div class="h">MKCG</div><div class="h">SCB</div>
 ${ORD.map(i=>`<div>${esc(SUBJ[i])}</div>${cell(i,0)}${cell(i,1)}`).join('')}</div>
 ${groups.length?groups.map(([i,fs])=>`<h2 style="font-size:19px;margin:18px 0 8px">${esc(SUBJ[i])}</h2>${fs.map(([id,f])=>fileRow(id,f)).join('')}`).join(''):'<div class="empty">No books yet. Pick a subject and university above, then add your PDFs.</div>'}`;}
function fileRow(id,f){const bk=idx.has(id);
 return `<div class="file"><div><div class="nm">${esc(f.n)}</div><div class="meta" style="margin-top:4px"><span class="tag">${UNI3[f.u]}</span><span>${size(f.sz||0)}</span>${f.pg&&f.tv===TXV?`<span>${f.pg} pages${f.tp!=null?` · text on ${f.tp}`:''}</span>`:'<span>Reading pages…</span>'}${f.nt===0?'<span class="tag due">No text — scanned PDF</span>':''}</div></div>
 <div class="acts"><button class="btn sm" data-fo="${esc(id)}">Open</button>
 <select data-fs="${esc(id)}" aria-label="Subject">${ORD.map(i=>`<option value="${i}" ${i===f.s?'selected':''}>${esc(SUBJ[i])}</option>`).join('')}</select>
 <select data-fk="${esc(id)}" aria-label="Book type"><option value="a" ${isAns(id)?'selected':''}>PYQ answers · 1st</option><option value="r" ${isAns(id)?'':'selected'}>Reference book · 2nd</option></select>
 <select data-fu="${esc(id)}" aria-label="University">${UNI3.map((x,i)=>`<option value="${i}" ${i===f.u?'selected':''}>${x}</option>`).join('')}</select>
 <button class="btn sm hot" data-fd="${esc(id)}">Delete</button></div></div>`}
let upQ=Promise.resolve(),rdQ=Promise.resolve();
function upload(files,s0=ui.psub,u0=ui.puni){
 for(const file of files){const id='b'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  jobs.set(id,{n:file.name,s:s0,u:u0,msg:'Waiting to copy…',short:'Waiting…',pc:0});
  upQ=upQ.then(()=>addBook(id,file,s0,u0));}
 if(files.length){toast(`Adding ${files.length>1?files.length+' books':files[0].name} to ${SUBJ[s0]} · ${UNI3[u0]}`);render();jobBar()}}
function jobUI(id){const j=jobs.get(id);if(!j)return;
 document.querySelectorAll(`[data-jmsg="${id}"]`).forEach(e=>e.textContent=j.msg);
 document.querySelectorAll(`[data-jm="${id}"]`).forEach(e=>e.textContent=j.short);
 document.querySelectorAll(`[data-jpc="${id}"]`).forEach(e=>e.style.width=(j.pc||0)+'%');}
function setJob(id,pc,msg,short){const j=jobs.get(id);if(!j)return;j.pc=pc;j.msg=msg;j.short=short;j.at=Date.now();jobUI(id)}
/* progress bar that stays on screen (every tab) while books are being added */
function jobBar(){const el=$('#jobbar');if(!el)return;if(!jobs.size){el.classList.remove('on');el.innerHTML='';return}
 el.innerHTML=[...jobs.entries()].map(([id,j])=>`<div class="jb"><div class="jt"><b>${esc(j.n)}</b> <span class="muted">→ ${esc(SUBJ[j.s]||'')} · ${UNI3[j.u]||''}</span></div><div class="small muted" data-jmsg="${id}">${esc(j.msg)}</div><div class="prog"><i data-jpc="${id}" style="width:${j.pc||0}%"></i></div></div>`).join('');
 el.classList.add('on')}
let pick=null;
function pickBooks(s0,u0){pick={s:s0,u:u0};$('#pfg').value='';$('#pfg').click()}
$('#pfg').addEventListener('change',e=>{const fl=[...e.target.files];const t=pick||{s:ui.psub,u:ui.puni};pick=null;e.target.value='';if(fl.length)upload(fl,t.s,t.u);else toast('No file chosen')});
const isPdf=async f=>/pdf$/i.test(f.type)||/\.pdf$/i.test(f.name)||await f.slice(0,5).text().then(t=>t.startsWith('%PDF')).catch(()=>false);
async function addBook(id,file,s0,u0){
 if(!await isPdf(file)){jobs.delete(id);toast(file.name+' is not a PDF');render();jobBar();return}
 const row={n:file.name.replace(/\.pdf$/i,''),s:s0,u:u0,sz:file.size,t:today()};
 try{await refreshUsage();if(est&&est.quota&&(est.usage||0)+file.size>est.quota)throw new Error('not enough free space on this device for '+size(file.size));
  setJob(id,1,'Copying into the app…','Copying…');
  row.w=await storeBook(id,file,f=>setJob(id,1+59*f,`Copying into the app… ${Math.round(f*100)}%`,`Copying ${Math.round(f*100)}%`));
  S.f[id]=row;save();setJob(id,60,'Copied. Waiting to read pages…','Reading soon…');render();refreshUsage();
  /* reading pages runs on its own queue, so the next book can be copied straight away */
  rdQ=rdQ.then(()=>readBook(id,row));
 }catch(e){if(!S.f[id])await dropBook(id).catch(()=>{});setJob(id,0,'Failed: '+(e.message||'error'),'Failed');toast('Could not add '+file.name+': '+(e.message||'error'));
  setTimeout(()=>{jobs.delete(id);render()},9000);render()}}
async function readBook(id,row){
 try{await textOf(id,(i,n)=>setJob(id,60+40*i/n,`Reading page ${i} of ${n} (so questions can find their answer)`,`Reading ${Math.round(i/n*100)}%`));
  toast(row.n+' is ready')}catch(e){toast('Could not read '+row.n+': '+(e.message||e))}
 jobs.delete(id);render();}
async function delFile(id){const f=S.f[id];if(!f)return;docs.delete(id);await dropBook(id);
 delete S.f[id];for(const [k,a] of Object.entries(S.a))if(a.f===id)delete S.a[k];save();toast('Deleted '+f.n);render();refreshUsage();}

function vLog(){const t=today(),days=[];for(let i=0;i<14;i++)days.push(addD(t,-i));
 const all=SUBJ.map(()=>({l:0,s:0,v:0}));for(const [k,p] of Object.entries(S.p)){const s=sOf(k,p);if(all[s])all[s][p.t?'s':'l']++}
 for(const a of Object.values(S.v))a.forEach((n,i)=>{if(all[i])all[i].v+=n||0});
 const cell=o=>o.l||o.s||o.v?`${o.l} · ${o.s} · ${o.v}`:'–';
 return `<h2>Last 14 days</h2><p class="small muted" style="margin:-4px 0 10px">Each cell: long questions · short notes · videos.</p>
 <div class="scroll card" style="padding:6px"><table><thead><tr><th>Date</th>${ORD.map(i=>`<th>${esc(SUBJ[i])}</th>`).join('')}<th>Revised</th><th>Focus min</th></tr></thead><tbody>
 ${days.map(d=>{const r=dayStats(d);return `<tr><td>${nice(d)}</td>${ORD.map(i=>`<td>${cell(r[i])}</td>`).join('')}<td>${r.reduce((a,o)=>a+o.r,0)}</td><td>${Math.round(minsOn(d))||'–'}</td></tr>`}).join('')}</tbody></table></div>
 <h2 style="margin-top:24px">All time</h2><div class="scroll card" style="padding:6px"><table><thead><tr><th>Subject</th><th>Long Q</th><th>Short notes</th><th>Videos</th><th>Focus min</th></tr></thead><tbody>
 ${ORD.map(i=>`<tr><td>${esc(SUBJ[i])}</td><td>${all[i].l}</td><td>${all[i].s}</td><td>${all[i].v}</td><td>${Math.round(Object.values(S.m).reduce((a,m)=>a+(m[i]||0),0))}</td></tr>`).join('')}</tbody></table></div>
 <div class="card" style="margin-top:18px"><h2>Backup and sync iPad ⇄ Android</h2><p class="small" style="margin:0 0 10px">Everything stays on this device. To keep your progress safe, or move it to your phone or iPad, save a backup file here and open it in the app on the other device. It holds your ticks, revisions, saved answer pages, video counts, notes, highlights, bookmarks, focus minutes, notebooks and your writing and added pages in books. Books themselves are not inside the backup — add them on each device.${S.set.lb?` Last backup: ${nice(S.set.lb)}.`:''}</p>
 <ol class="small sync"><li>On the device you used last, tap <b>Save backup file</b> and send it to the other device (AirDrop, WhatsApp to yourself, Google Drive or Files).</li><li>On the other device, open this tab and tap <b>Open backup file</b>. The two are <b>merged</b>: anything new is added and nothing is removed or overwritten.</li><li>To make both the same, do it once in each direction.</li></ol>
 <div class="ctrl"><button class="btn pri" id="bexp">Save backup file</button><button class="btn" id="bimp">Open backup file</button><span class="small muted" id="bm"></span></div></div>
 <p class="small muted" style="text-align:center;margin:22px 0 8px">MBBS Log version ${APPV}</p>`;}

function render(){applyTheme();header();const m=$('#main'),y=scrollY;
 m.innerHTML=ui.v==='board'?vBoard():ui.v==='questions'?vQuestions():ui.v==='revise'?vRevise():ui.v==='log'?vLog():ui.v==='books'?vBooks():vToday();scrollTo(0,y);jobBar();if(ui.v==='board')initBoard();}
function route(){const h=location.hash.slice(1),nv=['today','questions','revise','log','books','board'].includes(h)?h:'today',ch=nv!==ui.v;ui.v=nv;if(BD.open&&nv!=='board')closeNB();
 if(!['questions','revise'].includes(nv))closeV(true);if(nv==='books')refreshUsage();if(QS.length)render();if(ch)scrollTo(0,0);if(nv==='board'&&ch&&document.querySelector('.shelf'))initBoard();}
addEventListener('hashchange',route);

/* ---------- answer viewer ---------- */
const V={k:null,c:[],ci:0,f:null,pg:1,z:1,n:0,tk:[],tok:0,searched:false,full:localStorage.getItem('mbbsVFull')!=='0',two:localStorage.getItem('mbbsVTwo')==='1'};
const wide=()=>matchMedia('(min-width:900px)').matches;
const vOn=()=>$('#vw').classList.contains('on');
function vMode(){const w=$('#vw');w.classList.toggle('full',V.full);w.classList.toggle('two',V.two);document.body.classList.toggle('split',vOn()&&wide()&&!V.full)}
const cvW=()=>{const w=$('#vpage').clientWidth-24;return Math.max(150,V.two?(w-10)/2:w)};
function showV(){$('#vw').classList.add('on');$('#vw').classList.remove('min');vMode();}
function closeV(quiet){if(!vOn())return;if(READER){try{parent.postMessage({mbbs:'closeSplit'},'*')}catch(e){}return}if(V.dual)splitOn(false);HL.on=false;HL.menu=false;HL.pm=false;WR.on=false;$('#vpage').classList.remove('hlon','wron');$('#vnote').classList.remove('on');vTools();$('#vw').classList.remove('on');document.body.classList.remove('split');V.k=null;V.f=null;V.tok++;if(!quiet&&QS.length)render();}
$('#vx').onclick=()=>closeV();
$('#vnt').addEventListener('input',e=>{if(V.k){setNote(V.k,e.target.value);const b=$('#vnb');if(b)b.classList.toggle('has',!!e.target.value.trim())}});
function vMsg(h){cvReset();$('#vpage').innerHTML=`<div class="vmsg">${h}</div>`}
function vActs(){if(!vOn())return;const b=$('#vbar'),k=V.k,p=k&&S.p[k],t=today(),sv=k&&S.a[k]&&V.f&&S.a[k].f===V.f&&S.a[k].pg===V.pg;
 const two='<svg viewBox="0 0 24 24"><path d="M3 5h8v14H3zM13 5h8v14h-8z"/></svg>',full=V.full?'<svg viewBox="0 0 24 24"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>':'<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
 b.innerHTML=`<button class="btn sm" id="vback">‹ Back</button>${V.k?`<button class="ic ${S.qb[V.k]?'act':''}" id="vstar" aria-label="${S.qb[V.k]?'Unstar question':'Star question'}" title="Star this question to revise later"><svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" ${S.qb[V.k]?'fill="currentColor"':''}/></svg></button>`:''}`+(V.f?`<button class="ic" id="vprev" aria-label="Previous page">‹</button><input type="number" id="vpn" min="1" inputmode="numeric" enterkeyhint="go" value="${V.pg}" aria-label="Page number"><span class="small muted">/ ${V.n||'…'}</span><button class="ic" id="vnext" aria-label="Next page">›</button>
 <button class="ic" id="vzo" aria-label="Zoom out">−</button><button class="ic" id="vzi" aria-label="Zoom in">+</button>
 <button class="ic ${HL.on?'act':''}" id="vhl" aria-label="Highlighter" title="Highlighter"><svg viewBox="0 0 24 24"><path d="M15 4l5 5-9 9H6v-5z M4 21h8"/></svg></button>
 <button class="ic ${S.bm[mkey(V.f,V.pg)]?'act':''}" id="vbmk" aria-label="Bookmark" title="Bookmark this page"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg></button>
 <button class="ic ${WR.on?'act':''}" id="vwr" aria-label="Write with Pencil" title="Write on the page"><svg viewBox="0 0 24 24"><path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3"/></svg></button><button class="ic ${HL.pm?'act':''}" id="vpgm" aria-label="Add or hide pages" title="Add a blank or picture page, or hide this page"><svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6zM12 10v7M8.5 13.5h7"/></svg></button>${READER?'':`<button class="ic ${V.dual?'act':''}" id="vsplit" aria-label="Split screen" title="Open a second book or page beside this one"><svg viewBox="0 0 24 24"><path d="M3 4h18v16H3zM12 4v16"/></svg></button>`}${V.k?`<button class="ic ${$('#vnote').classList.contains('on')?'act':''} ${noteOf(V.k)?'has':''}" id="vnb" aria-label="My note" title="My note for this question"><svg viewBox="0 0 24 24"><path d="M5 4h14v12l-4 4H5zM15 20v-4h4M8 9h8M8 13h5"/></svg></button>`:''}<button class="ic ${V.rm?'act':''}" id="vrm" aria-label="Reading colours" title="Normal / sepia / night reading">${RICON[V.rm]}</button>${V.k?`<button class="ic ${VO.k===V.k?'act':''}" id="vrec" aria-label="Voice note" title="${VO.k===V.k?'Stop recording':'Record a voice note for this question'}"><svg viewBox="0 0 24 24"><path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>`:''}<button class="ic ${V.two?'act':''}" id="vtwo" aria-label="Two pages side by side" title="Two pages side by side">${two}</button><button class="ic wonly" id="vfull" aria-label="${V.full?'Exit full screen':'Full screen'}" title="${V.full?'Exit full screen':'Full screen'}">${full}</button>`:'')+'<span class="sp"></span>'+
 (k&&V.f?`<button class="btn sm ${sv?'':'pri'}" id="vsave">${sv?'Saved as answer':'Save this page'}</button>`:'')+
 (k?(p?(p.due&&p.due<=t?`<button class="btn sm pri" data-rv="${esc(k)}" data-ok="1">Revised</button><button class="btn sm" data-rv="${esc(k)}" data-ok="0">Forgot</button>`:`<span class="small muted">${p.m?'Mastered':'Revise '+nice(p.due)}</span>`):`<button class="btn sm" id="vmark">Mark studied</button>`):'');}
function vSrc(){const s=$('#vsrc');
 if(READER&&!V.k){s.innerHTML=`<span class="lbl">Book:</span><select id="rbk" aria-label="Book">${ORD.map(i=>{const fs=filesFor(i);return fs.length?`<optgroup label="${esc(SUBJ[i])}">${fs.map(([id,f])=>`<option value="${esc(id)}" ${id===V.f?'selected':''}>${esc(f.n)}</option>`).join('')}</optgroup>`:''}).join('')}</select>`;return}
 const many=new Set(V.c.map(c=>c.f)).size>1;s.innerHTML=V.c.length?'<span class="lbl">Matches:</span>'+V.c.map((c,i)=>`<button data-ci="${i}" class="${i===V.ci?'on':''}">p.${c.pg} · ${(c.ref?'Book · ':'')+(c.saved?'Saved':c.vi?'From book index':c.toc?'Index page':c.ex?'Exact question':c.hd?'Topic heading':i===0?'Best match':'Also mentions')}${many?' · '+esc((S.f[c.f]||{}).n||'Book'):''}</button>`).join('')+(V.k&&!V.searched?'<button data-find="1">Find other matches</button>':'')
 :(V.f?`<span class="small muted">${esc((S.f[V.f]||{}).n||'')}</span>`:'');}
function savedLink(k){const a=S.a[k];if(!a)return null;if(S.f[a.f])return a;
 if(a.n){const hit=Object.entries(S.f).find(([id,f])=>f.n===a.n);if(hit)return {f:hit[0],pg:a.pg}}return null;}
async function openAns(k){const q=qText(k);if(!q)return;const tok=++V.tok;
 Object.assign(V,{k,c:[],ci:0,f:null,pg:1,z:1,n:0,tk:terms(q.x+' '+expand(q.x)),searched:false});
 $('#vq').textContent=q.x;showV();render();vSrc();vActs();
 const a=savedLink(k);
 if(a){V.c=[{f:a.f,pg:a.pg,saved:1}];vSrc();vActs();return showPage(a.f,a.pg,1)}
 await find(tok);}
async function find(tok){const q=qText(V.k);if(!q)return;V.searched=true;
 const fs=filesFor(q.s),mine=f=>f.u===2||q.own||q.ch[f.u]>=0;
 /* every book of the subject is searched (a reference book serves MKCG and SCB alike); the matching university's books get a small edge */
 fs.sort((a,b)=>mine(b[1])-mine(a[1]));
 vSrc();vActs();
 if(!fs.length){vMsg(`No ${esc(SUBJ[q.s])} book added yet.<br>Add your notes or textbook for this subject and the app will open the matching page.<br><br><a class="btn pri" href="#books" data-psub="${q.s}">Add ${esc(SUBJ[q.s])} book</a>`);return}
 const all=V.c.filter(c=>c.saved);let tp=0,np=0,err='';
 for(const [id,f] of fs){if(tok!==V.tok)return;vMsg(`Searching ${esc(f.n)}…`);
  try{const pages=await textOf(id,(i,n)=>{if(tok===V.tok)vMsg(`Reading ${esc(f.n)} · page ${i} of ${n}<br><span class="small">First time only — later searches are instant.</span>`)});
   tp+=pages.filter(x=>x.length>40).length;np+=pages.length;
   for(const [pg,sc,ph,vi,toc,hd] of search(pages,V.tk,q.x))all.push({f:id,pg,sc:sc*(mine(f)?1:.9),ex:ph>=.85&&!toc,vi,toc,hd})}catch(e){err=e.message||String(e)}}
 if(tok!==V.tok)return;
 const saved=all.filter(c=>c.saved),left=all.filter(c=>!c.saved&&!saved.some(s=>s.f===c.f&&s.pg===c.pg)).sort((a,b)=>b.sc-a.sc);
 /* your PYQ answer PDFs first, then reference books */
 const ans=left.filter(c=>isAns(c.f)).slice(0,3),ref=left.filter(c=>!isAns(c.f)).slice(0,ans.length?2:4);ref.forEach(c=>c.ref=1);const rest=[...ans,...ref];
 V.c=[...saved,...rest];V.ci=0;vSrc();
 if(!V.c.length){const why=err?'Search failed: '+esc(err):np&&!tp?'This book has no searchable text (it is scanned or made of pictures).':`No page matched (searched ${np} pages, text found on ${tp}).`;
  V.f=fs[0][0];V.pg=1;vActs();$('#vsrc').innerHTML=`<span class="small muted" style="white-space:normal">${why} Go to the answer and tap “Save this page”.</span>`;showPage(fs[0][0],1);return}
 showPage(V.c[0].f,V.c[0].pg,1);}
let rtask=null;
async function addLinks(d,fid,page,vp,sc,holder,tok){
 const mk=(r,go,title)=>{const a=document.createElement('button');a.className='lk';a.title=title;a.setAttribute('aria-label',title);
  a.style.cssText=`left:${r[0]}px;top:${r[1]}px;width:${Math.max(24,r[2]-r[0])}px;height:${Math.max(24,r[3]-r[1])}px`;
  a.addEventListener('click',e=>{e.stopPropagation();go()});holder.appendChild(a)};
 let n=0;
 try{for(const a of await page.getAnnotations()){if(tok!==V.tok)return;if(a.subtype!=='Link'||!a.dest)continue;
  const r=vp.convertToViewportRectangle(a.rect),R=[Math.min(r[0],r[2]),Math.min(r[1],r[3]),Math.max(r[0],r[2]),Math.max(r[1],r[3])];
  mk(R,async()=>{try{let ds=typeof a.dest==='string'?await d.getDestination(a.dest):a.dest;const ref=ds&&ds[0];
   const pi=typeof ref==='object'&&ref?await d.getPageIndex(ref):typeof ref==='number'?ref:null;if(pi!==null)showPage(fid,pi+1)}catch(e){}},'Go to linked page');n++}}catch(e){}
 if(n)return;
 /* no real links: make the page-number column of an index or contents page tappable */
 const L=window.pdfjsLib,tc=await page.getTextContent();if(tok!==V.tok)return;const N=d.numPages;
 const nums=tc.items.filter(it=>/^\s*\d{1,4}\s*$/.test(it.str||'')&&+it.str>=1&&+it.str<=N).map(it=>{const tx=L.Util.transform(vp.transform,it.transform),h=Math.hypot(tx[2],tx[3]);return {n:+it.str,x:tx[4],y:tx[5]-h,w:it.width*sc,h}});
 if(nums.length<5)return;const cols=new Map();for(const o of nums){const k=Math.round(o.x/(14*sc));(cols.get(k)||cols.set(k,[]).get(k)).push(o)}
 const good=[...cols.entries()].filter(([k,a])=>a.length>=5).sort((a,b)=>a[0]-b[0]);if(!good.length)return;
 /* the page column is the leftmost one whose numbers mostly go up */
 const col=good.find(([k,a])=>{const s=[...a].sort((p,q)=>p.y-q.y);let up=0;for(let i=1;i<s.length;i++)if(s[i].n>=s[i-1].n)up++;return up>=.7*(s.length-1)});if(!col)return;
 for(const o of col[1])mk([o.x-10,o.y-6,o.x+o.w+10,o.y+o.h+6],()=>showPage(fid,o.n),'Go to page '+o.n);}
/* ---------- highlights and bookmarks (kept by book name, so a backup carries them to another device) ---------- */
const HLC=['#ffd43b','#69db7c','#f783ac','#74c0fc','#ffa94d','#b197fc'];
const BMT=[['Important','#f06595'],['Revise','#fab005'],['Doubt','#4dabf7'],['Done','#40c057']];
const mkey=(fid,pg)=>((S.f[fid]||{}).n||fid)+'|'+pg;
function drawMarks(i,el){if(!el||!CV.fid)return;el.querySelectorAll('.mk,.bmr').forEach(x=>x.remove());const k=mkey(CV.fid,i);
 (S.hl[k]||[]).forEach((m,j)=>{const d=document.createElement('div');d.className='mk';d.dataset.mi=j;d.dataset.pg=i;
  d.style.cssText=`left:${m[0]*100}%;top:${m[1]*100}%;width:${m[2]*100}%;height:${m[3]*100}%;background:${HLC[m[4]]||HLC[0]}`;el.appendChild(d)});
 const b=S.bm[k];if(b){const r=document.createElement('div');r.className='bmr';r.style.background=(BMT[b.c]||BMT[0])[1];r.title=(BMT[b.c]||BMT[0])[0];el.appendChild(r)}}
const HL={on:false,c:0,er:false,menu:false,pm:false};
function vTools(){const t=$('#vtools');if(!t)return;
 if(HL.on){t.innerHTML=`<span class="small muted">${HL.er?'Tap a highlight to remove it':'Drag over text to highlight'}</span>`+HLC.map((c,i)=>`<button class="dot ${!HL.er&&i===HL.c?'on':''}" data-hc="${i}" style="background:${c}" aria-label="Colour ${i+1}"></button>`).join('')+
   `<button class="btn sm ${HL.er?'pri':''}" id="hler">Eraser</button><button class="btn sm pri" id="hldone">Done</button>`;t.classList.add('on');return}
 if(HL.menu){const b=S.bm[mkey(V.f,V.pg)];t.innerHTML=`<span class="small muted">Bookmark p.${V.pg}:</span>`+BMT.map(([n,c],i)=>`<button class="btn sm bmb ${b&&b.c===i?'pri':''}" data-bt="${i}"><i style="background:${c}"></i>${n}</button>`).join('')+
   (b?'<button class="btn sm" id="bmdel">Remove</button>':'')+'<button class="btn sm" id="bmx">Close</button>';t.classList.add('on');return}
 if(HL.pm){const bx=bxOf(V.f),hid=bx&&bx.hid[V.pg],nh=bx?Object.keys(bx.hid).length:0;t.innerHTML=`<span class="small muted">After page ${V.pg}:</span><button class="btn sm" id="pinsb">+ Blank page</button><button class="btn sm" id="pinsi">+ Picture page</button><span class="small muted">·</span><button class="btn sm" id="phide">${hid?'Show':'Hide'} page ${V.pg}</button>${nh?`<button class="btn sm" id="punhall">Show ${nh} hidden</button>`:''}<button class="btn sm" id="pmx">Close</button>`;t.classList.add('on');return}
 if(WR.on){t.innerHTML=`<span class="small muted">${WR.pen?'Pencil writes, fingers scroll':'Write with Pencil or finger'}</span>`+INK.slice(0,6).map(c=>`<button class="dot ${!WR.er&&c===WR.col?'on':''}" data-wc="${c}" style="background:${c}" aria-label="Ink colour"></button>`).join('')+
   [0,1,2,3,4].map(i=>{const d=Math.round(3+SIZES[i]*2.2);return `<button class="wsz ${!WR.er&&i===WR.sz?'on':''}" data-ws="${i}" aria-label="Pen size ${i+1}"><i style="width:${d}px;height:${d}px;background:${WR.col}"></i></button>`}).join('')+
   `<button class="btn sm ${WR.er?'pri':''}" id="wer">Eraser</button><button class="btn sm" id="wun">Undo</button>${WR.pen?'<button class="btn sm" id="wfing">Finger writes</button>':''}<button class="btn sm pri" id="wdone">Done</button>`;t.classList.add('on');return}
 t.classList.remove('on');t.innerHTML='';}
function hlMode(on){HL.on=on;HL.menu=false;HL.pm=false;HL.er=false;if(on&&WR.on){WR.on=false;$('#vpage').classList.remove('wron')}$('#vpage').classList.toggle('hlon',on);vTools();vActs();}
$('#vtools').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.hc!=null){HL.c=+b.dataset.hc;HL.er=false;vTools();return}
 if(b.id==='hler'){HL.er=!HL.er;vTools();return}
 if(b.id==='hldone'){hlMode(false);return}
 if(b.dataset.bt!=null){const k=mkey(V.f,V.pg);S.bm[k]={c:+b.dataset.bt,t:Date.now()};save();drawMarks(V.pg,CV.slots[V.pg-1]);HL.menu=false;vTools();vActs();toast('Bookmarked as '+BMT[+b.dataset.bt][0]);return}
 if(b.id==='bmdel'){delete S.bm[mkey(V.f,V.pg)];save();drawMarks(V.pg,CV.slots[V.pg-1]);HL.menu=false;vTools();vActs();toast('Bookmark removed');return}
 if(b.id==='bmx'){HL.menu=false;vTools();return}});
/* drawing a highlight: drag a box over the text */
{let dr=null;const vp=$('#vpage');
 vp.addEventListener('pointerdown',e=>{if(!HL.on||!e.isPrimary)return;const pg=e.target.closest('.pg');if(!pg)return;
  if(HL.er){const m=e.target.closest('.mk');if(m){const k=mkey(CV.fid,+m.dataset.pg),a=S.hl[k]||[];a.splice(+m.dataset.mi,1);if(a.length)S.hl[k]=a;else delete S.hl[k];save();drawMarks(+m.dataset.pg,pg)}return}
  const r=pg.getBoundingClientRect(),d=document.createElement('div');d.className='mk';d.style.background=HLC[HL.c];pg.appendChild(d);
  dr={pg,r,x:e.clientX-r.left,y:e.clientY-r.top,d,id:e.pointerId};try{vp.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
 vp.addEventListener('pointermove',e=>{if(!dr||e.pointerId!==dr.id)return;const x=e.clientX-dr.r.left,y=e.clientY-dr.r.top,
  lh=Math.max(12,dr.r.height*.018),dy=Math.abs(y-dr.y),l=Math.min(x,dr.x),w=Math.abs(x-dr.x),
  t=dy<lh?dr.y-lh*.6:Math.min(y,dr.y),h=dy<lh?lh*1.2:dy;dr.b=[l,t,w,h];
  dr.d.style.cssText=`left:${l}px;top:${t}px;width:${w}px;height:${h}px;background:${HLC[HL.c]}`});
 const end=e=>{if(!dr||e.pointerId!==dr.id)return;const {pg,r,b}=dr;dr.d.remove();dr=null;if(!b||b[2]<8)return;
  const W=r.width,H=r.height,i=+pg.dataset.p,k=mkey(CV.fid,i);
  (S.hl[k]||(S.hl[k]=[])).push([b[0]/W,b[1]/H,b[2]/W,b[3]/H,HL.c].map((v,j)=>j<4?Math.round(v*10000)/10000:v));save();drawMarks(i,pg)};
 vp.addEventListener('pointerup',end);vp.addEventListener('pointercancel',end);}
/* continuous viewer: every page has a slot in one long scroll; only pages near the screen are drawn */
const CV={fid:null,z:0,W:0,slots:[],done:new Map(),obs:null,d:null,hl:0,tok:-1};
function cvReset(){if(CV.obs)CV.obs.disconnect();CV.fid=null;CV.slots=[];CV.done.clear();CV.obs=null}
async function drawSlot(i){const el=CV.slots[i-1];if(!el||CV.done.has(i)||el.classList.contains('hid'))return;const d=CV.d,fid=CV.fid;
 const job={c:false};CV.done.set(i,job);
 try{const page=await d.getPage(i);if(job.c||CV.fid!==fid)return;
  const base=page.getViewport({scale:1}),sc=CV.W/base.width*CV.z,vp=page.getViewport({scale:sc}),dpr=Math.min(2,devicePixelRatio||1);
  const box=$('#vpage'),oldH=el.offsetHeight,above=el.offsetTop+oldH<=box.scrollTop;
  el.style.width=vp.width+'px';el.style.height=vp.height+'px';if(above)box.scrollTop+=el.offsetHeight-oldH;
  const cv=document.createElement('canvas');cv.width=Math.floor(vp.width*dpr);cv.height=Math.floor(vp.height*dpr);
  job.t=page.render({canvasContext:cv.getContext('2d'),viewport:vp,transform:dpr!==1?[dpr,0,0,dpr,0,0]:null});
  await job.t.promise;if(job.c)return;el.innerHTML='';el.appendChild(cv);drawMarks(i,el);drawInk(el,mkey(fid,i));
  if(i===CV.hl)await hlPage(page,vp,sc,el);
  await addLinks(d,fid,page,vp,sc,el,V.tok);
 }catch(e){if(!job.c)CV.done.delete(i)}}
function freeSlot(i){const j=CV.done.get(i);if(!j)return;j.c=true;try{j.t&&j.t.cancel()}catch(e){}CV.done.delete(i);const el=CV.slots[i-1];if(el&&!el.classList.contains('hid'))el.innerHTML=`<div class="pn">${i}</div>`}
async function hlPage(page,vp,sc,holder){if(!V.tk.length)return;
 holder.querySelectorAll('.h').forEach(x=>x.remove());
 const L=window.pdfjsLib,tc=await page.getTextContent();let first=null;
 const qn=V.k?norm(qText(V.k).x.replace(/\([^)]*\)/g,' ')):'',its=tc.items.filter(it=>(it.str||'').trim());
 const exact=!V.k?[]:its.filter(it=>{const w=norm(it.str).trim().split(' ').filter(Boolean);return w.length>=3&&phrase(qn,w)>=.6});
 const show=exact.length>=1&&exact.reduce((a,it)=>a+norm(it.str).trim().split(' ').length,0)>=Math.min(4,qn.trim().split(' ').length);
 for(const it of (show?exact:its)){const s=(it.str||'').toLowerCase();if(!show&&!V.tk.some(t=>t.length>=(V.k?4:2)&&s.includes(t)))continue;
  const tx=L.Util.transform(vp.transform,it.transform),h=Math.hypot(tx[2],tx[3]),w=it.width*sc,el=document.createElement('div');el.className=show?'h q':'h';
  el.style.cssText=`left:${tx[4]}px;top:${tx[5]-h}px;width:${w}px;height:${h*1.15}px`;holder.appendChild(el);if(first===null)first=tx[5]-h;}
 if(first!==null&&CV.jump){$('#vpage').scrollTop=holder.offsetTop+Math.max(0,first-80);}CV.jump=false;}
async function buildCV(fid,d){const box=$('#vpage');cvReset();CV.fid=fid;CV.d=d;CV.z=V.z;CV.W=cvW();CV.two=V.two;
 const p1=await d.getPage(1),b=p1.getViewport({scale:1}),w=CV.W*CV.z,h=w*b.height/b.width;
 const wrap=document.createElement('div');wrap.className='pgs'+(V.two?' two':'');
 const bx=bxOf(fid);
 for(let i=1;i<=d.numPages;i++){const el=document.createElement('div');el.className='pg';el.dataset.p=i;el.style.width=w+'px';el.style.height=h+'px';el.innerHTML=`<div class="pn">${i}</div>`;
  if(bx&&bx.hid[i]){el.classList.add('hid');el.innerHTML=`<div class="hidbar"><span>Page ${i} hidden</span><button class="btn sm" data-unhide="${i}">Show</button></div>`}
  wrap.appendChild(el);CV.slots.push(el);
  if(bx&&bx.ins[i])for(const it of bx.ins[i]){const e2=document.createElement('div');e2.className='pg ins';e2.dataset.ins=it.id;e2.dataset.after=i;e2.style.width=w+'px';e2.style.height=w*(it.r||BRATIO)+'px';e2.innerHTML=`<button class="insx" data-insdel="${it.id}" aria-label="Delete this added page">✕</button>`;wrap.appendChild(e2)}}
 box.innerHTML='';box.appendChild(wrap);
 CV.obs=new IntersectionObserver(es=>{for(const e of es){if(e.target.dataset.ins){if(e.isIntersecting)drawIns(e.target);continue}const i=+e.target.dataset.p;if(e.isIntersecting)drawSlot(i);else if(Math.abs(i-V.pg)>4)freeSlot(i)}},{root:box,rootMargin:'900px 0px'});
 wrap.querySelectorAll('.pg').forEach(el=>CV.obs.observe(el));}
/* zoom without blanking: stretch what is already drawn, then redraw sharp pages near the screen */
function rezoom(nz,ax,ay){nz=Math.min(4,Math.max(.3,nz));const box=$('#vpage');
 if(!CV.slots.length||!box.querySelector('.pgs')){V.z=nz;if(V.f)showPage(V.f,V.pg);return}
 const old=CV.z,r=nz/old;if(Math.abs(r-1)<.01){const w=box.querySelector('.pgs');if(w)w.style.transform='';return}
 if(ax==null)ax=box.clientWidth/2;if(ay==null)ay=box.clientHeight/2;
 const cy=box.scrollTop+ay,cx=box.scrollLeft+ax;
 let lo=0,hi=CV.slots.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(CV.slots[m].offsetTop<=cy)lo=m;else hi=m-1}
 const a=CV.slots[lo],fy=(cy-a.offsetTop)/Math.max(1,a.offsetHeight),fx=(cx-a.offsetLeft)/Math.max(1,a.offsetWidth);
 for(const j of CV.done.values()){j.c=true;try{j.t&&j.t.cancel()}catch(e){}}CV.done.clear();
 CV.lock=true;
 for(const el of box.querySelectorAll('.pgs > .pg')){el.style.width=parseFloat(el.style.width)*r+'px';el.style.height=parseFloat(el.style.height)*r+'px';el._w=0;el.querySelectorAll('.h,.lk').forEach(x=>x.remove())}
 const w=box.querySelector('.pgs');if(w)w.style.transform='';
 CV.z=V.z=nz;vActs();
 box.scrollTop=a.offsetTop+fy*a.offsetHeight-ay;box.scrollLeft=Math.max(0,a.offsetLeft+fx*a.offsetWidth-ax);
 const first=lo+1;for(let i=Math.max(1,first-1);i<=Math.min(CV.slots.length,first+2);i++)drawSlot(i);
 setTimeout(()=>{CV.lock=false;
  /* redraw any other page now on screen */
  const top=box.scrollTop,bot=top+box.clientHeight;CV.slots.forEach((el,k)=>{if(el.offsetTop<bot+900&&el.offsetTop+el.offsetHeight>top-900)drawSlot(k+1)});
  box.querySelectorAll('.pg.ins').forEach(el=>{if(el.offsetTop<bot+900&&el.offsetTop+el.offsetHeight>top-900)drawIns(el)})},120);}
async function showPage(fid,pg,hl){const tok=V.tok;V.f=fid;if(READER)vSrc();
 try{const d=await openDoc(fid);if(tok!==V.tok)return;V.n=d.numPages;pg=Math.min(Math.max(1,pg|0||1),d.numPages);V.pg=pg;vActs();
  const box=$('#vpage'),W=cvW();
  if(CV.two!==V.two||CV.fid!==fid||CV.z!==V.z||Math.abs(CV.W-W)>2||!box.querySelector('.pgs'))await buildCV(fid,d);
  if(tok!==V.tok)return;
  const el=CV.slots[pg-1];CV.lock=true;box.scrollTop=el.offsetTop-8;
  /* highlight the question on the page it was opened at */
  if(hl&&V.tk.length){box.querySelectorAll('.pg .h').forEach(x=>x.remove());const old=CV.hl;CV.hl=pg;CV.jump=true;freeSlot(pg);if(old&&old!==pg)freeSlot(old)}
  await drawSlot(pg);if(tok!==V.tok)return;if(!CV.jump)box.scrollTop=el.offsetTop-8;CV.jump=false;
  setTimeout(()=>{CV.lock=false},150);
 }catch(e){cvReset();vMsg(e.message==='missing'?'This book is no longer on this device. Add it again in Books.':'Could not open this book.')}}
/* scrolling down hides the matches bar and shortens the question, scrolling up brings them back */
{let ly=0,acc=0;$('#vpage').addEventListener('scroll',()=>{const y=$('#vpage').scrollTop,d=y-ly;ly=y;if(CV.lock)return;acc=(acc>0)===(d>0)?acc+d:d;
 const vw=$('#vw');if(acc>40&&y>60)vw.classList.add('min');else if(acc<-40||y<20)vw.classList.remove('min')},{passive:true});
 $('#vw').querySelector('.vh').addEventListener('click',e=>{if(e.target.id!=='vx')$('#vw').classList.remove('min')});}
/* keep the page box in step with scrolling */
$('#vpage').addEventListener('scroll',()=>{if(!CV.slots.length||CV.lock)return;const box=$('#vpage'),y=box.scrollTop+box.clientHeight*.35;
 let lo=0,hi=CV.slots.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(CV.slots[m].offsetTop<=y)lo=m;else hi=m-1}
 const p=lo+1;if(p!==V.pg){V.pg=p;const inp=$('#vpn');if(inp&&document.activeElement!==inp)inp.value=p;clearTimeout(CV.st);CV.st=setTimeout(()=>{if(document.activeElement!==$('#vpn'))vActs()},250)}},{passive:true});
$('#vsrc').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.find){find(V.tok);return}
 V.ci=+b.dataset.ci;vSrc();showPage(V.c[V.ci].f,V.c[V.ci].pg,1);});
$('#vbar').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.id==='vback')closeV();
 else if(b.id==='vstar'&&V.k)star(V.k);
 else if(b.id==='vrm'){V.rm=RMODES[(RMODES.indexOf(V.rm)+1)%3];localStorage.setItem('mbbsRead',V.rm);applyRead();vActs();toast(V.rm==='night'?'Night reading':V.rm==='sepia'?'Sepia reading':'Normal colours')}
 else if(b.id==='vrec'&&V.k)recStart(V.k);
 else if(b.id==='vwr')wrMode(!WR.on);
 else if(b.id==='vpgm'){if(WR.on){WR.on=false;$('#vpage').classList.remove('wron')}HL.pm=!HL.pm;HL.menu=false;if(HL.on){HL.on=false;$('#vpage').classList.remove('hlon')}vTools();vActs()}
 else if(b.id==='vsplit')splitOn(!V.dual);
 else if(b.id==='vnb'){const n=$('#vnote'),on=!n.classList.contains('on');n.classList.toggle('on',on);if(on){$('#vnt').value=noteOf(V.k);$('#vnt').focus()}vActs()}
 else if(b.id==='vprev')showPage(V.f,V.pg-(V.two?2:1));else if(b.id==='vnext')showPage(V.f,V.pg+(V.two?2:1));
 else if(b.id==='vtwo'){V.two=!V.two;if(!READER)localStorage.setItem('mbbsVTwo',V.two?'1':'0');vMode();vActs();if(V.f)showPage(V.f,V.pg)}
 else if(b.id==='vfull'){V.full=!V.full;localStorage.setItem('mbbsVFull',V.full?'1':'0');vMode();vActs();if(V.f)setTimeout(()=>showPage(V.f,V.pg),60)}
 else if(b.id==='vhl'){hlMode(!HL.on)}else if(b.id==='vbmk'){HL.menu=!HL.menu;HL.pm=false;if(WR.on){WR.on=false;$('#vpage').classList.remove('wron')}if(HL.on){HL.on=false;$('#vpage').classList.remove('hlon')}vTools()}else if(b.id==='vzi'){rezoom(V.z*1.25)}else if(b.id==='vzo'){rezoom(V.z/1.25)}
 else if(b.id==='vsave'&&V.k){S.a[V.k]={f:V.f,pg:V.pg,n:(S.f[V.f]||{}).n};save();V.c=[{f:V.f,pg:V.pg,saved:1},...V.c.filter(c=>!c.saved&&!(c.f===V.f&&c.pg===V.pg))];V.ci=0;vSrc();vActs();render();toast('Saved — this page opens next time')}
 else if(b.id==='vmark')mark(V.k,true);else if(b.dataset.rv)revise(b.dataset.rv,b.dataset.ok==='1');});
let pnT=null;const goPn=(el,now)=>{clearTimeout(pnT);const n=parseInt(el.value,10);if(!n)return;const go=()=>{if(n!==V.pg)showPage(V.f,n)};if(now){el.blur();go()}else pnT=setTimeout(go,900)};
$('#vbar').addEventListener('change',e=>{if(e.target.id==='vpn')goPn(e.target,true)});
$('#vbar').addEventListener('input',e=>{if(e.target.id==='vpn')goPn(e.target,false)});
$('#vbar').addEventListener('keydown',e=>{if(e.target.id==='vpn'&&(e.key==='Enter'||e.keyCode===13)){e.preventDefault();goPn(e.target,true)}});
$('#vw').addEventListener('click',e=>{const a=e.target.closest('[data-psub]');if(a){ui.psub=+a.dataset.psub;closeV(true)}});
addEventListener('keydown',e=>{if(!vOn()||busyInput())return;if(e.key==='Escape')closeV();else if(e.key==='ArrowRight'&&V.f)showPage(V.f,V.pg+1);else if(e.key==='ArrowLeft'&&V.f)showPage(V.f,V.pg-1)});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(vOn()){vMode();if(V.f)showPage(V.f,V.pg)}},250)});
/* swipe left / right on the page to turn pages */
{let sx=0,sy=0;const pgEl=$('#vpage');pgEl.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
 let pin=null;const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
 pgEl.addEventListener('touchstart',e=>{if(e.touches.length===2&&V.f){const h=pgEl.querySelector('.pgs');const r=pgEl.getBoundingClientRect(),mx=(e.touches[0].clientX+e.touches[1].clientX)/2-r.left,my=(e.touches[0].clientY+e.touches[1].clientY)/2-r.top;pin={d:dist(e.touches),r:1,h,mx,my};if(h)h.style.transformOrigin=`${pgEl.scrollLeft+mx}px ${pgEl.scrollTop+my}px`}},{passive:true});
 /* safety net: if a one-finger drag does not scroll the pages by itself, scroll them here */
 let dr=null;pgEl.addEventListener('touchstart',e=>{dr=e.touches.length===1&&e.touches[0].touchType!=='stylus'&&!(WR.on&&!WR.pen)?{y:e.touches[0].clientY,t0:pgEl.scrollTop,n:0,man:false}:null},{passive:true});
 pgEl.addEventListener('touchmove',e=>{if(!dr||e.touches.length!==1||HL.on)return;const dy=e.touches[0].clientY-dr.y;dr.n++;
  if(!dr.man&&dr.n>=3&&Math.abs(dy)>12&&pgEl.scrollTop===dr.t0)dr.man=true;
  if(dr.man){pgEl.scrollTop=dr.t0-dy}},{passive:true});
 pgEl.addEventListener('touchmove',e=>{if(pin&&e.touches.length===2){e.preventDefault();pin.r=Math.min(4/V.z,Math.max(.3/V.z,dist(e.touches)/pin.d));if(pin.h)pin.h.style.transform=`scale(${pin.r})`}},{passive:false});
 pgEl.addEventListener('touchend',e=>{if(pin){if(e.touches.length<2){const r=pin.r,mx=pin.mx,my=pin.my;pin=null;if(Math.abs(r-1)>.03){rezoom(V.z*r,mx,my)}else{const h=pgEl.querySelector('.pgs');if(h)h.style.transform=''}}return}
  if(!V.f||V.z>1.01||HL.on||WR.on)return;const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.5)showPage(V.f,V.pg+(dx<0?1:-1))},{passive:true});}

/* ===================== study extras: exam target, notes + PDF, book search, split, writing on books, timer, backup reminder ===================== */
const dayDiff=(a,b)=>{const p=s=>{const [y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)};return Math.round((p(b)-p(a))/864e5)};

/* ---- exam countdown and daily target ---- */
function examCard(){const ex=S.set.ex,t=today();
 if(!ex||ex<t)return `<div class="card exam"><h2>Exam countdown</h2><p class="small" style="margin:0 0 10px">${ex?'Your exam date has passed. Set the next one.':'Set your exam date and the app works out how many questions to finish each day.'}</p><div class="ctrl" style="margin:0"><label class="small" for="exd">Exam date</label><input type="date" id="exd" min="${t}" value=""></div></div>`;
 const days=Math.max(1,dayDiff(t,ex)),u=ui.uni,seen=new Set();let left=0,tot=0;
 for(const q of allQ()){if(!inUni(q,u)||seen.has(q.k))continue;seen.add(q.k);tot++;if(!S.p[q.k]||S.p[q.k].d===t)left++}
 const target=Math.ceil(left/days),done=dayStats(t).reduce((a,o)=>a+o.l+o.s,0),pc=target?Math.min(1,done/target):1,C=2*Math.PI*42;
 return `<div class="card exam"><div class="exg"><svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/><circle cx="50" cy="50" r="42" class="fg" style="stroke-dasharray:${C.toFixed(1)};stroke-dashoffset:${(C*(1-pc)).toFixed(1)}"/><text x="50" y="50">${done}</text><text x="50" y="66" class="s">of ${target}</text></svg>
 <div><h2 style="margin:0 0 4px">${days} day${days>1?'s':''} to your exam</h2><p class="small" style="margin:0 0 8px">${left} of ${tot} questions (${UNI3[u]}) still to study — aim for <b>${target} a day</b>. ${done>=target?'Today’s target is done. Well done!':`Today: ${done} done, ${target-done} to go.`}</p>
 <div class="ctrl" style="margin:0"><label class="small" for="exd">Exam date</label><input type="date" id="exd" min="${t}" value="${ex}"></div></div></div></div>`}

/* ---- your own notes for each question, and a PDF of them per subject ---- */
const noteOf=k=>(S.n[k]&&S.n[k].t)||'';
function setNote(k,t){if(t.trim())S.n[k]={t,d:today(),ts:Date.now()};else delete S.n[k];save()}
const chName=q=>q.own?'My questions':(CH[q.ch[0]>=0?q.ch[0]:q.ch[1]]||[0,''])[1];
const notesFor=s=>allQ().filter(q=>q.s===s&&noteOf(q.k));
function notesCard(){const s=ui.sub,n=notesFor(s).length,rd=ui.pdf&&ui.pdf.s===s;
 return `<div class="card" style="margin-top:16px"><h2>My notes · ${esc(SUBJ[s])}</h2><p class="small" style="margin:0 0 10px">${n?`${n} question${n>1?'s have':' has'} your notes. Make one PDF of all of them, arranged chapter by chapter, to save or share.`:'Tap “+ Note” under any question, or the note button while reading its answer, to write your own notes. Then make a PDF of them here.'}</p>
 <div class="ctrl" style="margin:0">${n?`<button class="btn ${rd?'':'pri'}" id="nexp">${rd?'Make again':'Make '+esc(SUBJ[s])+' notes PDF'}</button>`:''}${rd?`<button class="btn pri" id="nshare">Save / share PDF · ${ui.pdf.pages} page${ui.pdf.pages>1?'s':''}</button>`:''}<span class="small muted" id="nmsg"></span></div></div>`}
async function notesPdf(s){const qs=notesFor(s);if(!qs.length)return null;
 const W=1240,H=1754,M=96,SF='-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif',pages=[];let c,g,y;
 const F={h:'bold 50px Georgia,"Times New Roman",serif',sub:`24px ${SF}`,c:`bold 32px ${SF}`,q:`bold 27px ${SF}`,n:`27px ${SF}`,f:`20px ${SF}`};
 const newPage=()=>{c=document.createElement('canvas');c.width=W;c.height=H;g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.textBaseline='top';pages.push(c);y=M;
  g.font=F.f;g.fillStyle='#8a949c';if(pages.length>1)g.fillText(SUBJ[s]+' · my notes',M,44);g.textAlign='right';g.fillText(String(pages.length),W-M,H-64);g.textAlign='left'};
 const wrap=(text,font,maxW)=>{g.font=font;const out=[];for(const para of String(text).replace(/\r/g,'').split('\n')){if(!para.trim()){out.push('');continue}let line='';
  for(let w of para.split(/\s+/)){if(!w)continue;while(g.measureText(w).width>maxW){let i=w.length;while(i>1&&g.measureText(w.slice(0,i)).width>maxW)i--;if(line){out.push(line);line=''}out.push(w.slice(0,i));w=w.slice(i)}
   const t=line?line+' '+w:w;if(line&&g.measureText(t).width>maxW){out.push(line);line=w}else line=t}out.push(line)}return out};
 const put=(lines,font,lh,col,x=M)=>{for(const l of lines){if(y+lh>H-M)newPage();g.font=font;g.fillStyle=col;g.fillText(l,x,y);y+=lh}};
 newPage();put([SUBJ[s]],F.h,66,'#1f2933');put([`My notes · ${qs.length} question${qs.length>1?'s':''} · ${nice(today())} ${new Date().getFullYear()}`],F.sub,40,'#5d6770');y+=24;
 let cur=null;
 for(const q of qs){const ch=chName(q);
  if(ch!==cur){cur=ch;if(y+180>H-M)newPage();y+=14;g.fillStyle='#e3f6ee';g.fillRect(M-14,y-8,W-2*M+28,56);put(wrap(ch,F.c,W-2*M),F.c,44,'#2f7d62');y+=18}
  const yr=yrs(q),ql=wrap((q.t?'SN · ':'LQ · ')+q.x+(yr.length?`  (${yr.join(', ')})`:''),F.q,W-2*M),nl=wrap(noteOf(q.k),F.n,W-2*M-28);
  if(y+ql.length*38+Math.min(3,nl.length)*39>H-M)newPage();
  put(ql,F.q,38,'#1f2933');y+=6;const y0=y,p0=pages.length;put(nl,F.n,39,'#343a40',M+28);
  if(pages.length===p0){g.fillStyle='#a8e0c8';g.fillRect(M+4,y0,6,y-y0-6)}
  y+=10;if(y<H-M){g.fillStyle='#e4e8ea';g.fillRect(M,y,W-2*M,2)}y+=26}
 return pages}
async function makePdf(cvs){const enc=new TextEncoder(),parts=[],offs=[];let len=0;const add=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);len+=b.length};
 add('%PDF-1.4\n');const n=cvs.length;
 offs[1]=len;add('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
 offs[2]=len;add(`2 0 obj\n<< /Type /Pages /Kids [${cvs.map((_,k)=>(3+3*k)+' 0 R').join(' ')}] /Count ${n} >>\nendobj\n`);
 for(let k=0;k<n;k++){const c=cvs[k],jpg=new Uint8Array(await (await new Promise(r=>c.toBlob(r,'image/jpeg',.9))).arrayBuffer()),p=3+3*k,cs='q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';
  offs[p]=len;add(`${p} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${p+2} 0 R >> >> /Contents ${p+1} 0 R >>\nendobj\n`);
  offs[p+1]=len;add(`${p+1} 0 obj\n<< /Length ${cs.length} >>\nstream\n${cs}\nendstream\nendobj\n`);
  offs[p+2]=len;add(`${p+2} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);add(jpg);add('\nendstream\nendobj\n')}
 const tot=3+3*n,xo=len;let x=`xref\n0 ${tot}\n0000000000 65535 f \n`;for(let i=1;i<tot;i++)x+=String(offs[i]).padStart(10,'0')+' 00000 n \n';
 add(x+`trailer\n<< /Size ${tot} /Root 1 0 R >>\nstartxref\n${xo}\n%%EOF\n`);return new Blob(parts,{type:'application/pdf'})}
const b64=buf=>{const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
const unb64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
async function shareBlob(name,blob){
 if(NATIVE){const FS=plug('Filesystem'),SH=plug('Share');const r=await FS.writeFile({path:name,data:b64(await blob.arrayBuffer()),directory:'CACHE'});await SH.share({title:name,files:[r.uri]});return}
 const file=new File([blob],name,{type:blob.type});
 if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:name});return}catch(e){if(e&&e.name==='AbortError')return}}
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}

/* ---- search inside every book ---- */
const TXC=new Map();
async function bookText(fid){if(TXC.has(fid))return TXC.get(fid);const t=await iget('text',fid).catch(()=>null);const p=t&&t.done&&(t.v===TXV||t.v===4)?t.p:null;if(p)p.hd=t.hd||null;if(p){TXC.set(fid,p);if(TXC.size>8)TXC.delete(TXC.keys().next().value)}return p}
function bookSearchCard(){if(!Object.keys(S.f).length)return'';return `<div class="card" style="margin-bottom:16px"><h2 style="margin-top:0">Search inside your books</h2>
 <form id="bksf" class="ctrl"><input type="search" id="bks" placeholder="Any word or phrase, e.g. Kartagener" value="${esc(ui.bq||'')}" style="flex:1 1 220px" enterkeyhint="search" autocomplete="off">
 <select id="bkss" aria-label="Subject"><option value="-1">All subjects</option>${ORD.map(i=>`<option value="${i}" ${ui.bqs===i?'selected':''}>${esc(SUBJ[i])}</option>`).join('')}</select><button class="btn pri">Search</button></form><div id="bkres">${ui.bqr||''}</div></div>`}
async function bookSearch(){const q=(ui.bq||'').trim(),box=$('#bkres');if(!box)return;const tok=bookSearch.t=(bookSearch.t||0)+1;
 if(q.length<2){ui.bqr='';box.innerHTML='';return}
 const words=norm(q).trim().split(' ').filter(Boolean);if(!words.length)return;const ph=' '+words.join(' ')+' ';
 const books=Object.entries(S.f).filter(([id,f])=>ui.bqs==null||ui.bqs<0||f.s===ui.bqs);
 box.innerHTML='<p class="small muted">Searching…</p>';const res=[];let skipped=0;
 for(const [id,f] of books){const p=await bookText(id);if(tok!==bookSearch.t)return;if(!p){skipped++;continue}
  const inP=i=>i>=0&&i<p.length&&p[i].includes(ph);let rn=0;const runs=new Array(p.length+1).fill(0);for(let i=p.length-1;i>=0;i--)runs[i]=inP(i)?runs[i+1]+1:0;
  for(let i=0;i<p.length;i++){const t=p[i];let sc=0,tag='';const at=t.indexOf(ph);if(at>=0)sc=100+count(t,ph,50);else if(words.length>1&&words.every(w=>t.includes(' '+w+' ')))sc=10;else continue;
   const hs=headOf(p,i);if(hs&&(hs.includes(ph)||words.every(w=>hs.includes(' '+w+' ')))){sc+=1000;tag='Topic heading'}
   else if(at>=0&&!inP(i-1)&&runs[i]>=2){sc+=40*Math.min(runs[i],8);tag='Topic starts'}
   const k=at>=0?at:t.indexOf(' '+words[0]+' ');res.push({id,n:f.n,pg:i+1,sc,tag,snip:t.slice(Math.max(0,k-80),k+ph.length+100).trim()})}}
 res.sort((a,b)=>(isAns(b.id)-isAns(a.id))||b.sc-a.sc||a.n.localeCompare(b.n)||a.pg-b.pg);
 const re=new RegExp('\\b('+words.map(w=>w.replace(/[^a-z0-9]/g,'')).filter(Boolean).join('|')+')\\b','g'),hl=s=>esc(s).replace(re,'<mark>$1</mark>');
 const more=skipped?` · ${skipped} book${skipped>1?'s are':' is'} still being read`:'';
 ui.bqr=res.length?`<p class="small muted" style="margin:4px 0 8px">${res.length>150?'First 150 of ':''}${res.length} page${res.length>1?'s':''} found${more}</p>`+res.slice(0,150).map(r=>`<button class="sres" data-bsr="${esc(r.id)}" data-pg="${r.pg}"><b>${esc(r.n)}</b> · page ${r.pg}${r.tag?` <span class="tag rep">${r.tag}</span>`:''}<span class="small muted">…${hl(r.snip)}…</span></button>`).join('')
  :`<p class="small muted" style="margin:4px 0 0">No page has “${esc(q)}”${more}.</p>`;
 box.innerHTML=ui.bqr}

/* ---- second reader beside the first (split screen) ---- */
function splitOn(on){const f=$('#v2f');V.dual=on;
 if(on){f.src='index.html?reader=1#r='+encodeURIComponent(V.f)+':'+V.pg;document.body.classList.add('dual')}else{document.body.classList.remove('dual');f.src='about:blank'}
 vActs();setTimeout(()=>{if(V.f)showPage(V.f,V.pg)},120)}
if(!READER){window.__mbbs={S:()=>S,save:()=>save()};addEventListener('message',e=>{if(e.data&&e.data.mbbs==='closeSplit'&&V.dual)splitOn(false)})}
$('#vsrc').addEventListener('change',e=>{if(e.target.id==='rbk'&&e.target.value)openBookAt(e.target.value,1)});

/* ---- writing on book pages with the Pencil, and pages you add (blank or picture) or hide ---- */
const WR={on:false,pen:localStorage.getItem('mbbsWrPen')==='1',col:INK[0],sz:1,er:false,undo:[]};
const BX=n=>S.bx[n]||(S.bx[n]={ins:{},hid:{}});
const bxOf=fid=>S.bx[(S.f[fid]||{}).n||fid];
const INKC=new Map();
async function inkOf(key){if(INKC.has(key))return INKC.get(key);let v=null;try{v=await iget('kv','ink:'+key)}catch(e){}if(INKC.has(key))return INKC.get(key);v=v&&Array.isArray(v.st)?v:{st:[]};INKC.set(key,v);return v}
function saveInk(key){const v=INKC.get(key);if(!v)return;(v.st.length?iput('kv','ink:'+key,v):idel('kv','ink:'+key)).catch(()=>toast('Could not save — storage is full'))}
function inkCanvas(el){let c=el.querySelector('canvas.ink');if(!c){c=document.createElement('canvas');c.className='ink';el.appendChild(c)}
 const d=Math.min(2,devicePixelRatio||1),w=Math.round(el.clientWidth*d),h=Math.round(el.clientHeight*d);if(c.width!==w||c.height!==h){c.width=w;c.height=h}return c}
async function drawInk(el,key){const v=await inkOf(key);if(!el.isConnected)return;if(!v.st.length&&!el.querySelector('canvas.ink'))return;
 const c=inkCanvas(el),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);for(const st of v.st)stroke(g,st,c.width)}
const keyOfEl=el=>el.dataset.ins?mkey(CV.fid,'i'+el.dataset.ins):mkey(CV.fid,+el.dataset.p);
async function loadImg(id){const v=await iget('kv','img:'+id).catch(()=>null);if(!v||!v.b)return null;const url=URL.createObjectURL(new Blob([v.b],{type:v.t||'image/jpeg'})),im=new Image();
 try{await new Promise((res,rej)=>{im.onload=res;im.onerror=rej;im.src=url});return im}catch(e){return null}finally{setTimeout(()=>URL.revokeObjectURL(url),1000)}}
async function drawIns(el){const id=el.dataset.ins,fid=CV.fid,bx=bxOf(fid);if(!bx)return;const it=(bx.ins[el.dataset.after]||[]).find(x=>x.id===id);if(!it)return;
 const w=el.clientWidth;if(el._w===w)return;el._w=w;const d=Math.min(2,devicePixelRatio||1);
 let c=el.querySelector('canvas.bgc');if(!c){c=document.createElement('canvas');c.className='bgc';el.prepend(c)}c.width=Math.round(w*d);c.height=Math.round(el.clientHeight*d);const g=c.getContext('2d');
 if(it.img){g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);const im=await loadImg(id);if(im&&el.isConnected)g.drawImage(im,0,0,c.width,c.height)}else paper(g,it.bg||'ruled',c.width,c.height);
 drawInk(el,mkey(fid,'i'+id))}
function rebuildCV(scrollTo){const pg=V.pg;CV.fid=null;return showPage(V.f,scrollTo||pg)}
async function insertPage(img){const n=(S.f[V.f]||{}).n;if(!n)return;const bx=BX(n),id=Date.now().toString(36)+Math.random().toString(36).slice(2,5),it={id},pg=V.pg;
 if(img){await iput('kv','img:'+id,{t:'image/jpeg',b:img.b});it.img=1;it.r=img.r}else it.bg='ruled';
 (bx.ins[pg]||(bx.ins[pg]=[])).push(it);save();HL.pm=false;vTools();await rebuildCV(pg);
 const el=document.querySelector(`.pg.ins[data-ins="${id}"]`);if(el){CV.lock=true;$('#vpage').scrollTop=el.offsetTop-8;setTimeout(()=>{CV.lock=false},150)}
 toast(img?'Picture added as a page after page '+pg:'Blank page added after page '+pg+'. Tap the pen to write on it.')}
$('#imgf').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const url=URL.createObjectURL(f),im=new Image();await new Promise((res,rej)=>{im.onload=res;im.onerror=rej;im.src=url});
  const k=Math.min(1,2200/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);
  const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);
  const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.86));await insertPage({b:await b.arrayBuffer(),r:c.height/c.width})}catch(x){toast('Could not add that picture')}});
$('#vpage').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const n=(S.f[CV.fid]||{}).n;if(!n)return;const bx=BX(n);
 if(b.dataset.unhide){delete bx.hid[b.dataset.unhide];save();rebuildCV(+b.dataset.unhide);toast('Page '+b.dataset.unhide+' shown again');return}
 if(b.dataset.insdel){if(!confirm('Delete this added page and anything written on it?'))return;const id=b.dataset.insdel;
  for(const k of Object.keys(bx.ins)){bx.ins[k]=bx.ins[k].filter(x=>x.id!==id);if(!bx.ins[k].length)delete bx.ins[k]}
  save();idel('kv','img:'+id);const key=n+'|i'+id;INKC.delete(key);idel('kv','ink:'+key);rebuildCV();toast('Added page deleted')}});
function wrMode(on){WR.on=on;if(on){HL.on=false;HL.menu=false;HL.pm=false;$('#vpage').classList.remove('hlon')}$('#vpage').classList.toggle('wron',on&&!WR.pen);vTools();vActs()}
{const vp=$('#vpage');let cur=null;
 const stylus=e=>[...e.touches].some(t=>t.touchType==='stylus');
 vp.addEventListener('touchstart',e=>{if(WR.on&&stylus(e))e.preventDefault()},{passive:false});
 vp.addEventListener('touchmove',e=>{if(WR.on&&(stylus(e)||cur))e.preventDefault()},{passive:false});
 const eraseAt=(c,q)=>{const r=16/REFW,v=c.v,n0=v.st.length;
  v.st=v.st.filter(st=>{const p=st.p;for(let i=0;i<p.length;i+=2){const ax=p[i],ay=p[i+1],bx=p[i+2]??ax,by=p[i+3]??ay,dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy;let t=L?((q[0]-ax)*dx+(q[1]-ay)*dy)/L:0;t=Math.max(0,Math.min(1,t));if(Math.hypot(ax+t*dx-q[0],ay+t*dy-q[1])<r+st.w/2)return false}return true});
  if(v.st.length!==n0){c.ch=true;drawInk(c.el,c.key)}};
 vp.addEventListener('pointerdown',e=>{if(!WR.on||cur)return;if(e.target.closest('button'))return;
  if(e.pointerType==='pen'&&!WR.pen){WR.pen=true;localStorage.setItem('mbbsWrPen','1');vp.classList.remove('wron');vTools();toast('Apple Pencil found: the Pencil writes, your fingers scroll')}
  if(e.pointerType==='touch'&&(WR.pen||!e.isPrimary))return;
  const el=e.target.closest('.pg');if(!el||el.classList.contains('hid'))return;const key=keyOfEl(el);
  if(!INKC.has(key)){inkOf(key);return}
  e.preventDefault();try{vp.setPointerCapture(e.pointerId)}catch(_){}
  const r=el.getBoundingClientRect(),pt=ev=>[+((ev.clientX-r.left)/r.width).toFixed(4),+((ev.clientY-r.top)/r.width).toFixed(4)],v=INKC.get(key);
  WR.undo.push({key,el,st:v.st.slice()});if(WR.undo.length>80)WR.undo.shift();
  cur={id:e.pointerId,el,key,v,pt};
  if(WR.er){cur.er=true;eraseAt(cur,pt(e));return}
  const st={k:WR.col,w:SIZES[WR.sz]/REFW,p:pt(e)};if(e.pointerType==='pen')st.q=[+(e.pressure||.5).toFixed(2)];cur.st=st;
  const c=inkCanvas(el);cur.g=c.getContext('2d');cur.W=c.width;stroke(cur.g,{...st},cur.W)},{passive:false});
 vp.addEventListener('pointermove',e=>{if(!cur||e.pointerId!==cur.id)return;e.preventDefault();const ce=e.getCoalescedEvents?e.getCoalescedEvents():null,evs=ce&&ce.length?ce:[e];
  for(const ev of evs){const q=cur.pt(ev);if(cur.er){eraseAt(cur,q);continue}const p=cur.st.p,lx=p[p.length-2],ly=p[p.length-1];if(Math.hypot(q[0]-lx,q[1]-ly)<.0008)continue;
   p.push(q[0],q[1]);const pr=ev.pressure||.5;if(cur.st.q)cur.st.q.push(+pr.toFixed(2));
   const g=cur.g,W=cur.W;g.save();g.strokeStyle=cur.st.k;g.lineCap='round';g.lineWidth=cur.st.w*W*(cur.st.q?(.35+.9*pr):1);g.beginPath();g.moveTo(lx*W,ly*W);g.lineTo(q[0]*W,q[1]*W);g.stroke();g.restore()}},{passive:false});
 const up=e=>{if(!cur||e.pointerId!==cur.id)return;const c=cur;cur=null;
  if(c.st){c.v.st.push(c.st);saveInk(c.key);drawInk(c.el,c.key)}else if(c.ch)saveInk(c.key);else WR.undo.pop()};
 vp.addEventListener('pointerup',up);vp.addEventListener('pointercancel',up);}
$('#vtools').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.wc){WR.col=b.dataset.wc;WR.er=false;vTools();return}
 if(b.dataset.ws!=null){WR.sz=+b.dataset.ws;WR.er=false;vTools();return}
 if(b.id==='wer'){WR.er=!WR.er;vTools();return}
 if(b.id==='wfing'){WR.pen=false;localStorage.setItem('mbbsWrPen','0');$('#vpage').classList.toggle('wron',WR.on);vTools();return}
 if(b.id==='wun'){const u=WR.undo.pop();if(!u){toast('Nothing to undo');return}const v=INKC.get(u.key);if(v){v.st=u.st;saveInk(u.key);if(u.el.isConnected)drawInk(u.el,u.key)}return}
 if(b.id==='wdone'){wrMode(false);return}
 if(b.id==='pinsb'){insertPage(null);return}
 if(b.id==='pinsi'){$('#imgf').click();return}
 if(b.id==='phide'){const n=(S.f[V.f]||{}).n;if(!n)return;const bx=BX(n),pg=V.pg;if(bx.hid[pg])delete bx.hid[pg];else bx.hid[pg]=1;save();HL.pm=false;vTools();await rebuildCV(pg);toast(bx.hid[pg]?'Page '+pg+' hidden. Tap “Show” on its strip to bring it back.':'Page '+pg+' shown');return}
 if(b.id==='punhall'){const bx=bxOf(V.f);if(bx){bx.hid={};save()}HL.pm=false;vTools();rebuildCV();return}
 if(b.id==='pmx'){HL.pm=false;vTools();return}});

/* ---- focus timer (pomodoro): minutes go into your daily log ---- */
const POM=()=>{try{return JSON.parse(localStorage.getItem('mbbsPom')||'null')||{m:'w'}}catch(e){return {m:'w'}}};
const setPom=p=>{try{localStorage.setItem('mbbsPom',JSON.stringify(p))}catch(e){}};
const pomLen=m=>(m==='b'?(S.set.pb||5):(S.set.pw||25))*60000;
const fmtPom=p=>{const ms=Math.max(0,p.end?p.end-Date.now():(p.left||pomLen(p.m))),s=Math.ceil(ms/1000);return pad(Math.floor(s/60))+':'+pad(s%60)};
function credit(s,ms){if(!(ms>0)||s==null)return;const t=today(),m=S.m[t]||(S.m[t]={});m[s]=Math.round(((m[s]||0)+ms/60000)*10)/10;save()}
const minsOn=d=>Object.values(S.m[d]||{}).reduce((a,b)=>a+b,0);
function pomCard(){const p=POM(),t=today(),m=S.m[t]||{},tot=Math.round(minsOn(t)),s=p.s??ui.sub,run=!!p.end;
 return `<div class="card pom ${run?'run':''}"><div class="pomg"><div><h2 style="margin:0 0 2px">Focus timer</h2><div class="small muted">${p.m==='b'?'Break time':'Focus'} · ${S.set.pw||25} min focus, ${S.set.pb||5} min break</div>
 <div class="pomt" id="pomt">${fmtPom(p)}</div>
 <div class="ctrl" style="margin:0"><select id="poms" aria-label="Subject" ${run||p.m==='b'?'disabled':''}>${ORD.map(i=>`<option value="${i}" ${i===s?'selected':''}>${esc(SUBJ[i])}</option>`).join('')}</select>
 ${run?`<button class="btn" id="pomp">Pause</button>`:`<button class="btn pri" id="pomgo">${p.left?'Resume':p.m==='b'?'Start break':'Start focus'}</button>`}${run||p.left||p.m==='b'?`<button class="btn" id="pomx">${p.m==='b'&&!run&&!p.left?'Skip break':'Stop'}</button>`:''}
 ${run?'':`<select id="pomw" aria-label="Focus length">${[15,20,25,30,45,50,60,90].map(x=>`<option value="${x}" ${x===(S.set.pw||25)?'selected':''}>${x} min focus</option>`).join('')}</select>`}</div></div>
 <div class="pomlog"><b>${tot} min</b><span class="small muted">focused today</span>${ORD.filter(i=>m[i]>=1).map(i=>`<div class="small">${esc(SUBJ[i])} · ${Math.round(m[i])} min</div>`).join('')}</div></div></div>`}
async function pomNote(p){const LN=plug('LocalNotifications');if(!LN)return;try{await LN.cancel({notifications:[{id:2}]})}catch(e){}
 if(!p||!p.end)return;let perm=await LN.checkPermissions().catch(()=>({display:'denied'}));if(perm.display!=='granted')perm=await LN.requestPermissions().catch(()=>({display:'denied'}));if(perm.display!=='granted')return;
 LN.schedule({notifications:[{id:2,title:p.m==='w'?'Focus session done':'Break is over',body:p.m==='w'?'Well done. Take a short break.':'Time to focus again.',schedule:{at:new Date(p.end),allowWhileIdle:true}}]}).catch(()=>{})}
function beep(){try{const A=window.AudioContext||window.webkitAudioContext,a=new A();[0,.35,.7].forEach(t=>{const o=a.createOscillator(),g=a.createGain();o.frequency.value=880;g.gain.setValueAtTime(.0001,a.currentTime+t);g.gain.exponentialRampToValueAtTime(.3,a.currentTime+t+.02);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+t+.3);o.connect(g).connect(a.destination);o.start(a.currentTime+t);o.stop(a.currentTime+t+.32)})}catch(e){}try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}}
function pomAct(id){const p=POM(),now=Date.now();
 if(id==='pomgo'){if(p.m!=='b'){const sel=$('#poms');p.s=sel?+sel.value:ui.sub}p.end=now+(p.left||pomLen(p.m));p.st=now;delete p.left}
 else if(id==='pomp'){if(p.m==='w')credit(p.s,now-p.st);p.left=Math.max(1000,p.end-now);delete p.end}
 else if(id==='pomx'){if(p.end&&p.m==='w')credit(p.s,now-p.st);setPom({m:'w',s:p.s});pomNote(null);render();return}
 setPom(p);pomNote(p.end?p:null);render()}
function pomTick(){const p=POM();if(!p.end)return;const el=$('#pomt');if(Date.now()<p.end){if(el)el.textContent=fmtPom(p);return}
 if(p.m==='w'){credit(p.s,p.end-p.st);setPom({m:'b',s:p.s});toast(`Focus done: ${S.set.pw||25} min of ${SUBJ[p.s]||'study'} added to today. Take a break.`)}else{setPom({m:'w',s:p.s});toast('Break over. Ready for the next focus session.')}
 if(!document.hidden)beep();if(ui.v==='today'&&!busyInput())render();else if(ui.v==='log')render()}
if(!READER)setInterval(pomTick,1000);

/* ---- weekly backup reminder and full backup (includes notes, writing, pictures) ---- */
async function kvKeys(pre){try{const d=await idb();return await new Promise(res=>{const q=d.transaction('kv').objectStore('kv').getAllKeys();q.onsuccess=()=>res(q.result.filter(k=>typeof k==='string'&&k.startsWith(pre)));q.onerror=()=>res([])})}catch(e){return[]}}
async function backupText(){const ink={},img={};
 for(const k of await kvKeys('ink:')){const v=await iget('kv',k).catch(()=>null);if(v&&v.st&&v.st.length)ink[k.slice(4)]=v}
 for(const k of await kvKeys('img:')){const v=await iget('kv',k).catch(()=>null);if(v&&v.b)img[k.slice(4)]={t:v.t,d:b64(v.b)}}
 const voice={};for(const k of await kvKeys('voice:')){const v=await iget('kv',k).catch(()=>null);if(v&&v.b)voice[k.slice(6)]={t:v.t,d:b64(v.b)}}
 return JSON.stringify({app:'mbbs-log',v:3,from:/iPad|Macintosh/.test(navigator.userAgent)?'iPad':NATIVE?'Android':'browser',at:Date.now(),p:S.p,v2:S.v,c:S.c,a:S.a,hl:S.hl,bm:S.bm,n:S.n,m:S.m,bx:S.bx,vn:S.vn,vl:S.vl,qb:S.qb,set:S.set,boards:await allBoards(),ink,img,voice})}
async function doBackup(msgEl){const name='mbbs-log-backup-'+today()+'.json';
 try{await saveFile(name,await backupText(),'application/json');S.set.lb=today();save();if(msgEl)msgEl.textContent='Backup saved.';
  const LN=plug('LocalNotifications');if(LN){const at=new Date();at.setDate(at.getDate()+7);at.setHours(18,0,0,0);LN.cancel({notifications:[{id:3}]}).catch(()=>{}).then(()=>LN.schedule({notifications:[{id:3,title:'Back up MBBS Log',body:'It has been a week. Save a backup so your progress is safe.',schedule:{at,allowWhileIdle:true}}]})).catch(()=>{})}
  if(ui.v==='today')render()}
 catch(x){if(msgEl)msgEl.textContent='Could not save the backup.';else toast('Could not save the backup')}}
function backupCard(){const has=Object.keys(S.p).length||Object.keys(S.n).length||Object.keys(S.hl).length;if(!has)return'';const lb=S.set.lb,ago=lb?dayDiff(lb,today()):null;if(lb&&ago<7)return'';
 return `<div class="card warn"><h2>Back up your progress</h2><p class="small" style="margin:0 0 10px">${lb?`Your last backup was ${ago} days ago.`:'You have never saved a backup.'} If this ${/iPad|Mac/.test(navigator.userAgent)?'iPad':'device'} is reset or the app is removed, your ticks, revisions, notes and writing would be lost. Save the file to Files, Drive or WhatsApp.</p><button class="btn pri" id="bkn">Save backup now</button></div>`}
async function mergeBackup(o){
 for(const [d,m] of Object.entries(o.m||{})){const c=S.m[d]||(S.m[d]={});for(const [s,v] of Object.entries(m))c[s]=Math.max(c[s]||0,v)}
 for(const [n,x] of Object.entries(o.bx||{})){const c=BX(n);Object.assign(c.hid,x.hid||{});for(const [pg,a] of Object.entries(x.ins||{})){const cur=c.ins[pg]||(c.ins[pg]=[]);for(const it of a)if(!cur.some(y=>y.id===it.id))cur.push(it)}}
 for(const [k,v] of Object.entries(o.ink||{})){const cur=await iget('kv','ink:'+k).catch(()=>null);if(!cur||!cur.st||!cur.st.length){await iput('kv','ink:'+k,v).catch(()=>{});INKC.delete(k)}}
 for(const [k,v] of Object.entries(o.img||{})){const cur=await iget('kv','img:'+k).catch(()=>null);if(!cur)await iput('kv','img:'+k,{t:v.t,b:unb64(v.d)}).catch(()=>{})}}

/* ===================== voice notes, reading colours, lecture tracker, two-device sync ===================== */
/* ---- voice notes for a question (recorded on this device, kept in the app) ---- */
const VO={rec:null,k:null,chunks:[],t0:0,audio:null,playing:null,queue:null,tm:null};
const mmss=s=>Math.floor(s/60)+':'+pad(Math.round(s%60));
function voiceRow(k){const L=S.vn[k]||[];if(!L.length)return'';
 return `<div class="vrow">${L.map(v=>`<span class="vchip ${VO.playing===v.id?'on':''}"><button data-play="${v.id}" aria-label="Play voice note">${VO.playing===v.id?'■':'▶'} ${mmss(v.d)}</button><button data-vdel="${esc(k)}|${v.id}" aria-label="Delete voice note">✕</button></span>`).join('')}</div>`}
const recLabel=k=>VO.k===k?`● Stop ${mmss((Date.now()-VO.t0)/1000)}`:'🎤 Voice';
async function recStart(k){if(VO.rec){recStop();return}
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.MediaRecorder){toast('Voice recording is not available on this device');return}
 let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){toast('Allow the microphone for MBBS Log in Settings to record');return}
 const mt=['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/aac'].find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||'';
 let r;try{r=new MediaRecorder(stream,mt?{mimeType:mt}:undefined)}catch(e){r=new MediaRecorder(stream)}
 stopVoice();VO.rec=r;VO.k=k;VO.chunks=[];VO.t0=Date.now();
 r.ondataavailable=e=>{if(e.data&&e.data.size)VO.chunks.push(e.data)};
 r.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());clearInterval(VO.tm);const type=r.mimeType||mt||'audio/mp4',blob=new Blob(VO.chunks,{type}),d=Math.max(1,Math.round((Date.now()-VO.t0)/1000)),kk=VO.k;VO.rec=null;VO.k=null;
  if(blob.size<800){toast('Too short — hold on a little longer');render();return}
  const id='v'+Date.now().toString(36)+Math.random().toString(36).slice(2,4);
  try{await iput('kv','voice:'+id,{t:type,b:await blob.arrayBuffer()});(S.vn[kk]||(S.vn[kk]=[])).push({id,d,at:Date.now()});save();toast(`Voice note saved (${mmss(d)})`)}catch(e){toast('Could not save the recording — storage is full')}
  render();if(V.k===kk)vActs()};
 r.start(1000);render();if(V.k===k)vActs();
 VO.tm=setInterval(()=>{document.querySelectorAll(`[data-rec="${CSS.escape(k)}"]`).forEach(b=>b.textContent=recLabel(k));if(Date.now()-VO.t0>5*60000)recStop()},1000)}
function recStop(){if(VO.rec&&VO.rec.state!=='inactive')VO.rec.stop()}
function stopVoice(){if(VO.audio){try{VO.audio.pause()}catch(e){}VO.audio.onended=null}VO.audio=null;VO.playing=null}
async function playVoice(id,next){if(VO.playing===id){stopVoice();VO.queue=null;render();return}stopVoice();
 const v=await iget('kv','voice:'+id).catch(()=>null);if(!v){toast('Recording not found');return}
 const url=URL.createObjectURL(new Blob([v.b],{type:v.t||'audio/mp4'})),a=new Audio(url);VO.audio=a;VO.playing=id;
 a.onended=()=>{URL.revokeObjectURL(url);VO.audio=null;VO.playing=null;if(next)next();else render()};
 a.play().catch(()=>{toast('Could not play this recording');VO.playing=null});render()}
function voiceAll(s){return allQ().filter(q=>q.s===s&&(S.vn[q.k]||[]).length).flatMap(q=>S.vn[q.k].map(v=>({k:q.k,id:v.id})))}
function playAll(s){const L=voiceAll(s);if(!L.length)return;let i=0;VO.queue=s;
 const go=()=>{if(VO.queue!==s||i>=L.length){VO.queue=null;render();if(i>=L.length)toast('Finished all voice notes');return}const it=L[i++],q=qText(it.k);if(q)toast(`${i}/${L.length} · ${q.x.slice(0,70)}`);playVoice(it.id,go)};go()}
function voiceCard(){const s=ui.sub,n=voiceAll(s).length;if(!n)return'';
 return `<div class="card" style="margin-top:16px"><h2>Voice notes · ${esc(SUBJ[s])}</h2><p class="small" style="margin:0 0 10px">${n} recording${n>1?'s':''}. Listen to all of them one after another — good for travel or a walk.</p>
 <div class="ctrl" style="margin:0">${VO.queue===s?'<button class="btn pri" id="vstop">■ Stop</button>':'<button class="btn pri" id="vall">▶ Play all</button>'}</div></div>`}

/* ---- reading colours for books: normal, sepia, night ---- */
const RMODES=['','sepia','night'];
V.rm=RMODES.includes(localStorage.getItem('mbbsRead'))?localStorage.getItem('mbbsRead'):'';
function applyRead(){const p=$('#vpage');RMODES.forEach(m=>m&&p.classList.toggle(m,V.rm===m))}
applyRead();
const RICON={'':'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
 sepia:'<svg viewBox="0 0 24 24"><path d="M4 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H4zM20 5h-4a3 3 0 0 0-3 3"/></svg>',night:'<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>'};

/* ---- video lecture list per subject ---- */
function lecCard(){const s=ui.vls??ui.sub,L=S.vl[s]||[],done=L.filter(x=>x.d).length;
 return `<div class="card" id="lec"><h2>Video lectures</h2>
 <div class="subs">${ORD.map(i=>{const l=S.vl[i]||[],d=l.filter(x=>x.d).length;return `<button data-vls="${i}" class="${i===s?'on':''}">${esc(SUBJ[i])}${l.length?` · ${Math.round(d/l.length*100)}%`:''}</button>`}).join('')}</div>
 ${L.length?`<div class="small muted">${done} of ${L.length} ${esc(SUBJ[s])} lectures watched</div><div class="bar" style="margin:6px 0 10px"><i style="width:${done/L.length*100}%"></i></div>
 <div class="lec">${L.map((x,j)=>`<div class="lrow ${x.d?'done':''}"><input type="checkbox" data-lec="${j}" ${x.d?'checked':''} aria-label="Watched"><span class="lt">${esc(x.t)}</span>${x.d?`<span class="small muted">${nice(x.d)}</span>`:''}<button class="lnk" data-lecdel="${j}" aria-label="Remove lecture">✕</button></div>`).join('')}</div>`
 :`<p class="small" style="margin:0 0 8px">Paste your ${esc(SUBJ[s])} lecture list below, one lecture per line (copy it from Marrow, PrepLadder or your notes). Tick each one when watched — it also adds to today’s video count.</p>`}
 <details ${L.length?'':'open'} style="margin-top:10px"><summary class="small" style="cursor:pointer">Add lectures to ${esc(SUBJ[s])}</summary><textarea id="lecadd" rows="5" placeholder="Heart failure&#10;Ischaemic heart disease&#10;Rheumatic fever…"></textarea>
 <div class="ctrl" style="margin:6px 0 0"><button class="btn sm pri" id="lecok">Add lectures</button>${L.length?`<button class="btn sm hot" id="lecclr">Remove all ${esc(SUBJ[s])} lectures</button>`:''}</div></details></div>`}

/* ---- merging a backup from your other device: nothing is lost on either side ---- */
const pScore=p=>p?(p.m?1e4:0)+(p.rv||[]).length*10+(p.st||0):-1;
const uniqBy=(a,f)=>{const s=new Set();return a.filter(x=>{const k=f(x);if(s.has(k))return false;s.add(k);return true})};
async function syncMerge(o){const sum={p:0,n:0,v:0,hl:0};
 for(const [k,p] of Object.entries(o.p||{})){const c=S.p[k];if(!c)sum.p++;if(pScore(p)>pScore(c))S.p[k]=p}
 Object.assign(S.c,o.c||{});
 for(const [d,a] of Object.entries(o.v2||{})){const c=S.v[d]||[];S.v[d]=Array.from({length:Math.max(c.length,a.length)},(_,i)=>Math.max(c[i]||0,a[i]||0))}
 for(const [k,a] of Object.entries(o.a||{}))if(!S.a[k])S.a[k]={f:'',pg:a.pg,n:a.n};
 for(const [k,a] of Object.entries(o.hl||{})){const c=S.hl[k]||[];const m=uniqBy([...c,...a],x=>JSON.stringify(x));sum.hl+=m.length-c.length;S.hl[k]=m}
 for(const [k,b] of Object.entries(o.bm||{}))if(!S.bm[k]||(b.t||0)>(S.bm[k].t||0))S.bm[k]=b;
 for(const [k,x] of Object.entries(o.qb||{})){const c=S.qb[k];if(!c)S.qb[k]=x;else c.r=[...new Set([...(c.r||[]),...(x.r||[])])].sort()}
 for(const [k,n] of Object.entries(o.n||{})){const c=S.n[k];if(!c){S.n[k]=n;sum.n++;continue}if(c.t===n.t)continue;
  if(c.t.includes(n.t))continue;if(n.t.includes(c.t)){S.n[k]=n;continue}S.n[k]={t:c.t+'\n\n— from my other device —\n'+n.t,d:today(),ts:Date.now()}}
 for(const [k,a] of Object.entries(o.vn||{})){const c=S.vn[k]||[];const m=uniqBy([...c,...a],x=>x.id);sum.v+=m.length-c.length;S.vn[k]=m}
 for(const [s,a] of Object.entries(o.vl||{})){const c=S.vl[s]||[];for(const x of a){const y=c.find(z=>z.t===x.t);if(!y)c.push({...x});else if(!y.d&&x.d)y.d=x.d}S.vl[s]=c}
 for(const [si,bd] of Object.entries(o.boards||{})){if(!bd||!Array.isArray(bd.pages))continue;const cur=await boardOf(+si);
  const pages=uniqBy([...cur.pages.filter(p=>p.st.length),...bd.pages.filter(p=>p.st&&p.st.length)],p=>JSON.stringify(p.st));
  BD.cache[+si]={pages:pages.length?pages:[{st:[],bg:'ruled'}]};await iput('kv','board:'+si,BD.cache[+si]).catch(()=>{})}
 for(const [k,v] of Object.entries(o.ink||{})){const cur=await iget('kv','ink:'+k).catch(()=>null);const st=uniqBy([...((cur&&cur.st)||[]),...(v.st||[])],x=>JSON.stringify(x.p));await iput('kv','ink:'+k,{st}).catch(()=>{})}
 const ink={...o.ink};delete o.ink;await mergeBackup(o);o.ink=ink;INKC.clear();
 for(const [id,v] of Object.entries(o.voice||{})){const cur=await iget('kv','voice:'+id).catch(()=>null);if(!cur)await iput('kv','voice:'+id,{t:v.t,b:unb64(v.d)}).catch(()=>{})}
 if(o.set){const keep={rem:S.set.rem,lb:S.set.lb,th:S.set.th};S.set={...o.set,...S.set,...keep};if(!S.set.ex&&o.set.ex)S.set.ex=o.set.ex}
 return sum}

/* ---- starred questions: star any question, revise them later from the Revise tab ---- */
function star(k){const was=S.qb[k];if(was)delete S.qb[k];else S.qb[k]={t:Date.now(),r:[]};save();render();vActs();
 toast(was?'Removed from starred':'Starred — find it in Revise → Starred questions',()=>{if(was)S.qb[k]=was;else delete S.qb[k];save();render();vActs()})}
function starSec(){const all=Object.entries(S.qb).map(([k,x])=>[k,x,qText(k)]).filter(a=>a[2]);if(!all.length)return `<div class="card" style="margin-top:18px"><h2>★ Starred questions</h2><p class="small" style="margin:0">Tap <b>☆ Star</b> under any question (or the star while reading its answer) to keep it here for quick revision.</p></div>`;
 const f=ui.sbs??-1,subs=ORD.filter(i=>all.some(a=>a[2].s===i)),list=all.filter(a=>f<0||a[2].s===f),t=today();
 const lastR=x=>(x.r||[]).slice(-1)[0]||'';list.sort((a,b)=>lastR(a[1]).localeCompare(lastR(b[1]))||a[1].t-b[1].t);
 return `<h2 style="margin-top:22px">★ Starred questions <span class="muted small">${all.length}</span></h2>
 <p class="small muted" style="margin:-4px 0 10px">Least recently revised first. Tap a question to open its answer, then tap Revised.</p>
 <div class="subs"><button data-sbs="-1" class="${f<0?'on':''}">All ${all.length}</button>${subs.map(i=>`<button data-sbs="${i}" class="${f===i?'on':''}">${esc(SUBJ[i])} ${all.filter(a=>a[2].s===i).length}</button>`).join('')}</div>
 ${list.map(([k,x,q])=>{const r=x.r||[],l=lastR(x);return `<div class="rv"><div><button class="t" data-open="${esc(k)}"><span class="tag">${q.t?'SN':'LQ'}</span> ${esc(q.x)}</button>
 <div class="small muted">${esc(SUBJ[q.s])} · ${r.length?`revised ${r.length}× · last ${l===t?'today':nice(l)}`:'not revised yet'}${noteOf(k)?' · has note':''}</div></div>
 <div class="acts"><button class="btn sm ${l===t?'':'pri'}" data-sok="${esc(k)}">${l===t?'Revised ✓':'Revised'}</button><button class="btn sm" data-star="${esc(k)}" aria-label="Remove star">☆ Unstar</button></div></div>`}).join('')}`}

/* ---------- events ---------- */
const main=$('#main');
main.addEventListener('click',async e=>{const a=e.target.closest('a[data-psub]');if(a)ui.psub=+a.dataset.psub;
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.open){openAns(b.dataset.open);return}
 if(b.dataset.star){star(b.dataset.star);return}
 if(b.dataset.sok){const x=S.qb[b.dataset.sok];if(x){x.r=[...(x.r||[]),today()];save();render();toast('Revised · '+x.r.length+(x.r.length>1?' times':' time'))}return}
 if(b.dataset.sbs!=null){ui.sbs=+b.dataset.sbs;render();return}
 if(b.dataset.note){ui.nk=ui.nk===b.dataset.note?null:b.dataset.note;render();const t=document.querySelector('textarea[data-nt]');if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length)}return}
 if(b.dataset.ndone){ui.nk=null;render();return}
 if(b.id==='nexp'){const m=$('#nmsg');m.textContent='Making the PDF…';b.disabled=true;
  try{const pages=await notesPdf(ui.sub),blob=await makePdf(pages);ui.pdf={s:ui.sub,pages:pages.length,blob,name:SUBJ[ui.sub].replace(/[^A-Za-z0-9]+/g,'-')+'-my-notes-'+today()+'.pdf'};render();toast('PDF ready: tap “Save / share PDF”')}
  catch(x){m.textContent='Could not make the PDF.';b.disabled=false}return}
 if(b.id==='nshare'&&ui.pdf){try{await shareBlob(ui.pdf.name,ui.pdf.blob)}catch(x){toast('Could not save the PDF')}return}
 if(b.dataset.bsr){openBookAt(b.dataset.bsr,+b.dataset.pg,norm(ui.bq||'').trim().split(' ').filter(Boolean));return}
 if(b.id==='bkn'){doBackup(null);return}
 if(b.dataset.rec){recStart(b.dataset.rec);return}
 if(b.dataset.play){VO.queue=null;playVoice(b.dataset.play);return}
 if(b.dataset.vdel){const [k,id]=b.dataset.vdel.split('|');if(!confirm('Delete this voice note?'))return;S.vn[k]=(S.vn[k]||[]).filter(v=>v.id!==id);if(!S.vn[k].length)delete S.vn[k];if(VO.playing===id)stopVoice();idel('kv','voice:'+id);save();render();return}
 if(b.id==='vall'){playAll(ui.sub);return}
 if(b.id==='vstop'){VO.queue=null;stopVoice();render();return}
 if(b.dataset.vls){ui.vls=+b.dataset.vls;render();return}
 if(b.id==='lecok'){const s=ui.vls??ui.sub,lines=$('#lecadd').value.split('\n').map(x=>x.replace(/^\s*(\d+[.)\-:]\s*|[-•*]\s*)/,'').trim()).filter(Boolean);if(!lines.length){toast('Paste at least one lecture name');return}
  const L=S.vl[s]||(S.vl[s]=[]);let n=0;for(const t of lines)if(!L.some(x=>x.t===t)){L.push({t,d:null});n++}save();render();toast(`${n} lecture${n===1?'':'s'} added to ${SUBJ[s]}`);return}
 if(b.id==='lecclr'){const s=ui.vls??ui.sub;if(!confirm('Remove all '+SUBJ[s]+' lectures from the list?'))return;delete S.vl[s];save();render();return}
 if(b.dataset.lecdel){const s=ui.vls??ui.sub,L=S.vl[s]||[];L.splice(+b.dataset.lecdel,1);save();render();return}
 if(b.id==='pomgo'||b.id==='pomp'||b.id==='pomx'){pomAct(b.id);return}
 if(b.dataset.seg){const k=b.dataset.seg,i=+b.dataset.i;ui[k]=i;ui.lim=200;if(k==='uni'){S.set.uni=i;save()}render();return}
 if(b.dataset.sub){ui.sub=+b.dataset.sub;fixTyp();ui.open.clear();ui.lim=200;ui.psub=ui.sub;render();return}
 if(b.dataset.go){ui.sub=+b.dataset.go;ui.psub=ui.sub;fixTyp();ui.open.clear();location.hash='questions';return}
 if(b.dataset.th){S.set.th=+b.dataset.th;save();render();return}
 if(b.dataset.vd){vid(+b.dataset.vd,+b.dataset.d);return}
 if(b.dataset.rv){revise(b.dataset.rv,b.dataset.ok==='1');return}
 if(b.dataset.slot){const [i,u]=b.dataset.slot.split(':').map(Number);ui.psub=i;ui.puni=u;const sel=$('#psub');if(sel)sel.value=i;document.querySelectorAll('[data-seg="puni"]').forEach(x=>x.classList.toggle('on',+x.dataset.i===u));pickBooks(i,u);return}
 if(b.id==='pfbtn'){pickBooks(ui.psub,ui.puni);return}
 if(b.dataset.fo){openBookAt(b.dataset.fo,1);return}
 if(b.dataset.bko){const i=b.dataset.bko.lastIndexOf('|'),n=b.dataset.bko.slice(0,i),pg=+b.dataset.bko.slice(i+1),hit=Object.entries(S.f).find(([id,f])=>f.n===n);
  if(hit)openBookAt(hit[0],pg);else toast('That book is not on this device. Add it in Books.');return}
 if(b.dataset.bkd){delete S.bm[b.dataset.bkd];save();render();return}
 if(b.dataset.bmf!=null){ui.bmf=+b.dataset.bmf;render();return}
 if(b.dataset.fd){if(b.dataset.sure)delFile(b.dataset.fd);else{b.dataset.sure=1;b.textContent='Tap again to delete';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='Delete'}},4000)}return}
 if(b.id==='more'){ui.lim+=200;render();return}
 if(b.id==='inst'&&installEvt){installEvt.prompt();installEvt=null;return}
 if(b.id==='ics')return ics();
 if(b.id==='remtog'){S.set.rem=S.set.rem?0:1;save();const ok=await scheduleReminder(false);if(!ok&&S.set.rem){S.set.rem=0;save();toast('Allow notifications for MBBS Log in Android settings')}render();return}
 if(b.id==='bexp'){$('#bm').textContent='Saving…';await doBackup($('#bm'));return}
 if(b.id==='bimp'){$('#impf').click();return}
});
$('#impf').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const o=JSON.parse(await f.text());if(!o.p)throw 0;
  const sum=await syncMerge(o);save();render();toast(`Merged with your other device: ${sum.p} new studied, ${sum.n} new notes, ${sum.v} voice notes. Nothing was removed.`);}
 catch(x){toast(x&&x.message?'Could not load the backup: '+x.message:'That file is not an MBBS Log backup')}});
main.addEventListener('change',e=>{const c=e.target;
 if(c.matches('input[type=checkbox][data-k]'))mark(c.dataset.k,c.checked);
 else if(c.dataset&&c.dataset.lec!=null){const s=ui.vls??ui.sub,x=(S.vl[s]||[])[+c.dataset.lec];if(!x)return;if(c.checked){x.d=today();vid(s,1)}else{const was=x.d;x.d=null;if(was===today())vid(s,-1);else{save();render()}}}
 else if(c.id==='rt'){S.set.rt=c.value;save();if(S.set.rem)scheduleReminder(true).then(()=>render())}
 else if(c.id==='psub'){ui.psub=+c.value;render()}
 else if(c.id==='exd'){S.set.ex=c.value||null;save();render()}
 else if(c.id==='pomw'){S.set.pw=+c.value;save();render()}
 else if(c.id==='bkss'){ui.bqs=+c.value;bookSearch()}

 else if(c.dataset.fs){const f=S.f[c.dataset.fs];if(f){f.s=+c.value;save();render()}}
 else if(c.dataset.fu){const f=S.f[c.dataset.fu];if(f){f.u=+c.value;save();render()}}
 else if(c.dataset.fk){const f=S.f[c.dataset.fk];if(f){f.k=c.value;save();render();toast(c.value==='a'?f.n+' is searched first':f.n+' is used after your PYQ answers')}}});
main.addEventListener('toggle',e=>{const d=e.target;if(!d.matches||!d.matches('details.ch'))return;const ci=d.dataset.ci;
 if(d.open&&!ui.open.has(ci)){ui.open.add(ci);render()}else if(!d.open)ui.open.delete(ci)},true);
let st,bst;main.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.nt){setNote(e.target.dataset.nt,e.target.value);return}
 if(e.target.id==='bks'){clearTimeout(bst);ui.bq=e.target.value;bst=setTimeout(bookSearch,500);return}
 if(e.target.id==='qs'){clearTimeout(st);st=setTimeout(()=>{ui.q=e.target.value;ui.lim=200;const pos=e.target.selectionStart;render();const n=$('#qs');n.focus();n.setSelectionRange(pos,pos)},250)}});
main.addEventListener('submit',e=>{if(e.target.id==='bksf'){e.preventDefault();clearTimeout(bst);ui.bq=$('#bks').value;$('#bks').blur();bookSearch();return}if(e.target.id!=='addf')return;e.preventDefault();const x=$('#addx').value.trim();if(!x)return;
 const id=Date.now().toString(36);S.c[id]={s:ui.sub,t:+$('#addt').value,x};save();ui.open.add('own');toast('Question added');render()});
async function ics(){const m=$('#icsm'),[h,mi]=(S.set.rt||'20:00').split(':'),now=new Date();
 const body=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MBBS study log//EN','BEGIN:VEVENT','UID:mbbs-revise-'+now.getTime()+'@studylog','DTSTAMP:'+now.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART:'+today().replace(/-/g,'')+'T'+h+mi+'00','DURATION:PT30M','RRULE:FREQ=DAILY',
  'SUMMARY:Revise studied LQs & short notes','DESCRIPTION:Open MBBS Log and clear today\'s Revise list.','BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0M','DESCRIPTION:Revision time','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
 try{await saveFile('mbbs-revision-reminder.ics',body,'text/calendar');m.textContent='Open the file to add the daily alarm to your calendar.'}catch(x){m.textContent='Could not save the reminder.'}}

/* Android back button: close the answer, then go back a tab, then leave */
{const App=plug('App');if(App)App.addListener('backButton',()=>{if(BD.open){if($('#bov').classList.contains('on'))$('#bov').classList.remove('on');else closeNB()}else if(vOn())closeV();else if(ui.v!=='today')location.hash='today';else App.exitApp()});}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&QS.length&&!busyInput())render()});

/* ---------- start ---------- */
(async()=>{
 await loadState();applyTheme();
 try{if(navigator.storage&&navigator.storage.persist)persisted=await navigator.storage.persist()}catch(e){}
 if(!READER&&!NATIVE&&'serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
 try{const d=await (await fetch('questions.json?v=2.8')).json();
  SUBJ=d.subjects;ORD=d.order||SUBJ.map((_,i)=>i);CH=d.chapters;if(!ORD.includes(ui.sub))ui.sub=ORD[0];ui.psub=ui.sub;
  for(const [k,u,c,t,x,y] of d.q){const s=CH[c][0];let q=QK.get(k);if(!q){q={k,s,t,x,ch:[-1,-1],y:[[],[]]};QK.set(k,q);QS.push(q)}if(q.ch[u]<0)q.ch[u]=c;q.y[u]=y?y.split(' '):[];}
 }catch(e){$('#main').innerHTML='<div class="empty">The question bank could not load. Close and reopen the app.</div>';return}
 if(READER){document.body.classList.add('reader');V.full=true;V.two=false;const m=/r=([^:]*):(\d+)/.exec(decodeURIComponent(location.hash));render();const fid=m&&S.f[m[1]]?m[1]:Object.keys(S.f)[0];if(fid)openBookAt(fid,m?+m[2]:1);else{showV();vMsg('No books yet.')}return}
 route();if(S.set.rem)scheduleReminder(true);
 /* finish reading any book that was interrupted */
 for(const [id,f] of Object.entries(S.f))if(f.pg&&f.tv===4){f.tv=TXV;queueHeads(id)}else if(f.pg&&f.tv===TXV&&!f.hd)queueHeads(id);
 for(const [id,f] of Object.entries(S.f))if(!f.pg||f.tv!==TXV){jobs.set(id,{n:f.n,s:f.s,u:f.u,msg:'Reading pages…',short:'Reading…',pc:60});rdQ=rdQ.then(()=>readBook(id,f))}
})();
}
