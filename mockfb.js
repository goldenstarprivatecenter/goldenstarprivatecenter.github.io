(function(){
const store={}; const L=[];
const C=n=>store[n]||(store[n]=new Map());
const clone=o=>JSON.parse(JSON.stringify(o));
let ac=0; const nid=()=>'auto'+(++ac)+Math.random().toString(36).slice(2,6);
const snapOf=(c,id)=>{const d=C(c).get(id);return{id,exists:d!==undefined,data:()=>d===undefined?undefined:clone(d),ref:docRef(c,id)}};
function notify(c,id){L.slice().forEach(l=>{ if(l.c===c&&(l.id===undefined||l.id===id)) l.run() })}
function docRef(c,id){return{id,path:c+'/'+id,
 get:async()=>snapOf(c,id),
 set:async(d,o)=>{d=clone(d);const cur=C(c).get(id);C(c).set(id,o&&o.merge&&cur?{...cur,...d}:d);notify(c,id)},
 delete:async()=>{C(c).delete(id);notify(c,id)},
 update:async d=>{const cur=C(c).get(id);if(!cur)throw new Error('no doc');C(c).set(id,{...cur,...clone(d)});notify(c,id)},
 onSnapshot(cb){const l={c,id,run:()=>cb(snapOf(c,id))};L.push(l);setTimeout(l.run,0);return()=>{}}}}
function match(d,f,op,v){const x=d[f];if(op=='==')return x===v;if(op=='>=')return x>=v;if(op=='<=')return x<=v;if(op=='in')return v.includes(x);throw new Error('op '+op)}
function query(c,wh=[],ord=null,lim=0){const run=()=>{let a=[...C(c).entries()].filter(([id,d])=>wh.every(w=>match(d,...w)));if(ord){a.sort((x,y)=>String(x[1][ord[0]]).localeCompare(String(y[1][ord[0]]))*(ord[1]=='desc'?-1:1))}if(lim)a=a.slice(0,lim);return a};
 const mk=a=>({docs:a.map(([id,d])=>({id,data:()=>clone(d),ref:docRef(c,id)})),size:a.length});
 return{where:(f,op,v)=>query(c,[...wh,[f,op,v]],ord,lim),orderBy:(f,d)=>query(c,wh,[f,d],lim),limit:n=>query(c,wh,ord,n),
 get:async()=>mk(run()),
 onSnapshot(cb){const l={c,run:()=>cb(mk(run()))};L.push(l);setTimeout(l.run,0);return()=>{}}}}
const col=c=>({...query(c),doc:id=>docRef(c,id||nid()),add:async d=>{const id=nid();await docRef(c,id).set(d);return{id}}});
const fsx=()=>({collection:col,enablePersistence:async()=>{},batch(){const ops=[];return{set:(r,d,o)=>{ops.push(()=>r.set(d,o))},delete:r=>{ops.push(()=>r.delete())},commit:async()=>{for(const o of ops)await o()}}}});
fsx.FieldValue={serverTimestamp:()=>new Date().toISOString()};
C('users').set('u1',{name:'টেস্ট',email:'t@coaching.local',role:window.__ROLE||'admin',studentId:window.__SID||'',staffId:window.__STAFF||'',mustChange:!!window.__MUST,active:true});
Object.entries(window.__INIT||{}).forEach(([c,m])=>Object.entries(m).forEach(([id,d])=>C(c).set(id,d)));
let uc=0;const emails={};
const authObj={currentUser:{uid:'u1',updatePassword:async p=>{window.__pwSet=p}},onAuthStateChanged(cb){if(window.__NOAUTH)return;setTimeout(()=>cb({uid:'u1',email:'admin@coaching.local'}),0)},signOut:async()=>{},signInWithEmailAndPassword:async(e,p)=>{window.__signin=e},createUserWithEmailAndPassword:async(e,p)=>{if(emails[e])throw{code:'auth/email-already-in-use',message:'dup'};emails[e]=1;(window.__created=window.__created||[]).push([e,p]);return{user:{uid:'nu'+(++uc)}}},sendPasswordResetEmail:async()=>{}};
window.firebase={initializeApp:(c,n)=>n?{auth:()=>authObj,delete:()=>{}}:{},auth:()=>authObj,firestore:fsx};
window.__store=store;
})();
