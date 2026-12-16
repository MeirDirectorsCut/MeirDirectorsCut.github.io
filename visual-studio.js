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
  for (const [key, item] of Object.entries(entry(raw.objects)).slice(0,300)) {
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
    if (Object.keys(out).length) objects[key] = out;
  }
  return { logo: safeImage(raw.logo), objects };
}
const sections = ['discover','library','recs','search','stats','account'];
const previewOverlays={gate:'authGate',legal:'legalModalOverlay',tonight:'tonightModalOverlay',notifications:'notifModalOverlay'};
const captions = { gate:'כניסת Google',legal:'זכויות יוצרים',tonight:'מה לראות הערב',notifications:'התראות', discover:'גלה', library:'הרשימות', recs:'המלצות', search:'חיפוש', stats:'סטטיסטיקות', account:'חשבון' };
const $ = id => document.getElementById(id);
const mk = (tag, text, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if(cls) n.className = cls; return n; };
const esc = v => CSS.escape(v);
const safeHide = el => el.hasAttribute('data-v-hide');
const descriptor = el => el.dataset.vTitle || el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent.trim().replace(/\s+/g, ' ').slice(0,65) || 'אובייקט עיצוב';
let baseline = new WeakMap();
export function paintVisual(visual, lang) {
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
    for (const [name, value] of [ ['color',p.text],['background-color',p.bg],['border-color',p.border],['font-size',p.size!==undefined?`${p.size}px`:null],['border-radius',p.radius!==undefined?`${p.radius}px`:null],['padding',p.pad!==undefined?`${p.pad}px`:null] ]) {
      const token = `--v-${name}`;
      if (value) el.style.setProperty(token,value); else el.style.removeProperty(token);
    }
    el.toggleAttribute('data-v-colored', !!p.text); el.toggleAttribute('data-v-background', !!p.bg); el.toggleAttribute('data-v-bordered', !!p.border);
    el.toggleAttribute('data-v-sized', p.size!==undefined); el.toggleAttribute('data-v-rounded',p.radius!==undefined); el.toggleAttribute('data-v-padded',p.pad!==undefined);
    el.toggleAttribute('data-v-hidden', !!p.hidden && safeHide(el));
  }
}

