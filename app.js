"use strict";
const ST={done:"تم",progress:"قيد التنفيذ",waiting:"في انتظارك",blocked:"متوقف"};
const TYPES={request:"طلب",build:"بناء",video:"فيديو",account:"حساب",instruction:"تعليمة",publish:"نشر",doc:"مستند"};
const ICON={build:"🛠",video:"🎬",account:"🔑",instruction:"📌",publish:"🚀",doc:"📄",request:"✉️"};
const PAGES=[["overview","◉","نظرة عامة","نظرة"],["projects","▦","المشاريع","مشاريع"],["mind","✺","الخرائط الذهنية","الخريطة"],["videos","▶","مسار الفيديو","فيديو"],["rules","☰","القواعد الدائمة","القواعد"],["log","≣","السجل","السجل"]];
const COLS=[["idea","فكرة"],["script","سيناريو"],["building","قيد البناء"],["review","مراجعة"],["approved","معتمد"],["published","منشور"]];
const REPO="https://github.com/marxm7788-eng/activity-command-center";
const LS="acc_local_v2";
const EMPTYDB=()=>({meta:{},requests:[],instructions:[],videos:[],accounts:[],tasks:[]});
let REMOTE=null,LOCAL=null,DB=EMPTYDB(),page="overview",lastSync=null,err=false,loaded=false,lastSig="";
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const pill=s=>`<span class="pill ${esc(s)}">${esc(ST[s]||s)}</span>`;
const fmt=d=>{try{return new Date(d).toLocaleString("ar-EG",{day:"numeric",month:"long",hour:"numeric",minute:"2-digit"})}catch(e){return d}};
const fmtD=d=>{try{return new Date(d).toLocaleDateString("ar-EG",{day:"numeric",month:"long",year:"numeric"})}catch(e){return d}};
const nowLocal=()=>{const d=new Date(),p=n=>String(n).padStart(2,"0");return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`};
const safeUrl=u=>/^https?:\/\//i.test(u||"")?u:"";
const link=(u,t)=>safeUrl(u)?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>`:"";
const empty=(ico,t,hint,btn)=>`<div class="empty"><div class="big">${ico}</div><b>${t}</b>${hint||""}${btn||""}</div>`;
const projects=()=>{const m={};const add=(p,k,x)=>{if(!p||p==="عام")return;(m[p]=m[p]||{name:p,requests:[],tasks:[]})[k].push(x)};DB.requests.forEach(x=>add(x.project,"requests",x));DB.tasks.forEach(x=>add(x.project,"tasks",x));return Object.values(m)};
const projectNames=()=>[...new Set([...DB.requests,...DB.tasks,...DB.instructions].map(x=>x.project).filter(Boolean))];
function countUp(){document.querySelectorAll("[data-n]").forEach(el=>{const t=+el.dataset.n,t0=performance.now();const f=n=>{const k=Math.min(1,(n-t0)/800);el.textContent=Math.round(t*(1-Math.pow(1-k,3))).toLocaleString("ar-EG");if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)})}
/* ---------- local edits ---------- */
function readLocal(){try{const x=JSON.parse(localStorage.getItem(LS)||"null");return x&&x.db?x:null}catch(e){return null}}
function writeLocal(){try{localStorage.setItem(LS,JSON.stringify(LOCAL))}catch(e){alert("تعذر حفظ التعديلات في هذا المتصفح. نزّل الملف الآن حتى لا تضيع.")}}
function edited(){if(!LOCAL){LOCAL={base:REMOTE?.meta?.updated||"",db:clone(REMOTE||EMPTYDB()),n:0}}LOCAL.n=(LOCAL.n||0)+1;return LOCAL.db}
function commit(){LOCAL.db.meta=Object.assign({},LOCAL.db.meta,{updated:nowLocal()});writeLocal();DB=LOCAL.db;badge();render(false)}
function nextId(arr,p){let m=0;arr.forEach(x=>{const n=parseInt(String(x.id||"").replace(/\D/g,""))||0;if(n>m)m=n});return p+String(m+1).padStart(3,"0")}
function badge(){const n=LOCAL?LOCAL.n||1:0;["","2"].forEach(s=>{const b=$("#pubBadge"+s);if(!b)return;b.hidden=!n;b.textContent=n.toLocaleString("ar-EG")})}
/* ---------- forms ---------- */
const optsHtml=(o,v)=>Object.entries(o).map(([k,l])=>`<option value="${esc(k)}" ${k===v?"selected":""}>${esc(l)}</option>`).join("");
const projList=()=>`<datalist id="pl">${projectNames().map(p=>`<option value="${esc(p)}">`).join("")}</datalist>`;
const F={
 requests:{label:"طلب",pre:"R",title:"request",fields:[["request","ماذا حدث أو طُلب؟","text",1],["status","الحالة","select",1,ST],["project","المشروع","project",1],["type","النوع","select",0,TYPES],["date","التاريخ والوقت","datetime",1],["notes","ملاحظات","area"],["link","رابط (اختياري)","url"]]},
 tasks:{label:"مهمة",pre:"T",title:"task",fields:[["task","المهمة","text",1],["project","المشروع","project",1],["status","الحالة","select",1,ST],["next_step","الخطوة التالية","text"],["due","الموعد","date"],["steps","خطوات فرعية (كل خطوة في سطر)","lines"],["files","روابط الملفات (كل رابط في سطر)","lines"]]},
 videos:{label:"فيديو",pre:"V",title:"title",fields:[["title","العنوان","text",1],["channel","القناة","text"],["status","المرحلة","select",1,Object.fromEntries(COLS)],["preview","رابط المعاينة","url"],["sources","المصادر (اختياري)","text"],["rights","حالة الحقوق (اختياري)","text"],["date","التاريخ","date"]]},
 instructions:{label:"قاعدة",pre:"I",title:"rule",fields:[["rule","اسم القاعدة","text",1],["text","نص القاعدة","area",1],["project","المشروع","project"],["date","التاريخ","date"]]},
 accounts:{label:"حساب",pre:"A",title:"platform",fields:[["platform","المنصة","text",1],["handle","اسم المستخدم (بدون بريد أو اسم حقيقي)","text",1],["status","الحالة","text"]]}
};
function openForm(tbl,id){const f=F[tbl];const it=id?DB[tbl].find(x=>x.id===id||(tbl==="accounts"&&x.platform===id)):null;
 const v=it?clone(it):{};if(!it){v.date=tbl==="requests"?nowLocal():new Date().toISOString().slice(0,10);v.status=tbl==="videos"?"idea":"progress";v.owner="المالك"}
 if(tbl==="requests"&&it)v.link=(it.links||[])[0]||"";if(tbl==="tasks"&&it){v.steps=(it.steps||[]).join("\n");v.files=(it.files||[]).join("\n")}
 const dt=tbl==="requests"?(v.date||"").slice(0,16):(v.date||"").slice(0,10);
 const html=f.fields.map(([k,l,t,req,o])=>{const val=k==="date"?dt:(v[k]??"");let c;
  if(t==="select")c=`<select name="${k}">${optsHtml(o,val)}</select>`;
  else if(t==="project")c=`<input name="${k}" list="pl" value="${esc(val)}" ${req?"required":""}>`;
  else if(t==="datetime")c=`<input type="datetime-local" name="${k}" value="${esc(val)}">`;
  else if(t==="date")c=`<input type="date" name="${k}" value="${esc(val)}">`;
  else if(t==="area"||t==="lines")c=`<textarea name="${k}" ${req?"required":""}>${esc(val)}</textarea>`;
  else c=`<input type="${t==="url"?"url":"text"}" name="${k}" value="${esc(val)}" ${req?"required":""}>`;
  return `<label>${l}${req?" *":""}</label>${c}`}).join("");
 openSheet((it?"تعديل ":"إضافة ")+f.label,`<form class="form" id="f">${projList()}${html}<p class="mut">لا يوجد حذف. لتغيير شيء غير صحيح عدّل حالته. يُحفظ في هذا المتصفح ثم تنزّل الملف وتنشره.</p><div class="acts"><button class="btn pri" type="submit">حفظ</button><button class="btn" type="button" id="fc">إلغاء</button></div></form>`);
 $("#fc").onclick=closeSheet;
 $("#f").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.target),o=Object.fromEntries(fd.entries());const db=edited();const o2=it?db[tbl].find(x=>x.id===it.id&&(tbl!=="accounts"||x.platform===it.platform)):{};
  if(!it){if(tbl!=="accounts")o2.id=nextId(db[tbl],f.pre);db[tbl].push(o2);if(tbl==="requests"){o2.owner="المالك"}}
  f.fields.forEach(([k,,t])=>{let x=(o[k]??"").toString().trim();if(t==="lines")x=x?x.split("\n").map(s=>s.trim()).filter(Boolean):[];if(tbl==="requests"&&k==="link"){o2.links=x?[x]:[];return}if(t==="url"&&x&&!safeUrl(x))x="";o2[k]=x});
  if(tbl==="tasks"||tbl==="requests")o2.updated=nowLocal();commit();closeSheet()}}
