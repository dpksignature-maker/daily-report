const PROJECT='daily-report-dpk';
const ORIGINS=['https://dpksignature-maker.github.io','https://localhost','capacitor://localhost','http://localhost'];
let JWKS=null,JWKS_EXP=0;const MEM=new Map();
const b64u=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s);const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const dj=s=>JSON.parse(new TextDecoder().decode(b64u(s)));
async function keys(){if(JWKS&&Date.now()<JWKS_EXP)return JWKS;const r=await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');const j=await r.json();JWKS={};for(const k of j.keys)JWKS[k.kid]=k;JWKS_EXP=Date.now()+3600e3;return JWKS}
async function verify(tok){
  const p=tok.split('.');if(p.length!==3)throw 0;const h=dj(p[0]),c=dj(p[1]);
  if(h.alg!=='RS256')throw 0;const now=Math.floor(Date.now()/1000);
  if(c.aud!==PROJECT||c.iss!=='https://securetoken.google.com/'+PROJECT||!c.sub||c.exp<now||c.iat>now+300)throw 0;
  let K=(await keys())[h.kid];if(!K){JWKS=null;K=(await keys())[h.kid]}if(!K)throw 0;
  const key=await crypto.subtle.importKey('jwk',K,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  const ok=await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,b64u(p[2]),new TextEncoder().encode(p[0]+'.'+p[1]));if(!ok)throw 0;
  return{uid:c.sub,email:String(c.email||'').toLowerCase()};
}
async function member(tok,uid,oid){
  if(!oid||!/^[A-Za-z0-9_-]{1,64}$/.test(oid))return null;const k=uid+'|'+oid,m=MEM.get(k);if(m&&m.t>Date.now())return m.v;
  const r=await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/outlets/${oid}`,{headers:{Authorization:'Bearer '+tok}});
  let v=null;if(r.ok){const d=await r.json();v={owner:d.fields&&d.fields.owner&&d.fields.owner.stringValue===uid}}
  MEM.set(k,{v,t:Date.now()+300e3});if(MEM.size>2000)MEM.clear();return v;
}
function cors(req){const o=req.headers.get('Origin')||'';return{'Access-Control-Allow-Origin':ORIGINS.includes(o)?o:ORIGINS[0],'Access-Control-Allow-Methods':'GET,POST,PATCH,DELETE,OPTIONS','Access-Control-Allow-Headers':'Authorization,Content-Type','Access-Control-Max-Age':'86400','Vary':'Origin'}}
export default{async fetch(req,env){
  const H=cors(req);const J=(b,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{...H,'Content-Type':'application/json'}});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:H});
  const url=new URL(req.url),path=url.pathname.replace(/\/+$/,'');
  if(path===''||path==='/ping')return J({ok:true});
  const tok=(req.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'');let U;
  try{U=await verify(tok)}catch(e){return J({error:'auth'},401)}
  const row2=r=>({...JSON.parse(r.data),id:r.id});
  try{
    if(req.method==='GET'&&path==='/orders'){
      const os=(url.searchParams.get('o')||'').split(',').filter(Boolean).slice(0,20);if(!os.length)return J({error:'o'},400);
      const ok=[];for(const o of os)if(await member(tok,U.uid,o))ok.push(o);if(!ok.length)return J({error:'forbidden'},403);
      const ph=ok.map(()=>'?').join(',');const r=await env.DB.prepare(`SELECT id,data FROM orders WHERE frm IN (${ph}) OR too IN (${ph}) ORDER BY upd DESC LIMIT 1000`).bind(...ok,...ok).all();
      return J({orders:r.results.map(row2)});
    }
    if(req.method==='POST'&&path==='/orders'){
      const d=await req.json();if(!d||typeof d!=='object'||!d.from||!d.to||d.from===d.to)return J({error:'bad'},400);
      if(!await member(tok,U.uid,d.from))return J({error:'forbidden'},403);
      const id=crypto.randomUUID().replace(/-/g,'').slice(0,20),now=Date.now();const doc={...d,orderAcc:U.email,upd:now};delete doc.id;
      const s=JSON.stringify(doc);if(s.length>900000)return J({error:'too big'},413);
      await env.DB.prepare('INSERT INTO orders (id,frm,too,upd,data) VALUES (?,?,?,?,?)').bind(id,d.from,d.to,now,s).run();return J({id});
    }
    const m=path.match(/^\/orders\/([A-Za-z0-9]{6,40})$/);
    if(m){
      const r=await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(m[1]).first();if(!r)return J({error:'not found'},404);
      const a=await member(tok,U.uid,r.frm),b=await member(tok,U.uid,r.too);if(!a&&!b)return J({error:'forbidden'},403);
      if(req.method==='PATCH'){const f=await req.json();const old=JSON.parse(r.data);delete f.from;delete f.to;delete f.id;delete f.orderAcc;const now=Date.now();const doc={...old,...f,from:old.from,to:old.to,upd:now};const s=JSON.stringify(doc);if(s.length>900000)return J({error:'too big'},413);
        await env.DB.prepare('UPDATE orders SET upd=?,data=? WHERE id=?').bind(now,s,m[1]).run();return J({ok:true,order:{...doc,id:m[1]}})}
      if(req.method==='DELETE'){if(!(a&&a.owner)&&!(b&&b.owner))return J({error:'forbidden'},403);await env.DB.prepare('DELETE FROM orders WHERE id=?').bind(m[1]).run();return J({ok:true})}
      if(req.method==='GET')return J({order:row2(r)});
    }
    return J({error:'not found'},404);
  }catch(e){return J({error:'server',msg:String(e&&e.message||e).slice(0,200)},500)}
}};