export function createVisualStudio({repaint, renderRestore, switchView, view, language, seedCatalog, onReturn, onDirty}) {
  const toolbar=$('visualStudioBar'), inspector=$('visualInspector'), fields=$('visualInspectFields'), views=$('visualView'), stage=$('cardStack');
  let draft=null, selected=null, focusBefore=null, canvas=null, overlay=null, editLang='he', locked=false;
  function setLocked(value){locked=!!value;for(const id of ['visualView','visualLang','visualTheme','visualAnnouncement','visualCatalog'])$(id).disabled=locked;if(canvas)canvas.inert=locked;}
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
  function updateCatalogCanvas(){
    if (!canvas) return;
    canvas.replaceChildren(mk('strong','קטלוג פתיחה לדוגמה'),mk('p','מופיע למשתמשים בלי מפתח TMDB. תוצאות חיות אינן ניתנות לשינוי כאן.'));
    canvas.append(button('ערוך קטלוג פתיחה',()=>open('starter')));
    const cards=mk('div',null,'visual-seed-grid');
    const shown=draft.catalog.length?draft.catalog:seedCatalog();
    shown.forEach(item=>{
      const card=button(item.title,()=>{
        if(!draft.catalog.length){draft.catalog=structuredClone(shown);onDirty();updateCatalogCanvas();}
        open(`catalog-${item.id}`);
      });
      if(item.poster && safeImage(item.poster)){ const im=mk('img'); im.src=safeImage(item.poster); im.alt=''; im.referrerPolicy='no-referrer';im.addEventListener('error',()=>{im.src='./icon.png';},{once:true});card.prepend(im); }
      cards.append(card);
    });
    canvas.append(cards);
  }
  function updateSelection(){
    document.querySelectorAll('.visual-inspected').forEach(n=>n.classList.remove('visual-inspected'));
    if(selected) document.querySelector(`[data-v-key="${esc(selected)}"]`)?.classList.add('visual-inspected');
  }
  function clearInspector(restore=true){ inspector.close(); selected=null;updateSelection();if(restore&&focusBefore?.isConnected) focusBefore.focus({preventScroll:true}); }
  function open(key){
    if(!active()||locked) return;
    if(!inspector.open)focusBefore=document.activeElement;
    selected=key;updateSelection(); fields.replaceChildren();
    const target=document.querySelector(`[data-v-key="${esc(key)}"]`);
    $('visualInspectedName').textContent=key==='starter'?'קטלוג פתיחה':key.startsWith('catalog-')?'כותר בקטלוג הפתיחה':key==='page'?'עיצוב כל האתר':target?descriptor(target):'עיצוב האובייקט';
    const brand=draft.brand, style=draft.style;
    const put=(obj,k)=>v=>{ if(v===undefined||v==='')delete obj[k]; else obj[k]=v; };
    const text=(label,obj,k,max)=>addField(label,'text',obj[k],v=>{obj[k]=v;},{max});
    const tone=(label,obj,k)=>{
      const prop={text:'color',bg:'backgroundColor',border:'borderColor'}[k];
      const computed=target&&prop?getComputedStyle(target)[prop].match(/\d+/g):null;
      const effective=computed?.length>=3?'#'+computed.slice(0,3).map(n=>Math.max(0,Math.min(255,+n)).toString(16).padStart(2,'0')).join(''):'#ff941f';
      const input=addField(label,'color',obj[k]||effective,put(obj,k));input.parentElement.append(button('איפוס',()=>{delete obj[k];onDirty();draw();open(key);}));};
    const number=(label,obj,k,min,max)=>addField(label,'number',obj[k],put(obj,k),{min,max});
    if(key==='page'){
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
        if(!draft.catalog.length){draft.catalog=structuredClone(entries);updateCatalogCanvas();}
        open(`catalog-${item.id}`);
      })));
      if(entries.length<12)fields.append(button('הוסף כותר',()=>{
        if(!draft.catalog.length)draft.catalog=structuredClone(entries);
        let id=Date.now();while(draft.catalog.some(item=>item.id===id))id++;
        draft.catalog.push({id,type:'movie',title:'כותר חדש',poster:'',summary:'',trailer:'',year:0,runtime:0});
        onDirty();updateCatalogCanvas();open(`catalog-${id}`);
      }));else fields.append(mk('p','הקטלוג מוגבל ל־12 כותרים. הסר כותר לפני הוספת כותר נוסף.'));
    } else if(key.startsWith('catalog-')){
      const index=draft.catalog.findIndex(c=>`catalog-${c.id}`===key), item=draft.catalog[index];
      if(!item)return open('starter');
      const tc=text('שם כותר',item,'title',100); tc.addEventListener('change',updateCatalogCanvas);
      addField('סוג','select',item.type,put(item,'type'),{list:[['movie','סרט'],['tv','סדרה']]});
      number('שנה',item,'year',0,2200);number('משך בדקות',item,'runtime',0,600);
      addField('תקציר','textarea',item.summary,put(item,'summary'),{max:750});
      addField('כתובת פוסטר (HTTPS)','url',item.poster,put(item,'poster'),{max:800}).addEventListener('change',updateCatalogCanvas);
      text('מזהה טריילר YouTube',item,'trailer',11);
      for(const [step,label] of [[-1,'הזז למעלה'],[1,'הזז למטה']]) if(draft.catalog[index+step])fields.append(button(label,()=>{[draft.catalog[index+step],draft.catalog[index]]=[item,draft.catalog[index+step]];onDirty();updateCatalogCanvas();open(key);}));
      if(draft.catalog.length>1)fields.append(button('הסר כותר מהקטלוג',()=>{if(draft.catalog.length===1)return;draft.catalog.splice(index,1);onDirty();updateCatalogCanvas();open('starter');}));
    } else if(target){
      const p=draft.visual.objects[key] ||= {};
      if(target.hasAttribute('data-v-copy')||target.hasAttribute('data-v-placeholder')){
        const he=addField('נוסח בעברית (ריק = המקור)','textarea',p.he,put(p,'he'),{max:240});he.rows=2;he.dir='rtl';
        const en=addField('English text (blank = default)','textarea',p.en,put(p,'en'),{max:240});en.rows=2;en.dir='ltr';
        number('גודל טקסט בפיקסלים',p,'size',10,48);
      }
      tone('צבע טקסט',p,'text'); tone('צבע רקע',p,'bg');tone('צבע מסגרת',p,'border');
      number('עיגול פינות',p,'radius',0,36);number('ריווח פנימי',p,'pad',0,28);
      if(safeHide(target))addField('הסתר אובייקט באתר','checkbox',p.hidden,put(p,'hidden'));
      const nav=target.dataset.vNav;
      if(nav && nav in draft.navigation)addField('הצג לשונית בתפריט','checkbox',draft.navigation[nav],put(draft.navigation,nav));
      fields.append(button('אפס עיצוב לאובייקט',()=>{delete draft.visual.objects[key];onDirty();draw();open(key);}));
    }
    if(!inspector.open)inspector.showModal();
    fields.querySelector('input,button,select,textarea')?.focus({preventScroll:true});
  }
  function annotation(event){
    if (!active() || toolbar.contains(event.target) || inspector.contains(event.target) || canvas?.contains(event.target)) return;
    const target=event.target.closest?.('[data-v-key]');
    event.preventDefault();event.stopImmediatePropagation();
    if(target)open(target.dataset.vKey);
  }
  function keyHandler(event){
    if (!active() || inspector.contains(event.target) || toolbar.contains(event.target) || canvas?.contains(event.target)) return;
    if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();onReturn();return;}
    if(event.key==='Tab')return;
    if([' ','Enter'].includes(event.key) && event.target.closest?.('[data-v-key]')){annotation(event);return;}
    // Avoid app-level shortcuts and changing private settings underneath the preview.
    event.preventDefault();event.stopImmediatePropagation();
  }
  function selectView(key){
    overlay?.classList.remove('director-overlay-preview');overlay=null;
    if(previewOverlays[key]){overlay=$(previewOverlays[key]);overlay?.classList.add('director-overlay-preview');}
    else switchView(key);
    views.value=key;draw();
  }
  function start(working){
    if(active())return;
    draft=working;draft.visual ||= cleanVisual();editLang=language();$('visualLang').value=editLang;
    toolbar.hidden=false;document.body.classList.add('director-live-edit');
    const canvasHost=stage.parentElement;
    canvas=mk('section',null,'visual-seed-canvas'); canvasHost.append(canvas);updateCatalogCanvas();
    // Enter selects the outlined object on desktop. Buttons retain their normal tab stops.
    for(const target of document.querySelectorAll('[data-v-key]')) if(!target.matches('button,input,select,textarea,[href],[tabindex]')){ target.dataset.vTempTab='1';target.tabIndex=0; }
    views.value=view();draw();measure();$('visualReview').focus();
  }
  function stop(){
    if(!active())return;
    clearInspector(false);draft=null;toolbar.hidden=true;
    document.body.classList.remove('director-live-edit');document.body.style.removeProperty('--visual-bar-height');overlay?.classList.remove('director-overlay-preview');overlay=null;canvas?.remove();canvas=null;
    for(const el of document.querySelectorAll('[data-v-temp-tab]')) { delete el.dataset.vTempTab; el.removeAttribute('tabindex'); }
    renderRestore();
  }
  views.replaceChildren(...[...sections,...Object.keys(previewOverlays)].map(k=>new Option(captions[k],k)));
  views.onchange=()=>selectView(views.value);
  $('visualLang').onchange=e=>{ editLang=e.target.value; draw(); };
  $('visualTheme').onclick=()=>open('page');$('visualAnnouncement').onclick=()=>open('announcement');$('visualCatalog').onclick=()=>open('starter');$('visualReturn').onclick=()=>onReturn();
  $('visualInspectClose').onclick=()=>clearInspector();
  inspector.addEventListener('cancel',e=>{e.preventDefault();clearInspector();});
  document.addEventListener('click',annotation,true);document.addEventListener('keydown',keyHandler,true);
  return {start,stop,active,draw,setLocked};
}
