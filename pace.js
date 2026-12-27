/* KLRC learn — self-study pace (shared by the learner app and admin) */
const DAY=864e5;
/* plan length in weeks: path courses use their last "Week N"; others are one lesson a week */
const PACE_WEEKS=c=>{if(c.weeks)return c.weeks;let m=0;c.units.forEach(u=>{const x=String(u.wk||'').match(/(\d+)\s*$/);if(x)m=Math.max(m,+x[1])});return m||c.units.length};
/* p = {d: lessons done, s: start date YYYY-MM-DD, f: finish date or null} */
function paceState(c,p,now){now=now||Date.now();const W=PACE_WEEKS(c),n=c.units.length;
 if(!p||!p.s)return {k:'new',W,n,d:0};
 const s=Date.parse(p.s+'T00:00:00'),end=s+W*7*DAY,d=p.d||0;
 const R={W,n,d,end:new Date(end-DAY).toISOString().slice(0,10)};
 if(d>=n){const f=p.f?Date.parse(p.f+'T00:00:00'):now;return {...R,k:f<end?'won':'done'}}
 if(now>=end)return {...R,k:'late',left:0,need:n-d};
 const exp=Math.min(n,Math.floor(n*(now-s)/(end-s))),left=Math.max(1,Math.ceil((end-now)/(7*DAY)));
 const rem=n-d,r=Math.ceil(rem/left),ev=Math.max(1,Math.floor(left/rem));
 return {...R,k:d>exp?'ahead':d===exp?'on':'behind',left,exp,need:r,every:r>1?1:ev};
}
const PACE_LOOK={new:['#64748b','#f1f5f9','⏱️'],ahead:['#0f9d76','#e6f8f1','🚀'],on:['#0f9d76','#e6f8f1','🟢'],behind:['#b45309','#fff7e6','💪'],late:['#7c3aed','#f5efff','🌱'],won:['#b45309','#fff6d6','⭐'],done:['#0369a1','#e6f6fd','🏅']};
const MEN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],MBN=['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
const fmtEN=d=>{const [y,m,x]=d.split('-');return +x+' '+MEN[m-1]+' '+y};
const fmtBN=d=>{const [y,m,x]=d.split('-');return _bn(+x)+' '+MBN[m-1]+' '+_bn(y)};
const _bn=n=>String(n).replace(/\d/g,x=>'০১২৩৪৫৬৭৮৯'[x]);
/* catch-up pace as words */
const planEN=P=>P.need>1?P.need+' lessons a week':P.every>1?'one lesson every '+P.every+' weeks':'one lesson a week';
const planBN=P=>P.need>1?'সপ্তাহে '+_bn(P.need)+'টি পাঠ':P.every>1?'প্রতি '+_bn(P.every)+' সপ্তাহে একটি পাঠ':'সপ্তাহে একটি পাঠ';
/* who: 'kid' (learner app), 'parent' (parent report) — returns [title,text] pairs in EN and BN */
function paceText(c,P,who){const n=P.n,d=P.d,W=P.W,left=P.left,need=P.need,par=who==='parent';
 const lw=(e,b)=>[e,b];
 switch(P.k){
 case 'new':return {t:lw('Your plan: '+W+' weeks','তোমার পরিকল্পনা: '+_bn(W)+' সপ্তাহ'),x:par?lw('The '+W+'-week plan starts when your child opens the first lesson. Sit together for the first one.','প্রথম পাঠ খুললেই '+_bn(W)+' সপ্তাহের পরিকল্পনা শুরু হবে। প্রথম পাঠটি একসাথে বসে করুন।'):lw('Finish all '+n+' lessons in '+W+' weeks. Your clock starts with your first lesson.',_bn(W)+' সপ্তাহে '+_bn(n)+'টি পাঠ শেষ করো। প্রথম পাঠ খুললেই সময় শুরু।')};
 case 'ahead':return {t:lw('Great pace! Ahead of plan','দারুণ গতি! পরিকল্পনার চেয়ে এগিয়ে'),x:par?lw(d+' of '+n+' lessons done, '+left+' weeks left. Tell your child you are proud of the steady effort.',_bn(n)+'টির মধ্যে '+_bn(d)+'টি পাঠ শেষ, আর '+_bn(left)+' সপ্তাহ বাকি। নিয়মিত চেষ্টার জন্য সন্তানকে বলুন আপনি গর্বিত।'):lw(d+' of '+n+' done, '+left+' weeks left. Your steady effort is paying off!',_bn(n)+'টির মধ্যে '+_bn(d)+'টি শেষ, আর '+_bn(left)+' সপ্তাহ বাকি। তোমার নিয়মিত চেষ্টা কাজে দিচ্ছে!')};
 case 'on':return {t:lw('On track! Keep going','ঠিক পথে আছো! চালিয়ে যাও'),x:par?lw(d+' of '+n+' lessons done, '+left+' weeks left. One lesson this week keeps the plan on time.',_bn(n)+'টির মধ্যে '+_bn(d)+'টি পাঠ শেষ, আর '+_bn(left)+' সপ্তাহ বাকি। এই সপ্তাহে একটি পাঠ করলেই সময়মতো থাকবে।'):lw(d+' of '+n+' done, '+left+' weeks left. One lesson this week keeps you on time.',_bn(n)+'টির মধ্যে '+_bn(d)+'টি শেষ, আর '+_bn(left)+' সপ্তাহ বাকি। এই সপ্তাহে একটি পাঠ করলেই সময়মতো থাকবে।')};
 case 'behind':return {t:lw("Let's catch up",'চলো এগিয়ে যাই'),x:par?lw(d+' of '+n+' lessons done, '+left+' weeks left. Just '+planEN(P)+' from now finishes on time. A short session together helps a lot.',_bn(n)+'টির মধ্যে '+_bn(d)+'টি পাঠ শেষ, আর '+_bn(left)+' সপ্তাহ বাকি। এখন থেকে '+planBN(P)+' করলেই সময়মতো শেষ হবে। একসাথে অল্প সময় বসলেই অনেক সাহায্য হয়।'):lw(left+' weeks left. Just '+planEN(P)+' from now and you finish on time. You can do it!','আর '+_bn(left)+' সপ্তাহ বাকি। এখন থেকে '+planBN(P)+' করলেই সময়মতো শেষ। তুমি পারবে!')};
 case 'late':return {t:lw("Don't give up! Every lesson counts",'হাল ছেড়ো না! প্রতিটি পাঠই গুরুত্বপূর্ণ'),x:par?lw('The '+W+'-week target has passed, but the credits and certificate are still waiting ('+d+' of '+n+' done). Praise each lesson finished and plan one today.',_bn(W)+' সপ্তাহের লক্ষ্য পার হয়েছে, তবে ক্রেডিট ও সনদ এখনো অপেক্ষায় ('+_bn(n)+'টির মধ্যে '+_bn(d)+'টি শেষ)। প্রতিটি শেষ করা পাঠের প্রশংসা করুন, আজ একটি পাঠ করার পরিকল্পনা করুন।'):lw('Your target date has passed, but your credits and certificate are still waiting. Do the next lesson today: '+(n-d)+' to go!','লক্ষ্যের তারিখ পার হয়েছে, তবে তোমার ক্রেডিট আর সনদ এখনো অপেক্ষায়। আজই পরের পাঠটি করো: আর '+_bn(n-d)+'টি বাকি!')};
 case 'won':return {t:lw('Finished on time!','সময়মতো শেষ!'),x:par?lw('Your child earned every credit within the '+W+'-week plan. Celebrate this together!','আপনার সন্তান '+_bn(W)+' সপ্তাহের মধ্যেই সব ক্রেডিট অর্জন করেছে। একসাথে উদযাপন করুন!'):lw('All credits earned within your '+W+'-week plan. That is real commitment!',_bn(W)+' সপ্তাহের মধ্যেই সব ক্রেডিট অর্জন। এটাই সত্যিকারের অঙ্গীকার!')};
 default:return {t:lw('Course complete!','কোর্স শেষ!'),x:par?lw('Your child kept going and finished every lesson. That never-give-up habit matters most.','আপনার সন্তান হাল না ছেড়ে সব পাঠ শেষ করেছে। এই অভ্যাসই সবচেয়ে মূল্যবান।'):lw('You kept going and finished every lesson. Never giving up is a real learner\'s habit!','তুমি হাল ছাড়োনি, সব পাঠ শেষ করেছো। এটাই সত্যিকারের শিক্ষার্থীর অভ্যাস!')};
 }}
