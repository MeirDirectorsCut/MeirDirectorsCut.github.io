import { cleanVisual, safeImage } from "./visual-studio.js";

export const defaults = () => ({brand:{name:'MEIR DIRECTOR’S CUT',pageTitle:"Meir Director's Cut",announcement:'',announcementVisible:false},style:{bg:'#090d16',bgCard:'#111827',primary:'#6366f1',accent:'#f59e0b',text:'#f8fafc',cardMinWidth:175,fontScale:100,radius:20},navigation:{recommendations:true,search:true,stats:true},catalog:[],visual:cleanVisual()});
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const str = (v, n, fallback='') => typeof v === 'string' ? (Array.from(v.trim()).slice(0,n).join('') || fallback) : fallback;
const num = (v, min, max, fallback) => Number.isInteger(v) && v>=min && v<=max ? v : fallback;
const color = (v, fallback) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;
export function clean(raw) {
  const a=obj(raw), d=defaults(), b=obj(a.brand), s=obj(a.style), n=obj(a.navigation);
  for (const key of ['name','pageTitle']) d.brand[key]=str(b[key],80,d.brand[key]);
  d.brand.announcement=str(b.announcement,400);
  d.brand.announcementVisible=b.announcementVisible===true;
  for (const key of ['bg','bgCard','primary','accent','text']) d.style[key]=color(s[key],d.style[key]);
  for (const [key,min,max] of [['cardMinWidth',130,260],['fontScale',85,120],['radius',8,32]]) d.style[key]=num(s[key],min,max,d.style[key]);
  for (const key of Object.keys(d.navigation)) d.navigation[key]=n[key]!==false;
  let catalog=a.catalog;
  if (typeof catalog==='string') { try { catalog=JSON.parse(catalog); } catch { catalog=[]; } }
  if (Array.isArray(catalog)) {
    const ids=new Set();
    for (const value of catalog.slice(0,12)) {
      const v=obj(value), id=num(v.id,1,Number.MAX_SAFE_INTEGER-1,0), title=str(v.title,100);
      if (!id || ids.has(id) || !title || !['movie','tv'].includes(v.type)) continue;
      ids.add(id);
      d.catalog.push({id,type:v.type,title,year:num(v.year,1888,2200,0),summary:str(v.summary,750),poster:safeImage(v.poster),trailer:typeof v.trailer==='string'&&/^[\w-]{11}$/.test(v.trailer)?v.trailer:'',runtime:num(v.runtime,0,600,0)});
    }
  }
  d.visual=cleanVisual(a.visual);
  return d;
}
export function legacyTransfer(old) {
  const a=obj(old?.cms || old), base=defaults();
  return clean({brand:{name:a.brandName,pageTitle:a.pageTitle,announcement:a.announcement?.text,announcementVisible:a.announcement?.enabled},style:{...obj(a.theme),...obj(a.layout)},navigation:{recommendations:a.navTabs?.recs?.visible,search:a.navTabs?.search?.visible,stats:a.navTabs?.stats?.visible},catalog:Array.isArray(a.starterCatalog)?a.starterCatalog.slice(0,12).map(x=>({id:x?.id,type:x?.media_type,title:x?.title,year:Number(x?.release_year),summary:x?.overview,poster:x?.poster_path,trailer:x?.trailer_key,runtime:x?.total_runtime_mins})):base.catalog});
}

