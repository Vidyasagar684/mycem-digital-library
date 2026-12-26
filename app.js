import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, addDoc, query, orderBy, limit, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
const $=id=>document.getElementById(id), config=window.MYCEM_CONFIG||{};
const configured=!!(config.firebase?.apiKey&&!String(config.firebase.apiKey).startsWith("PASTE_")&&config.firebase.projectId!=="YOUR_PROJECT_ID");
let app,auth,db;
if(configured){app=initializeApp(config.firebase);auth=getAuth(app);db=getFirestore(app);}
const overlay=$("adminOverlay"),openAdmin=()=>{overlay.classList.add("open");overlay.setAttribute("aria-hidden","false");document.body.style.overflow="hidden";},closeAdmin=()=>{overlay.classList.remove("open");overlay.setAttribute("aria-hidden","true");document.body.style.overflow="";};
$("adminOpen")?.addEventListener("click",openAdmin);$("adminClose")?.addEventListener("click",closeAdmin);overlay?.addEventListener("click",e=>{if(e.target===overlay)closeAdmin();});document.addEventListener("keydown",e=>{if(e.key==="Escape")closeAdmin();});
const msg=(id,s)=>{if($(id))$(id).textContent=s;},fmt=n=>Number(n||0).toLocaleString("en-IN");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateText=v=>{try{return new Date(v?.seconds?v.seconds*1000:v).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});}catch{return "Date not specified";}};
async function loadContent(){
 if(!configured)return;
 try{
  const st=await getDoc(doc(db,"publicContent","libraryStats"));
  if(st.exists()){const d=st.data();$("statVolumes").textContent=fmt(d.volumes);$("statTitles").textContent=fmt(d.titles);$("statDepartments").textContent=fmt((d.departments||[]).length);$("statArrivals").textContent=fmt(d.newArrivals||0);
   const rows=d.departments||[],max=Math.max(1,...rows.map(x=>Number(x.volumes)||0));
   if(rows.length)$("departmentStats").innerHTML=rows.map(x=>`<div class="department-row"><b>${esc(x.name)}</b><div class="department-track"><span style="width:${Math.min(100,100*(Number(x.volumes)||0)/max)}%"></span></div><span class="department-value">${fmt(x.volumes)}</span></div>`).join("");
  }
  const ns=await getDocs(query(collection(db,"notices"),orderBy("createdAt","desc"),limit(30)));
  if(!ns.empty)$("noticeList").innerHTML=ns.docs.map(s=>{const d=s.data();const created=d.createdAt?.seconds?d.createdAt.seconds*1000:new Date(d.createdAt||0).getTime();const isRecent=Number.isFinite(created)&&created>0&&(Date.now()-created)<7*24*60*60*1000;return `<article class="notice-item${isRecent?" is-new-notice":""}"><div class="notice-mark">✧</div><div><div class="notice-meta"><span class="notice-type">${esc(d.type||"Notice")}</span><span>${esc(d.audience||"All")}</span><span>${dateText(d.createdAt)}</span></div><h3>${esc(d.title)}</h3><p>${esc(d.body)}</p>${d.url?`<a href="${esc(d.url)}" target="_blank" rel="noopener">VIEW ATTACHMENT ↗</a>`:""}</div></article>`;}).join("");
  // Google Sheets is the public archive source; Firestore remains a fallback.
  if(!window.MYCEM_SHEET_CLIPS_LOADED){const cs=await getDocs(query(collection(db,"clippings"),orderBy("clipDate","desc"),limit(60)));if(cs.size)renderClips(cs.docs.map(s=>({id:s.id,...s.data()})));}
 }catch(e){console.warn("Could not load public content",e);}
}
const driveFileId=url=>{
 const v=String(url||"").trim();
 try{const u=new URL(v);return u.pathname.match(/\/(?:file|document|presentation|spreadsheets)\/d\/([\w-]+)/)?.[1]||u.searchParams.get("id")||u.pathname.match(/\/d\/([\w-]+)/)?.[1]||null;}
 catch{return v.match(/\/(?:file|document|presentation|spreadsheets)\/d\/([\w-]+)/)?.[1]||v.match(/\/d\/([\w-]+)/)?.[1]||v.match(/[?&]id=([\w-]+)/)?.[1]||null;}
};
const driveImageUrl=url=>{const id=driveFileId(url);return id?`https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1600`:String(url||"").trim();};
const drivePreviewUrl=url=>{const id=driveFileId(url);return id?`https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`:String(url||"").trim();};
function clippingKind(fileType,url){
 const declared=String(fileType||"").toLowerCase().trim(),u=String(url||"").toLowerCase().split(/[?#]/)[0];
 const ext=(u.match(/\.([a-z0-9]{2,6})$/)||[])[1]||"";
 const imageTypes=["jpg","jpeg","png","gif","webp","bmp","avif","tif","tiff","image/jpeg","image/png","image/webp"];
 const docTypes=["doc","docx","ppt","pptx","xls","xlsx","odt","ods","odp","rtf"];
 if(declared.includes("image")||imageTypes.includes(declared)||imageTypes.includes(ext))return "image";
 if(declared.includes("pdf")||ext==="pdf")return "pdf";
 if(docTypes.includes(declared)||docTypes.includes(ext)||/(word|document|powerpoint|presentation|excel|spreadsheet|office)/.test(declared))return "document";
 return "other";
}
function imageFallback(img){
 const id=img.dataset.driveId,original=img.dataset.original;
 const step=Number(img.dataset.fallbackStep||"0")+1;img.dataset.fallbackStep=String(step);
 const choices=id?[`https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}`,`https://drive.google.com/uc?export=view&id=${encodeURIComponent(id)}`,`https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1600`,original]:[original];
 const next=choices[step-1];if(next&&next!==img.src){img.src=next;return;}
 img.parentElement.innerHTML='<span class="preview-unavailable">Preview unavailable · Open file</span>';
}
// Inline image error handlers in generated cards need this module function on the window.
window.imageFallback=imageFallback;

let clips=[];
function renderClips(items){
 clips=items;const q=($("clipSearch")?.value||"").toLowerCase(),cat=$("clipCategory")?.value||"",filtered=items.filter(d=>(!cat||d.category===cat)&&`${d.title||""} ${d.source||""} ${d.category||""}`.toLowerCase().includes(q)),host=$("clippingGrid");
 if(!filtered.length){host.innerHTML='<div class="empty-panel"><span>▤</span><b>No matching clippings</b><p>Published clippings will appear here.</p></div>';return;}
 host.innerHTML=filtered.map(d=>{
  const url=String(d.fileUrl||"").trim(),kind=clippingKind(d.fileType,url),id=driveFileId(url);
  let preview="";
  if(kind==="image"){
   const src=driveImageUrl(url);
   preview=`<img src="${esc(src)}" data-original="${esc(url)}" data-drive-id="${esc(id||"")}" data-fallback-step="0" alt="${esc(d.title)}" loading="lazy" onerror="imageFallback(this)">`;
  }else{
   const src=drivePreviewUrl(url);
   preview=`<iframe src="${esc(src)}" title="${esc(d.title)}" loading="lazy" allow="autoplay; fullscreen" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
  }
  const kindLabel=kind==="image"?"Image":kind==="pdf"?"PDF":kind==="document"?"Document":"File";
  return `<article class="clip-card"><div class="clip-preview ${kind==="image"?"clip-image-preview":"clip-document-preview"}">${preview}</div><div class="clip-info"><h3>${esc(d.title)}</h3><p>${esc(d.source||"Newspaper")} · ${dateText(d.clipDate)} · ${esc(d.category||"General")} · ${kindLabel}</p><a href="${esc(url||"#")}" target="_blank" rel="noopener">OPEN / DOWNLOAD ↗</a></div></article>`;
 }).join("");
 requestAnimationFrame(()=>centerFirstCard(host,"clip-card"));
}

function parseCsv(text){
 const rows=[];let row=[],cell="",quoted=false;
 for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(ch==='"')quoted=false;else cell+=ch;}else if(ch==='"')quoted=true;else if(ch===','){row.push(cell);cell="";}else if(ch==='\n'){row.push(cell.replace(/\r$/,""));rows.push(row);row=[];cell="";}else cell+=ch;}
 if(cell.length||row.length){row.push(cell.replace(/\r$/,""));rows.push(row);}return rows;
}
function parseSheetDate(value){const v=String(value||"").trim();if(!v)return "";const m=v.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);if(m)return `${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`;const d=new Date(v);return Number.isNaN(d.getTime())?v:d.toISOString().slice(0,10);}
async function loadSheetClippings(){
 const url=config.googleSheet?.newspaperClippingsCsv;if(!url)return;
 try{const response=await fetch(url+(url.includes("?")?"&":"?")+"_="+Date.now(),{cache:"no-store"});if(!response.ok)throw Error(`CSV request failed (${response.status})`);const rows=parseCsv(await response.text());if(rows.length<2)throw Error("The published sheet has no clipping rows yet.");
  const headers=rows[0].map(x=>x.trim().toLowerCase().replace(/[^a-z0-9]/g,""));const idx=(...names)=>headers.findIndex(h=>names.includes(h));
  const col={source:idx("newspapername","newspaper","source"),date:idx("publicationdate","date"),title:idx("headline","title"),category:idx("category"),type:idx("filetype"),url:idx("googledrivepdflink","fileurl","pdflink")};
  if(col.title<0||col.url<0)throw Error("CSV headers must include Headline and Google Drive PDF Link.");
  const items=rows.slice(1).filter(r=>r.some(x=>String(x).trim())).map(r=>({title:r[col.title]||"Untitled clipping",source:col.source>=0?r[col.source]:"Newspaper",clipDate:parseSheetDate(col.date>=0?r[col.date]:""),category:col.category>=0&&r[col.category]?r[col.category]:"General",fileType:col.type>=0?r[col.type]:"PDF",fileUrl:col.url>=0?r[col.url]:""})).filter(x=>x.fileUrl);
  items.sort((a,b)=>String(b.clipDate).localeCompare(String(a.clipDate)));window.MYCEM_SHEET_CLIPS_LOADED=true;renderClips(items);msg("clippingFeedStatus",`${items.length} clipping(s) loaded from the library Google Sheet.`);
 }catch(e){console.warn("Google Sheets clipping feed unavailable; using Firebase fallback if available.",e);msg("clippingFeedStatus","The live Google Sheet could not be loaded. Please try again later.");}
}

