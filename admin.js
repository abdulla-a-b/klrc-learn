// KLRC learn — admin (owner and instructors)
import {initializeApp,deleteApp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,onAuthStateChanged,signOut,createUserWithEmailAndPassword} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {getFirestore,doc,getDoc,setDoc,addDoc,updateDoc,deleteDoc,collection,query,orderBy,getDocs,serverTimestamp,limit,runTransaction,writeBatch} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
const cfg={apiKey:"AIzaSyARuexwfGBi49SK8gyFMZP9doBxd1VhJ_A",authDomain:"klrc-learn.firebaseapp.com",projectId:"klrc-learn",storageBucket:"klrc-learn.firebasestorage.app",messagingSenderId:"480933565384",appId:"1:480933565384:web:41780830eb401fe5c626fd"};
const OWNER='info@mbbc.site';
const app=initializeApp(cfg),auth=getAuth(app),db=getFirestore(app);
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CO=id=>COURSES.find(c=>c.id===id);
const email=(id,v)=>`${id.toLowerCase()}-v${v}@learners.klrc.school`;
const AL='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode=()=>{const a=new Uint32Array(8);crypto.getRandomValues(a);return [...a].map(x=>AL[x%AL.length]).join('')};
let ME=null,ROLE=null,TAB='enrol',LEARNERS=[],INBOX=[],ENR=[],PENDING=null,EFILT='open';
const toast=t=>{const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),4000)};
const fmt=ts=>ts?.toDate?ts.toDate().toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'—';

async function createAuth(id,v,code){ // makes the sign-in account on a second connection so the admin stays signed in
 const a2=initializeApp(cfg,'mk'+Date.now());const au=getAuth(a2);
 try{const r=await createUserWithEmailAndPassword(au,email(id,v),code);const uid=r.user.uid;await signOut(au);return uid}finally{deleteApp(a2)}}
function waMsg(L,code){return `Welcome to KLRC learn! / কেএলআরসি লার্নে স্বাগতম!

Learner: ${L.name}
User ID: ${L.id}
Access code: ${code}

Sign in at: https://learn.klrc.school
Courses: ${L.courses.map(c=>CO(c)?.name).join(', ')}

Please keep this code private. / কোডটি গোপন রাখুন।
Help: WhatsApp 01580394344`}
function shareBox(L,code){const m=waMsg(L,code);const ph=(L.phone||'').replace(/\D/g,'').replace(/^0/,'880');
 return `<div class="panel" style="border:3px solid var(--ok)"><h3>✅ Sign-in details for ${esc(L.name)}</h3><div class="kv"><div><b style="font-size:18px">${esc(L.id)}</b><span>User ID</span></div><div><b style="font-size:18px;letter-spacing:.08em">${esc(code)}</b><span>Access code</span></div><div><b style="font-size:16px">${L.courses.length}</b><span>courses</span></div></div>
 <p class="muted" style="font-size:14px">This code is shown only now. Send it to the family, then close this box.</p><textarea class="inp" id="wam" style="min-height:170px">${esc(m)}</textarea>
 <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px"><button class="go" id="cp">Copy message</button>${ph?`<a class="go alt" target="_blank" rel="noopener" href="https://wa.me/${ph}?text=${encodeURIComponent(m)}">Open WhatsApp to ${esc(L.phone)}</a>`:''}<button class="go ghost" id="cl">Done</button></div></div>`}
function bindShare(){$('#cp').onclick=()=>{navigator.clipboard.writeText($('#wam').value).then(()=>toast('Copied'),()=>{$('#wam').select()})};$('#cl').onclick=()=>{$('#modal').innerHTML=''}}