function chooser(){openSheet("ماذا تريد أن تضيف؟",`<div class="grid">${Object.entries(F).map(([k,f])=>`<button class="btn" data-add="${k}" style="text-align:right;padding:14px">${{requests:"✉️ طلب جديد في السجل",tasks:"✅ مهمة جديدة",videos:"🎬 فيديو جديد",instructions:"📌 قاعدة دائمة",accounts:"🔑 حساب"}[k]}</button>`).join("")}</div>`);
 document.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>openForm(b.dataset.add))}
function download(){const db=clone(LOCAL?LOCAL.db:REMOTE||DB);db.meta=Object.assign({},db.meta,{updated:nowLocal()});const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,1)],{type:"application/json"}));a.download="data.json";document.body.appendChild(a);a.click();a.remove()}
function publishPanel(){const n=LOCAL?LOCAL.n||1:0;const newer=LOCAL&&REMOTE&&(REMOTE.meta?.updated||"")>(LOCAL.base||"");
 openSheet("حفظ ونشر البيانات",`<p>${n?`عندك <b>${n.toLocaleString("ar-EG")}</b> تعديل محفوظ في هذا المتصفح فقط، ولم يُنشر بعد.`:"لا توجد تعديلات محلية. ما تراه هو المنشور."}</p>${newer?`<div class="banner">⚠️ النسخة المنشورة أحدث من التي بدأت منها. راجع قبل أن تستبدلها.</div>`:""}
 <button class="btn pri" id="dl" style="width:100%">⬇ تنزيل data.json</button>
 <h4>طريقة النشر</h4><ol class="how"><li>نزّل الملف من الزر أعلاه.</li><li>افتح <a href="${REPO}/upload/main" target="_blank" rel="noopener noreferrer">صفحة رفع الملفات في المستودع</a> بحسابك على GitHub. أو افتح <a href="${REPO}/edit/main/data.json" target="_blank" rel="noopener noreferrer">data.json للتعديل</a> والصق المحتوى كله مكان القديم.</li><li>اضغط Commit changes. يظهر التحديث على الموقع خلال دقيقة تقريبًا.</li><li>بعد ظهور تعديلك يمكنك الضغط على «مسح التعديلات المحلية».</li></ol>
 <p class="mut">الصفحة لا تستطيع الكتابة في المستودع بنفسها لأن ذلك يحتاج مفتاح وصول سري، ولا يصح وضعه في صفحة عامة.</p>
 ${n?`<button class="btn" id="dz" style="width:100%;margin-top:8px">مسح التعديلات المحلية</button>`:""}`);
 $("#dl").onclick=download;const z=$("#dz");if(z)z.onclick=()=>{if(confirm("سيُحذف ما لم تنزّله. متأكد؟")){LOCAL=null;localStorage.removeItem(LS);DB=REMOTE||EMPTYDB();badge();closeSheet();render(false)}}}