$("clipSearch")?.addEventListener("input",()=>renderClips(clips));$("clipCategory")?.addEventListener("change",()=>renderClips(clips));
const search=$("search");search?.addEventListener("input",()=>{const q=search.value.trim().toLowerCase(),els=[...document.querySelectorAll("main .card,main .notice-item,main .clip-card")];let n=0;els.forEach(el=>{const ok=!q||el.innerText.toLowerCase().includes(q);el.style.display=ok?(el.classList.contains("card")?"flex":""):"none";if(ok)n++;});document.querySelectorAll("main .section").forEach(s=>{if(!q){s.style.display="";return;}const nodes=[...s.querySelectorAll(".card,.notice-item,.clip-card")];if(nodes.length)s.style.display=nodes.some(x=>x.style.display!=="none")?"":"none";else s.style.display=s.innerText.toLowerCase().includes(q)?"":"none";});$("empty").style.display=q&&!n?"block":"none";});
let installPrompt;const installBtn=$("installBtn");window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;if(installBtn)installBtn.style.display="block";});installBtn?.addEventListener("click",async()=>{if(installPrompt){installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;installBtn.style.display="none";}});
loadSheetClippings();

if(configured)onAuthStateChanged(auth,u=>{$("adminLoginView").hidden=!!u;$("adminPanelView").hidden=!u;if(u){$("adminIdentity").textContent=u.email||"Administrator";loadContent();}});
else msg("adminLoginMessage","Firebase setup is required. Follow SETUP-GUIDE.md included in this ZIP.");
$("adminLogin")?.addEventListener("click",async()=>{if(!configured)return msg("adminLoginMessage","Configure Firebase in config.js first.");try{const email=$("adminEmail").value.trim();if(!(config.administrators||[]).some(x=>String(x).toLowerCase()===email.toLowerCase()))throw Error("This email is not on the authorised administrator list.");await signInWithEmailAndPassword(auth,email,$("adminPassword").value);msg("adminLoginMessage","Signed in.");}catch{msg("adminLoginMessage","Sign-in failed. Check the account and Firebase Authentication setup.");}});
$("adminLogout")?.addEventListener("click",()=>signOut(auth));
document.querySelectorAll(".admin-tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".admin-tab").forEach(x=>x.classList.toggle("active",x===b));["stats","notice","clipping"].forEach(t=>$("pane-"+t).hidden=t!==b.dataset.tab);}));
const requireAdmin=()=>{if(!auth?.currentUser)throw Error("Sign in with an authorised administrator account.");};
$("saveStats")?.addEventListener("click",async()=>{try{requireAdmin();const departments=$("fDepartments").value.split("\n").map(x=>x.trim()).filter(Boolean).map(line=>{const p=line.split("|");if(p.length<2||!p[0].trim()||!Number.isFinite(Number(p[1]))||Number(p[1])<0)throw Error("Use: Department name | volume count");return{name:p[0].trim(),volumes:Number(p[1])};});const volumes=Number($("fVolumes").value),titles=Number($("fTitles").value);if(!Number.isFinite(volumes)||!Number.isFinite(titles)||volumes<0||titles<0)throw Error("Enter valid non-negative totals.");await setDoc(doc(db,"publicContent","libraryStats"),{volumes,titles,departments,newArrivals:32,updatedAt:serverTimestamp(),updatedBy:auth.currentUser.email});msg("statsMessage","Statistics published.");await loadContent();}catch(e){msg("statsMessage",e.message);}});
$("publishNotice")?.addEventListener("click",async()=>{try{requireAdmin();const title=$("nTitle").value.trim(),body=$("nBody").value.trim(),url=$("nUrl").value.trim();if(!title||!body)throw Error("Enter a title and message.");if(url&&!/^https:\/\//i.test(url))throw Error("Attachment URL must start with https://");await addDoc(collection(db,"notices"),{title,body,url,audience:$("nAudience").value,type:$("nType").value,createdAt:serverTimestamp(),createdBy:auth.currentUser.email});$("nTitle").value="";$("nBody").value="";$("nUrl").value="";msg("noticeMessage","Notice published.");await loadContent();}catch(e){msg("noticeMessage",e.message);}});

if(config.analyticsMeasurementId&&/^G-[A-Z0-9]+$/i.test(config.analyticsMeasurementId)){const s=document.createElement("script");s.async=true;s.src=`https://www.googletagmanager.com/gtag/js?id=${config.analyticsMeasurementId}`;document.head.appendChild(s);window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments);};gtag("js",new Date());gtag("config",config.analyticsMeasurementId,{anonymize_ip:true});}

async function loadNewArrivals(){
 const host=$("newArrivalsGrid"),sheet=config.googleSheet||{};if(!host||!sheet.id)return;
 const url=sheet.newArrivalsCsv||`https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheet.id)}/gviz/tq?tqx=out:csv&gid=${encodeURIComponent(sheet.gid||"0")}`;
 try{const response=await fetch(url+(url.includes("?")?"&":"?")+"_="+Date.now(),{cache:"no-store"});if(!response.ok)throw Error(`Sheet request failed (${response.status})`);const rows=parseCsv(await response.text());if(rows.length<2)throw Error("No book rows found");
  const heads=rows[0].map(x=>String(x).toLowerCase().replace(/[^a-z0-9]/g,""));const col=(...a)=>heads.findIndex(x=>a.includes(x));
  const c={title:col("title","booktitle","bookname"),author:col("author","authors"),dept:col("department","branch","section"),acc:col("accessionno","accessionnumber","accession"),date:col("date","arrivaldate","dateofaddition","dateadded"),cover:col("coverpagelink","coverpageurl","coverpage","bookcover","coverimage","imageurl","coverurl","cover")};
  if(c.title<0)throw Error("Add a Title or Book Title column to the first row");
  const books=rows.slice(1).filter(r=>r.some(x=>String(x).trim())).map(r=>({title:r[c.title]||"",author:c.author>=0?r[c.author]:"",dept:c.dept>=0?r[c.dept]:"",acc:c.acc>=0?r[c.acc]:"",date:c.date>=0?r[c.date]:"",cover:c.cover>=0?r[c.cover]:""})).filter(x=>x.title).reverse();
  if(!books.length)throw Error("No book entries available");
  host.innerHTML=books.slice(0,12).map(b=>{const cover=b.cover?driveImageUrl(b.cover):"";const meta=[b.author,b.dept,b.acc?`Accession: ${b.acc}`:"",b.date].filter(Boolean).join(" · ");return `<article class="book-card"><div class="book-cover">${cover?`<img src="${esc(cover)}" alt="Cover of ${esc(b.title)}" loading="lazy" data-original="${esc(b.cover)}" data-drive-id="${esc(driveFileId(b.cover)||"")}" data-fallback-step="0" onerror="imageFallback(this)">`:"▤"}</div><div class="book-info"><h3>${esc(b.title)}</h3><p>${esc(meta||"Recently added to the library")}</p></div></article>`;}).join("");
  requestAnimationFrame(()=>centerFirstCard(host,"book-card"));
  msg("arrivalsFeedStatus",`${books.length} book(s) loaded. Showing the latest ${Math.min(12,books.length)}.`);
 }catch(e){console.warn("New Arrivals feed unavailable",e);msg("arrivalsFeedStatus","New Arrivals could not be loaded. Ensure the Google Sheet is viewable and its first row includes a Title / Book Title column.");host.innerHTML='<div class="empty-panel"><span>▤</span><b>New Arrivals temporarily unavailable</b><p>Use the Open New Arrivals link above to view the register.</p></div>';}
}
function setupAnalytics(){const id=config.analyticsMeasurementId||config.firebase?.measurementId;if(!id||!/^G-[A-Z0-9]+$/i.test(id))return;const sc=document.createElement("script");sc.async=true;sc.src=`https://www.googletagmanager.com/gtag/js?id=${id}`;document.head.appendChild(sc);window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments);};window.gtag("js",new Date());window.gtag("config",id,{send_page_view:true});const track=()=>{const section=location.hash.slice(1)||"home";window.gtag("event","page_view",{page_title:document.title,page_location:location.href,page_path:location.pathname+location.search+location.hash,page_section:section});window.gtag("event","library_section_view",{section_name:section});};window.addEventListener("hashchange",track);document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener("click",()=>window.gtag("event","library_navigation",{section_name:a.getAttribute("href").slice(1),link_text:(a.innerText||"").trim().slice(0,80)})));}
if("serviceWorker" in navigator){window.addEventListener("load",async()=>{try{const reg=await navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"});reg.update().catch(()=>{});window.addEventListener("focus",()=>reg.update().catch(()=>{}));window.addEventListener("pageshow",()=>reg.update().catch(()=>{}));setInterval(()=>reg.update().catch(()=>{}),5*60*1000);const banner=$("updateBanner");const show=()=>{if(reg.waiting&&banner)banner.style.display="flex";};show();reg.addEventListener("updatefound",()=>{const w=reg.installing;w?.addEventListener("statechange",()=>{if(w.state==="installed"&&navigator.serviceWorker.controller)show();});});$("updateNow")?.addEventListener("click",()=>reg.waiting?reg.waiting.postMessage({type:"SKIP_WAITING"}):location.reload());let refreshing=false;navigator.serviceWorker.addEventListener("controllerchange",()=>{if(!refreshing){refreshing=true;location.reload();}});}catch(e){console.warn("Service worker registration failed",e);}});}

// Reliable 3D cover-flow: calculate movement from live geometry, not offsetLeft.
function getRailCards(rail,selector){return rail?[...rail.querySelectorAll(`.${selector}`)]:[];}
function centerFirstCard(rail,selector){const first=getRailCards(rail,selector)[0];if(!first)return;const rr=rail.getBoundingClientRect(),cr=first.getBoundingClientRect();rail.scrollTo({left:Math.max(0,rail.scrollLeft+(cr.left+cr.width/2-(rr.left+rr.width/2))),behavior:"auto"});requestAnimationFrame(()=>updateCoverflow(rail,selector));}
function updateCoverflow(rail,selector){if(!rail)return;const cards=getRailCards(rail,selector);if(!cards.length)return;const rr=rail.getBoundingClientRect(),center=rr.left+rr.width/2;let best=0,bestDist=Infinity;cards.forEach((card,i)=>{const r=card.getBoundingClientRect(),d=Math.abs(r.left+r.width/2-center);if(d<bestDist){bestDist=d;best=i;}});cards.forEach((card,i)=>{card.classList.toggle("is-center",i===best);card.classList.toggle("is-left",i===best-1);card.classList.toggle("is-right",i===best+1);card.classList.toggle("is-far",Math.abs(i-best)>1);});}
function moveRail(rail,selector,direction){const cards=getRailCards(rail,selector);if(!rail||!cards.length)return;const rr=rail.getBoundingClientRect(),center=rr.left+rr.width/2;let current=0,dist=Infinity;cards.forEach((card,i)=>{const r=card.getBoundingClientRect(),d=Math.abs(r.left+r.width/2-center);if(d<dist){dist=d;current=i;}});const next=Math.max(0,Math.min(cards.length-1,current+direction));if(next===current)return;const target=cards[next],tr=target.getBoundingClientRect();const delta=tr.left+tr.width/2-center;rail.scrollTo({left:Math.max(0,Math.min(rail.scrollWidth-rail.clientWidth,rail.scrollLeft+delta)),behavior:"smooth"});}
function setupCoverflow(rail,selector,prevId,nextId){if(!rail)return;let raf=0;const refresh=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>updateCoverflow(rail,selector));};rail.addEventListener("scroll",refresh,{passive:true});window.addEventListener("resize",refresh);rail.addEventListener("keydown",e=>{if(e.key==="ArrowRight"){e.preventDefault();moveRail(rail,selector,1);}if(e.key==="ArrowLeft"){e.preventDefault();moveRail(rail,selector,-1);}});$(prevId)?.addEventListener("click",e=>{e.preventDefault();moveRail(rail,selector,-1);});$(nextId)?.addEventListener("click",e=>{e.preventDefault();moveRail(rail,selector,1);});refresh();}
setupCoverflow($("newArrivalsGrid"),"book-card","arrivalPrev","arrivalNext");setupCoverflow($("clippingGrid"),"clip-card","clipPrev","clipNext");

const bookFormUrl=config.bookRecommendationUrl||"https://script.google.com/macros/s/AKfycbx1h7QPJofJZr3MSVnyMFBGyckWQRpR4mW_dDgnAp1e3nCG1doUZJAKJLGztFamwF2bsA/exec";
document.querySelectorAll('a[href="https://script.google.com/macros/s/AKfycbx1h7QPJofJZr3MSVnyMFBGyckWQRpR4mW_dDgnAp1e3nCG1doUZJAKJLGztFamwF2bsA/exec"]').forEach(a=>{a.href=bookFormUrl;});
loadNewArrivals();
setupAnalytics();
loadContent();
