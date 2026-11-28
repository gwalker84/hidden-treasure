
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
