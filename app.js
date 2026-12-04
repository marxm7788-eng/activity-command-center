const ST={done:"تم",progress:"قيد التنفيذ",waiting:"بانتظار المالك",blocked:"متوقف"};
const ICON={build:"🛠",video:"🎬",account:"🔑",instruction:"📌",publish:"🚀",doc:"📄",request:"✉️"};
const PAGES=[["overview","◉ نظرة عامة"],["projects","▦ المشاريع"],["mind","✺ الخرائط الذهنية"],["videos","▶ مسار الفيديو"],["rules","☰ القواعد الدائمة"],["log","≣ السجل"]];
const COLS=[["idea","فكرة"],["script","سيناريو"],["building","قيد البناء"],["review","مراجعة"],["approved","معتمد"],["published","منشور"]];
let DB={requests:[],instructions:[],videos:[],accounts:[],tasks:[]},page="overview",lastSync=null,err=false;
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const pill=s=>`<span class="pill ${s}">${ST[s]||esc(s)}</span>`;
const fmt=d=>{try{return new Date(d).toLocaleString("ar-EG",{dateStyle:"medium",timeStyle:"short"})}catch(e){return d}};
const empty=t=>`<div class="empty">${t}</div>`;
const projects=()=>{const m={};const add=(p,k,x)=>{if(!p)return;(m[p]=m[p]||{name:p,requests:[],tasks:[],videos:[]})[k].push(x)};DB.requests.forEach(x=>add(x.project,"requests",x));DB.tasks.forEach(x=>add(x.project,"tasks",x));return Object.values(m).filter(p=>p.name!=="عام")};
function countUp(){document.querySelectorAll("[data-n]").forEach(el=>{const t=+el.dataset.n,t0=performance.now();const f=n=>{const k=Math.min(1,(n-t0)/900);el.textContent=Math.round(t*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)})}
function nav(){$("#nav").innerHTML=PAGES.map(([k,l])=>`<a class="${k===page?"on":""}" data-p="${k}">${l}</a>`).join("");document.querySelectorAll("#nav a").forEach(a=>a.onclick=()=>{location.hash=a.dataset.p})}
function overview(){
 const today=new Date().toDateString();
 const open=DB.tasks.filter(t=>t.status!=="done").length,rev=DB.videos.filter(v=>v.status==="review").length,pub=DB.videos.filter(v=>v.status==="published").length;
 const rt=DB.requests.filter(r=>new Date(r.date).toDateString()===today).length;
 const k=[["مهام مفتوحة",open],["فيديوهات في المراجعة",rev],["فيديوهات منشورة",pub],["طلبات اليوم",rt]];
 const ev=[...DB.requests].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,50);
 const cnt=s=>DB.requests.filter(r=>r.status===s).length;
 return `<h1>نظرة عامة</h1><div class="sub">كل ما يجري العمل عليه، من بيانات حقيقية</div>
 <div class="grid kpis">${k.map(([l,n])=>`<div class="card kpi"><div class="n" data-n="${n}">0</div><div class="l">${l}</div></div>`).join("")}</div>
 <div class="tools">${Object.keys(ST).map(s=>`${pill(s)} <b>${cnt(s)}</b>`).join(" &nbsp; ")}</div>
 <div class="card"><h3 style="margin-top:0">آخر ${ev.length} حدث</h3>${ev.length?`<div class="tl">${ev.map(e=>`<div class="ev" data-r="${e.id}"><div class="ico">${ICON[e.type]||"•"}</div><div style="flex:1"><div>${esc(e.request)}</div><small>${fmt(e.date)} · ${esc(e.project)}</small></div>${pill(e.status)}</div>`).join("")}</div>`:empty("لا توجد أحداث مسجلة بعد")}</div>`}