function view(){
 if(!ME)return `<div class="signin" style="grid-template-columns:1fr"><section class="sg-form"><div class="sg-card"><a class="logo"><i>K</i><span>KLRC learn<small>Admin</small></span></a><h2>Team sign-in</h2><p class="muted">For the KLRC owner and instructors. Sign in with your Google account.</p><button class="go full" id="gsign">Sign in with Google</button><p class="muted" style="font-size:13px;margin-top:12px">A Google window opens. Choose your account there. If nothing opens, allow pop-ups for learn.klrc.school.</p><div class="err" id="err"></div></div></section></div>`;
 const nPaid=ENR.filter(x=>x.status==='paid').length,nNew=ENR.filter(x=>x.status==='new').length;
 const tabs=[['enrol','🧾 Enrolments'+(nPaid||nNew?` (${nPaid} paid · ${nNew} new)`:'')],['learners','👪 Learners'],['inbox','📥 Inbox'+(INBOX.filter(x=>!x.replied).length?` (${INBOX.filter(x=>!x.replied).length})`:'')],['courses','🎥 Live classes'],...(ROLE==='owner'?[['team','🧑‍🏫 Team'],['content','📚 Content']]:[])];
 return `<header class="top"><div class="wrap"><a class="logo"><i>K</i><span>KLRC learn<small>Admin · ${esc(ROLE)}</small></span></a><span class="sp"></span><span class="who">${esc(ME.email)}</span><button class="tbtn" id="out">Sign out</button></div></header>
 <main class="wrap" style="padding:20px 20px 60px"><nav class="steps">${tabs.map(([k,t])=>`<span class="${TAB===k?'on':''}" data-tab="${k}" style="cursor:pointer">${t}</span>`).join('')}</nav><div id="modal"></div><div id="body"></div></main>`}

async function loadLearners(){const s=await getDocs(query(collection(db,'learners'),orderBy('createdAt','desc'),limit(500)));LEARNERS=s.docs.map(d=>({id:d.id,...d.data()}))}
async function loadEnr(){const s=await getDocs(query(collection(db,'enrolments'),orderBy('ts','desc'),limit(300)));ENR=s.docs.map(d=>({_id:d.id,...d.data()}))}
async function loadInbox(){const s=await getDocs(query(collection(db,'inbox'),orderBy('ts','desc'),limit(200)));INBOX=s.docs.map(d=>({_id:d.id,...d.data()}))}
const courseChecks=(sel=[])=>`<div class="tracks">${COURSES.map(c=>`<label class="track ${sel.includes(c.id)?'on':''}" style="cursor:pointer;--a:${c.theme[0]};--c:${c.theme[2]}"><input type="checkbox" value="${c.id}" ${sel.includes(c.id)?'checked':''} style="margin-right:6px"><b style="display:inline">${esc(c.name)}</b><small class="muted" style="display:block">${esc(c.cls)}</small></label>`).join('')}</div>`;

function vLearners(){const q=($('#q')?.value||'').toLowerCase();
 const rows=LEARNERS.filter(l=>!q||(l.id+l.name+(l.phone||'')).toLowerCase().includes(q));
 return `<div class="sec" style="margin-top:0"><h2>Learners <span class="muted" style="font-size:16px">(${LEARNERS.length})</span></h2><span class="sp"></span><input class="inp" id="q" placeholder="Search name, ID or phone" style="max-width:280px;padding:10px 14px" value="${esc($('#q')?.value||'')}"><button class="go" id="add">+ Add learner</button></div>
 <div class="panel" style="overflow-x:auto"><table class="sch"><thead><tr><th>User ID</th><th>Learner</th><th>Courses</th><th>Progress</th><th>Last active</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(l=>`<tr><td><b>${esc(l.id)}</b></td><td>${esc(l.name)}<small class="muted" style="display:block">${esc(l.cls||'')} · ${esc(l.phone||'')}</small></td><td>${(l.courses||[]).map(c=>`<span class="pill blue" style="margin:2px">${esc(CO(c)?.name||c)}</span>`).join('')}</td><td>${l.summary?`${l.summary.cr_}/${l.summary.tot} credits · ${l.summary.un} lessons`:'—'}</td><td>${fmt(l.lastActive)}</td><td>${l.active===false?'<span class="pill">Paused</span>':'<span class="pill ok">Active</span>'}</td><td style="white-space:nowrap"><button class="tbtn" data-view="${l.id}">View</button> <button class="tbtn" data-edit="${l.id}">Courses</button> <button class="tbtn" data-reset="${l.id}">New code</button> <button class="tbtn" data-pause="${l.id}">${l.active===false?'Resume':'Pause'}</button></td></tr>`).join('')||'<tr><td colspan="7" class="muted">No learners yet. Click “Add learner”.</td></tr>'}</tbody></table></div>`}