/* ---------- sheet ---------- */
function openSheet(t,h){$("#stitle").textContent=t;$("#sbody").innerHTML=h;$("#sheet").classList.add("open");$("#scrim").classList.add("on");$("#sheet").scrollTop=0}
function closeSheet(){$("#sheet").classList.remove("open");$("#scrim").classList.remove("on")}
const sheetOpen=()=>$("#sheet").classList.contains("open");
/* ---------- pages ---------- */
function overview(){
 const today=new Date().toDateString();
 const open=DB.tasks.filter(t=>t.status!=="done").length,rev=DB.videos.filter(v=>v.status==="review").length,pub=DB.videos.filter(v=>v.status==="published").length;
 const rt=DB.requests.filter(r=>new Date(r.date).toDateString()===today).length;
 const k=[["مهام مفتوحة",open],["فيديوهات قيد المراجعة",rev],["فيديوهات منشورة",pub],["طلبات اليوم",rt]];
 const ev=[...DB.requests].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,50);
 const cnt=s=>DB.requests.filter(r=>r.status===s).length;
 return `<div class="top"><div><h1>نظرة عامة</h1><div class="sub">كل ما تعمل عليه، من بياناتك الفعلية</div></div></div>
 <div class="grid kpis">${k.map(([l,n])=>`<div class="card kpi"><div class="n" data-n="${n}">٠</div><div class="l">${l}</div></div>`).join("")}</div>
 <div class="pills">${Object.keys(ST).map(s=>`<span>${pill(s)} <b>${cnt(s).toLocaleString("ar-EG")}</b></span>`).join("")}</div>
 <div class="card"><h3>آخر ${ev.length.toLocaleString("ar-EG")} حدثًا</h3>${ev.length?`<div class="tl">${ev.map(e=>`<div class="ev" data-r="${esc(e.id)}"><div class="ico">${ICON[e.type]||"•"}</div><div class="t"><div>${esc(e.request)}</div><small>${fmt(e.date)} · ${esc(e.project)}</small></div>${pill(e.status)}</div>`).join("")}</div>`:empty("🗒","لا توجد أحداث بعد","<div>أي طلب تسجّله يظهر هنا.</div>",`<button class="btn pri" data-add="requests">تسجيل طلب</button>`)}</div>`}