function projectsPage(){const ps=projects();if(!ps.length)return `<h1>المشاريع</h1>${empty("لا توجد مشاريع بعد")}`;
 return `<h1>المشاريع</h1><div class="sub">${ps.length} مشاريع</div><div class="grid pgrid">${ps.map(p=>{const tot=p.tasks.length,dn=p.tasks.filter(t=>t.status==="done").length,pr=tot?Math.round(dn/tot*100):(p.requests.length&&p.requests.every(r=>r.status==="done")?100:0);const nx=p.tasks.find(t=>t.status!=="done");
 return `<div class="card pc" data-proj="${esc(p.name)}"><h3>${esc(p.name)}</h3><div class="bar"><i style="width:${pr}%"></i></div><div class="row"><span>${pr}%</span><span>${p.tasks.filter(t=>t.status!=="done").length} مفتوح · ${p.requests.length} طلب</span></div><p style="margin:10px 0 0;font-size:14px"><span style="color:var(--mut)">الخطوة التالية:</span> ${nx?esc(nx.next_step):"لا شيء معلّق"}</p></div>`}).join("")}</div>`}
function openProject(n){const p=projects().find(x=>x.name===n);if(!p)return;$("#dtitle").textContent=n;
 $("#dbody").innerHTML=`<h4>المهام</h4>${p.tasks.map(t=>`<div class="vc">${pill(t.status)} ${esc(t.task)}<br><small style="color:var(--mut)">الخطوة التالية: ${esc(t.next_step)} · الاستحقاق ${esc(t.due)}</small></div>`).join("")||empty("لا مهام")}<h4>كل الطلبات (${p.requests.length})</h4>${[...p.requests].sort((a,b)=>b.date.localeCompare(a.date)).map(r=>`<div class="vc">${pill(r.status)} ${esc(r.request)}<br><small style="color:var(--mut)">${fmt(r.date)}${r.notes?" · "+esc(r.notes):""}</small>${(r.links||[]).map(l=>`<br><a href="${esc(l)}" target="_blank" rel="noopener noreferrer">رابط</a>`).join("")}</div>`).join("")}`;$("#drawer").classList.add("open")}
function showReq(id){const r=DB.requests.find(x=>x.id===id);if(!r)return;$("#dtitle").textContent="تفاصيل الطلب";$("#dbody").innerHTML=`<div class="vc">${pill(r.status)}<h3>${esc(r.request)}</h3><p>${fmt(r.date)}<br>المشروع: ${esc(r.project)}<br>المسؤول: ${esc(r.owner)}</p><p>${esc(r.notes)||"لا ملاحظات"}</p>${(r.links||[]).map(l=>`<a href="${esc(l)}" target="_blank" rel="noopener noreferrer">${esc(l)}</a>`).join("<br>")}</div>`;$("#drawer").classList.add("open")}
function videosPage(){if(!DB.videos.length)return `<h1>مسار الفيديو</h1>${empty("لا توجد فيديوهات بعد")}`;
 return `<h1>مسار الفيديو</h1><div class="sub">${DB.videos.length} فيديو</div><div class="kan">${COLS.map(([k,l])=>{const v=DB.videos.filter(x=>x.status===k);return `<div class="col"><h4>${l}<span>${v.length}</span></h4>${v.map(x=>`<div class="vc"><b>${esc(x.title)}</b><div style="color:var(--mut);font-size:12px;margin:4px 0">${esc(x.channel)} · ${esc(x.sources)}</div><span class="rb ${x.rights==="غير مؤكد"?"unk":""}">الحقوق: ${esc(x.rights)}</span>${x.preview?`<div style="margin-top:6px"><a href="${esc(x.preview)}" target="_blank" rel="noopener noreferrer">معاينة ↗</a></div>`:""}</div>`).join("")||`<div style="color:var(--mut);font-size:13px">فارغ</div>`}</div>`}).join("")}</div>
 <h2 style="margin-top:30px">الحسابات</h2>${DB.accounts.length?`<div class="grid pgrid">${DB.accounts.map(a=>`<div class="card"><b>${esc(a.platform)}</b><div style="color:var(--mut)">${esc(a.handle)}</div><div>${esc(a.status)}</div></div>`).join("")}</div>`:empty("لا حسابات")}`}
