// Shared presentation editor. The only saved data is the small, typed appearance schema below.
const entry = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const HEX = /^#[0-9a-f]{6}$/i;
const KEYS = /^[a-z][a-z0-9-]{0,51}$/;
const INT = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
export function safeImage(value) {
  if (typeof value !== 'string' || value.length > 800) return '';
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && !u.username && !u.password && u.hostname.includes('.') ? u.href : '';
  } catch { return ''; }
}
export function cleanVisual(value) {
  if (typeof value === 'string') { try { value = JSON.parse(value); } catch { value = {}; } }
  const raw = entry(value), objects = {};
  for (const [key, item] of Object.entries(entry(raw.objects))) {
    if (!KEYS.test(key)) continue;
    const o = entry(item), out = {};
    for (const lang of ['he','en']) {
      if (typeof o[lang] === 'string' && o[lang].trim()) out[lang] = Array.from(o[lang].trim()).slice(0,240).join('');
    }
    for (const color of ['text','bg','border']) if (typeof o[color] === 'string' && HEX.test(o[color])) out[color] = o[color];
    if (INT(o.size, 10, 48)) out.size = o.size;
    if (INT(o.radius, 0, 36)) out.radius = o.radius;
    if (INT(o.pad, 0, 28)) out.pad = o.pad;
    if (o.hidden === true) out.hidden = true;
    if (['start','center','end'].includes(o.align)) out.align=o.align;
    if (INT(o.space,0,48)) out.space=o.space;
    if (INT(o.order,-20,20)) out.order=o.order;
    if (Object.keys(out).length && Object.keys(objects).length<450) objects[key] = out;
  }
  return { logo: safeImage(raw.logo), objects };
}
const sections = ['discover','library','recs','search','stats','account'];
const previewOverlays={gate:'authGate',legal:'legalModalOverlay',tonight:'tonightModalOverlay',notifications:'notifModalOverlay',share:'shareModalOverlay',detail:null};
const captions = { detail:'פרטי סרט / סדרה',share:'שיתוף', gate:'כניסת Google',legal:'זכויות יוצרים',tonight:'מה לראות הערב',notifications:'התראות', discover:'גלה', library:'הרשימות', recs:'המלצות', search:'חיפוש', stats:'סטטיסטיקות', account:'חשבון' };
const $ = id => document.getElementById(id);
const mk = (tag, text, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if(cls) n.className = cls; return n; };
const esc = v => CSS.escape(v);
const safeHide = el => el.hasAttribute('data-v-hide');
const descriptor = el => el.dataset.vTitle || el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent.trim().replace(/\s+/g, ' ').slice(0,65) || 'אובייקט עיצוב';
// Keep reusable templates keyed by their presentation role, never by live movie IDs,
// account names or personal data. Dynamic provider values are styled, not rewritten.
const templateRoles={
  'כרטיס בפיד':'.swipe-card,.deck-card,.tinder-card','עטיפת פוסטר':'.card-poster-bg','גרדיאנט כרטיס':'.card-gradient-overlay',
  'כותרת בפיד':'.card-big-title','שם כותר באנגלית':'.card-en-title','תקציר':'.card-overview',
  'מידע בתחתית הכרטיס':'.card-bottom-info','סרגל כרטיס':'.card-top-bar','הנחיה בכרטיס':'.card-tap-hint',
  'אזור דירוגים':'.card-ratings-row','תג דירוג':'.rating-chip','אזור ז׳אנרים':'.card-genres-row','תג ז׳אנר':'.genre-pill',
  'זמינות צפייה':'.card-providers-row','תג שירות צפייה':'.provider-chip','מטא־דאטה של הכותר':'.card-meta-row',
  'כרטיס כותר ברשת':'.media-card','תמונת כרטיס ברשת':'.media-card img','שם כותר ברשת':'.media-card :is(h3,h4,[data-title-primary])',
  'פעולות כרטיס ברשת':'.media-card-actions','המשך צפייה':'.continue-watching-box','תוצאות חיפוש':'.search-status',
  'מסנני חיפוש':'.search-filters-grid','שפות חיפוש':'.search-language-picker','דירוג בחיפוש':'.search-rating-row',
  'המלצות':'.recs-sections','סטטיסטיקה':'.stat-card,.stats-card','כותרת בחלון פרטים':'.modal-title','תיאור בחלון פרטים':'.modal-header-block > p',
  'פרטי כותר':'.modal-header-block','נגן טריילר':'.trailer-container','פעולות טריילר':'.trailer-action-bar','פעולות בחלון פרטים':'.modal-cat-bar',
  'דירוג אישי':'.user-rating-box','לחצן דירוג':'.rate-pill','רשימת שחקנים':'.cast-strip','כרטיס שחקן':'.cast-card',
  'עונות ופרקים':'.seasons-section','בחירת עונה':'.season-pill','שורת פרק':'.episode-row','הערות וקישורים':'.notes-links-box',
  'הערה ציבורית':'.public-entries-list > *','קישור ציבורי':'.links-list > *','התראות ועדכונים':'.notif-center-list',
  'שורת התראה':'.notif-ep-item','כותרת התראה':'.notif-ep-title','מרכז התקנה':'.notif-install-card','תצוגת שיתוף':'.share-canvas-wrap',
  'מעטפת אפליקציה':'.main-container','סרגל תפריט':'.bottom-nav','באנר התקנה':'.pwa-install-banner'
};
const labelTemplates=[['.user-rating-top > strong','rating-heading'],['.seasons-section > h3','episodes-heading'],['.notes-links-box h3','notes-heading'],['#btnSaveModalNotes','save-notes'],['#btnAddModalLink','add-link'],['#btnOpenShareFromModal','share-title'],['.notes-links-box .public-subhead:first-of-type','public-notes-heading'],['.add-link-row input','link-input'],['.notes-links-box > textarea','note-input']];
const targetExcluded=':is(#visualStudioBar,#visualInspector,#visualTools,#toastContainer,#btnHeaderCmsMenu,#btnAccountCmsLive,#btnGateCmsLive)';
function keySlug(s){return s.replace(/([a-z0-9])([A-Z])/g,'$1-$2').toLowerCase().replace(/[^a-z0-9-]/g,'-').slice(0,45);}
function domKey(el){
  const path=[];let node=el;
  while(node&&node!==document.body&&!node.id){
    path.push(`${node.tagName.toLowerCase()}:${Array.prototype.indexOf.call(node.parentElement?.children||[],node)}`);node=node.parentElement;
  }
  const str=(node?.id||'body')+'/'+path.reverse().join('/');
  return [...str].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619),2166136261)>>>0;
}
function setTarget(el,key,label,copy=false){
  if(el.closest(targetExcluded))return;
  const already=el.hasAttribute('data-v-key');
  if(!already)el.dataset.vKey=key;
  if(label&&!el.dataset.vTitle)el.dataset.vTitle=label;
  if(copy&&!el.children.length&&!el.matches('input,select,textarea,option,output,time,progress')&&el.textContent.trim())el.dataset.vCopy='';
  if(el.matches('input[placeholder]:not([type=password]), textarea[placeholder]')&&!el.matches('[autocomplete*=password]'))el.dataset.vPlaceholder='';
}
// Stable registered markup is annotated once, plus a small allowlist of live templates.
export function registerVisualMarkup(){
  for(const el of document.querySelectorAll('header,main,nav,.modal-overlay,.auth-gate,.pwa-install-banner')){
    if(!el.id&&!el.classList.length)continue;
    setTarget(el,`frame-${keySlug(el.id||el.classList[0])}`,'מבנה מסך');
  }
  for(const el of document.querySelectorAll(':is(header,main,nav,.modal-overlay,.auth-gate,.pwa-install-banner) :is(button[id],input[id],textarea[id],select[id],label[for],[data-i18n],[data-i18n-placeholder],summary,[id].panel-box)')){
    if(el.closest('#adminUsersList,#publicNotesList,#publicLinksList,#notifCenterList,#detailModalContent'))continue;
    const name=el.dataset.i18n||el.dataset.i18nPlaceholder||el.id||el.htmlFor;
    if(!name)continue;
    const key=keySlug(name);
    const prefix=el.tagName==='LABEL'?'label':'fixed';
    setTarget(el,`${prefix}-${key}`,null,Boolean(el.matches('label,button,[data-i18n]')));
    if(el.matches('select')) for(const opt of el.options){
      const value=keySlug(opt.value)||'blank';setTarget(opt,`opt-${key.slice(0,25)}-${value.slice(0,18)}`,null);opt.dataset.vCopy='';
    }
  }
  // Additional first-party captions/controls which do not already have an explicit CMS key.
  for(const el of document.querySelectorAll(':is(header,main,nav,.modal-overlay,.auth-gate,.pwa-install-banner) :is(h1,h2,h3,h4,p,button,label,summary,legend,small,strong)')){
    if(el.closest('#adminUsersList,#publicNotesList,#publicLinksList,#notifCenterList,#detailModalContent,#cardStack,#libraryGrid,#searchResults')||el.matches('[id$=Status],[id$=Output],[role=status],[aria-live]'))continue;
    const hasCopy=el.children.length===0&&el.textContent.trim().length>0;
    setTarget(el,`markup-${domKey(el).toString(36)}`,null,hasCopy);
  }
}
function registerLiveTemplates(){
  for(const [i,[label,selector]] of Object.entries(templateRoles).entries()){
    for(const el of document.querySelectorAll(selector))setTarget(el,`template-${i}`,label);
  }
  for(const [selector,key] of labelTemplates){
    for(const el of document.querySelectorAll(selector))setTarget(el,`template-${key}`,null,true);
  }
  for(const el of document.querySelectorAll('[data-modal-cat]'))setTarget(el,`modal-choice-${keySlug(el.dataset.modalCat)}`,'כפתור קטגוריה',true);
}
let previousVisual, previousLang, repaintFrame=0, observerStarted=false;
const schedulePaint=()=>{
  if(repaintFrame)return;
  repaintFrame=requestAnimationFrame(()=>{repaintFrame=0;paintVisual(previousVisual,previousLang);});
};
function watchTemplates(){
  if(observerStarted)return;
  observerStarted=true;
  new MutationObserver(records=>{
    if(records.some(r=>!r.target.parentElement?.closest(targetExcluded)&&!r.target.closest?.(targetExcluded)&&[...r.addedNodes].some(n=>n.nodeType===1)))schedulePaint();
  }).observe(document.body,{childList:true,subtree:true});
}
let baseline = new WeakMap();
export function paintVisual(visual, lang) {
  previousVisual=visual;previousLang=lang;watchTemplates();registerLiveTemplates();
  const objects = entry(visual?.objects);
  for (const el of document.querySelectorAll('[data-v-key]')) {
    const p = objects[el.dataset.vKey] || {};
    const textNode = el.hasAttribute('data-v-copy') && !el.children.length;
    const placeholder = el.hasAttribute('data-v-placeholder');
    if (textNode || placeholder) {
      const value=placeholder ? el.placeholder : el.textContent;
      const original = baseline.get(el);
      if (!original || original.last !== value) baseline.set(el, { text:value, last:value });
      const record = baseline.get(el);
      const text = p[lang] || record.text;
      if(value!==text){if(placeholder)el.placeholder=text;else el.textContent=text;}
      record.last = placeholder ? el.placeholder : el.textContent;
    }
    for (const [name, value] of [ ['color',p.text],['background-color',p.bg],['border-color',p.border],['font-size',p.size!==undefined?`${p.size}px`:null],['border-radius',p.radius!==undefined?`${p.radius}px`:null],['padding',p.pad!==undefined?`${p.pad}px`:null],['text-align',p.align],['margin-block',p.space!==undefined?`${p.space}px`:null],['order',p.order] ]) {
      const token = `--v-${name}`;
      if (value!==undefined&&value!==null) {if(el.style.getPropertyValue(token)!==String(value))el.style.setProperty(token,value);} else if(el.style.getPropertyValue(token))el.style.removeProperty(token);
    }
    el.toggleAttribute('data-v-colored', !!p.text); el.toggleAttribute('data-v-background', !!p.bg); el.toggleAttribute('data-v-bordered', !!p.border);
    el.toggleAttribute('data-v-sized', p.size!==undefined); el.toggleAttribute('data-v-rounded',p.radius!==undefined); el.toggleAttribute('data-v-padded',p.pad!==undefined);
    el.toggleAttribute('data-v-hidden', !!p.hidden && safeHide(el));
    el.toggleAttribute('data-v-aligned',!!p.align);el.toggleAttribute('data-v-spaced',p.space!==undefined);el.toggleAttribute('data-v-ordered',p.order!==undefined);
  }
}