function projectsPage(){const ps=projects();
 if(!ps.length)return `<div class="top"><div><h1>المشاريع</h1></div></div>`+empty("▦","لا توجد مشاريع بعد","<div>تظهر المشاريع تلقائيًا عند تسجيل طلب أو مهمة باسم مشروع.</div>",`<button class="btn pri" data-add="tasks">إضافة مهمة</button>`);
 return `<div class="top"><div><h1>المشاريع</h1><div class="sub">${ps.length.toLocaleString("ar-EG")} مشاريع</div></div></div><div class="grid pgrid">${ps.map(p=>{const items=p.tasks.length+p.requests.length,dn=p.tasks.filter(t=>t.status==="done").length+p.requests.filter(r=>r.status==="done").length,pr=items?Math.round(dn/items*100):0;const opn=p.tasks.filter(t=>t.status!=="done"),nx=opn.find(t=>t.next_step);
 return `<div class="card pc" data-proj="${esc(p.name)}" tabindex="0"><h3>${esc(p.name)}</h3><div class="bar"><i style="width:${pr}%"></i></div><div class="row"><span>${pr.toLocaleString("ar-EG")}٪ مكتمل</span><span>${opn.length.toLocaleString("ar-EG")} مهمة مفتوحة · ${p.requests.length.toLocaleString("ar-EG")} طلب</span></div><p style="margin:12px 0 0;font-size:14px"><span class="mut">الخطوة التالية:</span> ${nx?esc(nx.next_step):"لا توجد خطوة معلّقة"}</p></div>`}).join("")}</div>`}
function openProject(n){const p=projects().find(x=>x.name===n);if(!p)return;
 openSheet(n,`<h4>المهام</h4>${p.tasks.map(t=>`<div class="vc"><div class="hd"><span>${pill(t.status)}</span><button class="iconbtn" data-edit="tasks:${esc(t.id)}" aria-label="تعديل">✎</button></div><div>${esc(t.task)}</div><small>${t.next_step?"الخطوة التالية: "+esc(t.next_step):""}${t.due?" · الموعد "+fmtD(t.due):""}</small>${(t.steps||[]).length?`<ul class="steps mut">${t.steps.map(s=>`<li>${esc(s)}</li>`).join("")}</ul>`:""}</div>`).join("")||empty("✅","لا توجد مهام لهذا المشروع","",`<button class="btn" data-add="tasks">إضافة مهمة</button>`)}
 <h4>كل الطلبات (${p.requests.length.toLocaleString("ar-EG")})</h4>${[...p.requests].sort((a,b)=>b.date.localeCompare(a.date)).map(r=>`<div class="vc"><div class="hd"><span>${pill(r.status)}</span><button class="iconbtn" data-edit="requests:${esc(r.id)}" aria-label="تعديل">✎</button></div><div>${esc(r.request)}</div><small>${fmt(r.date)}${r.notes?" · "+esc(r.notes):""}</small>${(r.links||[]).map(l=>`<div>${link(l,"فتح الرابط ↗")}</div>`).join("")}</div>`).join("")}`)}
function showReq(id){const r=DB.requests.find(x=>x.id===id);if(!r)return;openSheet("تفاصيل الطلب",`<div class="vc">${pill(r.status)}<h3 style="margin-top:8px">${esc(r.request)}</h3><p>${fmt(r.date)}<br>المشروع: ${esc(r.project)}<br>النوع: ${esc(TYPES[r.type]||"—")}<br>المسؤول: ${esc(r.owner)}</p><p>${esc(r.notes)||"<span class=mut>لا توجد ملاحظات</span>"}</p>${(r.links||[]).map(l=>`<div>${link(l,esc(l))}</div>`).join("")}<button class="btn sm" data-edit="requests:${esc(r.id)}">✎ تعديل</button></div>`)}
function videosPage(){
 const head=`<div class="top"><div><h1>مسار الفيديو</h1><div class="sub">${DB.videos.length.toLocaleString("ar-EG")} فيديو</div></div><button class="btn pri" data-add="videos">＋ فيديو</button></div>`;
 const acc=`<h2>الحسابات</h2>${DB.accounts.length?`<div class="grid pgrid">${DB.accounts.map(a=>`<div class="card"><div class="vc" style="border:0;background:none;padding:0;margin:0"><div class="hd"><b>${esc(a.platform)}</b><button class="iconbtn" data-edit="accounts:${esc(a.platform)}" aria-label="تعديل">✎</button></div><div class="mut">${esc(a.handle)}</div><div>${esc(a.status)}</div></div></div>`).join("")}</div>`:empty("🔑","لا توجد حسابات مسجلة","",`<button class="btn" data-add="accounts">إضافة حساب</button>`)}`;
 if(!DB.videos.length)return head+empty("🎬","لا توجد فيديوهات بعد","",`<button class="btn pri" data-add="videos">إضافة فيديو</button>`)+acc;
 return head+`<div class="kan">${COLS.map(([k,l])=>{const v=DB.videos.filter(x=>x.status===k);return `<div class="col"><h4>${l}<span>${v.length.toLocaleString("ar-EG")}</span></h4>${v.map(x=>`<div class="vc"><div class="hd"><b style="min-width:0;overflow-wrap:anywhere">${esc(x.title)}</b><button class="iconbtn" data-edit="videos:${esc(x.id)}" aria-label="تعديل">✎</button></div><div class="mut" style="margin:4px 0">${esc(x.channel||"")}${x.date?" · "+fmtD(x.date):""}</div>${x.kind?`<span class="tag">${esc(x.kind)}</span> `:""}${x.rights?`<span class="rb">الحقوق: ${esc(x.rights)}</span>`:""}${x.sources?`<div class="mut" style="margin-top:4px">المصادر: ${esc(x.sources)}</div>`:""}${x.preview?`<div style="margin-top:6px">${link(x.preview,"معاينة ↗")}</div>`:""}</div>`).join("")||`<div class="mut">لا يوجد شيء في هذه المرحلة</div>`}</div>`}).join("")}</div>${acc}`}
