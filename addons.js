
// ==================== V74: PROGRESS REPORTS FROM CLASS CODES ====================
// The 📋 Progress Report tab now builds reports straight from students who joined a class code:
// pick a class and a date range, see every student, and print parent progress reports for one student or the whole class.
// Works on any teacher computer: a class code made somewhere else can be added here.
const PR={code:'',range:'all',from:'',to:'',busy:false,at:0,rows:null,msg:'',err:''};
try{const s=settings.prCfg||{};if(s.code)PR.code=s.code;if(s.range)PR.range=s.range;}catch(e){}
const prSave=()=>{try{settings.prCfg={code:PR.code,range:PR.range};store.set(SET_KEY,settings);}catch(e){}};
const prNum=s=>{const p=String(s||'').split('-').map(Number);return p.length===3&&p[0]?p[0]*10000+p[1]*100+p[2]:0;};
const prIso=n=>n?`${Math.floor(n/10000)}-${String(Math.floor(n/100)%100).padStart(2,'0')}-${String(n%100).padStart(2,'0')}`:'';
const prAgo=d=>{const x=new Date();x.setHours(0,0,0,0);x.setDate(x.getDate()-d);return x.getFullYear()*10000+(x.getMonth()+1)*100+x.getDate();};
const prFmt=n=>{if(!n)return'';const d=new Date(Math.floor(n/10000),Math.floor(n/100)%100-1,n%100);return d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});};
const PR_RANGES=[['all','All time'],['7','Last 7 days'],['14','Last 2 weeks'],['30','Last 30 days'],['63','Last 9 weeks'],['custom','Pick dates…']];
function prSpan(){if(PR.range==='all')return null;if(PR.range==='custom'){const a=prNum(PR.from),b=prNum(PR.to)||prAgo(0);if(!a)return null;return[Math.min(a,b),Math.max(a,b)];}return[prAgo((+PR.range||30)-1),prAgo(0)];}
function prSpanLabel(){const s=prSpan();return s?`${prFmt(s[0])} – ${prFmt(s[1])}`:'';}
function prClasses(){return(settings.classes||[]).filter(c=>c&&c.code);}
function prLabel(code){const c=prClasses().find(x=>x.code===code);return c?(c.label?c.label+' ('+code+')':code):code;}
// ---- load every student on my class codes (one read of the class results) ----
async function prLoad(){if(!CDB||PR.busy)return false;PR.busy=true;PR.err='';let ok=false;
 try{const codes=new Set(prClasses().map(c=>c.code));const rows=[];const s=await withTimeout(CDB.collection('subs').get(),15000);
  s.docs.forEach(d=>{const b=d.data()||{};Object.entries(b.heroes||{}).forEach(([hid,h])=>{if(!h||!codes.has(h.code))return;
   const sum=h.sum?JSON.parse(JSON.stringify(h.sum)):{v:1,n:h.name||'?',c:h.cls||'',l:h.level||1,a:[0,0],tp:{},gt:{},m:[],d:null};
   sum.hid=sum.hid||hid;sum.st=sum.st||h.student||h.name;sum.n=sum.n||h.name||'?';sum.l=Math.max(sum.l||1,h.level||1);sum.src='cloud';sum.cc=h.code;sum.days=h.days||{};
   if(!h.sum){Object.values(sum.days).forEach(x=>{sum.a[0]+=x.c||0;sum.a[1]+=x.t||0;Object.entries(x.gt||{}).forEach(([k,v])=>{const w=sum.gt[k]=sum.gt[k]||[0,0];w[0]+=v[0];w[1]+=v[1];});Object.entries(x.tp||{}).forEach(([k,v])=>{const w=sum.tp[k]=sum.tp[k]||[0,0];w[0]+=v[0];w[1]+=v[1];});});}
   const ks=Object.keys(sum.days).map(prNum).filter(Boolean).sort();sum.last=ks.length?ks[ks.length-1]:0;
   rows.push(sum);});});
  PR.rows=rows;PR.at=Date.now();ok=true;
  try{CSUM=rows.filter(r=>r.cc);CSUMt=PR.at;}catch(e){}}
 catch(e){PR.err='Could not load class results ('+((e&&(e.code||e.message))||'error')+'). Check your internet connection and try 🔄 Refresh.';}
 PR.busy=false;return ok;}
// one student's numbers for the chosen dates (all time = their full summary)
function prScope(r){const span=prSpan(),o=Object.assign({},r,{n:r.st||r.n,hn:r.n});if(!span){o.days_n=Object.keys(r.days||{}).length;return o;}
 const [lo,hi]=span;let c=0,t=0;const gt={},tp={};let n=0,lv=0,dg=null;
 Object.entries(r.days||{}).forEach(([day,x])=>{const dn=prNum(day);if(!dn||dn<lo||dn>hi||!x)return;n++;c+=x.c||0;t+=x.t||0;if(x.lv)lv=Math.max(lv,x.lv);if(x.dg!=null)dg=Math.max(dg||0,x.dg);
  Object.entries(x.tp||{}).forEach(([k,v])=>{const w=tp[k]=tp[k]||[0,0];w[0]+=v[0];w[1]+=v[1];});
  if(x.gt)Object.entries(x.gt).forEach(([k,v])=>{const w=gt[k]=gt[k]||[0,0];w[0]+=v[0];w[1]+=v[1];});
  else Object.entries(x.tp||{}).forEach(([tn,v])=>{const ks=typeof srTopicKeys==='function'?srTopicKeys(tn):[];if(ks.length===1){const w=gt[ks[0]]=gt[ks[0]]||[0,0];w[0]+=v[0];w[1]+=v[1];}});});
 return Object.assign(o,{a:[c,t],gt,tp,days_n:n,rng:prSpanLabel(),m:[]});}
function prStudents(){const all=(PR.rows||[]).filter(r=>!PR.code||PR.code==='all'?true:r.cc===PR.code).map(prScope);
 // the same student on two heroes stays two rows (different heroes), sorted by name
 return all.sort((a,b)=>String(a.n).localeCompare(String(b.n))||String(a.hn).localeCompare(String(b.hn)));}