function addForm(p={}){return `<div class="panel"><h3>${p.ref?'Approve enrolment '+esc(p.ref)+' and create login':'Add a learner (after payment is confirmed)'}</h3><div class="two"><div><label class="f">Learner name</label><input class="inp" id="an" value="${esc(p.student||'')}"></div><div><label class="f">Class</label><input class="inp" id="ac" placeholder="e.g. Class 4" value="${p.cls?esc((p.cls==='KG'?'':'Class ')+p.cls):''}"></div></div><label class="f">Parent WhatsApp number</label><input class="inp" id="ap" placeholder="01XXXXXXXXX" value="${esc(p.phone||'')}"><label class="f">Paid courses</label>${courseChecks(p.courses||[])}<div style="display:flex;gap:10px"><button class="go" id="asave">Create User ID and code</button><button class="go ghost" id="acancel">Cancel</button></div><div class="err" id="aerr"></div></div>`}
async function createLearner(){const name=$('#an').value.trim(),cls=$('#ac').value.trim(),phone=$('#ap').value.trim();const courses=$$('#modal input[type=checkbox]:checked').map(x=>x.value);
 if(!name||!courses.length){$('#aerr').textContent='Please add the name and at least one course.';return}
 $('#asave').disabled=true;$('#aerr').textContent='Creating…';
 try{const yy=String(new Date().getFullYear()).slice(2);
  const n=await runTransaction(db,async t=>{const r=doc(db,'meta','counter');const s=await t.get(r);const v=(s.exists()?s.data().n:100)+1;t.set(r,{n:v});return v});
  const id=`KLRC-${yy}-${String(n).padStart(4,'0')}`,code=newCode();const uid=await createAuth(id,1,code);
  const b=writeBatch(db);b.set(doc(db,'learners',id),{uid,name,cls,phone,courses,active:true,v:1,createdAt:serverTimestamp(),createdBy:ME.email,...(PENDING?{enrolment:PENDING}:{})});if(PENDING)b.update(doc(db,'enrolments',PENDING),{status:'approved',lid:id,approvedBy:ME.email,approvedTs:serverTimestamp()});b.set(doc(db,'uids',uid),{lid:id});b.set(doc(db,'ids',id),{v:1});await b.commit();
  PENDING=null;await Promise.all([loadLearners(),loadEnr()]);$('#app').innerHTML=view();bindTop();await draw();$('#modal').innerHTML=shareBox({id,name,phone,courses},code);bindShare();window.scrollTo(0,0)}
 catch(e){console.error(e);$('#asave').disabled=false;$('#aerr').textContent='Could not create: '+(e.code||e.message)}}
async function resetCode(id){const l=LEARNERS.find(x=>x.id===id);if(!l)return;
 $('#modal').innerHTML=`<div class="panel"><h3>Give ${esc(l.name)} a new access code?</h3><p>The old code will stop working. Progress is kept.</p><button class="go" id="rok">Yes, make a new code</button> <button class="go ghost" id="rno">Cancel</button></div>`;
 $('#rno').onclick=()=>$('#modal').innerHTML='';$('#rok').onclick=async()=>{$('#rok').disabled=true;try{const v=(l.v||1)+1,code=newCode();const uid=await createAuth(id,v,code);const b=writeBatch(db);b.update(doc(db,'learners',id),{uid,v});b.set(doc(db,'uids',uid),{lid:id});if(l.uid)b.delete(doc(db,'uids',l.uid));b.set(doc(db,'ids',id),{v});await b.commit();await loadLearners();draw();$('#modal').innerHTML=shareBox({...l,id},code);bindShare()}catch(e){toast('Could not reset: '+(e.code||e.message));$('#rok').disabled=false}}}
