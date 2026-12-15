import { cleanVisual, safeImage } from "./visual-studio.js";

export const defaults = () => ({brand:{name:'MEIR DIRECTOR’S CUT',pageTitle:"Meir Director's Cut",announcement:'',announcementVisible:false},style:{bg:'#090d16',bgCard:'#111827',primary:'#6366f1',accent:'#f59e0b',text:'#f8fafc',cardMinWidth:175,fontScale:100,radius:20},navigation:{recommendations:true,search:true,stats:true},catalog:[],visual:cleanVisual()});
const copy = v => structuredClone(v);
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

export function createSiteStudio({ cloud, apply, seedCatalog, visual }) {
  const $=id=>document.getElementById(id);
  const root=$('cmsStudioModal'), fields=$('siteStudioFields'), list=$('siteStudioCatalog'), state={identity:null,target:null,current:null,draft:null,working:defaults(),op:0,busy:false,dirty:false,preview:false};
  const txt=(el,v)=>{el.textContent=v;};
  const status=(message,bad=false)=>{const e=$('siteStudioStatus');txt(e,message);e.dataset.bad=String(bad);};
  function isOpen(){ return !root.classList.contains('hidden') || visual.active(); }
  const shared=()=>state.target?.uid==='@shared';
  const markDirty=()=>{state.dirty=true;state.preview=false;renderButtons();};
  function targetLabel() {return state.target?.label || '';}
  function reset(){visual.stop();state.op++;state.target=null;state.current=null;state.draft=null;state.working=defaults();state.preview=false;state.busy=false;state.dirty=false;list.replaceChildren();fields.replaceChildren();$('siteStudioTarget').replaceChildren();$('siteStudioScope').textContent='';$('siteStudioPreview').replaceChildren();$('siteStudioImport').value='';root.classList.add('hidden');}
  function setIdentity(identity) {
    if(state.identity?.uid!==identity?.uid || state.identity?.admin!==identity?.admin) reset();
    state.identity=identity;
    $('accountCmsCard').classList.toggle('hidden',!identity);
    $('btnHeaderCmsMenu').classList.toggle('hidden',!identity);
  }
  function close(force=false){ if(state.busy&&!force)return false; if(state.dirty&&!force&&!confirm('לסגור בלי לשמור את השינויים בטיוטה?'))return false; reset();$('btnHeaderCmsMenu').focus();return true; }
  function element(tag, text, cls) {const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
  function control(host,title,type,value,onInput,limits={}){
    const label=element('label',title,'site-studio-field');
    const input=element(type==='textarea'?'textarea':type==='select'?'select':'input',null,'input-glass');
    if(input.tagName==='INPUT') input.type=type;
    if(type==='select') for(const [key,labelText] of limits.options)input.add(new Option(labelText,key));
    if(type==='checkbox'){input.checked=value;input.className='';}else input.value=value??'';
    if(limits.maxLength)input.maxLength=limits.maxLength;
    if(limits.min!==undefined)input.min=limits.min;
    if(limits.max!==undefined)input.max=limits.max;
    if(type==='textarea')input.rows=3;
    input.addEventListener('input',()=>{onInput(type==='checkbox'?input.checked:type==='number'?Number(input.value):input.value);state.dirty=true;state.preview=false;renderButtons();});
    label.append(input);host.append(label);return input;
  }
  function button(label,handler){const b=element('button',label,'btn btn-glass btn-sm');b.type='button';b.onclick=handler;return b;}
  function catalogCards(){
    list.replaceChildren();
    state.working.catalog.forEach((item,i)=>{
      const card=element('section',null,'site-studio-item');card.append(element('h4',`כותר ${i+1}`));
      const group=element('div',null,'site-studio-grid');
      const put=(key,label,type,limits)=>control(group,label,type,item[key],v=>item[key]=v,limits);
      put('title','שם הכותר','text',{maxLength:100});put('type','סוג','select',{options:[['movie','סרט'],['tv','סדרה']]});
      put('year','שנה (0 = לא ידוע)','number',{min:0,max:2200});put('runtime','דקות (0 = לא ידוע)','number',{min:0,max:600});
      put('summary','תקציר','textarea',{maxLength:750});put('poster','כתובת תמונה (HTTPS)','url',{maxLength:800});put('trailer','מזהה YouTube בלבד','text',{maxLength:11});
      card.append(group);
      const move=(offset)=>{const j=i+offset;if(j<0||j>=state.working.catalog.length)return;[state.working.catalog[i],state.working.catalog[j]]=[state.working.catalog[j],item];changed();};
      const actions=element('div',null,'site-studio-actions');actions.append(button('הזז למעלה',()=>move(-1)),button('הזז למטה',()=>move(1)),button('הסר מהקטלוג',()=>{state.working.catalog.splice(i,1);changed();}));card.append(actions);list.append(card);
    });
  }
  function renderButtons(){
    const active=Boolean(state.target&&!state.busy);
    for(const id of ['siteStudioSave','siteStudioShow','siteStudioImport','siteStudioLegacy','siteStudioAdd','siteStudioReset','siteStudioLoadExamples'])$(id).disabled=!active;
    $('siteStudioAdd').disabled=!active||state.working.catalog.length>=12;
    $('siteStudioApply').disabled=!active||!state.preview;
    $('siteStudioRollback').disabled=!active||!state.current?.previous;
    $('siteStudioTarget').disabled=state.busy;
    $('siteStudioLegacy').disabled=!active||shared();
    $('siteStudioLegacy').hidden=shared();$('siteStudioImportLabel').hidden=shared();
    $('siteStudioLive').hidden=!shared();$('siteStudioLive').disabled=!active;
    $('siteStudioApply').textContent=shared()?'פרסם באתר המשותף':'החל באתר הפרטי';
    $('siteStudioForm').disabled=!active;
    if(!state.preview){$('siteStudioPreview').hidden=true;$('siteStudioPreview').replaceChildren();}
  }
  function changed(){state.dirty=true;state.preview=false;catalogCards();renderButtons();}
  function renderForm(){
    fields.replaceChildren();const a=state.working;
    const field=(box,key,label,type,limits)=>control(fields,label,type,box[key],v=>box[key]=v,limits);
    field(a.brand,'name','שם האתר','text',{maxLength:80});field(a.brand,'pageTitle','כותרת בלשונית','text',{maxLength:80});
    field(a.brand,'announcement','פס הודעה','textarea',{maxLength:400});field(a.brand,'announcementVisible','הצג פס הודעה','checkbox');
    if(shared())field(a.visual,'logo','כתובת לוגו (HTTPS)','url',{maxLength:800});
    for(const [key,label] of [['bg','רקע'],['bgCard','רקע כרטיס'],['primary','צבע ראשי'],['accent','צבע הדגשה'],['text','צבע טקסט']])field(a.style,key,label,'color');
    for(const [key,label,min,max] of [['cardMinWidth','רוחב כרטיס במחשב',130,260],['fontScale','גודל גופן באחוזים',85,120],['radius','עיגול פינות',8,32]])field(a.style,key,label,'number',{min,max});
    for(const [key,label] of [['recommendations','הצג המלצות'],['search','הצג חיפוש'],['stats','הצג סטטיסטיקות']])field(a.navigation,key,label,'checkbox');
    catalogCards();renderButtons();
  }
  function validate(){
    const safe=clean(state.working);
    if(!state.working.brand.name.trim()||!state.working.brand.pageTitle.trim()) throw Error('יש למלא את שם האתר ואת כותרת הלשונית.');
    if(state.working.visual?.logo&&!safe.visual.logo)throw Error('כתובת הלוגו חייבת להיות כתובת HTTPS תקינה.');
    if(JSON.stringify(safe.visual).length>180000)throw Error('העיצוב גדול מדי. קצר כמה מהטקסטים ונסה שוב.');
    if(!fields.querySelectorAll('input:invalid').length && !list.querySelectorAll('input:invalid').length && safe.catalog.length===state.working.catalog.length && state.working.catalog.every((c,i)=>!(c.poster&&!safe.catalog[i].poster||c.trailer&&!safe.catalog[i].trailer||c.year&& !safe.catalog[i].year)))return safe;
    throw Error('בדוק כותרות, שנים, טווחי מספרים, כתובות HTTPS ומזהי טריילרים.');
  }
  function preview(){
    try {
      const a=validate(), e=$('siteStudioPreview');e.replaceChildren();e.hidden=false;state.preview=true;
      e.style.background=a.style.bg;e.style.color=a.style.text;e.style.borderColor=a.style.primary;e.style.borderRadius=`${a.style.radius}px`;
      e.append(element('p','סקירת טיוטה · '+targetLabel(),'site-studio-preview-label'));
      if(shared())e.append(element('p',`אובייקטים עם עריכה ישירה: ${Object.keys(a.visual.objects).length}. בדיקה על כל המסכים דרך ״עריכה על גבי האתר״.`));
      const h=element('h3',a.brand.name);h.style.color=a.style.accent;e.append(h);
      if(a.brand.announcementVisible&&a.brand.announcement)e.append(element('p',a.brand.announcement));
      const menu=element('p',['גלה','רשימות',a.navigation.recommendations?'המלצות':'',a.navigation.search?'חיפוש':'',a.navigation.stats?'סטטיסטיקות':''].filter(Boolean).join(' · '));e.append(menu);
      for(const item of a.catalog.slice(0,3)){const card=element('p',item.title+(item.year?` (${item.year})`:''));card.style.background=a.style.bgCard;e.append(card);}
      renderButtons();e.scrollIntoView({block:'nearest'});status('התצוגה המקדימה לא משנה את האתר.');
    }catch(err){status(err.message,true);}
  }
  async function open(uid){
    if(!state.identity || !isOpen())return;
    if(state.dirty&&!confirm('לעבור לאתר אחר בלי לשמור את השינויים הנוכחיים?')){$('siteStudioTarget').value=state.target?.uid||state.identity.uid;return;}
    const scope=state.targets.find(t=>t.uid===uid);if(!scope)return;
    const op=++state.op;state.busy=true;state.preview=false;state.target=null;list.replaceChildren();fields.replaceChildren();$('siteStudioScope').textContent='';renderButtons();status('טוען אתר מהענן…');
    try{
      const {current,draft}=await cloud.read(scope.uid);
      if(op!==state.op)return;
      state.target=scope;state.current=current;state.draft=draft;state.working=clean(draft?.snapshot||current?.snapshot);state.dirty=false;
      $('siteStudioScope').textContent=shared()?'אתר משותף · פרסום משפיע על כל המבקרים':'התצוגה שלי · רק לחשבון הזה';
      status(draft?(draft.baseVersion!==(current?.version||0)?'טיוטה מגרסה קודמת נטענה. בדוק אותה לפני החלה.':'נטענה הטיוטה הפרטית האחרונה.'):current?`גרסה פעילה ${current.version}`:'עוד לא הוחלה גרסה אישית.');
    }catch(err){if(op===state.op)status('לא ניתן לפתוח את האתר. בדוק חיבור והרשאות Firebase.',true);}
    finally {if(op===state.op){state.busy=false;renderForm();}}
  }
  async function show(){
    if(!state.identity||isOpen())return;
    const actor=state.identity, op=++state.op;root.classList.remove('hidden');state.busy=true;status('טוען הרשאות…');$('siteStudioClose').focus();renderButtons();
    try {
      state.targets=[...(actor.admin?[{uid:'@shared',label:'האתר המשותף · מנהלים'}]:[]),{uid:actor.uid,label:'התצוגה הפרטית שלי'}];
      $('siteStudioTarget').replaceChildren(...state.targets.map(x=>new Option(x.label,x.uid)));
      $('siteStudioTargetLabel').hidden=state.targets.length===1;
      state.busy=false;await open(state.targets[0].uid);
    }catch{if(op===state.op){state.busy=false;renderButtons();status('אי אפשר לטעון את רשימת האתרים כרגע.',true);}}
  }
  async function save(mode){
    if(!state.target||state.busy||(mode==='apply'&&!state.preview))return;
    const {uid}=state.target, op=state.op;
    let safe;
    try {safe=mode==='rollback'?clean(state.current.previous):validate();}catch(e){status(e.message,true);return;}
    if(mode!=='draft'&&!confirm(mode==='rollback'?`לשחזר את הגרסה הקודמת עבור ${targetLabel()}?`:shared()?'לפרסם את הטיוטה לכל מבקרי האתר? השינוי אינו נוגע לרשימות או להגדרות פרטיות.':'להחיל את העיצוב רק בתצוגה הפרטית שלך?'))return;
    state.busy=true;renderButtons();
    try{
      const result=await cloud.write(uid,mode,safe,state.current?.version||0,state.draft?.revision||0);
      if(op!==state.op)return;
      if(mode!=='draft'){state.current=result;state.draft=null;state.preview=false;apply(result.snapshot,uid);}
      else state.draft=result;
      state.working=copy(safe);state.dirty=false;
      status(mode==='draft'?'הטיוטה נשמרה בענן. היא לא הוחלה.':mode==='rollback'?'שוחזרה הגרסה הקודמת.':`גרסה ${result.version} ${shared()?'פורסמה באתר המשותף.':'פעילה רק בתצוגה שלך.'}`);
    }catch(err){if(op===state.op)status(err.message==='studio-conflict'?'האתר או הטיוטה השתנו במקום אחר. סגור ופתח מחדש לפני שמירה.':'השמירה נכשלה. השינויים נשארו בעורך; בדוק חיבור והרשאה.',true);}
    finally{if(op===state.op){state.busy=false;renderForm();}}
  }
  $('siteStudioLive').onclick=()=>{
    if(!shared()||state.busy||!state.identity?.admin)return;
    state.preview=false;root.classList.add('hidden');
    try{visual.start(state.working);}catch{visual.stop();root.classList.remove('hidden');status('לא ניתן לפתוח כרגע את העורך החזותי.',true);}
  };
  function returnFromVisual(){
    if(!visual.active())return;
    visual.stop();root.classList.remove('hidden');renderForm();$('siteStudioLive').focus();
    status('חזרת מהעריכה על גבי האתר. אפשר לשמור טיוטה או להציג תצוגה מקדימה לפני פרסום.');
  }
  $('siteStudioClose').onclick=()=>close();$('siteStudioTarget').onchange=e=>open(e.target.value);
  $('siteStudioSave').onclick=()=>save('draft');$('siteStudioApply').onclick=()=>save('apply');$('siteStudioRollback').onclick=()=>save('rollback');$('siteStudioShow').onclick=preview;
  $('siteStudioReset').onclick=()=>{if(confirm('לטעון עיצוב וקטלוג ברירת מחדל לטיוטה בלבד?')){state.working=defaults();state.dirty=true;state.preview=false;renderForm();}};
  $('siteStudioLoadExamples').onclick=()=>{if(!state.working.catalog.length||confirm('להחליף את הקטלוג בטיוטה בקטלוג ברירת המחדל?')){state.working.catalog=clean({catalog:seedCatalog()}).catalog;changed();}};
  $('siteStudioAdd').onclick=()=>{if(state.working.catalog.length<12){state.working.catalog.push({id:Date.now(),title:'כותר חדש',type:'movie',year:0,summary:'',poster:'',trailer:'',runtime:0});changed();list.lastElementChild?.scrollIntoView({block:'nearest'});}};
  function importDraft(raw){if(!raw||typeof raw!=='object'||!Object.keys(raw.cms||raw).some(k=>['brandName','pageTitle','announcement','theme','layout','navTabs','starterCatalog'].includes(k)))return status('לא נמצאו בקובץ הגדרות Studio נתמכות.',true);if(!confirm('לטעון את ההגדרות הנתמכות במקום הטיוטה הפתוחה?'))return;state.working=legacyTransfer(raw);state.dirty=true;state.preview=false;renderForm();status('נטענו שדות נתמכים לטיוטה בלבד. קוד, קישורים מיוחדים, מפתחות וציונים לא הועתקו.');}
  $('siteStudioImport').onchange=async e=>{const f=e.target.files[0], op=state.op;e.target.value='';if(!f||f.size>1000000)return status('בחר קובץ JSON עד 1MB.',true);try{const raw=JSON.parse(await f.text());if(state.op===op&&state.target)importDraft(raw);}catch{if(state.op===op)status('קובץ JSON לא תקין.',true);}};
  $('siteStudioLegacy').onclick=()=>{try{const raw=localStorage.getItem('mdc_cms_config_v1');if(!raw)return status('לא נמצאו הגדרות Studio ישנות בדפדפן הזה.',true);importDraft(JSON.parse(raw));}catch{status('לא ניתן לקרוא את ההגדרות הישנות.',true);}};
    root.addEventListener('keydown',e=>{
    if(e.key!=='Tab')return;
    const available=[...root.querySelectorAll('button,input,select,textarea')].filter(el=>!el.matches(':disabled')&&el.getClientRects().length);
    if(!available.length)return;
    const first=available[0],last=available.at(-1);
    if(e.shiftKey&&document.activeElement===first){ e.preventDefault();last.focus(); }
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  });
  return {setIdentity,show,close,returnFromVisual,markDirty};
}