export function createVisualStudio({repaint, renderRestore, switchView, view, language, seedCatalog, onReturn, onDirty, previewDetail}) {
  const toolbar=$('visualStudioBar'), inspector=$('visualInspector'), fields=$('visualInspectFields'), views=$('visualView');
  registerVisualMarkup();
  let draft=null, selected=null, targetEl=null, focusBefore=null, overlay=null, editLang='he';
  const active=()=>Boolean(draft);
  const measure=()=>{if(active())document.body.style.setProperty('--visual-bar-height',`${toolbar.getBoundingClientRect().bottom}px`);};
  new ResizeObserver(measure).observe(toolbar);
  window.addEventListener('scroll',measure,{passive:true});
  function draw(){ if(active()) repaint(draft, editLang); }
  function button(text, run){ const n=mk('button',text,'btn btn-sm btn-glass'); n.type='button'; n.addEventListener('click',run); return n; }
  function addField(label, type, value, set, options={}) {
    const l=mk('label',label,'site-studio-field');
    const input=mk(type==='textarea'?'textarea':type==='select'?'select':'input',null,type==='checkbox'?'':'input-glass');
    if(input.tagName==='INPUT') input.type=type;
    if (options.list) for (const [k,name] of options.list) input.add(new Option(name,k));
    if (options.max) { if(type==='number') input.max=options.max; else input.maxLength=options.max; }
    if (options.min!==undefined) input.min=options.min;
    if(type==='checkbox') input.checked=value===true;
    else input.value=value??'';
    input.addEventListener('input',()=>{
      if(!input.checkValidity()) return;
      set(type==='checkbox'?input.checked:type==='number'?(input.value===''?undefined:Number(input.value)):input.value);
      onDirty(); draw();
    });
    l.append(input); fields.append(l); return input;
  }
  function updateSelection(){
    document.querySelectorAll('.visual-inspected').forEach(n=>n.classList.remove('visual-inspected'));
    if(selected&&targetEl?.isConnected)targetEl.classList.add('visual-inspected');
  }
  function clearInspector(restore=true){ inspector.close(); selected=null;targetEl=null;updateSelection();if(restore&&focusBefore?.isConnected) focusBefore.focus({preventScroll:true}); }
  function open(key,node){
    if(!active()) return;
    if(!inspector.open)focusBefore=document.activeElement;
    const target=node||(selected===key&&targetEl?.isConnected?targetEl:null)||[...document.querySelectorAll(`[data-v-key="${esc(key)}"]`)].find(el=>el.getClientRects().length);
    selected=key;targetEl=target;updateSelection(); fields.replaceChildren();
    $('visualInspectedName').textContent=key==='objects'?'פריטים במסך':key==='starter'?'קטלוג פתיחה':key.startsWith('catalog-')?'כותר בקטלוג הפתיחה':key==='page'?'עיצוב כל האתר':target?descriptor(target):'עיצוב האובייקט';
    const brand=draft.brand, style=draft.style;
    const put=(obj,k)=>v=>{ if(v===undefined||v==='')delete obj[k]; else obj[k]=v; };
    const text=(label,obj,k,max)=>addField(label,'text',obj[k],v=>{obj[k]=v;},{max});
    const tone=(label,obj,k)=>{
      const prop={text:'color',bg:'backgroundColor',border:'borderColor'}[k];
      const computed=target&&prop?getComputedStyle(target)[prop].match(/\d+/g):null;
      const effective=computed?.length>=3?'#'+computed.slice(0,3).map(n=>Math.max(0,Math.min(255,+n)).toString(16).padStart(2,'0')).join(''):'#ff941f';
      const input=addField(label,'color',obj[k]||effective,put(obj,k));input.parentElement.append(button('איפוס',()=>{delete obj[k];onDirty();draw();open(key);}));};
    const number=(label,obj,k,min,max)=>addField(label,'number',obj[k],put(obj,k),{min,max});
    if(key==='objects'){
      const list=new Map();
      for(const el of document.querySelectorAll('[data-v-key]')){
        if(!el.getClientRects().length||el.closest('[inert],.hidden:not(.director-overlay-preview)')||el.tagName==='OPTION')continue;
        const group=el.closest('.view, .modal-overlay, .top-header, .auth-gate, .bottom-nav');
        if(overlay&& !overlay.contains(el))continue;
        if(!overlay&& group?.classList.contains('view')&&!group.classList.contains('active'))continue;
        if(!list.has(el.dataset.vKey))list.set(el.dataset.vKey,el);
      }
      const filter=mk('input',null,'input-glass');filter.placeholder='סנן לפי שם הפריט';filter.type='search';filter.setAttribute('aria-label','סנן לפי שם הפריט');
      const holder=mk('div',null,'visual-target-list');
      const render=()=>{const needle=filter.value.toLowerCase().trim();holder.replaceChildren(...[...list].filter(([,el])=>descriptor(el).toLowerCase().includes(needle)).map(([k,el])=>button(descriptor(el),()=>open(k,el))));};
      filter.addEventListener('input',render);fields.append(filter,holder);render();
    } else if(key==='page'){
      text('שם האתר',brand,'name',80);text('כותרת בלשונית',brand,'pageTitle',80);
      for (const [k,label] of [['bg','רקע'],['bgCard','רקע כרטיס'],['primary','צבע ראשי'],['accent','צבע הדגשה'],['text','טקסט']]) addField(label,'color',style[k],put(style,k));
      number('רוחב כרטיס במחשב',style,'cardMinWidth',130,260);number('גודל גופן (%)',style,'fontScale',85,120);number('עיגול פינות',style,'radius',8,32);
    } else if(key==='brand'){
      text('שם האתר',brand,'name',80);text('כותרת בלשונית',brand,'pageTitle',80);
    } else if(key==='logo'){
      const field=addField('כתובת HTTPS ללוגו', 'url', draft.visual.logo, v=>{draft.visual.logo=v;}, {max:800});
      field.placeholder='https://example.com/logo.png';
    } else if(key==='announcement'){
      addField('הצג פס הודעה','checkbox',brand.announcementVisible,v=>{brand.announcementVisible=v;});
      addField('טקסט ההודעה','textarea',brand.announcement,v=>{brand.announcement=v;},{max:400});
    } else if(key==='starter'){
      fields.append(mk('p','עריכת כותר אינה משנה סרט אמיתי, רשימה אישית או נתוני ספק.', 'muted-text'));
      const entries=draft.catalog.length?draft.catalog:seedCatalog();
      entries.forEach(item=>fields.append(button(item.title,()=>{
        if(!draft.catalog.length){draft.catalog=structuredClone(entries);}
        open(`catalog-${item.id}`);
      })));
      if(entries.length<12)fields.append(button('הוסף כותר',()=>{
        if(!draft.catalog.length)draft.catalog=structuredClone(entries);
        let id=Date.now();while(draft.catalog.some(item=>item.id===id))id++;
        draft.catalog.push({id,type:'movie',title:'כותר חדש',poster:'',summary:'',trailer:'',year:0,runtime:0});
        onDirty();open(`catalog-${id}`);
      }));else fields.append(mk('p','הקטלוג מוגבל ל־12 כותרים. הסר כותר לפני הוספת כותר נוסף.'));
    } else if(key.startsWith('catalog-')){
      const index=draft.catalog.findIndex(c=>`catalog-${c.id}`===key), item=draft.catalog[index];
      if(!item)return open('starter');
      text('שם כותר',item,'title',100);
      addField('סוג','select',item.type,put(item,'type'),{list:[['movie','סרט'],['tv','סדרה']]});
      number('שנה',item,'year',0,2200);number('משך בדקות',item,'runtime',0,600);
      addField('תקציר','textarea',item.summary,put(item,'summary'),{max:750});
      addField('כתובת פוסטר (HTTPS)','url',item.poster,put(item,'poster'),{max:800});
      text('מזהה טריילר YouTube',item,'trailer',11);
      for(const [step,label] of [[-1,'הזז למעלה'],[1,'הזז למטה']]) if(draft.catalog[index+step])fields.append(button(label,()=>{[draft.catalog[index+step],draft.catalog[index]]=[item,draft.catalog[index+step]];onDirty();open(key);}));
      if(draft.catalog.length>1)fields.append(button('הסר כותר מהקטלוג',()=>{if(draft.catalog.length===1)return;draft.catalog.splice(index,1);onDirty();open('starter');}));
    } else if(target){
      const p=draft.visual.objects[key] ||= {};
      if(target.matches('select')){
        for(const option of target.options){const key=option.dataset.vKey;if(!key)continue;const entry=draft.visual.objects[key] ||= {};addField(`${option.textContent} · עברית`,'text',entry.he,put(entry,'he'),{max:120});addField(`${option.textContent} · English`,'text',entry.en,put(entry,'en'),{max:120});}
      }
      if(target.hasAttribute('data-v-copy')||target.hasAttribute('data-v-placeholder')){
        const he=addField('נוסח בעברית (ריק = המקור)','textarea',p.he,put(p,'he'),{max:240});he.rows=2;he.dir='rtl';
        const en=addField('English text (blank = default)','textarea',p.en,put(p,'en'),{max:240});en.rows=2;en.dir='ltr';
      }
      number('גודל טקסט בפיקסלים',p,'size',10,48);
      tone('צבע טקסט',p,'text'); tone('צבע רקע',p,'bg');tone('צבע מסגרת',p,'border');
      number('עיגול פינות',p,'radius',0,36);number('ריווח פנימי',p,'pad',0,28);
      number('רווח מעל ומתחת',p,'space',0,48);number('סדר בתפריט או בשורה',p,'order',-20,20);
      addField('יישור טקסט','select',p.align||'',put(p,'align'),{list:[['','ברירת מחדל'],['start','התחלה'],['center','מרכז'],['end','סוף']]});
      if(safeHide(target))addField('הסתר אובייקט באתר','checkbox',p.hidden,put(p,'hidden'));
      const nav=target.dataset.vNav;
      if(nav && nav in draft.navigation)addField('הצג לשונית בתפריט','checkbox',draft.navigation[nav],put(draft.navigation,nav));
      fields.append(button('אפס עיצוב לאובייקט',()=>{delete draft.visual.objects[key];onDirty();draw();open(key);}));
    }
    if(!inspector.open)inspector.show();
    fields.querySelector('input,button,select,textarea')?.focus({preventScroll:true});
  }
  function annotation(event){
    if (!active() || toolbar.contains(event.target) || inspector.contains(event.target) || $('visualTools').contains(event.target)) return;
    const target=event.target.closest?.('[data-v-key]');
    event.preventDefault();event.stopImmediatePropagation();
    if(target)open(target.dataset.vKey,target);
  }
  function keyHandler(event){
    if (!active() || inspector.contains(event.target) || toolbar.contains(event.target) || $('visualTools').contains(event.target)) return;
    if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();if($('visualTools').open)$('visualTools').close();else if(inspector.open)clearInspector();else onReturn();return;}
    if(event.key==='Tab')return;
    if([' ','Enter'].includes(event.key) && event.target.closest?.('[data-v-key]')){annotation(event);return;}
    // Avoid app-level shortcuts and changing private settings underneath the preview.
    event.preventDefault();event.stopImmediatePropagation();
  }
  function selectView(key){
    overlay?.classList.remove('director-overlay-preview');overlay=null;
    clearInspector(false);previewDetail(false);
    if(key==='detail')overlay=previewDetail(true);
    else if(previewOverlays[key]){overlay=$(previewOverlays[key]);overlay?.classList.add('director-overlay-preview');}
    else switchView(key);
    views.value=key;draw();
  }
  function start(working){
    if(active())return;
    draft=working;draft.visual ||= cleanVisual();editLang=language();$('visualLang').value=editLang;
    toolbar.hidden=false;document.body.classList.add('director-live-edit');
    // Enter selects the outlined object on desktop. Buttons retain their normal tab stops.
    for(const target of document.querySelectorAll('[data-v-key]')) if(!target.matches('button,input,select,textarea,[href],[tabindex]')){ target.dataset.vTempTab='1';target.tabIndex=0; }
    views.value=view();draw();measure();$('visualView').focus();
  }
  function stop(){
    if(!active())return;
    clearInspector(false);draft=null;toolbar.hidden=true;
    document.body.classList.remove('director-live-edit');document.body.style.removeProperty('--visual-bar-height');overlay?.classList.remove('director-overlay-preview');overlay=null;previewDetail(false);$('visualTools').close();
    for(const el of document.querySelectorAll('[data-v-temp-tab]')) { delete el.dataset.vTempTab; el.removeAttribute('tabindex'); }
    renderRestore();
  }
  views.replaceChildren(...[...sections,...Object.keys(previewOverlays)].map(k=>new Option(captions[k],k)));
  views.onchange=()=>selectView(views.value);
  $('visualLang').onchange=e=>{ editLang=e.target.value; draw(); };
  $('visualTargets').onclick=()=>{if($('visualTools').open)$('visualTools').close();open('objects');};$('visualTheme').onclick=()=>open('page');$('visualAnnouncement').onclick=()=>open('announcement');$('visualCatalog').onclick=()=>open('starter');$('visualReturn').onclick=()=>onReturn();
  $('visualInspectClose').onclick=()=>clearInspector();
  inspector.addEventListener('cancel',e=>{e.preventDefault();clearInspector();});
  inspector.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();clearInspector();}});
  $('visualTools').addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();$('visualTools').close();}});
  document.addEventListener('pointerup',e=>{if(active()&&e.target.closest?.('button:disabled[data-v-key]')&&!e.target.closest(targetExcluded))annotation(e);},true);
  document.addEventListener('click',annotation,true);document.addEventListener('keydown',keyHandler,true);
  for(const name of ['pointerdown','mousedown','touchstart'])document.addEventListener(name,event=>{if(active()&&event.target.closest?.('#cardStack'))event.stopPropagation();},{capture:true,passive:true});
  return {start,stop,active,draw,refresh:()=>{clearInspector(false);draw();}};
}
