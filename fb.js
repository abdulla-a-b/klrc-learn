// KLRC learn — connection to the online database (Firebase)
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {getAuth,signInWithEmailAndPassword,onAuthStateChanged,signOut,setPersistence,browserLocalPersistence} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {getFirestore,doc,getDoc,setDoc,addDoc,collection,query,orderBy,getDocs,updateDoc,serverTimestamp,limit} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
const cfg={apiKey:"AIzaSyARuexwfGBi49SK8gyFMZP9doBxd1VhJ_A",authDomain:"klrc-learn.firebaseapp.com",projectId:"klrc-learn",storageBucket:"klrc-learn.firebasestorage.app",messagingSenderId:"480933565384",appId:"1:480933565384:web:41780830eb401fe5c626fd"};
const app=initializeApp(cfg),auth=getAuth(app),db=getFirestore(app);
setPersistence(auth,browserLocalPersistence).catch(()=>{});
const email=(id,v)=>`${id.toLowerCase()}-v${v}@learners.klrc.school`;
let LID=null,AP=false;const PREVIEW=new URLSearchParams(location.search).has('preview');window.PREVIEW=PREVIEW;
window.FB={
 async login(id,code){
  const s=await getDoc(doc(db,'ids',id));if(!s.exists())throw {code:'no-id'};
  await signInWithEmailAndPassword(auth,email(id,s.data().v||1),code);
 },
 logout:()=>AP?(location.href='admin.html',Promise.resolve()):signOut(auth),
 onUser(cb){onAuthStateChanged(auth,async u=>{
  if(!u){LID=null;AP=false;return cb(null)}
  try{
   if(!(u.email||'').endsWith('@learners.klrc.school')){
    if(!PREVIEW)return cb(null,'');
    const ids=COURSES.map(c=>c.id),content={},settings={};
    await Promise.all(ids.map(async c=>{const [a,s]=await Promise.all([getDoc(doc(db,'content',c)),getDoc(doc(db,'courses',c))]);if(a.exists())content[c]=a.data();if(s.exists())settings[c]=s.data()}));
    AP=true;return cb({me:{id:'PREVIEW',name:'Admin preview',cls:u.email,courses:ids},content,prog:{},settings,msgs:[],preview:true});
   }
   const m=await getDoc(doc(db,'uids',u.uid));if(!m.exists()){await signOut(auth);return cb(null,'no-learner')}
   LID=m.data().lid;const L=await getDoc(doc(db,'learners',LID));const d=L.data();
   if(!d||d.active===false||d.uid!==u.uid){await signOut(auth);return cb(null,'inactive')}
   const modes=d.modes||{};const me={id:LID,name:d.name,cls:d.cls,courses:d.courses||[],modes};
   const content={},prog={},settings={};
   await Promise.all(me.courses.map(async c=>{
    const [a,b,s]=await Promise.all([getDoc(doc(db,'content',c)),getDoc(doc(db,'learners',LID,'progress',c)),modes[c]==='self'?Promise.resolve({exists:()=>false}):getDoc(doc(db,'courses',c))]);
    if(a.exists())content[c]=a.data();if(b.exists())prog[c]=b.data();if(s.exists())settings[c]=s.data()}));
   const ms=await getDocs(query(collection(db,'learners',LID,'msgs'),orderBy('ts','asc'),limit(300)));
   const msgs=ms.docs.map(x=>({id:x.id,...x.data(),ts:x.data().ts?.toMillis?.()||Date.now()}));
   cb({me,content,prog,settings,msgs});
  }catch(e){console.error(e);cb(null,'error')}
 })},
 saveProg:(c,data)=>AP?Promise.resolve():setDoc(doc(db,'learners',LID,'progress',c),data),
 saveSummary:(summary)=>AP?Promise.resolve():updateDoc(doc(db,'learners',LID),{summary,lastActive:serverTimestamp()}),
 async sendMsg(m,name){if(AP)return;
  const r={...m,from:'learner',ts:serverTimestamp()};
  await addDoc(collection(db,'learners',LID,'msgs'),r);
  await addDoc(collection(db,'inbox'),{...m,lid:LID,name,ts:serverTimestamp(),replied:false});
 },
 async refreshMsgs(){if(AP)return [];const ms=await getDocs(query(collection(db,'learners',LID,'msgs'),orderBy('ts','asc'),limit(300)));return ms.docs.map(x=>({id:x.id,...x.data(),ts:x.data().ts?.toMillis?.()||Date.now()}))}
};
window.dispatchEvent(new Event('fb-ready'));