function rulesPage(){return `<div class="top"><div><h1>القواعد الدائمة</h1><div class="sub">التعليمات المستمرة التي أعمل بها</div></div><button class="btn pri" data-add="instructions">＋ قاعدة</button></div><div class="tools"><input type="search" id="rq" placeholder="ابحث في القواعد…"></div><div id="rl"></div>`}
function drawRules(){const q=($("#rq")?.value||"").trim();const l=DB.instructions.filter(i=>(i.rule+i.text+i.project).includes(q));$("#rl").innerHTML=l.length?l.map(i=>`<div class="card rule"><div class="vc" style="border:0;background:none;padding:0;margin:0"><div class="hd"><b>${esc(i.rule)}</b><button class="iconbtn" data-edit="instructions:${esc(i.id)}" aria-label="تعديل">✎</button></div>${esc(i.text)}<br><small>${i.date?fmtD(i.date):""}${i.project?" · "+esc(i.project):""}</small></div></div>`).join(""):(q?empty("🔍","لا توجد نتائج","<div>جرّب كلمة أخرى.</div>"):empty("📌","لا توجد قواعد بعد","",`<button class="btn pri" data-add="instructions">إضافة قاعدة</button>`))}
function logPage(){const pr=[...new Set(DB.requests.map(r=>r.project))];return `<div class="top"><div><h1>السجل</h1><div class="sub">${DB.requests.length.toLocaleString("ar-EG")} طلبًا مسجلًا</div></div><button class="btn pri" data-add="requests">＋ طلب</button></div><div class="tools"><input type="search" id="lq" placeholder="ابحث في السجل…"><select id="ls"><option value="">كل الحالات</option>${Object.entries(ST).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select><select id="lp"><option value="">كل المشاريع</option>${pr.map(p=>`<option>${esc(p)}</option>`).join("")}</select><button class="btn" id="csv">تصدير CSV</button></div><div class="card tw"><table><thead><tr><th>التاريخ</th><th>الطلب</th><th>الحالة</th><th>المشروع</th><th>المسؤول</th><th>ملاحظات</th><th></th></tr></thead><tbody id="lb"></tbody></table></div><div class="lcards" id="lc"></div>`}
function logRows(){const q=$("#lq").value.trim(),s=$("#ls").value,p=$("#lp").value;return DB.requests.filter(r=>(!q||(r.request+r.notes+r.project).includes(q))&&(!s||r.status===s)&&(!p||r.project===p)).sort((a,b)=>b.date.localeCompare(a.date))}
function drawLog(){const l=logRows();const none=`<div style="padding:10px">${empty("🔍","لا توجد نتائج","<div>غيّر البحث أو الفلاتر.</div>")}</div>`;
 $("#lb").innerHTML=l.length?l.map(r=>`<tr><td>${fmt(r.date)}</td><td>${esc(r.request)} ${(r.links||[]).map(x=>link(x,"↗")).join(" ")}</td><td>${pill(r.status)}</td><td>${esc(r.project)}</td><td>${esc(r.owner)}</td><td>${esc(r.notes)}</td><td><button class="iconbtn" data-edit="requests:${esc(r.id)}" aria-label="تعديل">✎</button></td></tr>`).join(""):`<tr><td colspan=7>${none}</td></tr>`;
 $("#lc").innerHTML=l.length?l.map(r=>`<div class="card" style="margin-bottom:10px;padding:14px"><div class="hd" style="display:flex;justify-content:space-between;gap:8px">${pill(r.status)}<button class="iconbtn" data-edit="requests:${esc(r.id)}" aria-label="تعديل">✎</button></div><div style="margin:8px 0 4px">${esc(r.request)}</div><small>${fmt(r.date)} · ${esc(r.project)}</small>${r.notes?`<div class="mut" style="margin-top:4px">${esc(r.notes)}</div>`:""}${(r.links||[]).map(x=>`<div>${link(x,"فتح الرابط ↗")}</div>`).join("")}</div>`).join(""):none}