// Local-first controller. Account state controls cloud writes only, not access to the editor.
export function createSiteStudio({ readBase, appearance, sharedBase, publish, readPrevious, apply, visual }) {
  const $=id=>document.getElementById(id);
  const storePrefix='mdc_inline_appearance_v1:';
  let scope='local', record=null, working=null, baseVersion=null, dirty=false;
  let openingValue=null, opener=null, activity=0, publishing=false;
  const sessions=new Map();
  const key=()=>storePrefix+scope;
  const status=(text,bad=false)=>{const e=$('visualNotice'); e.textContent=text;e.dataset.bad=String(bad);};
  function load(){
    try{const value=JSON.parse(localStorage.getItem(key())||'null');
      return value?.schema===1&&value.snapshot&&typeof value.revision==='string'?{...value,snapshot:clean(value.snapshot)}:null;
    }catch{return null;}
  }
  function current(){return record?.snapshot||null;}
  function version(v){return Number.isSafeInteger(v)&&v>=0?v:null;}
  function controls(){
    $('visualSave').disabled=!working||!dirty;
    $('visualFinishSave').disabled=!working;
    $('visualPublish').disabled=publishing||!working||(!record&&!dirty);
  }
  function markDirty(){dirty=true;status('שינויים בתצוגה · עדיין לא נשמרו');controls();}
  function setScope(next='local'){
    if(next===scope)return;
    if(working&&dirty)sessions.set(scope,{working,baseVersion,openingValue});
    activity++;publishing=false;scope=next;record=load();
    if(working){working=null;dirty=false;visual.stop();}
    apply();
    if(sessions.has(scope))status('נשארו שינויים שלא נשמרו. ניתן להמשיך לערוך.');
  }
  function start(){
    if(working)return;
    opener=document.activeElement;record=load();
    const resumed=sessions.get(scope);sessions.delete(scope);
    openingValue=resumed?resumed.openingValue:record?.revision??null;
    const shown=appearance(), source=sharedBase();
    working=resumed?.working||clean(record?.snapshot||shown);
    // A private design has no authority to replace the public design. Remember its source version only
    // when the design displayed at entry matches the last confirmed public projection.
    baseVersion=resumed?resumed.baseVersion:record?version(record.baseSharedVersion):source&&same(clean(shown),clean(source.snapshot))?version(source.version):null;
    dirty=Boolean(resumed);
    const note=dirty?'שינויים בתצוגה · עדיין לא נשמרו':record?'העיצוב השמור במכשיר נטען':'שמירה במכשיר אינה פרסום למבקרים';
    try{visual.start(working);status(note);controls();}
    catch(err){working=null;visual.stop();throw err;}
  }
  function close(force=false){
    if(!working)return true;
    if(dirty&&!force&&!confirm('לצאת בלי לשמור את השינויים במכשיר?'))return false;
    activity++;publishing=false;working=null;dirty=false;visual.stop();if(opener?.isConnected)opener.focus({preventScroll:true});return true;
  }
  function same(a,b){
    if(a===b)return true;
    if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
    const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
  }
  function validated(){
    if(!working.brand.name.trim()||!working.brand.pageTitle.trim())throw Error('יש למלא שם אתר וכותרת לשונית.');
    const safe=clean(working), bytes=v=>new TextEncoder().encode(JSON.stringify(v)).length;
    if((working.visual.logo&&!safe.visual.logo)||working.catalog.length!==safe.catalog.length||working.catalog.some((c,i)=>c.poster&&!safe.catalog[i].poster||c.trailer&&!safe.catalog[i].trailer||c.year&&!safe.catalog[i].year))throw Error('בדוק כתובות HTTPS, כותרות, שנים ומזהי טריילרים.');
    if([...document.querySelectorAll('#visualInspector :invalid')].some(el=>!el.closest('.dc-sample-group')))throw Error('בדוק את השדה המסומן לפני שמירה.');
    if(bytes(safe.catalog)>24000||bytes(safe.visual)>180000)throw Error('העיצוב גדול מדי. קצר כמה מהטקסטים.');
    if(Object.values(working.visual.objects).filter(o=>Object.keys(o).length).length>Object.keys(safe.visual.objects).length)throw Error('חלק מהפריטים חורגים ממגבלת העיצוב. בדוק את הערכים או אפס פריטים שאינך צריך.');
    return safe;
  }
  function saveLocal(){
    try{
      const snapshot=validated();
      if((load()?.revision??null)!==openingValue)throw Error('העיצוב השתנה בחלון אחר. שמור עותק JSON לפני יציאה כדי לא לדרוס אותו.');
      const next={schema:1,revision:crypto.randomUUID(),baseSharedVersion:baseVersion,snapshot};
      localStorage.setItem(key(),JSON.stringify(next));record=next;openingValue=next.revision;dirty=false;
      status('נשמר במכשיר הזה. לא פורסם למבקרים.');controls();return next;
    }catch(err){status(err.name==='QuotaExceededError'?'אין די מקום בדפדפן. השינויים פתוחים; אפשר להוריד עותק JSON.':err.message,true);return null;}
  }
  async function publishNow(){
    if(!working||publishing)return;
    const saved=dirty?saveLocal():record;
    if(!saved)return;
    if(!navigator.onLine){status('נשמר במכשיר. הפרסום לא בוצע ללא חיבור.',true);return;}
    if(!publish.available()){status('נשמר במכשיר. פרסום לכל המבקרים אינו זמין בחיבור הנוכחי.',true);return;}
    if(baseVersion===null){status('נשמר במכשיר. לא ניתן לאמת איזו גרסה ציבורית שימשה בסיס; לא דרסנו אותה.',true);return;}
    if(!confirm('לפרסם את העיצוב השמור לכל מי שנכנס לאתר? רשימות, חשבונות ומפתחות לא ייכללו.'))return;
    const op=activity, localKey=key();publishing=true;controls();status('נשמר במכשיר. בודק אם אפשר לפרסם…');
    const timer=setTimeout(()=>{if(activity===op)status('נשמר במכשיר. ממתין לאישור פרסום מהענן. אפשר להמשיך לערוך.');},8500);
    try{
      const published=await publish.write(saved.snapshot,baseVersion);
      if(key()===localKey&&(load()?.revision??null)===saved.revision){
        const next={...saved,baseSharedVersion:published};
        try{localStorage.setItem(localKey,JSON.stringify(next));record=next;}catch{}
      }
      if(activity!==op||key()!==localKey)return;
      baseVersion=published;status(dirty?'הגרסה שנשמרה פורסמה. השינויים החדשים עדיין לא נשמרו.':`פורסם לכל המבקרים · גרסה ${published}.`);
    }catch(e){
      if(op!==activity)return;
      status(e.message==='studio-conflict'?'נשמר במכשיר. העיצוב בענן השתנה מאז פתיחת העריכה ולכן לא דרסנו אותו.':'נשמר במכשיר. הפרסום בענן לא אושר.',true);
    }finally{clearTimeout(timer);if(op===activity){publishing=false;controls();}}
  }
  function showTools(){
    if(!working)return;
    const box=$('visualTools'); if(!box.open){box.show();box.querySelector('button')?.focus();}else box.close();
  }
  function exportDesign(){
    const blob=new Blob([JSON.stringify({format:'mdc-inline-v1',snapshot:clean(working)},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob), a=document.createElement('a');a.href=url;a.download='directors-cut-design.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function useDesign(data,msg){
    const cleanData=clean(data);
    // Do not replace the object reference shared with the visual editor.
    Object.assign(working,cleanData);visual.refresh();markDirty();status(msg);
  }
  async function importDesign(input){
    const file=input.files[0],op=activity;input.value='';if(!file)return;
    try{
      if(file.size>1000000)throw Error();
      const data=JSON.parse(await file.text());if(op!==activity||!working)return;
      const prior=data?.cms||data;
      const snapshot=data?.format==='mdc-inline-v1'&&data.snapshot?.brand?data.snapshot:Object.keys(obj(prior)).some(k=>['brandName','pageTitle','announcement','theme','layout','navTabs','starterCatalog'].includes(k))?legacyTransfer(data):null;
      if(!snapshot)throw Error();
      if(confirm('לטעון את העיצוב מהקובץ לעורך? הוא לא יוחל עד שתשמור.'))useDesign(snapshot,'הקובץ נטען לעורך. עדיין לא נשמר.');
    }catch{if(op===activity)status('לא זוהה קובץ עיצוב נתמך עד 1MB.',true);}
  }
  async function importPrevious(kind){
    const op=activity;
    try{
      const current=kind==='legacy'?(()=>{const raw=localStorage.getItem('mdc_cms_config_v1');return raw?legacyTransfer(JSON.parse(raw)):null;})():await readPrevious(kind);
      if(op!==activity||!working)return;
      if(!current){status('לא נמצא עיצוב קודם במקור שנבחר.',true);return;}
      if(confirm('לטעון את העיצוב הקודם לעורך? לא יימחק דבר מהמקור.'))useDesign(current,'העיצוב הקודם נטען לעורך. עדיין לא נשמר.');
    }catch{if(op===activity)status('לא ניתן לקרוא את העיצוב הקודם. העריכה עדיין זמינה.',true);}
  }
  function refreshBase(){
    if(!working||!confirm('לטעון את העיצוב העדכני של האתר במקום השינויים בעורך? עותק שכבר נשמר יישאר עד שתשמור שוב.'))return;
    const source=sharedBase();baseVersion=version(source?.version);useDesign(source?.snapshot||readBase(),'העיצוב העדכני נטען לעורך. עדיין לא נשמר.');
  }
  $('visualSave').onclick=saveLocal;
  $('visualFinishSave').onclick=()=>{if(working&&((!dirty&&record)||saveLocal()))close(true);};
  $('visualPublish').onclick=publishNow;
  $('visualReview').onclick=showTools;
  $('visualReturn').onclick=()=>close();
  $('visualToolsClose').onclick=()=>$('visualTools').close();
  $('visualExport').onclick=exportDesign;
  $('visualImport').onchange=e=>importDesign(e.target);
  $('visualRefreshBase').onclick=refreshBase;
  $('visualLegacy').onclick=()=>importPrevious('legacy');
  $('visualOldDraft').onclick=()=>importPrevious('draft');
  $('visualPrivateDraft').onclick=()=>importPrevious('privateDraft');
  $('visualPrevious').onclick=()=>importPrevious('previous');
  window.addEventListener('storage',event=>{
    if(event.key!==key())return;
    if(!working){record=load();apply();}
    else status('העיצוב השתנה בחלון אחר. לא נדרוס אותו בלי לצאת ולפתוח מחדש.',true);
  });
  window.addEventListener('beforeunload',e=>{if(working&&dirty){e.preventDefault();e.returnValue='';}});
  record=load();
  return {start,close,setScope,current,markDirty};
}
