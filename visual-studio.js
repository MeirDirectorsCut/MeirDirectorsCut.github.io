// Shared presentation editor. The only saved data is the small, typed appearance schema below.
import { cleanFormats, formatControls, displayKinds, isDisplaySample, displaySampleValues, displaySource, setDisplaySampleValue, paintDisplay, clearDisplaySamples } from './display-format.js';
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
    if (INT(o.gap,0,48)) out.gap=o.gap;
    if (INT(o.weight,400,900) && o.weight % 100 === 0) out.weight=o.weight;
    if (INT(o.stroke,0,6)) out.stroke=o.stroke;
    if (Object.keys(out).length && Object.keys(objects).length<450) objects[key] = out;
  }
  const formats=cleanFormats(raw.formats);
  return { logo: safeImage(raw.logo), objects, ...(Object.keys(formats).length?{formats}:{}) };
}
const sections = ['discover','library','recs','search','stats','account'];
const previewOverlays={gate:'authGate',legal:'legalModalOverlay',tonight:'tonightModalOverlay',notifications:'notifModalOverlay',share:'shareModalOverlay',detail:null, install:'pwaInstallBanner'};
const captions = { install:'באנר התקנה', detail:'פרטי סרט / סדרה',share:'שיתוף', gate:'כניסת Google',legal:'זכויות יוצרים',tonight:'מה לראות הערב',notifications:'התראות', discover:'גלה', library:'הרשימות', recs:'המלצות', search:'חיפוש', stats:'סטטיסטיקות', account:'חשבון' };
const $ = id => document.getElementById(id);
const mk = (tag, text, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if(cls) n.className = cls; return n; };
const esc = v => CSS.escape(v);
const safeHide = el => el.hasAttribute('data-v-hide');
const descriptor = el => el.dataset.vTitle || el.getAttribute('aria-label') || el.getAttribute('title') || (el.hasAttribute('data-v-copy') ? el.textContent.trim().replace(/\s+/g, ' ').slice(0,65) : '') || (el.hasAttribute('data-v-placeholder') ? el.placeholder : '') || ({SELECT:'תפריט בחירה',BUTTON:'כפתור',INPUT:'שדה',A:'קישור'}[el.tagName]) || 'רכיב עיצוב';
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
  'מעטפת אפליקציה':'.main-container','סרגל תפריט':'.bottom-nav','באנר התקנה':'.pwa-install-banner',
  'תפריט שפות פתוח':'.search-language-panel','אפשרות שפת מקור':'.search-language-options label',
  'אזור תוכן בחלון':'.modal-body','כפתור שיתוף בכרטיס':'[data-share-key]',
  'כפתור פתיחת כותר':'[data-open-key]','פרטי זכויות יוצרים':'.legal-notice-card',
  'בחירה להערב':'.tonight-result','תצוגת טריילר במודאל':'.trailer-placeholder',
  'כפתור מעקב אחר כותר':'.modal-track-btn','תג מידע בחלון':'.modal-header-block .badge',
  'כותרת משנה באנגלית':'.modal-en-title','מגירת שם בשפת המקור':'.original-title-disclosure',
  'רשימת פרקים':'.episodes-list','מסגרת עונות':'.season-pills','טופס הוספת קישור':'.add-link-row',
  'פרטי כרטיס ברשת':'.media-card > .media-info,.media-card-body', 'פוסטר כותר':'.media-poster-wrap',
  'כותרת כרטיס ברשת':'.media-card .media-title','שורת פרטי כרטיס':'.media-card .media-meta',
  'שורת המשך צפייה':'.cw-card','פס המשך צפייה':'.cw-strip','תג מצב ברשימות':'.count-badge',
  'כותרת מקטע המלצות':'.recs-sections h3','אזור המלצות פנימי':'.recs-sections .media-grid',
  'כרטיס נתון':'.kpi-card','ערך נתון':'.kpi-value','כיתוב נתון':'.kpi-label','מד ז׳אנר':'.genre-bar-row',
  'מסלול מד הז׳אנר':'.genre-bar-track','מילוי מד הז׳אנר':'.genre-bar-fill','פרק קרוב':'.upcoming-item',
  'הישג צפייה':'.ach-badge','סמל הישג':'.ach-icon','שם הישג':'.ach-name','תיאור הישג':'.ach-desc',
  'משבצת ריקה':'.view .empty-state,.modal-overlay .empty-state','תג מספר נבחר':'.search-language-chip',
  'תוכן שורת פרק':'.episode-title,.episode-main','פרטי פרק':'.episode-meta','סימון פרק':'.episode-row input[type=checkbox]',
  'תמונה של שחקן':'.cast-card img','שם שחקן':'.cast-name','שם דמות':'.cast-char',
  'פס פרק הבא':'.quick-next-ep-bar','תיבת סיכום AI':'.ai-recap-box','פריט נגן':'.trailer-fallback',
  'קבוצת פעולות נגן':'.trailer-bar-group','מעטפת התראה':'.notif-ep-body','תיאור התראה':'.notif-ep-sub',
  'תמונת התראה':'.notif-ep-item img','כפתור מחיקת התראה':'.notif-del-btn','פס פעולות התראות':'.notif-clear-row',
  'תואר תוצאת בחירה':'.tonight-pick-title','תמונת שיתוף באתר':'#shareCardCanvas',
  'שם כותר מקורי':'.original-title-disclosure bdi', 'כפתור שחקן בחיפוש':'[data-actor-id]',
  'כרטיס מתפריט המשך צפייה':'.cw-poster', 'הודעת טעינה':'.inline-loader','פס סינון רשימות':'.library-result-count','פרטי פרק קרוב':'.upcoming-item .ep-meta','חיווי שפה נבחרת':'.search-language-chips','משתנה נתון':'.kpi-label > span:not([data-v-fixed])','קבוצת מסנני פיד':'.discover-filter-pills','כותרת חלון התקנה':'.pwa-banner-text','מסנן העדפות':'.toggle-row'
};
// Only these live leaf nodes may replace copy. Provider and user values can share
// presentation styles but are never a source of editable copy, keys, or saved values.
const labelTemplates=[['.user-rating-top > strong','rating-heading'],['.seasons-section > h3 > [data-v-fixed]','episodes-heading'],['.notes-links-box h3','notes-heading'],[':is(#btnSaveModalNotes,[data-dc-source-id=btnSaveModalNotes])','save-notes'],[':is(#btnAddModalLink,[data-dc-source-id=btnAddModalLink])','add-link'],[':is(#btnOpenShareFromModal,[data-dc-source-id=btnOpenShareFromModal])','share-title'],['.add-link-row input','link-input'],['.notes-links-box > textarea','note-input'],['#searchLanguageFind','search-language-finder'],[':is(#inputNewLinkUrl,[data-dc-source-id=inputNewLinkUrl])','link-url'],[':is(#btnAiRecap,[data-dc-source-id=btnAiRecap])','ai-recap'],['.original-title-disclosure summary','original-title-summary'],['.modal-header-block .card-providers-row > strong','watch-on-label']];
const targetExcluded=':is(#visualStudioBar,#visualInspector,#visualTools,#toastContainer,#btnHeaderCmsMenu,#btnAccountCmsLive,#btnGateCmsLive)';
const protectedUi=':is(#adminUsersPanel,#accountUserCard,#authStatusMsg,#syncBadge,#headerAvatarImg,#notifBellBadge,#apiTestOutput,#adminNewEmailInput,input[type=password],input[type=file],[data-dc-protected])';
const liveContent=':is(#cardStack,#libraryGrid,#continueWatchingStrip,#recsTasteSummary,#recsSections,#aiRecsResults,#searchResultsGrid,#statsKpiGrid,#statsGenresChart,#statsUpcomingList,#statsBadgesGrid,#publicNotesList,#publicLinksList,#notifCenterList,#notifInstallSlot,#tonightResultBox,#detailModalContent,#directorDetailSample)';
const shellRoots=':is(header,main,nav,.modal-overlay,.auth-gate,.pwa-install-banner)';
const surfaceRoles=':is(section,article,footer,fieldset,form,details,.section-header,.header-title-row,.settings-grid,.form-group,.btn-row,.label-with-link,.library-tools,.library-options,.library-rating-fields,.category-tabs,.media-grid,.stats-two-col,.search-row,.search-origin-row,.search-language-field,.search-more,.swipe-stage,.swipe-actions,.auth-card,.tonight-filters,.notif-modal-header,.pwa-banner-row,.pwa-banner-text,.legal-modal-header,.legal-modal-footer,.api-fields-grid)';
const shellTitles={advancedSearchForm:'טופס חיפוש',libraryRatingPanel:'מסנן דירוג ברשימות',searchOriginalLanguage:'בורר שפות מקור',searchLanguageOptions:'רשימת שפות',libraryCategoryTabs:'קטגוריות ברשימות',swipeStage:'אזור כרטיסים',btnSearchMore:'תוצאות נוספות',btnHeaderHome:'כפתור חזרה לפיד'};
const stableShellIds=new Set(['searchLanguageSummary','searchLanguageFindLabel','searchRatingHelp','libraryRatingActive','cwSummaryBadge','adShieldCounterBadge','adListsStatus','notifStatusLabel','apiTestOutput','searchResultsStatus','libraryResultCount','aiRecsStatus','siteAnnouncementText']);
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
  if(el.closest(targetExcluded)||el.closest(protectedUi))return;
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
    if(el.closest(liveContent)||el.closest(protectedUi)||stableShellIds.has(el.id))continue;
    const name=el.dataset.i18n||el.dataset.i18nPlaceholder||el.id||el.htmlFor;
    if(!name)continue;
    const key=keySlug(name);
    if(!key)continue;
    const prefix=el.tagName==='LABEL'?'label':'fixed';
    setTarget(el,`${prefix}-${key}`,null,Boolean(el.matches('label,button,[data-i18n]')));
    if(el.matches('select'))registerOptions(el,key,true);
  }
  // Additional first-party captions/controls which do not already have an explicit CMS key.
  for(const el of document.querySelectorAll(':is(header,main,nav,.modal-overlay,.auth-gate,.pwa-install-banner) :is(h1,h2,h3,h4,p,button,label,summary,legend,small,strong)')){
    if(el.closest(liveContent)||el.closest(protectedUi)||stableShellIds.has(el.id)||el.matches('[id$=Status],[id$=Output],[role=status],[aria-live]'))continue;
    const hasCopy=el.children.length===0&&el.textContent.trim().length>0;
    setTarget(el,`markup-${domKey(el).toString(36)}`,null,hasCopy);
  }
  registerShellCoverage();
}
// Fixed options get keys by their machine value, so translated captions cannot affect
// the actual choices. Computed numeric thresholds and locale data are kept read-only.
const fixedOptions = new WeakSet();
const computedOptions = new Set(['libraryMinRating','searchMinRating','searchOriginCountry']);
function registerOptions(el,key,firstPass=false){
  for(const opt of el.options){
    if(computedOptions.has(el.id) && opt.value)continue;
    if(!firstPass&&!computedOptions.has(el.id)&&!fixedOptions.has(opt))continue;
    const value=keySlug(opt.value)||'blank';
    setTarget(opt,`opt-${key.slice(0,25)}-${value.slice(0,18)}`,null);
    if(opt.dataset.vKey){opt.dataset.vCopy='';fixedOptions.add(opt);}
  }
}
function registerShellCoverage(){
  for(const el of document.querySelectorAll(`${shellRoots} :is(${surfaceRoles},button,a[href],input,textarea,select,label,summary)`)){
    if(el.closest(liveContent)||el.closest(protectedUi)||el.closest(targetExcluded))continue;
    const id=el.id;const label=shellTitles[id]||null;
    const copy=el.matches('button,a,summary')&&!stableShellIds.has(id);
    setTarget(el,id?`ui-${keySlug(id)}`:`shell-${domKey(el).toString(36)}`,label,copy);
  }
  for(const el of document.querySelectorAll(`${shellRoots} :is([data-v-fixed],.pwa-banner-text span,.pwa-banner-text strong)`)){
    if(el.closest(liveContent)||el.closest(protectedUi))continue;
    const marker=el.dataset.vFixed;
    setTarget(el,marker?`copy-${marker}`:`shell-${domKey(el).toString(36)}`,null,true);
  }
}
function registerLiveTemplates(){
  for(const el of document.querySelectorAll('.modal-overlay .modal-close-btn,.modal-overlay .modal-bubble')){
    const id=el.closest('.modal-overlay').id;if(id)setTarget(el,`window-${keySlug(id)}-${el.matches('button')?'x':'box'}`,el.matches('button')?'כפתור סגירת חלון':'מבנה חלון');
  }
  for(const [i,[label,selector]] of Object.entries(templateRoles).entries()){
    for(const el of document.querySelectorAll(selector))setTarget(el,`template-${i}`,label);
  }
  for(const [selector,key] of labelTemplates){
    for(const el of document.querySelectorAll(selector))setTarget(el,`template-${key}`,null,true);
  }
  for(const el of document.querySelectorAll('[data-v-fixed]'))setTarget(el,`copy-${el.dataset.vFixed}`,null,true);
  for(const el of document.querySelectorAll('[data-v-role]'))setTarget(el,`role-${el.dataset.vRole}`,el.dataset.vTitle);
  for(const el of document.querySelectorAll('.ai-chips [data-ai-preset]')){
    // This fixed first-party array is rendered again by applyCmsToDom. Never key on its prompt.
    const count=Array.prototype.indexOf.call(el.parentElement.children,el);
    setTarget(el,`ai-chip-${count}`,'כיתוב הצעה מהירה',true);
  }
  for(const el of document.querySelectorAll('[data-modal-cat]'))setTarget(el,`modal-choice-${keySlug(el.dataset.modalCat)}`,'כפתור קטגוריה',true);
  for(const id of computedOptions){const select=$(id);if(select)registerOptions(select,keySlug(id));}
}
let previousVisual, previousLang, repaintFrame=0, observerStarted=false, editorPaint;
const schedulePaint=()=>{
  if(repaintFrame)return;
  repaintFrame=requestAnimationFrame(()=>{repaintFrame=0;paintVisual(previousVisual,previousLang);editorPaint?.();});
};
function watchTemplates(){
  if(observerStarted)return;
  observerStarted=true;
  new MutationObserver(records=>{
    if(records.some(r=>!r.target.closest?.(targetExcluded)&&(r.type==='attributes' ? r.target.matches('.modal-overlay,.auth-gate,details') : r.type==='characterData' ? r.target.parentElement?.hasAttribute('data-v-copy') : [...r.addedNodes].some(n=>n.nodeType===1)||r.target.hasAttribute?.('data-v-copy'))))schedulePaint();
  }).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class','open']});
}
let baseline = new WeakMap();
export function paintVisual(visual, lang) {
  previousVisual=visual;previousLang=lang;watchTemplates();registerLiveTemplates();paintDisplay(visual,lang);
  const objects = entry(visual?.objects);
  for (const el of document.querySelectorAll('[data-v-key]')) {
    if(el.closest(protectedUi))continue;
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
    for (const [name, value] of [ ['color',p.text],['background-color',p.bg],['border-color',p.border],['font-size',p.size!==undefined?`${p.size}px`:null],['border-radius',p.radius!==undefined?`${p.radius}px`:null],['padding',p.pad!==undefined?`${p.pad}px`:null],['text-align',p.align],['margin-block',p.space!==undefined?`${p.space}px`:null],['order',p.order],['gap',p.gap!==undefined?`${p.gap}px`:null],['font-weight',p.weight],['border-width',p.stroke!==undefined?`${p.stroke}px`:null] ]) {
      const token = `--v-${name}`;
      if (value!==undefined&&value!==null) {if(el.style.getPropertyValue(token)!==String(value))el.style.setProperty(token,value);} else if(el.style.getPropertyValue(token))el.style.removeProperty(token);
    }
    el.toggleAttribute('data-v-colored', !!p.text); el.toggleAttribute('data-v-background', !!p.bg); el.toggleAttribute('data-v-bordered', !!p.border);
    el.toggleAttribute('data-v-sized', p.size!==undefined); el.toggleAttribute('data-v-rounded',p.radius!==undefined); el.toggleAttribute('data-v-padded',p.pad!==undefined);
    el.toggleAttribute('data-v-hidden', !!p.hidden && safeHide(el));
    el.toggleAttribute('data-v-aligned',!!p.align);el.toggleAttribute('data-v-spaced',p.space!==undefined);el.toggleAttribute('data-v-ordered',p.order!==undefined);
    el.toggleAttribute('data-v-gap',p.gap!==undefined);el.toggleAttribute('data-v-weight',p.weight!==undefined);el.toggleAttribute('data-v-stroke',p.stroke!==undefined);
  }
}

