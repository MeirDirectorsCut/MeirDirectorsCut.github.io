// Presentation only. Raw values and action IDs stay in the original app model.
const options = (...items) => [['','ברירת מחדל'], ...items];
export const formatControls = {
  episode: [
    {key:'seasonPrefix', title:'כיתוב לפני מספר העונה (S)', default:'S', max:16},
    {key:'episodePrefix', title:'כיתוב לפני מספר הפרק (E)', default:'E', max:16},
    {key:'layout', title:'סדר ומפריד', list:options(['space','עונה ואז פרק ברווח'],['dot','עונה · פרק'],['dash','עונה – פרק'],['reverse','פרק · עונה'])},
    {key:'padding', title:'אפס מוביל', list:options(['two','שתי ספרות לפחות: 01'],['none','בלי אפס מוביל: 1'])}
  ],
  date: [{key:'dateStyle',title:'סדר התאריך',list:options(['dmy','יום/חודש/שנה'],['ymd','שנה-חודש-יום'],['long','חודש במילים'])}],
  number: [{key:'grouping',title:'הפרדת אלפים',list:options(['group','עם מפריד (1,234)'],['plain','בלי מפריד (1234)'])}],
  rating: [{key:'precision',title:'ספרות אחרי הנקודה',list:options(['0','ללא ספרות'],['1','ספרה אחת'],['2','שתי ספרות'])}],
  progress: [{key:'ratioStyle',title:'תצוגת מונה ומכנה',list:options(['slash','4 / 16'],['words','4 מתוך 16'],['percent','4 / 16 (25%)'])}],
  duration: [{key:'durationStyle',title:'תצוגת משך',list:options(['minutes','דקות בלבד'],['clock','שעות:דקות'])}]
};

export const cleanFormats = input => {
  const out={};
  for(const lang of ['he','en']){
    const raw=input?.[lang], fields={};
    for(const control of Object.values(formatControls).flat()){
      const value=raw?.[control.key];
      if(typeof value!=='string')continue;
      if(control.list){if(value&&control.list.some(([key])=>key===value))fields[control.key]=value;}
      else fields[control.key]=Array.from(value.replace(/[\u0000-\u001f\u007f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'')).slice(0,control.max).join('');
    }
    if(Object.keys(fields).length)out[lang]=fields;
  }
  return out;
};

const numberField=(title,min=0,max=9999999,step=1)=>({title,type:'number',min,max,step});
const season=numberField('מספר עונה לדוגמה',0,9999), episode=numberField('מספר פרק לדוגמה',0,9999);
const watched=numberField('כמה נצפו בדוגמה'), total=numberField('סך הכול בדוגמה',1);
const dayField={title:'תאריך לדוגמה',type:'date',min:'1888-01-01',max:'2200-12-31'};
const rating=numberField('ציון לדוגמה',0,100,'any');
export const displayKinds = {
  episode:{title:'תג עונה ופרק',group:'episode',fields:[season,episode]},
  'episode-compact':{title:'תג עונה ופרק',group:'episode',fields:[season,episode]},
  'episode-only':{title:'מספר פרק',group:'episode',fields:[episode]},
  'season-only':{title:'בורר עונה',group:'episode',fields:[season]},
  date:{title:'תאריך שידור',group:'date',fields:[dayField]},
  count:{title:'ערך מספרי',group:'number',fields:[numberField('מספר לדוגמה')]},
  days:{title:'ימי צפייה (מחושבים משעות)',group:'number',fields:[numberField('שעות צפייה לדוגמה')]},
  year:{title:'שנת יציאה',fields:[numberField('שנת יציאה לדוגמה',1888,2200)]},
  rating:{title:'ציון',group:'rating',fields:[rating]},
  'rating-ratio':{title:'ציון מתוך סולם דירוג',group:'rating',fields:[rating]},
  ratio:{title:'התקדמות צפייה',group:'progress',fields:[watched,total]},
  'ratio-percent':{title:'התקדמות צפייה',group:'progress',fields:[watched,total]},
  percent:{title:'אחוז התאמה',fields:[numberField('אחוז לדוגמה',0,100)]},
  duration:{title:'משך צפייה',group:'duration',fields:[numberField('דקות לדוגמה')]}
};
function asNumber(value){
  const clean=String(value??'');
  return /^\d+(?:\.\d+)?$/.test(clean)&&Number.isFinite(Number(clean))?Number(clean):null;
}
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const numeral = (n, padded) => n===null?'?':String(n).padStart(padded?2:1,'0');
const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
export function formatDisplay(kind, values, f={}, lang='he', meta={}){
  const en=lang==='en', [a,b]=values, n=asNumber(a), m=asNumber(b);
  const pad=f.padding?f.padding==='two':kind==='episode';
  const locale=en?'en-US':'he-IL';
  const grouped=(val,digit=0)=>val.toLocaleString(locale,{useGrouping:f.grouping==='group',minimumFractionDigits:digit,maximumFractionDigits:digit});
  const score=(val)=>{
    const parts=/^(\d+(?:\.\d+)?)(%?)$/.exec(String(val??''));
    if(!parts||!['0','1','2'].includes(f.precision))return val||'?';
    return Number(parts[1]).toFixed(Number(f.precision))+parts[2];
  };
  switch(kind){
    case 'episode':
    case 'episode-compact': {
      const s=(f.seasonPrefix??'S')+numeral(n,pad), e=(f.episodePrefix??'E')+numeral(m,pad);
      if(f.layout==='reverse')return `${e} · ${s}`;
      return s+({space:' ',dot:' · ',dash:' – '}[f.layout]??'')+e;
    }
    case 'episode-only':return (f.episodePrefix??'E')+numeral(n,pad);
    case 'season-only':return (f.seasonPrefix??(en?'Season ':'עונה '))+numeral(n,pad);
    case 'date': {
      const p=datePattern.exec(a??'');
      if(!p||!f.dateStyle||f.dateStyle==='ymd')return a||'';
      const [iso,y,month,day]=p, date=new Date(iso+'T00:00:00Z');
      if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==iso)return a;
      return f.dateStyle==='dmy'?`${day}/${month}/${y}`:new Intl.DateTimeFormat(locale,{timeZone:'UTC',dateStyle:'long'}).format(date);
    }
    case 'count':return n===null?'?':grouped(n);
    case 'days':return n===null?'?':grouped(n/24,1);
    case 'year':return n===null?'?':String(n);
    case 'rating':return score(a);
    case 'rating-ratio':return `${score(a)}/${b||'?'}`;
    case 'ratio':
    case 'ratio-percent': {
      const x=numeral(n,false), y=numeral(m,false);
      if(f.ratioStyle==='words')return en?`${x} of ${y}`:`${x} מתוך ${y}`;
      const spaced=Boolean(f.ratioStyle||meta.spaced);
      const showPercent=f.ratioStyle==='percent'||(!f.ratioStyle&&kind==='ratio-percent');
      const amount=meta.percent!==undefined ? meta.percent : m>0&&n!==null?Math.round(100*n/m):null;
      const pct=showPercent&&amount!==null?` (${amount}%)`:'';
      return `${x}${spaced?' / ':'/'}${y}${pct}`;
    }
    case 'percent':return `${numeral(n,false)}%`;
    case 'duration': {
      if(n===null)return '?';
      const t=Math.round(n), h=Math.floor(t/60), min=t%60;
      if(f.durationStyle==='clock')return `${h}:${String(min).padStart(2,'0')}`;
      if(f.durationStyle==='minutes'||!h)return en?`${t} m`:`${t} דק׳`;
      return en?`${h} h${min?` ${min} m`:''}`:`${h} שעות${min?` ו-${min} דק׳`:''}`;
    }
    default:return '';
  }
}