// strengths / needs work by standard
function prStd(r){return Object.entries(stdTotals(r)).filter(([c,v])=>v[1]>=3).map(([c,v])=>({c,p:Math.round(v[0]/v[1]*100),t:v[1]}));}
const prCol=p=>p>=80?'#7cf09a':p>=60?'#ffd84a':'#ff8a8a';
// ---- the section on the Progress Report tab ----
function prSectionHTML(){const cls=prClasses();
 if(!PR.code&&cls.length)PR.code=cls.length===1?cls[0].code:'all';
 const pick=`<div class="row wrap" style="gap:8px;align-items:flex-end">
  <label class="radio sm">Class <select id="prCls">${cls.length>1?`<option value="all" ${PR.code==='all'?'selected':''}>All my classes</option>`:''}${cls.map(c=>`<option value="${esc(c.code)}" ${PR.code===c.code?'selected':''}>${esc(prLabel(c.code))}</option>`).join('')}</select></label>
  <label class="radio sm">Dates <select id="prRange">${PR_RANGES.map(([v,l])=>`<option value="${v}" ${PR.range===v?'selected':''}>${l}</option>`).join('')}</select></label>
  ${PR.range==='custom'?`<label class="radio sm">From <input type="date" id="prFrom" value="${esc(PR.from)}" style="max-width:160px"></label><label class="radio sm">To <input type="date" id="prTo" value="${esc(PR.to)}" style="max-width:160px"></label>`:''}
  <button class="btn sm" id="prRe">${PR.busy?'Loading…':'🔄 Refresh'}</button></div>`;
 const add=`<details class="jr" ${cls.length?'':'open'} style="margin-top:6px"><summary class="mini"><b>➕ Add a class code you made on another computer</b></summary>
  <div class="row wrap" style="gap:6px;margin-top:6px"><input type="text" id="prAdd" maxlength="12" placeholder="WLK-XXXXX" autocomplete="off" style="text-transform:uppercase;max-width:160px"><input type="text" id="prAddL" maxlength="40" placeholder="Name, e.g. 2nd hour science" autocomplete="off" style="max-width:240px"><button class="btn sm gold" id="prAddGo">Add class</button></div><div class="mini" id="prAddMsg"></div></details>`;
 let h=`<div class="item" style="display:block;border:2px solid var(--gold);margin-bottom:12px"><h3 style="margin:0 0 4px">📡 Progress reports from your class codes</h3>
  <p class="mini" style="margin:0 0 8px">Every student who joined one of your class codes shows up here automatically. Pick a class and dates, then print a progress report for one student or the whole class. No Report Card codes needed.</p>`;
 if(!CDB)return h+`<p class="mini">Class results need the online game. Open Hidden Treasure Quest from its web address and sign in to the Teacher Hub, then come back here.</p></div>`;
 if(!cls.length)return h+`<p>You don't have any class codes on this computer yet. Make one on <b>🏫 Classes › Class Codes & Scores</b>, or add a code you already made below.</p>${add}</div>`;
 h+=pick;
 if(PR.err)h+=`<p class="bad mini">${esc(PR.err)}</p>`;
 if(!PR.rows)return h+`<p class="mini">${PR.busy?'Loading your students…':'Loading…'}</p>${add}</div>`;
 const S=prStudents();const span=prSpan();
 const shown=S.filter(s=>!span||s.a[1]>0),idle=S.length-shown.length;
 h+=`<p class="mini" style="margin:6px 0">${S.length} student${S.length===1?'':'s'}${PR.code&&PR.code!=='all'?' in '+esc(prLabel(PR.code)):''}${span?` · ${esc(prSpanLabel())}`:' · all time'} · updated ${new Date(PR.at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}${idle?` · ${idle} didn't play in these dates`:''}</p>`;
 if(!S.length)return h+`<p>No students have joined ${PR.code==='all'?'your class codes':'this class code'} yet. Students tap <b>🏫 Join Your Class</b> at camp and type the code.</p>${add}</div>`;
 h+=`<div class="row wrap" style="gap:6px;margin-bottom:6px"><button class="btn gold" id="prAll">✉️ Progress reports for ${PR.code==='all'?'all my classes':'this class'} (${shown.length})</button><button class="btn" id="prCsv">📥 Download as spreadsheet (CSV)</button></div>`;
 const tc=shown.reduce((a,s)=>a+s.a[0],0),tt=shown.reduce((a,s)=>a+s.a[1],0),tpc=tt?Math.round(tc/tt*100):null;
 h+=`<div class="tscroll" style="max-height:460px"><table class="rtab"><tr><th style="position:sticky;left:0;z-index:2">Student</th><th>Level</th><th>Days played</th><th>Answered</th><th>Accuracy</th><th>🌟 Strongest standards</th><th>🌱 Needs practice</th></tr>
 ${S.map((s,i)=>{const p=s.a[1]?Math.round(s.a[0]/s.a[1]*100):null,st=prStd(s);const strong=st.filter(x=>x.p>=75).sort((a,b)=>b.p-a.p).slice(0,3),weak=st.filter(x=>x.p<70).sort((a,b)=>a.p-b.p).slice(0,3);
  const fmt=l=>l.length?l.map(x=>`<span title="${esc(stdInfo?stdInfo(x.c):'')}">${esc(x.c)} <b style="color:${prCol(x.p)}">${x.p}%</b></span>`).join('<br>'):'<span class="mini">—</span>';
  return`<tr${span&&!s.a[1]?' style="opacity:.55"':''}><td style="position:sticky;left:0;background:#1b1724;z-index:1"><b>${esc(s.n)}</b>${s.hn&&s.hn!==s.n?`<div class="mini">hero: ${esc(s.hn)}</div>`:''}${PR.code==='all'?`<div class="mini">${esc(s.cc)}</div>`:''}<button class="btn sm" data-prone="${i}" ${s.a[1]?'':'disabled'} style="margin-top:4px">📄 Report</button></td>
  <td>${s.l||'—'}</td><td>${s.days_n||0}</td><td>${s.a[1]}</td><td style="color:${p==null?'inherit':prCol(p)};font-weight:900">${p==null?'—':p+'%'}</td>
  <td class="mini" style="white-space:nowrap">${fmt(strong)}</td><td class="mini" style="white-space:nowrap">${fmt(weak)}</td></tr>`;}).join('')}
 <tr style="border-top:2px solid var(--gold)"><td style="position:sticky;left:0;background:#241f30;z-index:1"><b>Whole class</b></td><td></td><td></td><td>${tt}</td><td style="font-weight:900;color:${tpc==null?'inherit':prCol(tpc)}">${tpc==null?'—':tpc+'%'}</td><td colspan="2"></td></tr></table></div>
 <p class="mini">Standards need at least 3 answers to be listed. Hover over a standard code to see what it means. The full breakdown by standard is on <b>📊 Reports › Standards Report</b>.</p>${add}</div>`;
 return h;}
// ---- printable reports (reuses the parent letter, with the report dates) ----
{const _lh=letterHTML;letterHTML=function(r,note){let h=_lh(r,note);try{if(r&&r.rng){h=h.replace('Here is how your student is doing.',`Here is how your student did during <b>${esc(r.rng)}</b>.`).replace('<tr><td style="border:1px solid #ddd;padding:6px 10px;background:#faf6ec;width:45%"><b>Hero level</b>',`<tr><td style="border:1px solid #ddd;padding:6px 10px;background:#faf6ec;width:45%"><b>Report period</b></td><td style="border:1px solid #ddd;padding:6px 10px">${esc(r.rng)}</td></tr><tr><td style="border:1px solid #ddd;padding:6px 10px;background:#faf6ec;width:45%"><b>Hero level</b>`);}
  if(r&&r.days_n){h=h.replace('<tr><td style="border:1px solid #ddd;padding:6px 10px;background:#faf6ec;width:45%"><b>Questions answered</b>',`<tr><td style="border:1px solid #ddd;padding:6px 10px;background:#faf6ec;width:45%"><b>Days played</b></td><td style="border:1px solid #ddd;padding:6px 10px">${r.days_n}</td></tr><tr><td style="border:1px solid #ddd;padding:6px 10px;background:#faf6ec;width:45%"><b>Questions answered</b>`);}}catch(e){}return h;};}
function prLetters(list,title){if(!list.length){toast('No students with answers in these dates.');return;}
 openModal(`<h2 class="px gold">✉️ ${esc(title)}</h2><p class="mini">${list.length} report${list.length===1?'':'s'}${prSpan()?' · '+esc(prSpanLabel()):' · all time'}. Each prints on its own page, ready for parent conferences or to send home.</p>
 ${list.length>1?`<div class="row"><select id="plW2" style="min-width:220px"><option value="all">— All ${list.length} students —</option>${list.map((r,i)=>`<option value="${i}">${esc(r.n)}</option>`).join('')}</select></div>`:''}
 <label><b>Optional note to add to the report${list.length>1?'s':''}</b><input type="text" id="plN2" maxlength="300" placeholder="Example: Great effort this nine weeks — keep reading the Library pages!" autocomplete="off"></label>
 <div class="row"><button class="btn gold" id="plP2">🖨️ Print</button><button class="btn" id="plS2">📥 Download (to print later)</button><button class="btn" id="plB2">◀ Back</button></div><div id="plV2" style="margin-top:12px;max-height:460px;overflow:auto;border-radius:10px"></div>`);
 const pick=()=>{const w=$('#plW2');return!w||w.value==='all'?list:[list[+w.value]];};
 const prev=()=>{const l=pick();$('#plV2').innerHTML=letterHTML(l[0],$('#plN2').value.trim())+(l.length>1?`<p class="mini" style="text-align:center">…and ${l.length-1} more report${l.length===2?'':'s'}.</p>`:'');};
 if($('#plW2'))$('#plW2').onchange=prev;$('#plN2').oninput=prev;prev();
 $('#plP2').onclick=()=>{const pa=$('#printArea');pa.innerHTML=pick().map(r=>letterHTML(r,$('#plN2').value.trim())).join('');try{window.print();}catch(e){toast('Printing is blocked here — use 📥 Download, then print the file.');}};
 $('#plS2').onclick=async()=>{const l=pick(),nm=(l.length>1?'Progress-reports-'+(PR.code&&PR.code!=='all'?PR.code:'all-classes'):'Progress-report-'+String(l[0].n).replace(/[^\w-]+/g,'_'))+(prSpan()?'-'+prIso(prSpan()[0])+'-to-'+prIso(prSpan()[1]):'');
  const doc=letterDoc(l,$('#plN2').value.trim()),res=await saveFile(nm+'.html',doc);
  if(res==='fallback')showCopyBox('📥 Report file','Downloads aren\'t available here. Copy this, paste it into a text file named reports.html, and open it in your browser to print.',doc);else if(res==='saved')toast('📥 Saved — open the file and press Print.');};
 $('#plB2').onclick=()=>{hubTab='r';openTeacher();};}