function csv(){const l=logRows(),h=["id","date","request","status","project","owner","notes","links"];const q=v=>'"'+String(v??"").replace(/"/g,'""')+'"';const t="\ufeff"+[h.join(",")].concat(l.map(r=>h.map(k=>q(Array.isArray(r[k])?r[k].join(" "):(k==="status"?ST[r[k]]:r[k]))).join(","))).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/csv;charset=utf-8"}));a.download="log.csv";a.click()}
/* ---------- mind map ---------- */
let MM={collapsed:new Set(),pos:{},tx:0,ty:0,k:1,proj:"",seeded:0,init:0};
const SC={done:"#34d399",progress:"#22d3ee",waiting:"#fbbf24",blocked:"#fb7185",root:"#8b5cf6"};
function tree(){const ps=projects().filter(p=>!MM.proj||p.name===MM.proj);const root={id:"root",label:"الأهداف",st:"root",kids:[],info:"كل المشاريع"};
 ps.forEach(p=>{const ts=p.tasks;const pst=ts.length&&ts.every(t=>t.status==="done")?"done":ts.some(t=>t.status==="blocked")?"blocked":ts.some(t=>t.status==="progress")?"progress":ts.length?"waiting":"done";
 const pn={id:"p:"+p.name,label:p.name,st:pst,kids:[],info:`${ts.length.toLocaleString("ar-EG")} مهمة · ${p.requests.length.toLocaleString("ar-EG")} طلب`};
 ts.forEach(t=>{const tn={id:"t:"+t.id,label:t.task,st:t.status,kids:[],info:`${t.next_step?"الخطوة التالية: "+t.next_step:""}${t.due?"\nالموعد: "+t.due:""}`};
 (t.steps||[]).forEach((s,i)=>tn.kids.push({id:"s:"+t.id+i,label:s,st:t.status==="done"?"done":"waiting",kids:[],info:"خطوة فرعية"}));
 (t.files||[]).forEach((f,i)=>tn.kids.push({id:"f:"+t.id+i,label:"ملف مرتبط ↗",st:"done",kids:[],info:f,link:f}));pn.kids.push(tn)});root.kids.push(pn)});return root}
function layout(n,d,c){n.d=d;const vis=MM.collapsed.has(n.id)?[]:n.kids;if(!vis.length){n.y=c.y;c.y+=46}else{vis.forEach(k=>layout(k,d+1,c));n.y=(vis[0].y+vis[vis.length-1].y)/2}n.x=-d*230;n.vis=vis}
function flat(n,a=[]){a.push(n);n.vis.forEach(k=>flat(k,a));return a}
function mmPage(){const ps=projects();return `<div class="top"><div><h1>الخرائط الذهنية</h1><div class="sub">تُبنى تلقائيًا من البيانات. اسحب للتحريك، واستخدم إصبعين أو عجلة الفأرة للتكبير، واضغط ضغطتين لطي العقدة.</div></div></div><div class="tools"><select id="mp"><option value="">كل المشاريع</option>${ps.map(p=>`<option ${p.name===MM.proj?"selected":""}>${esc(p.name)}</option>`).join("")}</select><button class="btn" id="mreset">إعادة الضبط</button></div><div class="pills">${Object.entries(ST).map(([k,v])=>`<span class="pill ${k}">${v}</span>`).join("")}</div><div class="mmwrap"><svg id="mm"></svg><div class="mmpanel" id="mpanel"></div><div class="mmctl"><button class="btn" id="zi" aria-label="تكبير">＋</button><button class="btn" id="zo" aria-label="تصغير">－</button></div></div>`}
function drawMM(){const svg=$("#mm");if(!svg)return;if(!projects().length){$(".mmwrap").innerHTML=empty("✺","لا توجد بيانات لبناء الخريطة","<div>أضف مشروعًا أو مهمة أولًا.</div>",`<button class="btn pri" data-add="tasks">إضافة مهمة</button>`);return}
 if(!MM.seeded){DB.tasks.forEach(t=>MM.collapsed.add("t:"+t.id));MM.seeded=1}
 const root=tree();layout(root,0,{y:0});const ns=flat(root);ns.forEach(n=>{if(MM.pos[n.id]){n.x+=MM.pos[n.id].dx;n.y+=MM.pos[n.id].dy}});
 const W=svg.clientWidth,H=svg.clientHeight;
 if(!MM.init){const ys=ns.map(n=>n.y),mn=Math.min(...ys),mx=Math.max(...ys),sp=mx-mn+60,xs=ns.map(n=>n.x),wd=Math.max(...xs)-Math.min(...xs)+240;MM.k=Math.max(.45,Math.min(1,H/sp,W/wd));MM.tx=W-90*MM.k-16;MM.ty=H/2-(mn+mx)/2*MM.k;MM.init=1}
 let h="";const byId={};ns.forEach(n=>byId[n.id]=n);
 ns.forEach(n=>n.vis.forEach(k=>{h+=`<path d="M${n.x-90} ${n.y} C${n.x-140} ${n.y},${k.x+140} ${k.y},${k.x+90} ${k.y}" fill="none" stroke="${SC[k.st]}" stroke-opacity=".5" stroke-width="2"/>`}));
 ns.forEach(n=>{const lb=n.label.length>26?n.label.slice(0,25)+"…":n.label;h+=`<g class="node" data-id="${esc(n.id)}" transform="translate(${n.x},${n.y})" style="color:${SC[n.st]};cursor:pointer"><rect x="-90" y="-17" width="180" height="34" rx="14" fill="rgba(12,19,36,.95)" stroke="${SC[n.st]}"/><text text-anchor="middle" y="5">${esc(lb)}</text>${n.kids.length?`<g data-tog="${esc(n.id)}"><circle cx="-90" cy="0" r="14" fill="${SC[n.st]}"/><text x="-90" y="5" text-anchor="middle" style="fill:#000;font-size:14px;font-weight:700">${MM.collapsed.has(n.id)?"+":"−"}</text></g>`:""}</g>`});
 svg.innerHTML=`<g id="vp" transform="translate(${MM.tx},${MM.ty}) scale(${MM.k})">${h}</g>`;svg._nodes=byId}
function mmBind(){const svg=$("#mm");if(!svg)return;const P=new Map();let drag=null,moved=false,pinch=null,lastTap=0,lastId="";
 const up=()=>$("#vp").setAttribute("transform",`translate(${MM.tx},${MM.ty}) scale(${MM.k})`);
 const zoomAt=(cx,cy,f)=>{const r=svg.getBoundingClientRect(),x=cx-r.left,y=cy-r.top,nk=Math.min(2.5,Math.max(.3,MM.k*f));f=nk/MM.k;MM.tx=x-(x-MM.tx)*f;MM.ty=y-(y-MM.ty)*f;MM.k=nk;up()};
 const toggle=id=>{MM.collapsed.has(id)?MM.collapsed.delete(id):MM.collapsed.add(id);drawMM()};
 const dist=()=>{const a=[...P.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)};
 const mid=()=>{const a=[...P.values()];return[(a[0].x+a[1].x)/2,(a[0].y+a[1].y)/2]};
 svg.onpointerdown=e=>{P.set(e.pointerId,{x:e.clientX,y:e.clientY});try{svg.setPointerCapture(e.pointerId)}catch(x){}
  if(P.size===2){pinch=dist();drag=null;return}
  moved=false;const tg=e.target.closest("[data-tog]");if(tg){toggle(tg.dataset.tog);P.clear();return}
  const g=e.target.closest(".node");drag=g?{id:g.dataset.id,x:e.clientX,y:e.clientY,node:true}:{x:e.clientX,y:e.clientY,node:false}};
 svg.onpointermove=e=>{if(!P.has(e.pointerId))return;const old=P.get(e.pointerId);P.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(P.size===2&&pinch){const d=dist();const [cx,cy]=mid();zoomAt(cx,cy,d/pinch);pinch=d;moved=true;return}
  if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5)moved=true;if(!moved)return;
  if(drag.node){const p=MM.pos[drag.id]||{dx:0,dy:0};p.dx+=dx/MM.k;p.dy+=dy/MM.k;MM.pos[drag.id]=p;drag.x=e.clientX;drag.y=e.clientY;drawMM();try{svg.setPointerCapture(e.pointerId)}catch(x){}}
  else{MM.tx+=dx;MM.ty+=dy;drag.x=e.clientX;drag.y=e.clientY;up()}};
 const end=e=>{P.delete(e.pointerId);if(P.size<2)pinch=null;
  if(drag&&!moved&&P.size===0){const id=drag.node?drag.id:null;if(id){const t=Date.now();if(t-lastTap<350&&lastId===id){const n=svg._nodes[id];if(n.kids.length)toggle(id);lastTap=0;drag=null;return}lastTap=t;lastId=id;
   const n=svg._nodes[id],p=$("#mpanel");p.style.display="block";p.innerHTML=`<div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(n.label)}</b><button class="iconbtn" id="mpx" aria-label="إغلاق">✕</button></div><p>${n.st==="root"?"":pill(n.st)}</p><p style="white-space:pre-line" class="mut">${esc(n.link?"":n.info)}</p>${n.link?link(n.link,"فتح الملف ↗"):""}`;$("#mpx").onclick=()=>p.style.display="none"}}
  if(P.size===0)drag=null};
 svg.onpointerup=end;svg.onpointercancel=end;
 svg.onwheel=e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,e.deltaY<0?1.1:.9)};
 $("#zi").onclick=()=>{const r=svg.getBoundingClientRect();zoomAt(r.left+r.width/2,r.top+r.height/2,1.25)};$("#zo").onclick=()=>{const r=svg.getBoundingClientRect();zoomAt(r.left+r.width/2,r.top+r.height/2,.8)};
 $("#mreset").onclick=()=>{MM.pos={};MM.collapsed=new Set();MM.seeded=0;MM.init=0;drawMM()};
 $("#mp").onchange=e=>{MM.proj=e.target.value;MM.init=0;drawMM()}}