export function createVisualStudio({repaint, renderRestore, switchView, view, language, seedCatalog, onReturn, onDirty, sampleWindow}) {
  const toolbar=$('visualStudioBar'), inspector=$('visualInspector'), fields=$('visualInspectFields'), views=$('visualView');
  const hint=$('visualHint'), back=$('visualBack'), quick=$('visualQuick'), extras=$('visualExtras'), actions=$('visualInspectActions');
  const overlayRoot='.modal-overlay,.auth-gate,#pwaInstallBanner';
  registerVisualMarkup();
  let draft=null, selected=null, targetEl=null, focusBefore=null, editLang='he', interact=false;
  const shareDefaults={title:'עיר האורות',release_year:2026,number_of_seasons:2,number_of_episodes:16,total_runtime_mins:137,rating:8.4};
  let shareSample={...shareDefaults};
  let windows=[], originalLayers=[], expanded=new Map(), tabStops=new Set(), openedTargets=new Set();
  let fieldHost=fields, activeOpenChoice=null;
  const active=()=>Boolean(draft);
  const topWindow=()=>windows.at(-1);
  function syncLayers(){
    for(const node of new Set([...originalLayers,...windows.map(x=>x.node)])){
      const under=node!==topWindow()?.node;
      if(node.classList.contains('dc-underlay')!==under) node.classList.toggle('dc-underlay',under);
    }
  }
  const measure=()=>{
    if(!active())return;
    const top=Math.ceil(toolbar.getBoundingClientRect().bottom), sheet=inspector.hidden?0:Math.ceil(inspector.getBoundingClientRect().height);
    document.body.style.setProperty('--dc-top',`${top}px`);
    document.body.style.setProperty('--dc-sheet',`${sheet}px`);
    document.documentElement.style.setProperty('--dc-root-top',`${top}px`);
    document.documentElement.style.setProperty('--dc-root-bottom', window.innerWidth<=760 ? `${sheet}px` : '0px');
  };
  const resize=new ResizeObserver(measure);resize.observe(toolbar);resize.observe(inspector);
  function draw(){ if(active()) {repaint(draft, editLang, shareSample);syncTargets();} }
  function button(text, run){ const n=mk('button',text,'dc-btn'); n.type='button'; n.addEventListener('click',run); return n; }
  function disclosure(text){const box=mk('details');box.append(mk('summary',text));const group=mk('div',null,'dc-detail-grid');box.append(group);fields.append(box);return group;}
  function visible(el){return el?.isConnected&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'&&!el.closest('.dc-underlay,[inert]')&&!el.closest(protectedUi);}
  function layout(on){inspector.hidden=!on;document.body.classList.toggle('dc-panel-open',on);measure();}
  function addField(label, type, value, set, options={}) {
    const l=mk('label',label,'site-studio-field');
    const input=mk(type==='textarea'?'textarea':type==='select'?'select':'input',null,type==='checkbox'?'':'input-glass');
    if(input.tagName==='INPUT') input.type=type;
    if (options.list) for (const [k,name] of options.list) input.add(new Option(name,k));
    if (options.max!==undefined) { if(type==='number'||type==='date') input.max=options.max; else input.maxLength=options.max; }
    if (options.step!==undefined) input.step=options.step;
    if (options.min!==undefined) input.min=options.min;
    if(type==='checkbox') input.checked=value===true;
    else input.value=value??'';
    input.addEventListener('input',()=>{
      if(!input.checkValidity()) return;
      set(type==='checkbox'?input.checked:type==='number'?(input.value===''?undefined:Number(input.value)):input.value);
      if(!options.sampleOnly)onDirty();
      draw();
    });
    l.append(input); fieldHost.append(l); return input;
  }
  function updateSelection(){
    document.querySelectorAll('.visual-inspected').forEach(n=>{if(n!==targetEl)n.classList.remove('visual-inspected');});
    if(selected&&targetEl?.isConnected)targetEl.classList.add('visual-inspected');
  }
  function clearInspector(restore=true){ selected=null;targetEl=null;updateSelection();layout(false);if(restore&&focusBefore?.isConnected)focusBefore.focus({preventScroll:true}); }
  function open(key,node,{focus=false,scroll=true}={}){
    if(!active()) return;
    if(inspector.hidden)focusBefore=document.activeElement;
    const target=node||(selected===key&&visible(targetEl)?targetEl:null)||[...(topWindow()?.node||document).querySelectorAll(`[data-v-key="${esc(key)}"]`)].find(visible);
    selected=key;targetEl=target;updateSelection(); fields.replaceChildren();fieldHost=fields;actions.replaceChildren();activeOpenChoice=null;
    $('visualInspectContext').textContent=`${topWindow()?`חלון · ${captions[topWindow().key]}`:`מסך · ${captions[view()]}`}  /  ${editLang==='en'?'English':'עברית'}`;
    $('visualInspectedName').textContent=key==='objects'?'פריטים בתצוגה':key==='starter'?'קטלוג פתיחה':key.startsWith('catalog-')?'כותר בקטלוג הפתיחה':key==='page'?'עיצוב האתר':key==='share-art'?'גרפיקה לתמונת שיתוף':key==='announcement'?'פס הודעה':target?descriptor(target):'עיצוב הפריט';
    if(target){
      activeOpenChoice=openingFor(target);
      if(activeOpenChoice)actions.append(button(openCaption(activeOpenChoice),()=>activateOpening(activeOpenChoice)));
      const parent=target.parentElement?.closest('[data-v-key]');
      if(parent&&parent!==topWindow()?.node&&visible(parent))actions.append(button('בחר רכיב עוטף',()=>open(parent.dataset.vKey,parent)));
      const derived=target.querySelectorAll('[data-display-kind]');
      if(!target.dataset.displayKind&&derived.length===1&&visible(derived[0]))actions.append(button('ערוך ערך או פורמט',()=>open(derived[0].dataset.vKey,derived[0],{focus:true})));
    }
    actions.hidden=!actions.childElementCount;
    const brand=draft.brand, style=draft.style;
    const put=(obj,k)=>v=>{ if(v===undefined||v==='')delete obj[k]; else obj[k]=v; };
    const text=(label,obj,k,max)=>addField(label,'text',obj[k],v=>{obj[k]=v;},{max});
    const tone=(label,obj,k)=>{
      const prop={text:'color',bg:'backgroundColor',border:'borderColor'}[k];
      const computed=target&&prop?getComputedStyle(target)[prop].match(/\d+/g):null;
      const effective=computed?.length>=3?'#'+computed.slice(0,3).map(n=>Math.max(0,Math.min(255,+n)).toString(16).padStart(2,'0')).join(''):'#ff941f';
      const input=addField(label,'color',obj[k]||effective,put(obj,k));input.parentElement.append(button('איפוס',()=>{delete obj[k];onDirty();draw();input.value=effective;}));};
    const number=(label,obj,k,min,max)=>addField(label,'number',obj[k],put(obj,k),{min,max});
    if(key==='objects'){
      const list=new Map();
      for(const el of document.querySelectorAll('[data-v-key]')){
        if(!visible(el)||el.tagName==='OPTION')continue;
        const group=el.closest('.view, .modal-overlay, .top-header, .auth-gate, .bottom-nav');
        if(topWindow()&&!topWindow().node.contains(el))continue;
        if(!topWindow()&& group?.classList.contains('view')&&!group.classList.contains('active'))continue;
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
    } else if(key==='share-art'){
      const p=draft.visual.objects[key] ||= {};
      fields.append(mk('p','הצבעים והפורמט המספרי חלים גם על תמונת ה־PNG. הנתונים האמיתיים נקבעים לפי הכותר שתבחר לשתף.','dc-note dc-full'));
      for(const [k,label,original] of [['bg','רקע בתמונה','#080c17'],['border','צבע הדגשה בתמונה','#fbbf24'],['text','שם הכותר בתמונה','#ffffff']]){
        const field=addField(label,'color',p[k]||original,put(p,k));field.parentElement.append(button('איפוס',()=>{delete p[k];onDirty();draw();field.value=original;}));
      }
      const lang=editLang;
      fieldHost=disclosure('פורמט מספרי בתמונה');
      for(const field of ['number','duration','rating'].flatMap(k=>formatControls[k])){
        addField(field.title,'select',draft.visual.formats?.[lang]?.[field.key]||'',(value)=>put(((draft.visual.formats||={})[lang]||={}),field.key)(value),field);
      }
      fieldHost=mk('fieldset',null,'dc-format-group dc-sample-group dc-full');
      fieldHost.append(mk('legend','ערכים לדוגמה · לא נשמרים'));fields.append(fieldHost);
      for(const [k,label,type,min,max,step] of [
        ['title','שם כותר לדוגמה','text',undefined,80,undefined],['release_year','שנת יציאה לדוגמה','number',1888,2200,1],
        ['number_of_seasons','מספר עונות לדוגמה','number',1,9999,1],['number_of_episodes','מספר פרקים לדוגמה','number',1,99999,1],
        ['total_runtime_mins','דקות לדוגמה','number',0,999999,1],['rating','ציון TMDB לדוגמה','number',0,10,'any']
      ]) addField(label,type,shareSample[k],v=>{shareSample[k]=v===undefined||v===''?shareDefaults[k]:v;},{min,max,step,sampleOnly:true});
      fieldHost.append(button('אפס ערכי דוגמה',()=>{shareSample={...shareDefaults};draw();open(key,target,{scroll:false});}));fieldHost=fields;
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
      const preview=mk('div',null,'dc-catalog-preview dc-full');
      const poster=mk('img');poster.alt='';poster.referrerPolicy='no-referrer';
      const title=mk('strong'), summary=mk('small');
      const previewItem=()=>{const url=safeImage(item.poster);poster.hidden=!url;if(url&&poster.src!==url)poster.src=url;title.textContent=item.title||'כותר חדש';summary.textContent=item.summary||'';};
      preview.append(poster,title,summary);fields.append(preview);previewItem();
      const titleField=addField('שם כותר','text',item.title,put(item,'title'),{max:100});titleField.required=true;titleField.oninput=previewItem;
      addField('סוג','select',item.type,put(item,'type'),{list:[['movie','סרט'],['tv','סדרה']]});
      const year=addField('שנת יציאה','number',item.year||'',v=>{item.year=v||0;},{min:1888,max:2200});year.placeholder='לא ידועה';number('משך בדקות',item,'runtime',0,600);
      addField('תקציר','textarea',item.summary,put(item,'summary'),{max:750}).oninput=previewItem;
      addField('כתובת פוסטר (HTTPS)','url',item.poster,put(item,'poster'),{max:800}).oninput=previewItem;
      text('מזהה טריילר YouTube',item,'trailer',11);
      for(const [step,label] of [[-1,'הזז למעלה'],[1,'הזז למטה']]) if(draft.catalog[index+step])fields.append(button(label,()=>{[draft.catalog[index+step],draft.catalog[index]]=[item,draft.catalog[index+step]];onDirty();open(key);}));
      if(draft.catalog.length>1)fields.append(button('הסר כותר מהקטלוג',()=>{if(draft.catalog.length===1)return;draft.catalog.splice(index,1);onDirty();open('starter');}));
    } else if(target){
      const p=draft.visual.objects[key] ||= {};
      const shape=displayKinds[target.dataset.displayKind];
      if(shape){
        const allSpec=formatControls[shape.group]||[], lang=editLang;
        const only=target.dataset.displayKind;
        const spec=only==='season-only'?allSpec.filter(x=>['seasonPrefix','padding'].includes(x.key)):only==='episode-only'?allSpec.filter(x=>['episodePrefix','padding'].includes(x.key)):allSpec;
        const pFormats=()=>((draft.visual.formats ||= {})[lang] ||= {});
        if(spec.length){
          fieldHost=mk('fieldset',null,'dc-format-group dc-full');
          fieldHost.append(mk('legend',`פורמט שמור · ${lang==='he'?'עברית':'English'}`));fields.append(fieldHost);
          for(const field of spec){
            const input=addField(field.title,field.list?'select':'text',draft.visual.formats?.[lang]?.[field.key]??(only==='season-only'&&field.key==='seasonPrefix'?(lang==='en'?'Season ':'עונה '):field.default)??'',v=>{
              if(field.list&&!v)delete pFormats()[field.key];else pFormats()[field.key]=v;
            },field);
            if(!field.list)input.dir='auto';
          }
          fieldHost.append(mk('p',shape.group==='episode'?'חל על תגי העונה והפרק באתר בשפה הנבחרת. אפשר להשאיר את הכיתוב ריק.':'חל על ערכים מסוג זה באתר בשפה הנבחרת. הערכים עצמם לא משתנים.','dc-note'));
          fieldHost.append(button('אפס פורמט לברירת מחדל',()=>{for(const field of allSpec)delete pFormats()[field.key];onDirty();draw();open(key,target,{scroll:false});}));
        }
        if(isDisplaySample(target)){
          fieldHost=mk('fieldset',null,'dc-format-group dc-sample-group dc-full');
          fieldHost.append(mk('legend','ערכים לדוגמה · לא נשמרים'));fields.append(fieldHost);
          const values=displaySampleValues(target);
          for(const [i,field] of shape.fields.entries()){
            const value=values[i], opts={...field,sampleOnly:true};
            if(shape.group==='rating'){
              const scale=Number(values[1]);if(scale>0)opts.max=scale;
            }
            const input=addField(field.title,field.type,shape.group==='rating'?String(value??'').replace(/%$/,''):value,v=>{
              setDisplaySampleValue(target,i,v!==undefined&&v!==''&&shape.group==='rating'&&String(displaySource(target)[0]).endsWith('%')?`${v}%`:v);
            },opts);
            input.dir='ltr';
          }
          if(shape.group==='episode')fieldHost.append(mk('p','המספרים כאן הם להדגמה. לתיקון צפייה: צא מהעריכה, פתח את הסדרה ובחר עונה. הסר את הווי מהפרק הלא נכון וסמן את הפרק הנכון.','dc-note'));
          fieldHost.append(button('אפס ערכי דוגמה',()=>{shape.fields.forEach((_,i)=>setDisplaySampleValue(target,i,undefined));draw();open(key,target,{scroll:false});}));
        }else fields.append(mk('p','הערך הזה מחושב או מגיע ממקור הנתונים. עריכת העיצוב לא משנה אותו.','dc-note'));
        fieldHost=fields;
      }else if(target.hasAttribute('data-title-primary')||target.hasAttribute('data-title-secondary')||target.matches('.cast-name,.cast-char,.ep-overview,.notif-ep-title,.cw-title')){
        fields.append(mk('p','זהו תוכן שמגיע מהקטלוג או מהספרייה. כאן אפשר לשנות את המראה, לא להחליף את הנתון עצמו.','dc-note'));
      }
      if(target.hasAttribute('data-v-copy')||target.hasAttribute('data-v-placeholder')){
        const original=baseline.get(target)?.text;
        const field=addField(editLang==='en'?'טקסט באנגלית':'טקסט בעברית','textarea',p[editLang],put(p,editLang),{max:240});
        field.dir=editLang==='he'?'rtl':'ltr';field.rows=2;field.placeholder=original||'הטקסט המקורי';
        field.parentElement.classList.add('dc-full');
        field.parentElement.append(button('חזור לנוסח המקורי',()=>{delete p[editLang];field.value='';onDirty();draw();}));
      }
      if(target.matches('select')){
        const options=[...target.options].filter(o=>o.dataset.vKey);
        if(computedOptions.has(target.id))fields.append(mk('p','ערכי הסף וקודי המסנן נקבעים לפי מקור הנתונים. עריכת העיצוב לא משנה את תוצאות הסינון.','dc-note'));
        if(options.length){
          fieldHost=disclosure('כיתובי אפשרויות בתפריט');
          if(options.length>25)fieldHost.append(mk('p','מוצגות אפשרויות מערכת קבועות בלבד. ערכי התפריט לא משתנים.','dc-note'));
          for(const option of options.slice(0,30)){
            const lang=editLang, optionEdit=draft.visual.objects[option.dataset.vKey] ||= {};
            const name=(baseline.get(option)?.text||option.textContent).trim();
            const input=addField(name,'text',optionEdit[lang],put(optionEdit,lang),{max:120});input.placeholder=name;
          }
        }
      }
      fieldHost=disclosure('צבעים וסגנון');
      number('גודל טקסט בפיקסלים',p,'size',10,48);
      tone('צבע טקסט',p,'text'); tone('צבע רקע',p,'bg');tone('צבע מסגרת',p,'border');
      addField('משקל גופן','select',p.weight||'',v=>put(p,'weight')(v?Number(v):undefined),{list:[['','ברירת מחדל'],...Array.from({length:6},(_,i)=>[(i+4)*100,String((i+4)*100)])]});
      number('עובי המסגרת',p,'stroke',0,6);
      addField('יישור טקסט','select',p.align||'',put(p,'align'),{list:[['','ברירת מחדל'],['start','התחלה'],['center','מרכז'],['end','סוף']]});
      fieldHost=disclosure('ריווח, סדר ותצוגה');
      number('עיגול פינות',p,'radius',0,36);number('ריווח פנימי',p,'pad',0,28);
      number('רווח בין פריטים בשורה או ברשת',p,'gap',0,48);
      number('רווח מעל ומתחת',p,'space',0,48);number('סדר בתוך שורה או תפריט',p,'order',-20,20);
      if(safeHide(target))addField('הסתר פריט באתר','checkbox',p.hidden,put(p,'hidden'));
      const nav=target.dataset.vNav;
      if(nav && nav in draft.navigation)addField('הצג לשונית בתפריט','checkbox',draft.navigation[nav],put(draft.navigation,nav));
      const count=[...document.querySelectorAll(`[data-v-key="${esc(key)}"]`)].filter(visible).length;
      if(count>1||key.startsWith('template-'))fieldHost.append(mk('p','זהו עיצוב תבנית: השינוי חל גם על רכיבים אחרים מאותו סוג.','dc-note dc-full'));
      fieldHost.append(button('אפס עריכה לפריט',()=>{delete draft.visual.objects[key];onDirty();draw();open(key,target,{scroll:false});}));
      if(!fields.querySelector(':scope > label,:scope > fieldset'))fields.querySelector(':scope > details').open=true;
    }
    fieldHost=fields;layout(true);fields.scrollTop=0;
    if(focus)(fields.querySelector('input,textarea,summary,button,select')||$('visualInspectClose')).focus({preventScroll:true});
    if(scroll&&target)requestAnimationFrame(()=>{
      if(targetEl!==target||!visible(target))return;
      const r=target.getBoundingClientRect(), t=toolbar.getBoundingClientRect().bottom, floor=window.innerWidth<=760?inspector.getBoundingClientRect().top:window.innerHeight;
      if(r.bottom>floor-8||r.top<t+6)target.scrollIntoView({block:r.height>floor-t?'start':'nearest',inline:'nearest',behavior:'instant'});
    });
  }
  const openerMap=[
    ['#btnQuickTonight,#btnOpenTonightPicker','tonight'],['#btnQuickNotif','notifications'],
    ['#btnOpenLegalFromSettings','legal'],['#btnOpenShareFromModal,[data-dc-source-id=btnOpenShareFromModal],[data-share-key]','share'],
    ['#btnInstallPwa,[data-dc-install]','install'],['#directorDetailSample [data-dc-source-id=btnAiRecap]','recap'],
    ['[data-actor-id]','browse-person'],['[data-genre-id]','browse-genre'],['[data-universe-btn]','browse-universe'],
    ['#btnSpinTonight,#btnRespinTonight,[data-dc-tonight-draw]','draw-tonight'],['#btnOpenTonightPick,[data-dc-tonight-detail],[data-dc-notif-detail],[data-notif-open],[data-up-key],#cardStack .swipe-card,#cardStack .deck-card,#cardStack .tinder-card,[data-open-key],[data-pick-key],.media-poster-wrap,.cw-title','detail'],
    ['#btnHeaderAccount,#btnGoToApiSettings','view-account'],['#btnHeaderHome','view-discover'],
    ['#btnContinueLocal','view-discover'],['#btnGoogleSignIn','gate'],['#btnLegalAdminLogin','gate']
  ];
  function openingFor(node){
    if(node.closest('.notif-del-btn'))return null;
    const closer=node.closest('.modal-close-btn,#btnDismissPwaBanner,#btnBannerLaterPwa');
    if(topWindow()&&closer&&topWindow().node.contains(closer))return {key:'back',node:closer};
    const nav=node.closest('.bottom-nav [data-view]');if(nav&&sections.includes(nav.dataset.view))return {key:`view-${nav.dataset.view}`,node:nav};
    const summary=node.closest('summary');if(summary?.parentElement?.matches('details'))return {key:'disclosure',node:summary};
    const season=node.closest('[data-season-num]');if(season&&topWindow()?.key==='detail'&&topWindow().sample)return {key:'season',node:season};
    for(const [selector,key] of openerMap){const found=node.closest(selector);if(found)return {key,node:found};}
    return null;
  }
  function openCaption(choice){
    const {key,node}=choice;
    if(key==='back')return 'חזרה מחלון';
    if(key==='disclosure')return node.parentElement.open?'קפל אזור':'פתח אזור לעריכה';
    if(key==='draw-tonight')return 'הצג תוצאה לדוגמה';
    if(key==='season')return 'הצג פרקים לדוגמה';
    if(key==='recap')return 'פתח תצוגת סיכום AI לדוגמה';
    if(key.startsWith('browse-'))return 'פתח תוצאות חיפוש לדוגמה';
    return `פתח: ${captions[key.startsWith('view-')?key.slice(5):key]}`;
  }
  function navStatus(){
    const current=topWindow();
    views.value=current?.key||view();back.hidden=!current;
    hint.textContent=interact?'כחול = אפשר לפתוח. אין פעולות בחשבון.':'בחר פריט עם מסגרת כתומה לעריכה';
  }
  function setInteract(on){
    interact=on;$('visualInteract').setAttribute('aria-pressed',String(on));
    $('visualInteract').textContent=on?'חזור לעריכה':'פתח חלונות';
    document.body.classList.toggle('dc-interact',on);if(on)clearInspector(false);navStatus();syncTargets();
  }
  function unwind(){
    const layer=windows.pop();if(!layer)return;
    layer.node.classList.remove('director-overlay-preview','dc-underlay');
    if(layer.sample)layer.cleanup?.();
    else if(!originalLayers.includes(layer.node))layer.node.classList.add('hidden');
    navStatus();syncLayers();
  }
  function backWindow(){
    if(!topWindow())return false;
    const source=topWindow().source;clearInspector(false);unwind();setInteract(false);draw();
    if(visible(source))source.focus({preventScroll:true});else views.focus({preventScroll:true});
    return true;
  }
  function openWindow(key,source){
    if(key===topWindow()?.key)return;
    while(windows.some(x=>x.key===key)&&topWindow()?.key!==key)unwind();
    if(key===topWindow()?.key){setInteract(false);draw();return;}
    const el=previewOverlays[key]?$(previewOverlays[key]):$('detailModalOverlay');
    const sample=sampleWindow(key,el);
    if(!sample?.node)return;
    sample.node.classList.add('director-overlay-preview');
    windows.push({key,source,sample:true,...sample});syncLayers();setInteract(false);draw();
    back.focus({preventScroll:true});
  }
  function activateOpening({key,node}){
    if(key==='back'){backWindow();return;}
    clearInspector(false);
    if(key==='disclosure'){
      const details=node.parentElement;if(!expanded.has(details))expanded.set(details,details.open);details.open=!details.open;
    }else if(key==='draw-tonight'||key==='season'||key==='recap'){
      topWindow()?.interact?.(key,node);
    }else if(key.startsWith('browse-')){
      while(windows.length)unwind();switchView('search',key.slice(7));
    }else if(key.startsWith('view-')){
      while(windows.length)unwind();switchView(key.slice(5));
    }else openWindow(key,node);
    setInteract(false);draw();
  }
  function selects(event){
    if(!active()||event.target.closest?.(targetExcluded))return;
    const node=event.target;
    event.preventDefault();event.stopImmediatePropagation();
    if($('visualTools').open)$('visualTools').close();
    const opener=openingFor(node);
    if(interact){if(opener)activateOpening(opener);return;}
    if(node===topWindow()?.node){backWindow();return;}
    if(node.closest?.(protectedUi))return;
    const target=node.closest?.('[data-v-key]');
    if(target&&visible(target))open(target.dataset.vKey,target,{focus:event.type==='keydown'});
    else if(node===topWindow()?.node)backWindow();
  }
  function selectView(key){
    closeExtras();clearInspector(false);
    if(sections.includes(key)){ while(windows.length)unwind();switchView(key);setInteract(false);draw(); }
    else openWindow(key,views);
  }
  function syncTargets(){
    if(!active())return;
    const current=topWindow()?.node, root=current||document;
    const mark=new Set();
    if(interact)for(const [selector] of [...openerMap,['.bottom-nav [data-view],summary,[data-season-num],.modal-close-btn,#btnDismissPwaBanner,#btnBannerLaterPwa']]){
      for(const el of root.querySelectorAll(selector))if(visible(el)&&openingFor(el))mark.add(el);
    }
    for(const el of openedTargets)if(!mark.has(el))el.classList.remove('dc-can-open');
    for(const el of mark)if(!openedTargets.has(el))el.classList.add('dc-can-open');
    openedTargets=mark;
    for(const el of tabStops)if(!el.isConnected||current&&!current.contains(el)){el.removeAttribute('tabindex');tabStops.delete(el);}
    for(const el of root.querySelectorAll('[data-v-key]:not(option)'))if(visible(el)&&!el.matches('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex],:disabled')){
      el.tabIndex=0;tabStops.add(el);
    }
    if(selected&&targetEl&&!visible(targetEl)){
      const replacement=[...root.querySelectorAll(`[data-v-key="${esc(selected)}"]`)].find(visible);
      if(replacement)targetEl=replacement;
      updateSelection();
    }
  }
  function announceLiveLayers(){
    if(!active())return;
    // Some app windows are produced after a background operation or by pre-existing app state.
    // Track their actual markup without running any underlying controls or writing app data.
    for(const [key,id] of Object.entries({...previewOverlays,detail:'detailModalOverlay'})){
      const node=$(id);
      if(!node||node.classList.contains('hidden')||node.hidden||node.classList.contains('director-overlay-preview')||originalLayers.includes(node))continue;
      originalLayers.push(node);
    }
    syncLayers();
    // Only explicitly opened fixtures enter the editor's window stack.
    syncTargets();
  }
  function closeExtras(){extras.hidden=true;quick.setAttribute('aria-expanded','false');}
  function start(working){
    if(active())return;
    draft=working;draft.visual ||= cleanVisual();editLang=language();$('visualLang').value=editLang;
    toolbar.hidden=false;document.body.classList.add('director-live-edit');
    originalLayers=[...document.querySelectorAll(overlayRoot)].filter(node=>!node.hidden&&!node.classList.contains('hidden'));
    syncLayers();navStatus();editorPaint=announceLiveLayers;draw();measure();views.focus({preventScroll:true});
  }
  function stop(){
    if(!active())return;
    clearInspector(false);while(windows.length)unwind();clearDisplaySamples();shareSample={...shareDefaults};draft=null;editorPaint=null;toolbar.hidden=true;closeExtras();
    for(const layer of originalLayers)layer.classList.remove('dc-underlay');originalLayers=[];
    for(const [el,open] of expanded)el.open=open;expanded.clear();
    for(const el of tabStops)el.removeAttribute('tabindex');tabStops.clear();
    for(const el of openedTargets)el.classList.remove('dc-can-open');openedTargets.clear();
    $('visualTools').close();interact=false;$('visualInteract').setAttribute('aria-pressed','false');$('visualInteract').textContent='פתח חלונות';
    document.body.classList.remove('director-live-edit','dc-interact');
    for(const p of ['--dc-top','--dc-sheet'])document.body.style.removeProperty(p);
    for(const p of ['--dc-root-top','--dc-root-bottom'])document.documentElement.style.removeProperty(p);
    renderRestore();
  }
  for(const [label,keys] of [['מסכים',sections],['חלונות ותצוגות',Object.keys(previewOverlays)]]){
    const group=document.createElement('optgroup');group.label=label;group.append(...keys.map(k=>new Option(captions[k],k)));views.append(group);
  }
  views.onchange=()=>selectView(views.value);
  quick.onclick=()=>{extras.hidden=!extras.hidden;quick.setAttribute('aria-expanded',String(!extras.hidden));};
  $('visualInteract').onclick=()=>{closeExtras();setInteract(!interact);};
  $('visualLang').onchange=e=>{editLang=e.target.value;draw();if(selected)open(selected,targetEl,{scroll:false});};
  $('visualReview').addEventListener('click',closeExtras);
  for(const [id,key] of [['visualTargets','objects'],['visualTheme','page'],['visualAnnouncement','announcement'],['visualCatalog','starter']])$(id).onclick=()=>{if($('visualTools').open)$('visualTools').close();closeExtras();setInteract(false);open(key,null,{focus:true});};
  back.onclick=backWindow;
  $('visualInspectClose').onclick=()=>clearInspector();
  document.addEventListener('keydown',e=>{
    if(!active())return;
    if(e.key==='Escape'){
      e.preventDefault();e.stopImmediatePropagation();
      if($('visualTools').open)$('visualTools').close();else if(!inspector.hidden)clearInspector();else if(!extras.hidden)closeExtras();else if(interact)setInteract(false);else if(!backWindow())onReturn();return;
    }
    if(e.target.closest?.(targetExcluded))return;
    if(e.key==='Tab')return;
    if([' ','Enter'].includes(e.key)&&e.target.closest?.('[data-v-key],.dc-can-open')){selects(e);return;}
    if(['PageDown','PageUp','Home','End','ArrowDown','ArrowUp'].includes(e.key)&&!e.target.matches('input,select,textarea,button,a')){e.stopImmediatePropagation();return;}
    e.preventDefault();e.stopImmediatePropagation();
  },true);
  document.addEventListener('pointerdown',e=>{
    if(active()&&!e.target.closest?.(targetExcluded)){
      if(e.target.closest?.('#cardStack'))e.stopImmediatePropagation();
      if(e.target.closest?.('input,textarea,select'))e.preventDefault();
    }
  },true);
  document.addEventListener('touchstart',e=>{if(active()&&e.target.closest?.('#cardStack'))e.stopImmediatePropagation();},{capture:true,passive:true});
  document.addEventListener('pointerup',e=>{if(active()&&e.target.closest?.(':disabled[data-v-key]')&&!e.target.closest(targetExcluded))selects(e);},true);
  document.addEventListener('click',selects,true);
  document.addEventListener('auxclick',e=>{if(active()&&!e.target.closest?.(targetExcluded)){e.preventDefault();e.stopImmediatePropagation();}},true);
  return {start,stop,active,draw,back:()=>{if($('visualTools').open){$('visualTools').close();return true;}if(!inspector.hidden){clearInspector();return true;}return backWindow();},refresh:()=>{clearInspector(false);draw();}};
}