export function displayText(kind, value, other='', {slot=kind,className='',lang='he',sample=slot,percent,defaultSpaced=false}={}){
  const values=[String(value??''),String(other??'')];
  return `<bdi class="dc-display-value ${esc(className)}" data-display-kind="${esc(kind)}" data-display-values="${esc(JSON.stringify(values))}" data-display-sample="${esc(sample)}" data-display-percent="${esc(percent)}" data-display-spaced="${defaultSpaced?'yes':''}" data-v-key="computed-${esc(slot)}" data-v-title="${esc(displayKinds[kind].title)}">${esc(formatDisplay(kind,values,{},lang,{percent,spaced:defaultSpaced}))}</bdi>`;
}

export const isDisplaySample = node => Boolean(node?.closest('.dc-page-fixture,.director-detail-sample,.dc-fixture'));
let samples = new Map();
export function clearDisplaySamples(){samples=new Map();}
export function displaySource(node){try{return JSON.parse(node.dataset.displayValues);}catch{return [];}}
export function displaySampleValues(node){
  const raw=displaySource(node);
  if(!isDisplaySample(node))return raw;
  return raw.map((v,i)=>samples.get(`${node.dataset.displaySample}:${i}`)??v);
}
export function setDisplaySampleValue(node,index,value){
  const key=`${node.dataset.displaySample}:${index}`;
  if(value===''||value===undefined)samples.delete(key);else samples.set(key,String(value));
}
export function paintDisplay(visual, lang){
  const formats=visual?.formats?.[lang]||{};
  for(const node of document.querySelectorAll('[data-display-kind]')){
    const vals=displaySampleValues(node);
    const meta={spaced:node.dataset.displaySpaced==='yes'};
    if(!isDisplaySample(node)&&node.dataset.displayPercent!=='')meta.percent=asNumber(node.dataset.displayPercent)??undefined;
    const next=String(formatDisplay(node.dataset.displayKind,vals,formats,lang,meta));
    if(node.textContent!==next)node.textContent=next;
    if(isDisplaySample(node)&&['cw-progress','stats-genre-count'].includes(node.dataset.displaySample)){
      const bar=node.closest('[data-dc-sample-bar]');
      const fill=bar?.querySelector('.genre-bar-fill,.cw-progress-fill');
      if(fill){
        const base=asNumber(vals[0]), max=asNumber(bar.dataset.dcSampleBar)||asNumber(vals[1])||1;
        fill.style.width=`${Math.min(100,Math.round(100*(base??0)/max))}%`;
      }
    }
  }
}