/* ---------- shell ---------- */
function nav(){$("#nav").innerHTML=PAGES.map(([k,i,l])=>`<a class="${k===page?"on":""}" data-p="${k}"><span class="i">${i}</span>${l}</a>`).join("");
 $("#tabbar").innerHTML=PAGES.map(([k,i,l,s])=>`<a class="${k===page?"on":""}" data-p="${k}"><span class="i">${i}</span>${s}</a>`).join("");
 document.querySelectorAll("[data-p]").forEach(a=>a.onclick=()=>{location.hash=a.dataset.p;scrollTo(0,0)})}
function render(keep){nav();const m=$("#view");
 if(!loaded){return}
 if(err&&!REMOTE&&!LOCAL){m.innerHTML=empty("⚠️","تعذر تحميل البيانات","<div>تحقق من الاتصال ثم أعد المحاولة.</div>",`<button class="btn pri" id="retry">إعادة المحاولة</button>`);$("#retry").onclick=refresh;return}
 const banner=LOCAL?`<div class="banner">✏️ عندك ${(LOCAL.n||1).toLocaleString("ar-EG")} تعديل محلي لم يُنشر بعد. <button class="btn sm" data-pub>تنزيل ونشر</button></div>`:"";
 if(page==="overview"){m.innerHTML=banner+overview();countUp();document.querySelectorAll(".ev").forEach(e=>e.onclick=()=>showReq(e.dataset.r))}
 else if(page==="projects"){m.innerHTML=banner+projectsPage();document.querySelectorAll(".pc").forEach(c=>{c.onclick=()=>openProject(c.dataset.proj);c.onkeydown=e=>{if(e.key==="Enter")openProject(c.dataset.proj)}})}
 else if(page==="mind"){if(keep&&$("#mm")){drawMM();return}m.innerHTML=banner+mmPage();setTimeout(()=>{drawMM();mmBind()},0)}
 else if(page==="videos")m.innerHTML=banner+videosPage();
 else if(page==="rules"){if(keep&&$("#rq")){drawRules();return}m.innerHTML=banner+rulesPage();$("#rq").oninput=drawRules;drawRules()}
 else if(page==="log"){if(keep&&$("#lq")){drawLog();return}m.innerHTML=banner+logPage();["lq","ls","lp"].forEach(i=>$("#"+i).oninput=drawLog);$("#csv").onclick=csv;drawLog()}}