async function editCourses(id){const l=LEARNERS.find(x=>x.id===id);$('#modal').innerHTML=`<div class="panel"><h3>Courses for ${esc(l.name)} (${esc(id)})</h3>${courseChecks(l.courses||[])}<button class="go" id="esave">Save</button> <button class="go ghost" id="ecancel">Cancel</button></div>`;
 $('#ecancel').onclick=()=>$('#modal').innerHTML='';$('#esave').onclick=async()=>{const courses=$$('#modal input:checked').map(x=>x.value);await updateDoc(doc(db,'learners',id),{courses});await loadLearners();$('#modal').innerHTML='';draw();toast('Courses saved')}}
async function viewLearner(id){const l=LEARNERS.find(x=>x.id===id);const s=await getDocs(collection(db,'learners',id,'progress'));const P={};s.docs.forEach(d=>P[d.id]=d.data());
 $('#modal').innerHTML=`<div class="panel"><div class="sec" style="margin:0 0 10px"><h3>${esc(l.name)} · ${esc(id)}</h3><span class="sp"></span><button class="go ghost" id="vclose">Close</button></div><div class="rep">${(l.courses||[]).map(c=>{const C=CO(c),p=P[c]||{done:{},work:{},live:{}};const done=Object.keys(p.done||{}).length;return `<div class="panel" style="--a:${C.theme[0]};--c:${C.theme[2]}"><b>${esc(C.name)}</b><div class="prog" style="margin:8px 0"><i style="width:${done/C.units.length*100}%"></i></div><small class="muted">${done}/${C.units.length} lessons · ${Object.keys(p.live||{}).length} live classes</small><ol style="font-size:14px;padding-left:18px">${C.units.map((u,i)=>{const w=(p.work||{})[i]||{};return `<li>${p.done&&p.done[i]?'✅':'⬜'} ${esc(u.t)}${w.words||w.reflect||w.note?` — <i>“${esc((w.words||w.reflect||w.note).slice(0,90))}”</i>`:''}${w.draw?` <img src="${w.draw}" style="height:34px;vertical-align:middle;border-radius:6px">`:''}</li>`}).join('')}</ol></div>`}).join('')}</div></div>`;$('#vclose').onclick=()=>$('#modal').innerHTML='';window.scrollTo(0,0)}

