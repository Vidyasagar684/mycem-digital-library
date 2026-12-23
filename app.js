import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, addDoc, query, orderBy, limit, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-storage.js";
const $=id=>document.getElementById(id), config=window.MYCEM_CONFIG||{};
const configured=!!(config.firebase?.apiKey&&!String(config.firebase.apiKey).startsWith("PASTE_")&&config.firebase.projectId!=="YOUR_PROJECT_ID");
let app,auth,db,storage;
if(configured){app=initializeApp(config.firebase);auth=getAuth(app);db=getFirestore(app);storage=getStorage(app);}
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
  if(!ns.empty)$("noticeList").innerHTML=ns.docs.map(s=>{const d=s.data();return `<article class="notice-item"><div class="notice-mark">✧</div><div><div class="notice-meta"><span class="notice-type">${esc(d.type||"Notice")}</span><span>${esc(d.audience||"All")}</span><span>${dateText(d.createdAt)}</span></div><h3>${esc(d.title)}</h3><p>${esc(d.body)}</p>${d.url?`<a href="${esc(d.url)}" target="_blank" rel="noopener">VIEW ATTACHMENT ↗</a>`:""}</div></article>`;}).join("");
  // Google Sheets is the public archive source; Firestore remains a fallback.
  if(!window.MYCEM_SHEET_CLIPS_LOADED){const cs=await getDocs(query(collection(db,"clippings"),orderBy("clipDate","desc"),limit(60)));if(cs.size)renderClips(cs.docs.map(s=>({id:s.id,...s.data()})));}
 }catch(e){console.warn("Could not load public content",e);}
}
let clips=[];
function renderClips(items){clips=items;const q=($("clipSearch")?.value||"").toLowerCase(),cat=$("clipCategory")?.value||"",filtered=items.filter(d=>(!cat||d.category===cat)&&`${d.title||""} ${d.source||""} ${d.category||""}`.toLowerCase().includes(q)),host=$("clippingGrid");
 if(!filtered.length){host.innerHTML='<div class="empty-panel"><span>▤</span><b>No matching clippings</b><p>Published clippings will appear here.</p></div>';return;}
 host.innerHTML=filtered.map(d=>{const img=d.fileType?.startsWith("image/")||/\.(png|jpe?g|webp)(\?|$)/i.test(d.fileUrl||"");return `<article class="clip-card"><div class="clip-preview">${img?`<img src="${esc(d.fileUrl)}" alt="${esc(d.title)}" loading="lazy">`:"▤"}</div><div class="clip-info"><h3>${esc(d.title)}</h3><p>${esc(d.source||"Newspaper")} · ${dateText(d.clipDate)} · ${esc(d.category||"General")}</p><a href="${esc(d.fileUrl||"#")}" target="_blank" rel="noopener">OPEN CLIPPING ↗</a></div></article>`;}).join("");
}