function rulesPage(){return `<h1>القواعد الدائمة</h1><div class="sub">التعليمات المستمرة</div><div class="tools"><input id="rq" placeholder="ابحث في القواعد…" style="min-width:280px"></div><div id="rl"></div>`}
function drawRules(){const q=($("#rq")?.value||"").trim();const l=DB.instructions.filter(i=>(i.rule+i.text+i.project).includes(q));$("#rl").innerHTML=l.length?l.map(i=>`<div class="card rule"><b>${esc(i.rule)}</b>${esc(i.text)}<br><small>${esc(i.date)} · ${esc(i.project)}</small></div>`).join(""):empty("لا نتائج")}
function logPage(){const pr=[...new Set(DB.requests.map(r=>r.project))];return `<h1>السجل</h1><div class="sub">${DB.requests.length} طلبًا</div><div class="tools"><input id="lq" placeholder="بحث…" style="min-width:240px"><select id="ls"><option value="">كل الحالات</option>${Object.entries(ST).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select><select id="lp"><option value="">كل المشاريع</option>${pr.map(p=>`<option>${esc(p)}</option>`).join("")}</select><button class="btn" id="csv">تصدير CSV</button></div><div class="card tw"><table><thead><tr><th>التاريخ</th><th>الطلب</th><th>الحالة</th><th>المشروع</th><th>المسؤول</th><th>ملاحظات</th></tr></thead><tbody id="lb"></tbody></table></div>`}
function logRows(){const q=$("#lq").value.trim(),s=$("#ls").value,p=$("#lp").value;return DB.requests.filter(r=>(!q||(r.request+r.notes+r.project).includes(q))&&(!s||r.status===s)&&(!p||r.project===p)).sort((a,b)=>b.date.localeCompare(a.date))}
function drawLog(){const l=logRows();$("#lb").innerHTML=l.length?l.map(r=>`<tr><td>${fmt(r.date)}</td><td>${esc(r.request)}${(r.links||[]).map(x=>` <a href="${esc(x)}" target="_blank" rel="noopener noreferrer">↗</a>`).join("")}</td><td>${pill(r.status)}</td><td>${esc(r.project)}</td><td>${esc(r.owner)}</td><td>${esc(r.notes)}</td></tr>`).join(""):`<tr><td colspan=6>${empty("لا نتائج")}</td></tr>`}
function csv(){const l=logRows(),h=["id","date","request","status","project","owner","notes","links"];const q=v=>'"'+String(v??"").replace(/"/g,'""')+'"';const t="\ufeff"+[h.join(",")].concat(l.map(r=>h.map(k=>q(Array.isArray(r[k])?r[k].join(" "):(k==="status"?ST[r[k]]:r[k]))).join(","))).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/csv;charset=utf-8"}));a.download="log.csv";a.click()}
/* ---------- mind map ---------- */
let MM={collapsed:new Set(),pos:{},tx:0,ty:0,k:1,sel:"",proj:""};
const SC={done:"#34d399",progress:"#22d3ee",waiting:"#fbbf24",blocked:"#fb7185",root:"#8b5cf6"};
function tree(){const ps=projects().filter(p=>!MM.proj||p.name===MM.proj);const root={id:"root",label:"الأهداف",st:"root",kids:[],info:"الجذر: كل المشاريع"};
 ps.forEach(p=>{const ts=p.tasks;const pst=ts.length&&ts.every(t=>t.status==="done")?"done":ts.some(t=>t.status==="blocked")?"blocked":ts.some(t=>t.status==="progress")?"progress":ts.length?"waiting":"done";
 const pn={id:"p:"+p.name,label:p.name,st:pst,kids:[],info:`${ts.length} مهمة · ${p.requests.length} طلب`};
 ts.forEach(t=>{const tn={id:"t:"+t.id,label:t.task,st:t.status,kids:[],info:`الخطوة التالية: ${t.next_step}\nالاستحقاق: ${t.due}`};
 (t.steps||[]).forEach((s,i)=>tn.kids.push({id:"s:"+t.id+i,label:s,st:t.status==="done"?"done":"waiting",kids:[],info:"خطوة فرعية"}));
 (t.files||[]).forEach((f,i)=>tn.kids.push({id:"f:"+t.id+i,label:"ملف مرتبط ↗",st:"done",kids:[],info:f,link:f}));pn.kids.push(tn)});root.kids.push(pn)});return root}
function layout(n,d,c){n.d=d;const vis=MM.collapsed.has(n.id)?[]:n.kids;if(!vis.length){n.y=c.y;c.y+=46}else{vis.forEach(k=>layout(k,d+1,c));n.y=(vis[0].y+vis[vis.length-1].y)/2}n.x=-d*230;n.vis=vis}
function flat(n,a=[]){a.push(n);n.vis.forEach(k=>flat(k,a));return a}
function mmPage(){const ps=projects();return `<h1>الخرائط الذهنية</h1><div class="sub">تُبنى تلقائيًا من البيانات. اسحب الخلفية للتحريك، وعجلة الفأرة للتكبير، وانقر مرتين لطي العقدة.</div><div class="tools"><select id="mp"><option value="">كل المشاريع</option>${ps.map(p=>`<option ${p.name===MM.proj?"selected":""}>${esc(p.name)}</option>`).join("")}</select><button class="btn" id="mreset">إعادة الضبط</button><span>${Object.entries(ST).map(([k,v])=>`<span class="pill ${k}">${v}</span>`).join(" ")}</span></div><div class="mmwrap"><svg id="mm"></svg><div class="mmpanel" id="mpanel"></div><div class="mmctl"><button class="btn" id="zi">＋</button><button class="btn" id="zo">－</button></div></div>`}
function drawMM(){const svg=$("#mm");if(!svg)return;if(!projects().length){svg.outerHTML=empty("لا بيانات لبناء الخريطة");return}
 if(!MM.seeded){DB.tasks.forEach(t=>MM.collapsed.add("t:"+t.id));MM.seeded=1}const root=tree();layout(root,0,{y:0});const ns=flat(root);
 ns.forEach(n=>{if(MM.pos[n.id]){n.x+=MM.pos[n.id].dx;n.y+=MM.pos[n.id].dy}});
 const W=svg.clientWidth,H=svg.clientHeight;if(!MM.init){const ys=ns.map(n=>n.y),sp=Math.max(...ys)-Math.min(...ys)+60;MM.k=Math.max(.55,Math.min(1,H/sp));MM.tx=W-140*MM.k;MM.ty=H/2-(Math.min(...ys)+Math.max(...ys))/2*MM.k;MM.init=1}
 let h="";const byId={};ns.forEach(n=>byId[n.id]=n);
 ns.forEach(n=>n.vis.forEach(k=>{h+=`<path d="M${n.x - 90} ${n.y} C${n.x-140} ${n.y},${k.x+140} ${k.y},${k.x+90} ${k.y}" fill="none" stroke="${SC[k.st]}" stroke-opacity=".5" stroke-width="2"/>`}));
 ns.forEach(n=>{const lb=n.label.length>26?n.label.slice(0,25)+"…":n.label;h+=`<g class="node" data-id="${esc(n.id)}" transform="translate(${n.x},${n.y})" style="color:${SC[n.st]};cursor:pointer"><rect x="-90" y="-17" width="180" height="34" rx="14" fill="rgba(12,19,36,.95)" stroke="${SC[n.st]}"/><text text-anchor="middle" y="5">${esc(lb)}</text>${n.kids.length?`<circle cx="-90" cy="0" r="9" fill="${SC[n.st]}" data-tog="${esc(n.id)}"/><text x="-90" y="4" text-anchor="middle" style="fill:#000;font-size:12px;font-weight:700;pointer-events:none">${MM.collapsed.has(n.id)?"+":"−"}</text>`:""}</g>`});
 svg.innerHTML=`<g id="vp" transform="translate(${MM.tx},${MM.ty}) scale(${MM.k})">${h}</g>`;
 svg._nodes=byId}
function mmBind(){const svg=$("#mm");if(!svg)return;let drag=null,pan=null,moved=false;
 const up=()=>{$("#vp").setAttribute("transform",`translate(${MM.tx},${MM.ty}) scale(${MM.k})`)};
 svg.onpointerdown=e=>{const g=e.target.closest(".node");moved=false;if(e.target.dataset.tog){const id=e.target.dataset.tog;MM.collapsed.has(id)?MM.collapsed.delete(id):MM.collapsed.add(id);drawMM();return}
  if(g){drag={id:g.dataset.id,x:e.clientX,y:e.clientY}}else pan={x:e.clientX,y:e.clientY};svg.setPointerCapture(e.pointerId)};
 svg.onpointermove=e=>{if(drag){const dx=(e.clientX-drag.x)/MM.k,dy=(e.clientY-drag.y)/MM.k;if(Math.abs(dx)+Math.abs(dy)>3)moved=true;if(moved){const p=MM.pos[drag.id]||{dx:0,dy:0};p.dx+=dx;p.dy+=dy;MM.pos[drag.id]=p;drag.x=e.clientX;drag.y=e.clientY;drawMM()}}
  else if(pan){MM.tx+=e.clientX-pan.x;MM.ty+=e.clientY-pan.y;pan.x=e.clientX;pan.y=e.clientY;up()}};
 svg.onpointerup=e=>{if(drag&&!moved){const n=svg._nodes[drag.id];const p=$("#mpanel");p.style.display="block";p.innerHTML=`<b>${esc(n.label)}</b><p>${n.st==="root"?"":pill(n.st)}</p><p style="white-space:pre-line;color:var(--mut)">${esc(n.info)}</p>${n.link?`<a href="${esc(n.link)}" target="_blank" rel="noopener noreferrer" style="color:var(--c1)">فتح الملف</a>`:""}`}drag=pan=null};
 svg.ondblclick=e=>{const g=e.target.closest(".node");if(g){const id=g.dataset.id;if(svg._nodes[id].kids.length){MM.collapsed.has(id)?MM.collapsed.delete(id):MM.collapsed.add(id);drawMM()}}};
 svg.onwheel=e=>{e.preventDefault();MM.k=Math.min(2.5,Math.max(.3,MM.k*(e.deltaY<0?1.1:.9)));up()};
 $("#zi").onclick=()=>{MM.k=Math.min(2.5,MM.k*1.2);up()};$("#zo").onclick=()=>{MM.k=Math.max(.3,MM.k/1.2);up()};
 $("#mreset").onclick=()=>{MM.pos={};MM.collapsed=new Set();MM.seeded=0;MM.k=1;MM.init=0;drawMM()};
 $("#mp").onchange=e=>{MM.proj=e.target.value;MM.init=0;drawMM()}}
/* ---------- router ---------- */
function render(keep){const m=$("#main");const scroll=m.scrollTop;nav();
 if(page==="overview"){m.innerHTML=overview();countUp();document.querySelectorAll(".ev").forEach(e=>e.onclick=()=>showReq(e.dataset.r))}
 else if(page==="projects"){m.innerHTML=projectsPage();document.querySelectorAll(".pc").forEach(c=>c.onclick=()=>openProject(c.dataset.proj))}
 else if(page==="mind"){if(keep&&$("#mm")){drawMM();return}m.innerHTML=mmPage();setTimeout(()=>{drawMM();mmBind()},0)}
 else if(page==="videos")m.innerHTML=videosPage();
 else if(page==="rules"){if(keep&&$("#rq")){drawRules();return}m.innerHTML=rulesPage();$("#rq").oninput=drawRules;drawRules()}
 else if(page==="log"){if(keep&&$("#lq")){drawLog();return}m.innerHTML=logPage();["lq","ls","lp"].forEach(i=>$("#"+i).oninput=drawLog);$("#csv").onclick=csv;drawLog()}}
async function load(){try{const r=await fetch("data.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)throw 0;DB=Object.assign({requests:[],instructions:[],videos:[],accounts:[],tasks:[]},await r.json());lastSync=new Date();err=false}catch(e){err=true}
 $("#dot").className="dot"+(err?" err":"");$("#syncText").textContent=err?"فشل التحديث":"آخر مزامنة: "+lastSync.toLocaleTimeString("ar-EG");return}
function route(){page=(location.hash||"#overview").slice(1);if(!PAGES.some(p=>p[0]===page))page="overview";render(false)}
$("#dclose").onclick=()=>$("#drawer").classList.remove("open");
$("#syncBtn").onclick=async()=>{await load();render(true)};
addEventListener("hashchange",route);
(async()=>{await load();route();setInterval(async()=>{await load();if(page==="overview"||page==="projects"||page==="videos"){const y=scrollY;render(true);scrollTo(0,y)}else if(page!=="mind")render(true)},60000)})();