function vEnrol(){const F={open:x=>x.status==='new'||x.status==='paid',paid:x=>x.status==='paid',approved:x=>x.status==='approved',rejected:x=>x.status==='rejected',all:()=>true};const L=ENR.filter(F[EFILT]);
 const pill=s=>s==='paid'?'<span class="pill wait">💰 Paid – check TrxID</span>':s==='new'?'<span class="pill blue">New – confirm fee</span>':s==='approved'?'<span class="pill ok">✓ Approved</span>':'<span class="pill">Not paid</span>';
 const wa=x=>{const ph=(x.phone||'').replace(/\D/g,'').replace(/^0/,'880');const m=`Assalamu alaikum ${x.parent}, thank you for enrolling ${x.student} (ref ${x.ref}) in KLRC learn: ${(x.courses||[]).map(c=>CO(c)?.name).join(', ')}. `;return `https://wa.me/${ph}?text=${encodeURIComponent(m)}`};
 return `<div class="sec" style="margin-top:0"><h2>Enrolments</h2><span class="muted">From klrc.school/enrol.html. Check the TrxID in your bKash/Nagad/Rocket/bank app, then approve.</span></div>
 <nav class="steps" style="margin:0 0 14px">${[['open','Open'],['paid','Paid'],['approved','Approved'],['rejected','Not paid'],['all','All']].map(([k,t])=>`<span class="${EFILT===k?'on':''}" data-ef="${k}" style="cursor:pointer">${t} (${ENR.filter(F[k]).length})</span>`).join('')}</nav>
 ${L.map(x=>`<div class="panel" style="margin-bottom:12px"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><b style="font-size:18px">${esc(x.student)}</b><span class="muted">Class ${esc(x.cls)}</span><span class="pill">${esc(x.ref)}</span>${pill(x.status)}<span class="sp"></span><small class="muted">${fmt(x.ts)}</small></div>
 <div class="kv" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"><div><b style="font-size:15px">${esc(x.parent)}</b><span>Parent</span></div><div><b style="font-size:15px">${esc(x.phone)}</b><span>WhatsApp · ${esc(x.district||'')}</span></div><div><b style="font-size:15px">${esc(x.pay)}</b><span>Payment method</span></div><div><b style="font-size:15px">${x.trx?esc(x.trx):'—'}</b><span>TrxID${x.amount?' · ৳'+esc(x.amount):''}</span></div></div>
 <div>${(x.courses||[]).map(c=>`<span class="pill blue" style="margin:2px">${esc(CO(c)?.name||c)}</span>`).join('')}</div>${x.lid?`<p class="muted" style="margin:8px 0 0">Login created: <b>${esc(x.lid)}</b></p>`:''}
 <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">${x.status!=='approved'?`<button class="go" data-appr="${x._id}">✓ Approve and create login</button>`:''}<a class="go alt" target="_blank" rel="noopener" href="${wa(x)}">WhatsApp parent</a>${x.status==='new'||x.status==='paid'?`<button class="go ghost" data-rej="${x._id}">Mark not paid</button>`:''}</div></div>`).join('')||'<p class="muted">Nothing here yet.</p>'}`}
function vInbox(){return `<div class="sec" style="margin-top:0"><h2>Inbox</h2><span class="muted">Homework, mentor notes and questions from learners</span></div>${INBOX.map(m=>`<div class="panel" style="margin-bottom:12px;${m.replied?'opacity:.7':''}"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><b>${esc(m.name)}</b><span class="muted">${esc(m.lid)}</span><span class="pill blue">${esc(CO(m.course)?.name||m.course)}</span><span class="pill ${m.kind==='hw'?'wait':''}">${m.kind==='hw'?'Homework':m.kind==='note'?'Mentor note':'Question'}${m.unit!=null?' · lesson '+(m.unit+1):''}</span>${m.replied?'<span class="pill ok">Replied</span>':''}<span class="sp"></span><small class="muted">${fmt(m.ts)}</small></div><p style="margin:10px 0">${esc(m.t)}</p><div style="display:flex;gap:8px"><textarea class="inp" data-rt="${m._id}" style="min-height:56px" placeholder="Reply to ${esc(m.name)}…"></textarea><button class="go" data-reply="${m._id}">Send</button></div></div>`).join('')||'<p class="muted">No messages yet.</p>'}`}
async function reply(id){const m=INBOX.find(x=>x._id===id),t=$(`[data-rt="${id}"]`).value.trim();if(!t)return;
 try{await addDoc(collection(db,'learners',m.lid,'msgs'),{from:'instructor',t,course:m.course,unit:m.unit??null,kind:'reply',ts:serverTimestamp(),by:ME.email,byName:ME.displayName||'Instructor'});await updateDoc(doc(db,'inbox',id),{replied:true,repliedBy:ME.email});m.replied=true;draw();toast('Reply sent')}catch(e){toast('Could not send: '+(e.code||e.message))}}

async function vCourses(){const S={};await Promise.all(COURSES.map(async c=>{const s=await getDoc(doc(db,'courses',c.id));S[c.id]=s.exists()?s.data():{}}));
 return `<div class="sec" style="margin-top:0"><h2>Live classes</h2><span class="muted">Learners see these on the “With instructor” tab. Paste a Google Meet or Zoom link.</span></div><div class="rep">${COURSES.map(c=>{const s={...c.live,...S[c.id]};return `<div class="panel" style="--a:${c.theme[0]};--c:${c.theme[2]}"><b>${esc(c.name)}</b> <span class="muted">${esc(c.cls)}</span><label class="f">Class link</label><input class="inp" data-k="link" data-c="${c.id}" value="${esc(s.link||'')}" placeholder="https://meet.google.com/…"><div class="two" style="gap:10px"><div><label class="f">Day</label><input class="inp" data-k="d" data-c="${c.id}" value="${esc(s.d)}"></div><div><label class="f">Time</label><input class="inp" data-k="t" data-c="${c.id}" value="${esc(s.t)}"></div></div><div class="two" style="gap:10px"><div><label class="f">Day (Bangla)</label><input class="inp" data-k="db" data-c="${c.id}" value="${esc(s.db)}"></div><div><label class="f">Instructor name</label><input class="inp" data-k="instructor" data-c="${c.id}" value="${esc(s.instructor||'')}"></div></div><button class="go" style="margin-top:12px" data-savec="${c.id}">Save</button></div>`}).join('')}</div>`}
async function saveCourse(cid){const o={};$$(`[data-c="${cid}"]`).forEach(i=>o[i.dataset.k]=i.value.trim());await setDoc(doc(db,'courses',cid),o,{merge:true});toast('Saved')}

async function vTeam(){const s=await getDocs(collection(db,'admins'));const A=s.docs.map(d=>({email:d.id,...d.data()}));
 return `<div class="sec" style="margin-top:0"><h2>Team</h2><span class="muted">People who can open this admin page with their Google account</span></div><div class="panel"><table class="sch"><tr><th>Email</th><th>Name</th><th>Role</th><th></th></tr><tr><td>${OWNER}</td><td>Owner</td><td>owner</td><td></td></tr>${A.map(a=>`<tr><td>${esc(a.email)}</td><td>${esc(a.name||'')}</td><td>${esc(a.role||'instructor')}</td><td><button class="tbtn" data-rm="${esc(a.email)}">Remove</button></td></tr>`).join('')}</table><div class="two" style="margin-top:14px"><input class="inp" id="te" placeholder="instructor@gmail.com"><input class="inp" id="tn" placeholder="Name shown to learners"></div><button class="go" id="tadd" style="margin-top:10px">Add instructor</button></div>`}

function vContent(){return `<div class="sec" style="margin-top:0"><h2>Course content</h2></div><div class="panel"><p>Upload the KLRC course content file (content.json). Lessons are stored in the locked database and only open for enrolled learners.</p><input type="file" id="cf" accept=".json,application/json"><div class="err" id="cerr"></div><div id="cstat"></div></div>`}
async function publishContent(f){const txt=await f.text();let J;try{J=JSON.parse(txt)}catch(e){$('#cerr').textContent='Not a valid content file.';return}
 const ids=Object.keys(J).filter(k=>CO(k));let n=0;for(const k of ids){await setDoc(doc(db,'content',k),{units:J[k].units,updatedAt:serverTimestamp()});n++;$('#cstat').textContent=`Published ${n}/${ids.length}: ${CO(k).name}`}
 $('#cstat').innerHTML=`<p class="note">✅ Published content for ${n} courses.</p>`}

async function draw(){const b=$('#body');if(!b)return;
 if(TAB==='enrol')b.innerHTML=vEnrol();else if(TAB==='learners')b.innerHTML=vLearners();else if(TAB==='inbox')b.innerHTML=vInbox();else if(TAB==='courses')b.innerHTML=await vCourses();else if(TAB==='team')b.innerHTML=await vTeam();else b.innerHTML=vContent();
 $$('[data-tab]').forEach(t=>t.onclick=()=>{TAB=t.dataset.tab;$('#app').innerHTML=view();bindTop();draw()});
 const q=$('#q');if(q)q.oninput=()=>{const p=q.selectionStart;b.innerHTML=vLearners();draw2();const q2=$('#q');q2.focus();q2.setSelectionRange(p,p)};draw2()}
function draw2(){
 $$('[data-ef]').forEach(x=>x.onclick=()=>{EFILT=x.dataset.ef;draw()});
 $$('[data-appr]').forEach(x=>x.onclick=()=>{const e=ENR.find(y=>y._id===x.dataset.appr);PENDING=e._id;$('#modal').innerHTML=addForm(e);$$('#modal .track input').forEach(i=>i.onchange=()=>i.parentElement.classList.toggle('on',i.checked));$('#asave').onclick=createLearner;$('#acancel').onclick=()=>{PENDING=null;$('#modal').innerHTML=''};window.scrollTo(0,0)});
 $$('[data-rej]').forEach(x=>x.onclick=async()=>{await updateDoc(doc(db,'enrolments',x.dataset.rej),{status:'rejected',rejectedBy:ME.email});await loadEnr();$('#app').innerHTML=view();bindTop();draw();toast('Marked as not paid')});
 const ad=$('#add');if(ad)ad.onclick=()=>{PENDING=null;$('#modal').innerHTML=addForm();$$('#modal .track input').forEach(i=>i.onchange=()=>i.parentElement.classList.toggle('on',i.checked));$('#asave').onclick=createLearner;$('#acancel').onclick=()=>$('#modal').innerHTML=''};
 $$('[data-reset]').forEach(x=>x.onclick=()=>resetCode(x.dataset.reset));$$('[data-edit]').forEach(x=>x.onclick=()=>{editCourses(x.dataset.edit);setTimeout(()=>$$('#modal .track input').forEach(i=>i.onchange=()=>i.parentElement.classList.toggle('on',i.checked)),0)});
 $$('[data-view]').forEach(x=>x.onclick=()=>viewLearner(x.dataset.view));
 $$('[data-pause]').forEach(x=>x.onclick=async()=>{const l=LEARNERS.find(y=>y.id===x.dataset.pause);await updateDoc(doc(db,'learners',l.id),{active:l.active===false});await loadLearners();draw()});
 $$('[data-reply]').forEach(x=>x.onclick=()=>reply(x.dataset.reply));
 $$('[data-savec]').forEach(x=>x.onclick=()=>saveCourse(x.dataset.savec));
 const ta=$('#tadd');if(ta)ta.onclick=async()=>{const e=$('#te').value.trim().toLowerCase();if(!e.includes('@'))return;await setDoc(doc(db,'admins',e),{role:'instructor',name:$('#tn').value.trim(),addedBy:ME.email});draw();toast('Instructor added')};
 $$('[data-rm]').forEach(x=>x.onclick=async()=>{await deleteDoc(doc(db,'admins',x.dataset.rm));draw()});
 const cf=$('#cf');if(cf)cf.onchange=()=>cf.files[0]&&publishContent(cf.files[0])}
function bindTop(){const o=$('#out');if(o)o.onclick=()=>signOut(auth);const g=$('#gsign');if(g)g.onclick=async()=>{try{await signInWithPopup(auth,new GoogleAuthProvider())}catch(e){$('#err').textContent=e.code==='auth/popup-blocked'?'Your browser blocked the pop-up. Allow pop-ups for learn.klrc.school and try again.':(e.code||e.message)}}}
onAuthStateChanged(auth,async u=>{ME=null;ROLE=null;
 if(u&&!u.isAnonymous&&u.emailVerified){const e=u.email.toLowerCase();if(e===OWNER)ROLE='owner';else{try{const s=await getDoc(doc(db,'admins',e));if(s.exists())ROLE=s.data().role||'instructor'}catch(x){}}
  if(ROLE){ME=u;try{await Promise.all([loadLearners(),loadInbox(),loadEnr()])}catch(x){console.error(x);toast('Could not load data: '+(x.code||x.message))}}
  else{await signOut(auth);$('#app').innerHTML=view();bindTop();$('#err').textContent=`${e} is not on the KLRC team list. Ask the owner to add you.`;return}}
 $('#app').innerHTML=view();bindTop();if(ME)draw()});