function parseCsv(text){
 const rows=[];let row=[],cell="",quoted=false;
 for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(ch==='"')quoted=false;else cell+=ch;}else if(ch==='"')quoted=true;else if(ch===','){row.push(cell);cell="";}else if(ch==='\n'){row.push(cell.replace(/\r$/,""));rows.push(row);row=[];cell="";}else cell+=ch;}
 if(cell.length||row.length){row.push(cell.replace(/\r$/,""));rows.push(row);}return rows;
}
function parseSheetDate(value){const v=String(value||"").trim();if(!v)return "";const m=v.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);if(m)return `${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`;const d=new Date(v);return Number.isNaN(d.getTime())?v:d.toISOString().slice(0,10);}
async function loadSheetClippings(){
 const url=config.googleSheet?.newspaperClippingsCsv;if(!url)return;
 try{const response=await fetch(url,{cache:"no-store"});if(!response.ok)throw Error(`CSV request failed (${response.status})`);const rows=parseCsv(await response.text());if(rows.length<2)throw Error("The published sheet has no clipping rows yet.");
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
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.error));
if(configured)onAuthStateChanged(auth,u=>{$("adminLoginView").hidden=!!u;$("adminPanelView").hidden=!u;if(u){$("adminIdentity").textContent=u.email||"Administrator";loadContent();}});
else msg("adminLoginMessage","Firebase setup is required. Follow SETUP-GUIDE.md included in this ZIP.");
$("adminLogin")?.addEventListener("click",async()=>{if(!configured)return msg("adminLoginMessage","Configure Firebase in config.js first.");try{await signInWithEmailAndPassword(auth,$("adminEmail").value.trim(),$("adminPassword").value);msg("adminLoginMessage","Signed in.");}catch{msg("adminLoginMessage","Sign-in failed. Check the account and Firebase Authentication setup.");}});
$("adminLogout")?.addEventListener("click",()=>signOut(auth));
document.querySelectorAll(".admin-tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".admin-tab").forEach(x=>x.classList.toggle("active",x===b));["stats","notice","clipping"].forEach(t=>$("pane-"+t).hidden=t!==b.dataset.tab);}));
const requireAdmin=()=>{if(!auth?.currentUser)throw Error("Sign in with an authorised administrator account.");};
$("saveStats")?.addEventListener("click",async()=>{try{requireAdmin();const departments=$("fDepartments").value.split("\n").map(x=>x.trim()).filter(Boolean).map(line=>{const p=line.split("|");if(p.length<2||!p[0].trim()||!Number.isFinite(Number(p[1]))||Number(p[1])<0)throw Error("Use: Department name | volume count");return{name:p[0].trim(),volumes:Number(p[1])};});const volumes=Number($("fVolumes").value),titles=Number($("fTitles").value);if(!Number.isFinite(volumes)||!Number.isFinite(titles)||volumes<0||titles<0)throw Error("Enter valid non-negative totals.");await setDoc(doc(db,"publicContent","libraryStats"),{volumes,titles,departments,newArrivals:32,updatedAt:serverTimestamp(),updatedBy:auth.currentUser.email});msg("statsMessage","Statistics published.");await loadContent();}catch(e){msg("statsMessage",e.message);}});
$("publishNotice")?.addEventListener("click",async()=>{try{requireAdmin();const title=$("nTitle").value.trim(),body=$("nBody").value.trim(),url=$("nUrl").value.trim();if(!title||!body)throw Error("Enter a title and message.");if(url&&!/^https:\/\//i.test(url))throw Error("Attachment URL must start with https://");await addDoc(collection(db,"notices"),{title,body,url,audience:$("nAudience").value,type:$("nType").value,createdAt:serverTimestamp(),createdBy:auth.currentUser.email});$("nTitle").value="";$("nBody").value="";$("nUrl").value="";msg("noticeMessage","Notice published.");await loadContent();}catch(e){msg("noticeMessage",e.message);}});
$("publishClipping")?.addEventListener("click",async()=>{try{requireAdmin();const title=$("cTitle").value.trim(),date=$("cDate").value,source=$("cSource").value.trim(),file=$("cFile").files[0],url=$("cUrl").value.trim();if(!title||!date)throw Error("Enter the title and publication date.");if(!file&&!url)throw Error("Upload a file or provide a public HTTPS URL.");let fileUrl=url,fileType="";if(file){if(file.size>15*1024*1024)throw Error("Maximum file size is 15 MB.");if(!["application/pdf","image/jpeg","image/png","image/webp"].includes(file.type))throw Error("Only PDF, JPG, PNG and WEBP are supported.");const fref=ref(storage,`clippings/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`);await uploadBytes(fref,file,{contentType:file.type});fileUrl=await getDownloadURL(fref);fileType=file.type;}else if(!/^https:\/\//i.test(url))throw Error("File URL must start with https://");await addDoc(collection(db,"clippings"),{title,clipDate:date,source,category:$("cCategory").value,fileUrl,fileType,createdAt:serverTimestamp(),createdBy:auth.currentUser.email});$("cTitle").value="";$("cSource").value="";$("cFile").value="";$("cUrl").value="";msg("clippingMessage","Clipping published.");await loadContent();}catch(e){msg("clippingMessage",e.message);}});
if(config.analyticsMeasurementId&&/^G-[A-Z0-9]+$/i.test(config.analyticsMeasurementId)){const s=document.createElement("script");s.async=true;s.src=`https://www.googletagmanager.com/gtag/js?id=${config.analyticsMeasurementId}`;document.head.appendChild(s);window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments);};gtag("js",new Date());gtag("config",config.analyticsMeasurementId,{anonymize_ip:true});}
loadContent();