document.addEventListener("click",e=>{const a=e.target.closest("[data-add]");if(a){e.preventDefault();openForm(a.dataset.add);return}const ed=e.target.closest("[data-edit]");if(ed){const[t,id]=ed.dataset.edit.split(":");openForm(t,id);return}if(e.target.closest("[data-pub]"))publishPanel()});
async function fetchRemote(){const r=await fetch("data.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)throw 0;return Object.assign(EMPTYDB(),await r.json())}
async function load(){try{REMOTE=await fetchRemote();lastSync=new Date();err=false}catch(e){err=true}
 LOCAL=readLocal();DB=LOCAL?LOCAL.db:(REMOTE||EMPTYDB());badge();
 const t=err?"فشل التحديث":"آخر مزامنة: "+lastSync.toLocaleTimeString("ar-EG",{hour:"numeric",minute:"2-digit"});
 ["","2"].forEach(s=>{$("#dot"+s).className="dot"+(err?" err":"");$("#syncText"+s).textContent=t});loaded=true}
async function refresh(){await load();lastSig=JSON.stringify(DB);render(true)}
function route(){page=(location.hash||"#overview").slice(1);if(!PAGES.some(p=>p[0]===page))page="overview";closeSheet();render(false)}
$("#sclose").onclick=closeSheet;$("#scrim").onclick=closeSheet;$("#fab").onclick=chooser;$("#addBtn2").onclick=chooser;$("#pubBtn").onclick=publishPanel;$("#pubBtn2").onclick=publishPanel;$("#syncBtn").onclick=refresh;
addEventListener("hashchange",route);addEventListener("keydown",e=>{if(e.key==="Escape")closeSheet()});
(async()=>{await load();lastSig=JSON.stringify(DB);route();setInterval(async()=>{if(sheetOpen()){await load();return}const before=lastSig;await load();lastSig=JSON.stringify(DB);if(lastSig!==before||page==="overview")render(true)},60000)})();