function prCsv(){const S=prStudents(),codes=new Set();S.forEach(s=>Object.keys(stdTotals(s)).forEach(c=>codes.add(c)));const stds=[...codes].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
 const head=['Student','Hero','Class code','Report period','Level','Days played','Questions answered','Correct','Accuracy %'].concat(stds);
 const rows=[head].concat(S.map(s=>{const by=stdTotals(s);return[s.n,s.hn,s.cc,prSpanLabel()||'All time',s.l,s.days_n||0,s.a[1],s.a[0],s.a[1]?Math.round(s.a[0]/s.a[1]*100):''].concat(stds.map(c=>by[c]&&by[c][1]?Math.round(by[c][0]/by[c][1]*100):''));}));
 return rows.map(r=>r.map(v=>{const x=String(v==null?'':v);return/[",\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x;}).join(',')).join('\r\n');}
// ---- wire it into the Progress Report tab ----
{const _rrP=renderReport;renderReport=function(){let base='';try{base=_rrP.apply(this,arguments);}catch(e){base='';}let top='';try{top=prSectionHTML();}catch(e){console.warn('pr',e);}return top+base;};}
{const _brP=bindReport;bindReport=function(){try{_brP.apply(this,arguments);}catch(e){}
 const g=id=>document.getElementById(id),re=()=>{if(hubTab==='r')openTeacher();};
 if(g('prCls'))g('prCls').onchange=e=>{PR.code=e.target.value;prSave();re();};
 if(g('prRange'))g('prRange').onchange=e=>{PR.range=e.target.value;if(PR.range==='custom'&&!PR.from){PR.to=prIso(prAgo(0));PR.from=prIso(prAgo(29));}prSave();re();};
 if(g('prFrom'))g('prFrom').onchange=e=>{PR.from=e.target.value;re();};
 if(g('prTo'))g('prTo').onchange=e=>{PR.to=e.target.value;re();};
 if(g('prRe'))g('prRe').onclick=()=>{g('prRe').textContent='Loading…';prLoad().then(re);};
 if(g('prAll'))g('prAll').onclick=()=>{const l=prStudents().filter(s=>s.a[1]>0);prLetters(l,'Progress reports — '+(PR.code==='all'?'all my classes':prLabel(PR.code)));};
 document.querySelectorAll('[data-prone]').forEach(b=>b.onclick=()=>{const s=prStudents()[+b.dataset.prone];if(s)prLetters([s],'Progress report — '+s.n);});
 if(g('prCsv'))g('prCsv').onclick=async()=>{const nm='Progress-'+(PR.code&&PR.code!=='all'?PR.code:'all-classes')+'-'+new Date().toISOString().slice(0,10)+'.csv',csv='﻿'+prCsv();const r=await saveFile(nm,csv);if(r==='fallback')showCopyBox('📥 Spreadsheet','Copy this into a file named progress.csv, or paste it into Google Sheets.',prCsv());};
 if(g('prAddGo'))g('prAddGo').onclick=async()=>{const code=normCode(g('prAdd').value),lab=g('prAddL').value.trim(),m=g('prAddMsg');
  if(!/^WLK-[A-Z0-9]{5}$/.test(code)){m.textContent='Class codes look like WLK-AB3CD.';return;}
  if(prClasses().some(c=>c.code===code)){m.textContent='That class is already on this computer.';return;}
  let label=lab;try{if(CDB){const s=await withTimeout(CDB.doc('classes/'+code).get(),8000);if(!s.exists){m.textContent='That class code was not found. Check the letters and numbers.';return;}if(!label)label=(s.data()||{}).label||'';}}catch(e){}
  settings.classes=settings.classes||[];settings.classes.push({code,label:label||code,created:Date.now()});store.set(SET_KEY,settings);PR.code=code;prSave();PR.rows=null;m.textContent='✔ Added. Loading students…';prLoad().then(re);};
 if(CDB&&prClasses().length&&!PR.busy&&(!PR.rows||Date.now()-PR.at>60000))prLoad().then(ok=>{if(ok)re();});};}
// ==================== V75: PROGRESS REPORT USES CLASS-CODE RESULTS AUTOMATICALLY ====================
// The whole Progress Report tab (table, standards, grades, reading, spreadsheet) now includes every student on your class codes,
// so students don't have to copy a Report Code from their 📜 Knowledge Scroll. Pasted codes still work for anyone not on a class code.
function prCloudAsCodes(){if(!PR.rows)return[];const local=new Set(Object.values(store.get(SAVE_KEY,{})).map(h=>h&&h.id).filter(Boolean));
 return PR.rows.filter(r=>(!PR.code||PR.code==='all'||r.cc===PR.code)&&!local.has(r.hid)).map(r=>Object.assign({},r,{n:r.st||r.n,hn:r.n,src:'cloud'}));}
{const _rrQ=renderReport;renderReport=function(){const _pc=parseCodes;let cloudN=0;
 parseCodes=function(txt){const out=_pc.apply(this,arguments);if(txt!==reportCodes)return out;const cl=prCloudAsCodes();cloudN=cl.length;
  const seen=new Set(cl.map(r=>r.hid).filter(Boolean)),names=new Set(cl.map(r=>String(r.hn||'').toLowerCase()));
  return cl.concat(out.filter(r=>!(r.hid&&seen.has(r.hid))&&!names.has(String(r.n||'').toLowerCase())));};
 let h;try{h=_rrQ.apply(this,arguments);}finally{parseCodes=_pc;}
 try{h=h.replace(/Students open <b>📜 Knowledge Scroll<\/b> at camp and copy their <b>Report Code<\/b>\. Paste all the codes below \(any order, any spacing\)\. Heroes saved on <i>this<\/i> device are included automatically\./,
   `<b>Students who joined your class codes are included automatically</b> (${PR.code&&PR.code!=='all'?esc(prLabel(PR.code)):'all your classes'}, from the class picker above). You only need Report Codes from the 📜 Knowledge Scroll for students who are <i>not</i> on a class code. Heroes saved on this device are included too.`)
  .replace(/\((\d+) on this device, (\d+) from codes\)/,(m,a,b)=>`(${a} on this device, ${cloudN} from class codes, ${Math.max(0,+b-cloudN)} from pasted codes)`)
  .replace('placeholder="Paste report codes here (MWQ2:...)"','placeholder="Only needed for students NOT on a class code — paste their Report Codes here (MWQ2:...)"');}catch(e){}
 return h;};}
// the student's 📜 Knowledge Scroll: no need to turn in a code when they're on a class code
{const _osQ=openScroll;openScroll=function(){_osQ.apply(this,arguments);try{if(!hero||!hero.classCode)return;const m=document.getElementById('modalBody');if(!m)return;
 [...m.querySelectorAll('h3')].forEach(h3=>{if(/Report Card/.test(h3.textContent)){const p=h3.nextElementSibling;if(p&&p.tagName==='P')p.innerHTML='✅ <b>You joined a class, so your teacher already gets your scores automatically.</b> You don\'t need to turn in this code unless your teacher asks for it.';}});}catch(e){}};}
// ==================== V76: SCIENCE GRADES 5th · 6th · 7th · 8th ====================
// 7th and 8th grade science can now be picked separately (or together, as before).
// Each 7th/8th topic belongs to the grade of its Oklahoma standard (📏 Standards tab), so a changed standard moves the topic too.
const SG_ORD={'5':'5th','6':'6th','7':'7th','8':'8th'};
function sgTopicGrades(t){const code=String((typeof stdOf==='function'&&stdOf('s:78|'+t))||'');const g=[];if(/(^|[^\d.])7\./.test(code))g.push('7');if(/(^|[^\d.])8\./.test(code))g.push('8');return g.length?g:['7','8'];}
function sgInGrade(q,g){if(!q||q.subj||q.low)return true;if(g==='5'||g==='6')return q.g===g;if(q.g!=='78')return q.g==='c'||!/^(5|6|78)$/.test(q.g||'');return sgTopicGrades(q.t).includes(g);}
// which science grade is in play: the student's own pick, else the teacher's
function sgEffective(h){h=h||(PARTY?PARTY[0]:hero);const own=h&&h.sGrade;if(/^[5-8]$/.test(own||''))return own;if(settings.grade==='78'&&/^[78]$/.test(settings.sciSub||''))return settings.sciSub;return null;}
{const _bpG=buildPool0;buildPool0=function(){try{if(typeof subjOf==='function'&&subjOf()!=='sci')return _bpG.apply(this,arguments);if(typeof lowGradeOf==='function'&&lowGradeOf('sci'))return _bpG.apply(this,arguments);
  const g=sgEffective();if(!g)return _bpG.apply(this,arguments);const want=g==='7'||g==='8'?'78':g,old=settings.grade;let p;
  try{settings.grade=want;p=_bpG.apply(this,arguments);}finally{settings.grade=old;}
  const f=p.filter(q=>sgInGrade(q,g));return f.filter(q=>q.g!=='c').length?f:p;}catch(e){return _bpG.apply(this,arguments);}};}
// combat: show 7th or 8th instead of 7th/8th
{const _nqG=nextQuestion;nextQuestion=function(pre){_nqG.apply(this,arguments);try{if(Cb&&Cb.q&&Cb.q.g==='78'&&!Cb.q.subj){const el=$('#cTopic');const tg=sgTopicGrades(Cb.q.t);if(el&&tg.length===1)el.textContent=el.textContent.replace(' · 7th/8th',' · '+SG_ORD[tg[0]]);}}catch(e){}};}
// Teacher Hub: split the "7th / 8th grade" choice into 7th, 8th, or both
function sgCount(g){return QB.filter(q=>sgInGrade(q,g)&&(g==='5'||g==='6'?true:q.g==='78')).length;}
function sgTeacherRadios(){const r78=document.querySelector('#modalBody input[name=grade][value="78"]:not([data-sub])');if(!r78||r78.dataset.sgDone)return;r78.dataset.sgDone='1';
 const lab=r78.closest('label');if(!lab)return;const on=settings.grade==='78',sub=settings.sciSub||'';
 const cls=lab.className||'radio',mk=(s,t)=>`<label class="${cls}"><input type="radio" name="grade" value="78" data-sub="${s}" ${on&&sub===s?'checked':''}> ${t}</label>`;
 lab.insertAdjacentHTML('beforebegin',mk('7','7th')+mk('8','8th'));
 r78.checked=on&&!/^[78]$/.test(sub);const sp=lab.querySelector('.mini');[...lab.childNodes].forEach(n=>{if(n.nodeType===3&&/7th/.test(n.textContent))n.textContent=n.textContent.replace(/7th\s*\/\s*8th( grade)?/,'7th & 8th');});
 document.querySelectorAll('#modalBody input[name=grade]').forEach(r=>r.addEventListener('change',()=>{if(!r.checked)return;settings.sciSub=r.dataset.sub||'';try{store.set(SET_KEY,settings);}catch(e){}deck=[];}));}
{const _otG=openTeacher;openTeacher=function(){_otG.apply(this,arguments);try{sgTeacherRadios();}catch(e){}};}
// student subject picker: 5th, 6th, 7th, 8th next to 1st–4th
{const _osG=openSubject;openSubject=function(){_osG.apply(this,arguments);try{if(subjOf()!=='sci')return;const box=document.getElementById('sgBox');if(!box)return;const row=box.querySelector('.row');if(!row||row.dataset.sgDone)return;row.dataset.sgDone='1';
  const sg=(hero&&hero.sGrade)||'t';
  row.insertAdjacentHTML('beforeend',['5','6','7','8'].map(g=>`<label class="radio"><input type="radio" name="sgr" value="${g}" ${sg===g?'checked':''}> ${SG_ORD[g]} grade <span class="mini">(${sgCount(g)})</span></label>`).join(''));
  const t=row.querySelector('input[value="t"]');if(t&&settings.grade==='78'&&/^[78]$/.test(settings.sciSub||'')){const l=t.closest('label');if(l)[...l.childNodes].forEach(n=>{if(n.nodeType===3&&/7th\/8th/.test(n.textContent))n.textContent=n.textContent.replace('7th/8th',SG_ORD[settings.sciSub]);});}
  row.querySelectorAll('input[name=sgr]').forEach(r=>{if(/^[5-8]$/.test(r.value))r.onchange=()=>{hero.sGrade=r.value;deck=[];saveHero();};});
  box.insertAdjacentHTML('beforeend','<p class="mini">Pick your science grade, or leave it on your teacher’s setting.</p>');
  document.querySelectorAll('#modalBody p.mini').forEach(p=>{if(p.textContent.includes('Grades 5–8 science units are set by your teacher'))p.textContent='🔬 Pick any science grade from 1st to 8th, or keep your teacher’s setting.';});}catch(e){}};}
// camp button shows the science grade
{const _rcG=renderCamp;renderCamp=function(){_rcG.apply(this,arguments);try{if(!hero||subjOf()!=='sci')return;const g=sgEffective(),b=$('#bSubj');if(b&&g&&!/grade\)/.test(b.textContent)&&SUBJ.sci)b.textContent=`${SUBJ.sci.i} Subject: ${SUBJ.sci.n} (${SG_ORD[g]} grade)`;}catch(e){}};}
// ==================== V77: HOUSE DISPLAYS — SCALE MODEL DESK, SHELVES & BOOKCASES ====================
// Buy display furniture for your house and put decorations on it: boss scale models, holiday keepsakes, and small decor.
const DISP=[
 {id:'wshelf',n:'Wall Shelf',i:'🪵',p:300,fx:.22,fy:.36,s:40,slots:3,kind:'shelf',perk:'A wooden shelf for your wall · 3 display spots'},
 {id:'mdesk',n:'Scale Model Desk',i:'🛠️',p:800,fx:.28,fy:.93,s:60,slots:3,kind:'desk',perk:'A hobby desk for scale models of the bosses you beat · 3 display spots'},
 {id:'shelf2',n:'Floating Shelves',i:'📐',p:600,fx:.78,fy:.42,s:60,slots:4,kind:'double',perk:'Two stacked wall shelves · 4 display spots'},
 {id:'bcase',n:'Display Bookcase',i:'🗄️',p:1200,fx:.9,fy:.95,s:100,slots:6,kind:'bookcase',h:1,perk:'A tall bookcase with two display shelves · 6 display spots'},
 {id:'gcase',n:'Glass Display Case',i:'💠',p:3000,fx:.1,fy:.95,s:115,slots:9,kind:'glass',h:2,perk:'A lit glass case with gold trim · 9 display spots'}];
const DISP_BY=Object.fromEntries(DISP.map(d=>[d.id,d]));
DISP.forEach(d=>{d.disp=true;FURN.push(d);FBY[d.id]=d;});
// holiday keepsakes: earned by beating a holiday dungeon boss (see V78)
const KEEPS={k_winter:{n:'Snowman Figurine',i:'⛄'},k_spooky:{n:"Glowing Jack-o'-Lantern",i:'🎃'},k_harvest:{n:'Golden Corn Stalk',i:'🌽'},k_hearts:{n:'Heart Locket Box',i:'💝'},k_spring:{n:'Tulip Vase',i:'🌷'},k_summer:{n:'Seashell Lamp',i:'🐚'}};
const NO_SHELF=new Set(['petbed','armchair','desk','tv','clock','trophy']);
const modelPrice=d=>150+d*40,RAID_MODEL=2000;
function modelInfo(key){if(key[0]==='d'){const d=+key.slice(1),bd=DUNGEONS[d-1];if(!bd)return null;return{n:bd[1],type:bd[2],pal:Object.keys(bd[4]).length?bd[4]:null};}
 const R=RAIDS.find(x=>'r_'+x.id===key);return R?{n:R.boss.name,type:R.boss.type,pal:R.boss.pal,raid:true}:null;}
function dispFix(cb){cb=cb||cabFix();if(!cb)return null;cb.disp=cb.disp||{};cb.models=cb.models||[];DISP.forEach(d=>{if(cb.items.includes(d.id)){const a=cb.disp[d.id]=cb.disp[d.id]||[];while(a.length<d.slots)a.push(null);}});return cb;}
function shelfItem(id){if(!id)return null;if(id.startsWith('m:')){const m=modelInfo(id.slice(2));return m?{model:true,n:'Scale model: '+m.n,m}:null;}
 if(id.startsWith('k:')){const k=KEEPS[id.slice(2)];return k?{n:k.n,i:k.i,keep:true}:null;}const f=FBY[id];return f?{n:f.n,i:f.i,boss:f.boss,r:f.r}:null;}
function shelfChoices(){const cb=dispFix(),out=[];
 cb.models.forEach(k=>{const m=modelInfo(k);if(m)out.push({id:'m:'+k,grp:'🗿 Scale models',n:m.n,m});});
 (hero.keeps||[]).forEach(k=>{if(KEEPS[k])out.push({id:'k:'+k,grp:'🎁 Holiday keepsakes',n:KEEPS[k].n,i:KEEPS[k].i});});
 ALLDECOR().forEach(f=>{if(f.disp||!cb.items.includes(f.id)||!f.s||f.s>46||NO_SHELF.has(f.id))return;out.push({id:f.id,grp:f.boss?'💎 Boss decor':'🪴 Small decor',n:f.n,i:f.i,boss:f.boss,r:f.r});});
 return out;}
function shelfWhere(id){const cb=dispFix();for(const[k,a]of Object.entries(cb.disp||{})){const i=a.indexOf(id);if(i>=0&&cb.items.includes(k))return[k,i];}return null;}
// slot spots relative to the display's anchor point (x = center, y = bottom)
function dispSlots(d){const S=[];const row=(by,xs)=>xs.forEach(x=>S.push([x,by]));
 if(d.kind==='shelf')row(-6,[-36,0,36]);else if(d.kind==='desk')row(-54,[-40,0,40]);else if(d.kind==='double'){row(-6,[-24,24]);row(-48,[-24,24]);}
 else if(d.kind==='bookcase'){row(-10,[-36,0,36]);row(-56,[-36,0,36]);}else if(d.kind==='glass'){row(-14,[-36,0,36]);row(-50,[-36,0,36]);row(-86,[-36,0,36]);}return S;}
function drawDisplay(c,d,x,y,cb,t,sel){const R=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(a),Math.round(b),w,h);};
 if(d.kind==='shelf'){R(x-56,y-4,112,8,'#7a5634');R(x-56,y-4,112,2,'#a07a4e');R(x-46,y+4,6,12,'#5a3a20');R(x+40,y+4,6,12,'#5a3a20');}
 else if(d.kind==='double'){[0,-42].forEach(o=>{R(x-44,y-4+o,88,8,'#6d4b2f');R(x-44,y-4+o,88,2,'#9a7650');R(x-36,y+4+o,5,10,'#4a2f1c');R(x+31,y+4+o,5,10,'#4a2f1c');});}
 else if(d.kind==='desk'){R(x-66,y-50,132,8,'#8a5a2b');R(x-66,y-50,132,2,'#b07a44');R(x-62,y-42,124,18,'#6b4426');R(x-44,y-36,24,3,'#c79a4a');R(x+20,y-36,24,3,'#c79a4a');R(x-62,y-24,8,24,'#5a3a20');R(x+54,y-24,8,24,'#5a3a20');
  c.fillStyle='#2a1a10';c.font='bold 8px Nunito,sans-serif';c.textAlign='center';c.fillText('MODELS',x,y-28);}
 else if(d.kind==='bookcase'){R(x-60,y-100,120,100,'#5a3a20');R(x-54,y-94,108,88,'#2e1c10');R(x-54,y-50,108,6,'#5a3a20');R(x-60,y-104,120,6,'#7a5634');
  [['#8a2b2b',8],['#2b5a8a',6],['#3f7f2a',7],['#c79a4a',5]].forEach(([col,w],i)=>R(x+30+i*6-2,y-94+40-24,w-1,24,col));}
 else if(d.kind==='glass'){R(x-62,y-118,124,118,'#c79a4a');R(x-58,y-114,116,110,'#18202e');[-34,-70].forEach(o=>R(x-58,y+o-2,116,4,'#c79a4a'));R(x-58,y-4,116,4,'#c79a4a');
  c.fillStyle=`rgba(255,240,200,${.08+.03*Math.sin(t*2)})`;c.fillRect(x-58,y-114,116,110);}
 const S=dispSlots(d),a=(cb.disp[d.id]||[]);c.textAlign='center';
 S.forEach(([ox,oy],i)=>{const it=shelfItem(a[i]);const sx=x+ox,sy=y+oy;if(!it)return;
  if(it.model){R(sx-14,sy-4,28,4,'#c79a4a');drawSpr(c,it.m.type,sx-14,sy-32,28,it.m.pal);}
  else{if(it.boss&&RAR[it.r]){c.fillStyle=RAR[it.r].c;c.globalAlpha=.2;c.beginPath();c.arc(sx,sy-12,15,0,7);c.fill();c.globalAlpha=1;}if(it.keep){c.fillStyle='rgba(255,215,120,.25)';c.beginPath();c.arc(sx,sy-12,15,0,7);c.fill();}c.fillStyle='#000';c.font='26px serif';c.fillText(it.i,sx,sy-2);}});
 if(d.kind==='glass'){c.fillStyle='rgba(180,220,255,.12)';c.fillRect(x-58,y-114,116,110);c.fillStyle='rgba(255,255,255,.18)';c.fillRect(x-50,y-110,6,100);}
 if(sel){c.strokeStyle='#ffcf4a';c.lineWidth=2;c.setLineDash([4,3]);c.strokeRect(x-d.s*.65-4,y-d.s-14,d.s*1.3+8,d.s+28);c.setLineDash([]);}}
{const _dcD=drawCabin;drawCabin=function(cv){const cb=cabFix();if(!cb)return _dcD.apply(this,arguments);dispFix(cb);
 const onShelf=new Set();Object.entries(cb.disp).forEach(([k,a])=>{if(cb.items.includes(k)&&!cb.hid.includes(k))a.forEach(x=>{if(x&&!x.includes(':'))onShelf.add(x);});});
 const extra=DISP.map(d=>d.id).concat([...onShelf]).filter(id=>!cb.hid.includes(id)),saved=cb.hid;cb.hid=saved.concat(extra);
 try{_dcD.apply(this,arguments);}finally{cb.hid=saved;}
 const c=cv.getContext('2d'),W=cv.width,H=cv.height,t=performance.now()/1000,L=STY_ON(cb,'light');
 DISP.filter(d=>cb.items.includes(d.id)&&!cb.hid.includes(d.id)).map(d=>({d,p:cabPos(d,W,H)})).sort((a,b)=>a.p[1]-b.p[1]).forEach(({d,p})=>{drawDisplay(c,d,p[0],p[1],cb,t,CAB_UI.sel===d.id);
  if(L!=='bright'){c.fillStyle=L==='cozy'?'rgba(60,30,10,.28)':'rgba(5,8,30,.5)';c.fillRect(p[0]-70,p[1]-d.s-20,140,d.s+30);}});};}
// ---- the 🗄️ Displays tab in the house ----
function dispTabHTML(){const cb=dispFix(),hs=houseOf();const pick=CAB_UI.pick;
 let h=`<p>Buy shelves, a scale model desk, and bookcases, then tap an empty spot to put something on it. Scale models are mini statues of bosses you've beaten. Holiday keepsakes come from holiday dungeon bosses.</p><h3>🗄️ Display furniture</h3><div class="wgrid">${DISP.map(d=>{const own=cb.items.includes(d.id),small=(d.h||0)>hs.tier;return`<div class="witem${own?' on':''}" style="cursor:default"><div style="font-size:30px">${d.i}</div><div class="iinfo"><b>${esc(d.n)}</b><div class="mini">${esc(d.perk)}${small?` · needs a ${HOUSES[d.h].n} or bigger`:''}</div></div>${own?'<span class="mini">✔ Owned</span>':`<button class="btn sm gold" data-dbuy="${d.id}" ${hero.gold<d.p||small?'disabled':''}>${small?'🔒':d.p+'g'}</button>`}</div>`;}).join('')}</div>`;
 const owned=DISP.filter(d=>cb.items.includes(d.id));
 if(owned.length){h+=`<h3>📍 What's on display</h3>`+owned.map(d=>{const a=cb.disp[d.id],away=cb.hid.includes(d.id);return`<div class="item" style="display:block"><b>${d.i} ${esc(d.n)}</b>${away?' <span class="mini">(put away — put it out on the 📍 Arrange tab)</span>':''}<div class="row wrap" style="gap:6px;margin-top:6px">${a.map((x,i)=>{const it=shelfItem(x),on=pick&&pick.d===d.id&&pick.i===i;
   return`<button class="btn sm${on?' gold':''}" data-slot="${d.id}:${i}" title="${it?esc(it.n):'Empty spot'}" style="min-width:64px">${it?(it.model?`<canvas data-mspr="${esc(x.slice(2))}" width="24" height="24" style="vertical-align:middle;image-rendering:pixelated"></canvas>`:`<span style="font-size:20px">${it.i}</span>`):'＋ Empty'}</button>`;}).join('')}</div></div>`;}).join('');}
 else h+=`<p class="mini">Buy a display above to start showing off your collection.</p>`;
 if(pick){const ch=shelfChoices(),cur=(cb.disp[pick.d]||[])[pick.i];const grp={};ch.forEach(o=>{(grp[o.grp]=grp[o.grp]||[]).push(o);});
  h+=`<div class="item" id="dPick" style="display:block;border:2px solid var(--gold)"><b>Put something on ${esc(DISP_BY[pick.d].n)}, spot ${pick.i+1}</b><div class="row wrap" style="gap:6px;margin:6px 0">${cur?'<button class="btn sm" data-put="">📦 Take it off</button>':''}<button class="btn sm" data-pickx="1">Cancel</button></div>
  ${Object.keys(grp).length?Object.entries(grp).map(([g,L])=>`<div class="mini" style="margin-top:6px"><b>${g}</b></div><div class="row wrap" style="gap:6px">${L.map(o=>{const w=shelfWhere(o.id);return`<button class="btn sm${o.id===cur?' gold':''}" data-put="${esc(o.id)}" title="${esc(o.n)}">${o.m?`<canvas data-mspr="${esc(o.id.slice(2))}" width="24" height="24" style="vertical-align:middle;image-rendering:pixelated"></canvas>`:`<span style="font-size:18px">${o.i}</span>`} ${esc(o.n)}${w&&o.id!==cur?` <span class="mini">(on ${esc(DISP_BY[w[0]].n)})</span>`:''}</button>`;}).join('')}</div>`).join(''):'<p class="mini">Nothing to display yet. Buy a scale model below, win a holiday keepsake, or buy small decor in the 🪑 Furniture tab.</p>'}</div>`;}
 const done=(hero.cleared||[]).slice().sort((a,b)=>a-b);
 h+=`<h3>🗿 Scale model shop</h3><p class="mini">A mini model of every boss you've beaten. Models only go on displays.</p><div class="wgrid">${DUNGEONS.map((bd,i)=>{const d=i+1,k='d'+d,beat=done.includes(d),own=cb.models.includes(k),pr=modelPrice(d);
  return`<div class="witem${own?' on':''}" style="cursor:default"><canvas data-mspr="${k}" width="34" height="34" style="image-rendering:pixelated;${beat?'':'filter:brightness(0) opacity(.45)'}"></canvas><div class="iinfo"><b>${beat?esc(bd[1]):'???'}</b><div class="mini">${beat?'Dungeon '+d+' boss':'Beat Dungeon '+d+' to unlock'}</div></div>${own?'<span class="mini">✔ Owned</span>':`<button class="btn sm gold" data-mbuy="${k}" ${!beat||hero.gold<pr?'disabled':''}>${beat?pr+'g':'🔒'}</button>`}</div>`;}).join('')}
  ${RAIDS.map(R=>{const k='r_'+R.id,beat=!!(hero.raids||{})[R.id],own=cb.models.includes(k);return`<div class="witem${own?' on':''}" style="cursor:default;border-color:${RAR[4].c}"><canvas data-mspr="${k}" width="34" height="34" style="image-rendering:pixelated;${beat?'':'filter:brightness(0) opacity(.45)'}"></canvas><div class="iinfo"><b style="color:${RAR[4].c}">${beat?esc(R.boss.name):'???'}</b><div class="mini">${beat?'Raid boss':'Beat the '+esc(R.n)+' raid'}</div></div>${own?'<span class="mini">✔ Owned</span>':`<button class="btn sm gold" data-mbuy="${k}" ${!beat||hero.gold<RAID_MODEL?'disabled':''}>${beat?RAID_MODEL+'g':'🔒'}</button>`}</div>`;}).join('')}</div>`;
 return h;}
function bindDispTab(){const cb=dispFix(),re=()=>openCabin();
 document.querySelectorAll('canvas[data-mspr]').forEach(cv=>{const m=modelInfo(cv.dataset.mspr);if(m)sprToCanvas(cv,m.type,m.pal);});
 document.querySelectorAll('[data-dbuy]').forEach(b=>b.onclick=()=>{const d=DISP_BY[b.dataset.dbuy];if(!d||cb.items.includes(d.id)||hero.gold<d.p||(d.h||0)>houseOf().tier)return;hero.gold-=d.p;cb.items.push(d.id);dispFix(cb);snd('chest');saveHero();re();});
 document.querySelectorAll('[data-mbuy]').forEach(b=>b.onclick=()=>{const k=b.dataset.mbuy,pr=k[0]==='d'?modelPrice(+k.slice(1)):RAID_MODEL,beat=k[0]==='d'?(hero.cleared||[]).includes(+k.slice(1)):!!(hero.raids||{})[k.slice(2)];if(!beat||cb.models.includes(k)||hero.gold<pr)return;hero.gold-=pr;cb.models.push(k);snd('chest');saveHero();toast(`🗿 New scale model: <b>${esc(modelInfo(k).n)}</b>! Put it on a display.`);re();});
 document.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{const[d,i]=b.dataset.slot.split(':');CAB_UI.pick=CAB_UI.pick&&CAB_UI.pick.d===d&&CAB_UI.pick.i===+i?null:{d,i:+i};re();});
 const dp=document.getElementById('dPick');if(dp)try{dp.scrollIntoView({block:'nearest'});}catch(e){}const px=document.querySelector('[data-pickx]');if(px)px.onclick=()=>{CAB_UI.pick=null;re();};
 document.querySelectorAll('[data-put]').forEach(b=>b.onclick=()=>{const p=CAB_UI.pick;if(!p)return;const id=b.dataset.put||null;if(id){const w=shelfWhere(id);if(w)cb.disp[w[0]][w[1]]=null;}cb.disp[p.d][p.i]=id;CAB_UI.pick=null;snd('coin');saveHero();re();});}
{const _ocD=openCabin;openCabin=function(){const want=CAB_UI.tab==='disp';if(want)CAB_UI.tab='shop';_ocD.apply(this,arguments);if(want)CAB_UI.tab='disp';
 try{if(!hero||!hero.cabin)return;const tb=document.querySelector('#modalBody [data-ctab]');if(!tb)return;const row=tb.parentElement;
  row.insertAdjacentHTML('beforeend',`<button class="btn sm${want?' gold':''}" data-ctab2="disp">🗄️ Displays</button>`);row.querySelector('[data-ctab2]').onclick=()=>{CAB_UI.tab='disp';CAB_UI.sel=null;CAB_UI.pick=null;openCabin();};
  if(!want){CAB_UI.pick=null;return;}
  row.querySelectorAll('[data-ctab]').forEach(b=>b.classList.remove('gold'));while(row.nextSibling)row.nextSibling.remove();row.insertAdjacentHTML('afterend',dispTabHTML());bindDispTab();}catch(e){console.warn('disp',e);}};}

// ==================== V78: HOLIDAY DUNGEONS ====================
// During each holiday event a themed dungeon opens with its own monsters and boss. Monsters match the student's progress,
// questions come from their own subject and grade, and the boss gives holiday tokens plus a one-of-a-kind house keepsake.
Object.assign(SPR,{
 snowman:{pal:{k:'#1d1d1d',w:'#f4f8ff',o:'#ff8a1a',r:'#d23a3a',b:'#6b4a2b'},map:["....kkkk....","...kkkkkk...","..kkkkkkkk..","...wwwwww...","..wwkwwkww..","..wwwoowww..","b..rrrrrr..b",".bwwwkwwwwb.","..wwwwkwww..",".wwwwwkwwww.",".wwwwwwwwww.","..wwwwwwww.."]},
 gingerbread:{pal:{g:'#b8692c',w:'#fff6e8',r:'#e0303a',k:'#2a1a10'},map:["....gggg....","...gggggg...","...gkggkg...","...gwwwwg...","....gggg....","wggggrrggggw","..gggggggg..","...ggrrgg...","...gggggg...","..ggg..ggg..",".ggg....ggg.",".www....www."]},
 pumpkin:{pal:{o:'#ff8a1a',d:'#c75a0a',s:'#3f7f2a',y:'#ffe14a'},map:[".....ss.....","....ss......","..oodoodoo..",".ooodoodooo.","oooodoodoooo","ooyyooooyyoo","ooyyooooyyoo","oooooyyooooo","ooyyyyyyyyoo","oooyoyyoyooo",".ooodoodooo.","..oodoodoo.."]},
 ghost:{pal:{w:'#f2f4ff',b:'#b9c3e8',k:'#20243a'},map:["....wwww....","..wwwwwwww..",".wwwwwwwwww.",".wwkkwwkkww.",".wwkkwwkkww.",".wwwwwwwwww.",".wwwwkkwwww.",".wwwwwwwwww.","wwwwwwwwwwww","wwwwwwwwwwww","wbwwbwwbwwbw","b..b..b..b.."]},
 scarecrow:{pal:{h:'#6b4a2b',s:'#e8c547',f:'#d9b77a',k:'#2a1a10',r:'#b8323a',b:'#3a5a9a',p:'#6b4a2b'},map:["...hhhhhh...","..hhhhhhhh..","hhhhhhhhhhhh","...ffffff...","...fkffkf...","...ffkkff...","ssrrrrrrrrss","s.rrrrrrrr.s","...rrrrrr...","...bbbbbb...","...bb..bb...",".....pp....."]},
 turkey:{pal:{r:'#c0392b',o:'#e67e22',y:'#f1c40f',b:'#7a4a24',h:'#d23a3a',k:'#1d1d1d',l:'#e8a33a'},map:[".rr.oooo.rr.","rrooyyyyoorr","royy....yyor","oy..bbbb..yo","....kbbk....","...bbyybb...","...bbhbbb...","..bbbbbbbb..","..bbbbbbbb..","...bbbbbb...","....l..l....","...ll..ll..."]},
 heart:{pal:{p:'#ff7ab0',d:'#c2185b',w:'#ffffff',k:'#3a1020'},map:["............","..pp....pp..",".pppp..pppp.","pwpppppppppp","ppppkppkpppp","pppppppppppp",".ppppddpppp.","..pppddppp..","...pppppp...","....pppp....",".....pp.....","............"]},
 bee:{pal:{y:'#ffd84a',k:'#2a2a2a',w:'#e8f4ff'},map:["..ww....ww..",".wwww..wwww.",".wwww..wwww.","..ww.kk.ww..","...kkkkkk...","..yyyyyyyy..","..kkkkkkkk..","..yyyyyyyy..","..kkkkkkkk..","...yyyyyy...","....kkkk....",".....kk....."]},
 bunny:{pal:{w:'#f5f0e8',p:'#ffb6c9',k:'#2a1a10',n:'#ff7a9a'},map:["..ww....ww..","..wp....pw..","..wp....pw..","..wp....pw..","..wwwwwwww..",".wwwwwwwwww.",".wwkwwwwkww.",".wwwwnnwwww.","..wwwwwwww..",".wwwwwwwwww.","wwwwwwwwwwww",".ww.wwww.ww."]},
 crab:{pal:{r:'#e0503a',d:'#a8322a',k:'#1d1d1d',w:'#ffffff'},map:["............",".rr......rr.","rrr......rrr","r.r.w..w.r.r","..r.k..k.r..","..rrrrrrrr..",".rrrrrrrrrr.","rrrrddddrrrr",".rrrrrrrrrr.","r.r.rrrr.r.r","r..r....r..r","............"]},
 squid:{pal:{p:'#8a4ac4',d:'#5a2a8a',w:'#ffffff',k:'#1d1d1d'},map:["....pppp....","...pppppp...","..pppppppp..","..pppppppp..",".ppwkppwkpp.",".pppppppppp.","..pdppppdp..",".p.p.pp.p.p.","p..p.pp.p..p","p.p..pp..p.p",".p..p..p..p.","p..p....p..p"]}});
Object.assign(ETYPES,{
 snowman:{hp:1.1,at:.9,xp:1,names:['Snow Brute','Frosty Snowman','Slushy Snowman']},gingerbread:{hp:.8,at:1,xp:.9,names:['Gingerbread Golem','Gingerbread Guard','Crumbly Cookie']},
 pumpkin:{hp:1,at:1,xp:1,names:['Jack-o\'-Lantern','Pumpkin Brute','Grinning Gourd']},ghost:{hp:.8,at:1.1,xp:1,names:['Ghost','Spooky Specter','Wailing Phantom'],undead:1},
 scarecrow:{hp:1.1,at:1,xp:1,names:['Scarecrow','Straw Stalker','Field Guardian']},turkey:{hp:.8,at:.9,xp:.9,names:['Wild Turkey','Gobbler','Angry Tom']},
 heart:{hp:.8,at:.9,xp:.9,names:['Candy Heart','Sweetheart Sprite','Sugar Heart']},bee:{hp:.7,at:1,xp:.8,names:['Buzzing Bee','Bumblebee','Honey Guard']},
 bunny:{hp:.8,at:.9,xp:.9,names:['Hopping Bunny','Jackrabbit','Garden Hare']},crab:{hp:1,at:1,xp:1,names:['Beach Crab','Snapping Crab','Hermit Crab']},squid:{hp:1.2,at:1.1,xp:1.2,names:['Giant Squid','Ink Squid']}});
const HOLD={
 winter:{n:'The Snowy Workshop',biome:{name:'Snowy Workshop',floor:'#2b3a4d',floor2:'#33465c',wall:'#5d7fa3',top:'#cfe6ff'},mobs:[['snowman',null],['gingerbread',null],['goblin',{g:'#7fd0ff'},'Ice Imp']],
  boss:{type:'goblin',pal:{g:'#3f9a3f'},name:'Grumpkin the Gift Thief',taunt:"Every present in this workshop is MINE! You'll never answer your way past me!"},keep:'k_winter'},
 spooky:{n:'The Haunted Pumpkin Patch',biome:{name:'Haunted Pumpkin Patch',floor:'#1f1a26',floor2:'#272030',wall:'#3a2a40',top:'#ff8a1a'},mobs:[['pumpkin',null],['ghost',null],['bat',{k:'#3a2a40',e:'#ff8a1a'},'Shadow Bat']],
  boss:{type:'knight',pal:{k:'#1d1d1d',r:'#ff8a1a',R:'#ffb02e',h:'#1d1d1d'},name:'The Headless Horseman',taunt:'I lost my head... but I never lose a quiz!'},keep:'k_spooky'},
 harvest:{n:'The Harvest Barn',biome:{name:'Harvest Barn',floor:'#3d2a1a',floor2:'#47321f',wall:'#7a3a1f',top:'#e8a33a'},mobs:[['scarecrow',null],['turkey',null],['bat',{k:'#1d1d1d',e:'#ffcf4a'},'Cornfield Crow']],
  boss:{type:'pumpkin',pal:{o:'#e8c547',d:'#b89a2a',y:'#ff5a1a'},name:'The Great Gourd',taunt:"I'm the biggest squash in the patch, and I've had all season to study!"},keep:'k_harvest'},
 hearts:{n:'The Candy Heart Castle',biome:{name:'Candy Heart Castle',floor:'#3a1f2e',floor2:'#452536',wall:'#a8406e',top:'#ffb6d9'},mobs:[['heart',null],['slime',{g:'#ff7ab0',G:'#ffd1e3'},'Bubblegum Slime'],['bat',{k:'#ff9ac4',e:'#ffffff'},'Cupid Bat']],
  boss:{type:'knight',pal:{k:'#ff7ab0',r:'#ffffff',R:'#c2185b',h:'#ffd1e3'},name:'The Heartbreaker',taunt:'Roses are red, violets are blue, I have hard questions waiting for you!'},keep:'k_hearts'},
 spring:{n:'The Blooming Garden Maze',biome:{name:'Blooming Garden Maze',floor:'#24361f',floor2:'#2b4026',wall:'#4f8a3a',top:'#ffb6d9'},mobs:[['bee',null],['bunny',null],['slime',{g:'#3f8f2a',G:'#7fd05a'},'Thorny Vine']],
  boss:{type:'lich',pal:{p:'#3f8f2a',c:'#ffb6d9',y:'#ffd84a',o:'#ff7ab0'},name:'The Thorn Queen',taunt:'My garden grows wild — prune it if you can!'},keep:'k_spring'},
 summer:{n:'The Sunken Beach Cave',biome:{name:'Sunken Beach Cave',floor:'#2a3a3a',floor2:'#304444',wall:'#c9a56a',top:'#6fd0e8'},mobs:[['crab',null],['slime',{g:'#5fb8ff',G:'#bfe6ff'},'Jellyfish'],['bat',{k:'#e8eef6',e:'#1d1d1d'},'Seagull']],
  boss:{type:'squid',pal:null,name:'The Kraken',taunt:'Ten arms, a thousand questions, and zero mercy!'},keep:'k_summer'}};
Object.values(HOLD).forEach(H=>{H.biome.pool=()=>H.mobs.map(m=>m[0]);});
const holOn=()=>{try{if(settings.holDunOff)return false;const c=typeof classCfg==='function'?classCfg():null;if(c&&c.holDunOff)return false;}catch(e){}return true;};
function holToday(){const ev=curEvent();return ev&&HOLD[ev.id]&&holOn()?ev:null;}
function genHoliday(ev){const H=HOLD[ev.id],lay=Math.max(3,Math.min(12,hero.unlocked||1)),lvl=Math.max(1,Math.min(20,(hero.unlocked||1)))+18*NG();
 const T0=genDungeon(lay);T0.holiday=ev.id;T0.lvl=lvl;const bOld=T0.enemies.find(e=>e.boss)||T0.enemies[0];
 const mobs=T0.enemies.filter(e=>!e.boss).map(e=>{const[ty,pal,nm]=H.mobs[Math.floor(Math.random()*H.mobs.length)];const m=mkEnemy(ty,lvl,e.x,e.y);if(pal)m.pal=pal;if(nm)m.name=nm;m.hol=ev.id;return m;});
 const B=H.boss,boss=mkEnemy(B.type,lvl,bOld.x,bOld.y,{name:B.name,pal:B.pal,taunt:B.taunt});boss.hol=ev.id;
 T0.enemies=[boss].concat(mobs);T0.items=T0.items.filter(o=>o.kind!=='scroll'&&o.kind!=='altar');return T0;}
function enterHoliday(){const ev=holToday();if(!ev||!hero||PARTY)return;const H=HOLD[ev.id];P.trail=[];P.fr=[];TRAIL=[];D=genHoliday(ev);P.x=P.rx=D.start.cx;P.y=P.ry=D.start.cy;P.qx=P.qrx=P.x-1;P.qy=P.qry=P.y;
 hero.hp=Math.min(hero.hp,maxHP());computeVis();show('game');resizeCanvas();setMusic('dungeon');
 msg(`${ev.i} HOLIDAY DUNGEON: ${H.n}`,'#ffcf4a');msg(`Defeat ${H.boss.name} for ${ev.tok} holiday ${ev.tokN} and a special keepsake!`,'#ff9a8a');renderHUD();}
// draw the holiday colors: swap the layout dungeon's biome only while the map is drawn
{const _rnH=render;render=function(ts){if(!(D&&D.holiday&&HOLD[D.holiday]&&!D.world))return _rnH.apply(this,arguments);const k=Math.max(0,Math.min(BIOMES.length-1,Math.floor((D.d-1)/4))),old=BIOMES[k];BIOMES[k]=HOLD[D.holiday].biome;try{return _rnH.apply(this,arguments);}finally{BIOMES[k]=old;}};}
{const _hudH=renderHUD;renderHUD=function(){_hudH.apply(this,arguments);try{if(!D||!D.holiday||D.tower)return;const H=HOLD[D.holiday],ev=EVENTS.find(x=>x.id===D.holiday),s=document.querySelector('#hud .hgrp > span.mini');if(s&&/^Dungeon /.test(s.textContent))s.textContent=`${ev?ev.i:'🎉'} Holiday Dungeon · ${H.n} · Level ${D.lvl}`;}catch(e){}};}
{const _tmH=tryMove;tryMove=function(){if(!D||!D.holiday)return _tmH.apply(this,arguments);const dc=dungeonComplete;D.tower=true;dungeonComplete=holDone;try{return _tmH.apply(this,arguments);}finally{dungeonComplete=dc;if(D&&D.holiday)delete D.tower;}};}
{const _wH=win;win=function(){const e=Cb&&Cb.e,hol=!!(D&&D.holiday)&&!PARTY;if(!hol)return _wH.apply(this,arguments);const ev=EVENTS.find(x=>x.id===D.holiday);
 if(e&&e.boss)D.tower=true;try{_wH.apply(this,arguments);}finally{if(D)delete D.tower;}
 try{if(!ev||!e)return;const f=$('#cFeed');let add='';
  if(e.boss){evAdd(ev,10);D.holWon=true;hero.holWins=(hero.holWins||0)+1;hero.keeps=hero.keeps||[];const k=HOLD[ev.id].keep,first=!hero.keeps.includes(k);if(first)hero.keeps.push(k);
   add=`<p class="gold">${ev.i} +10 ${ev.tok} ${esc(ev.tokN)}!</p>`+(first?`<p class="gold">🎁 Holiday keepsake: <b>${KEEPS[k].i} ${esc(KEEPS[k].n)}</b>! Show it on a shelf in your house (🗄️ Displays).</p>`:'');}
  else{evAdd(ev,1);add=`<p class="mini">${ev.i} +1 ${ev.tok}</p>`;}
  saveHero();const rw=f&&f.querySelector('.win .row');if(rw)rw.insertAdjacentHTML('beforebegin',add);else if(f)f.insertAdjacentHTML('beforeend',add);}catch(err){}};}
function holDone(){if(!D||!D.holiday)return;const ev=EVENTS.find(x=>x.id===D.holiday),H=HOLD[D.holiday];saveHero();
 openModal(`<h2 class="px gold">${ev?ev.i:'🎉'} ${esc(H.n)} Cleared!</h2><p>You beat <b>${esc(H.boss.name)}</b>! Come back anytime during ${ev?esc(ev.n):'the holiday'} for more ${ev?esc(ev.tokN):'tokens'}.</p>${ev?`<div class="statrow"><span>${ev.tok} ${evTok(ev)} ${esc(ev.tokN)}</span></div>`:''}<div class="row"><button class="btn gold" id="hdGo">Return to Camp ▶</button>${ev?'<button class="btn" id="hdShop">🛍️ Holiday Shop</button>':''}</div>`,false);
 $('#hdGo').onclick=()=>{closeModal();goCamp(true);};const s=$('#hdShop');if(s)s.onclick=()=>{closeModal();goCamp(true);setTimeout(openEvent,200);};}
{const _dcH=dungeonComplete;dungeonComplete=function(){if(D&&D.holiday)return holDone();return _dcH.apply(this,arguments);};}
// holiday shop + camp banner get an "enter the dungeon" button
{const _oeH=openEvent;openEvent=function(){_oeH.apply(this,arguments);try{const ev=holToday();if(!ev||PARTY)return;const H=HOLD[ev.id],m=document.getElementById('modalBody');if(!m)return;const h2=m.querySelector('h2');if(!h2)return;
 h2.insertAdjacentHTML('afterend',`<div class="item" style="display:block;border:2px solid ${ev.c||'var(--gold)'}"><b>🏰 Holiday Dungeon: ${esc(H.n)}</b><div class="mini">Only during ${esc(ev.n)}. Battle holiday monsters with your own questions. Beat <b>${esc(H.boss.name)}</b> for +10 ${ev.tok} and a one-of-a-kind house keepsake (${KEEPS[H.keep].i} ${esc(KEEPS[H.keep].n)}).</div><div class="row" style="margin-top:6px"><button class="btn gold" id="hdEnter">⚔️ Enter ${esc(H.n)}</button></div></div>`);
 $('#hdEnter').onclick=()=>{closeModal();enterHoliday();};}catch(e){}};}
{const _rcH=renderCamp;renderCamp=function(){_rcH.apply(this,arguments);try{const ev=holToday(),b=$('#bEvent');if(!ev||!b||PARTY||$('#bHolD'))return;const H=HOLD[ev.id];
 b.insertAdjacentHTML('afterend',`<button class="btn gold" id="bHolD" style="width:100%;margin-top:6px">🏰 ${esc(H.n)} — holiday dungeon is open!</button>`);$('#bHolD').onclick=enterHoliday;}catch(e){}};}
// Teacher Hub: turn holiday dungeons off (Holiday Events setting)
{const _eoH=evOptHTML;evOptHTML=function(){return _eoH.apply(this,arguments)+`<label class="radio"><input type="checkbox" id="holDunT" ${settings.holDunOff?'':'checked'}> 🏰 Holiday dungeons open during each event (themed monsters and boss)</label>`;};}
{const _otH=openTeacher;openTeacher=function(){_otH.apply(this,arguments);try{const t=document.getElementById('holDunT');if(t&&!t.dataset.b){t.dataset.b='1';t.onchange=()=>{settings.holDunOff=!t.checked;store.set(SET_KEY,settings);};}}catch(e){}};}
