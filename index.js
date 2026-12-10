(() => {
const KEY = 'tailor';
// [key, label, dark, light]
const COLORS = [
 ['bg','App background','#0d0b10','#f7f4f8'], ['panel','Panels and drawers','#17141c','#ffffff'],
 ['card','Cards and sections','#201c27','#f0ebf2'], ['text','Main text','#eeeaf2','#27222d'],
 ['em','Italic / action text','#aaa2b4','#6d6477'], ['under','Underlined text','#c9a7e8','#7a4ea3'],
 ['quote','Character dialogue','#e7adb9','#a8465d'], ['uquote','Your dialogue','#8fc1f5','#2563a8'],
 ['accent','Accent','#e7adb9','#b5536b'], ['border','Borders','#322c3b','#ddd4e2'],
 ['botbg','Character message','#17141c','#ffffff'], ['userbg','Your message','#1c1924','#f3eef7'],
 ['btn','Buttons','#241f2c','#ebe4ef'], ['btntext','Button text','#eeeaf2','#27222d'],
 ['input','Input boxes','#121016','#ffffff'], ['name','Character name','#ffffff','#ffffff'],
 ['uname','Your name','#ffffff','#ffffff'], ['shade','Banner shade','#000000','#000000']];
const R=(key,label,def,min,max,step=1)=>({key,label,def,type:'range',min,max,step});
const S=(key,label,def,opts)=>({key,label,def,type:'select',opts});
const C=(key,label,def)=>({key,label,def,type:'check'});
const T=(key,label,def='')=>({key,label,def,type:'text'});
const F=(key,label)=>({key,label,def:'',type:'file'});
const GROUPS = {
 'Shape and spacing':[R('radius','Card corners',16,0,32),R('btnRadius','Button corners',20,0,32),R('border','Border width',1,0,4),R('gap','Message spacing',10,0,40),R('pad','Message padding',12,0,32),R('width','Chat width %',100,60,100),R('shadow','Shadow',8,0,40),R('opacity','Message opacity %',100,0,100),R('blur','Background blur',8,0,30),R('btnH','Minimum button height',36,24,60)],
 'Body text':[T('font','Google Font name'),T('fontUrl','Or font file / CSS link'),F('fontData','Or upload a font'),R('fontSize','Text size',15,11,26),R('line','Line height',1.5,1,2.2,.05),R('track','Letter spacing',0,-1,4,.25)],
 'Header font (names)':[T('hFont','Google Font name','Cormorant Garamond'),T('hFontUrl','Or font file / CSS link'),F('hFontData','Or upload a font'),R('hSize','Size',30,14,64),R('hWeight','Weight',600,300,900,100),C('hItalic','Italic',true),S('hCase','Letter case','none',['none','uppercase','lowercase','capitalize']),R('hTrack','Letter spacing',0,-2,10,.5)],
 'Banner':[C('bChar','Banner on character messages',true),C('bUser','Banner on your messages',true),R('bHeight','Height',140,60,320,5),R('bFocusX','Image focus left/right',50,0,100),R('bFocusY','Image focus up/down',25,0,100),R('bShade','Shade strength %',45,0,100),R('bBlur','Blur',0,0,20),R('bRadius','Corners',14,0,32),S('bAlignX','Name position','flex-start',['flex-start','center','flex-end']),S('bAlignY','Name height','flex-end',['flex-start','center','flex-end'])],
 'Show or hide':[C('avatar','Small avatar (when banner is off)',true),C('time','Timestamps',true),C('ids','Message numbers',false),C('timer','Generation timer',false),C('tokens','Token counts',false),C('actions','Message action buttons',true),C('swipes','Swipe arrows',true)],
};
const defaults = () => {
 const o={mode:'dark',enabled:true,css:'',chars:{},dark:{},light:{}};
 COLORS.forEach(([k,,d,l])=>{o.dark[k]=d;o.light[k]=l;});
 Object.values(GROUPS).flat().forEach(f=>o[f.key]=f.def);
 return o;
};
const merge = (raw={}) => { const d=defaults(); return {...d,...raw,dark:{...d.dark,...raw.dark},light:{...d.light,...raw.light},chars:{...raw.chars}}; };
const ctx = () => SillyTavern.getContext();
let s;
const save = () => { ctx().extensionSettings[KEY]=s; ctx().saveSettingsDebounced(); };
const media = matchMedia('(prefers-color-scheme: light)');
const mode = () => s.mode==='auto' ? (media.matches?'light':'dark') : s.mode;
const clean = v => String(v||'').replace(/["'\\;{}<>()]/g,'').trim();

function node(id, tag) {
 let n=document.getElementById(id);
 if(!n){ n=document.createElement(tag); n.id=id; document.head.append(n); }
 return n;
}
function fontCss(prefix, alias) {
 const url=s[prefix+'Data']||s[prefix+'Url'], name=clean(s[prefix]);
 const link=node('tailor-link-'+alias,'link'); link.rel='stylesheet';
 const isCss=!s[prefix+'Data'] && /\.css(\?|$)|\/css2?\?/i.test(url);
 const href=isCss?url:(!url&&name?`https://fonts.googleapis.com/css2?family=${encodeURIComponent(name)}&display=swap`:'');
 if(href){ if(link.getAttribute('href')!==href) link.href=href; } else link.removeAttribute('href');
 if(url&&!isCss) return {face:`@font-face{font-family:"${alias}";src:url("${url.replace(/["\\\n]/g,'')}")}`,family:`"${alias}"`};
 return {face:'',family:name?`"${name}"`:'inherit'};
}
function apply() {
 const style=node('tailor-vars','style'), custom=node('tailor-custom','style');
 document.body.classList.toggle('tailor',s.enabled);
 if(!s.enabled){ style.textContent=''; custom.textContent=''; return; }
 const c=s[mode()], body=fontCss('font','TailorBody'), head=fontCss('hFont','TailorHead');
 const px=['radius','btnRadius','border','gap','pad','shadow','blur','btnH','hSize','hTrack','bHeight','bBlur','bRadius','fontSize','track'];
 const vars={...Object.fromEntries(COLORS.map(([k])=>['--tl-'+k,c[k]])),...Object.fromEntries(px.map(k=>['--tl-'+k,s[k]+'px'])),
  '--tl-width':s.width+'%','--tl-opacity':s.opacity+'%','--tl-line':s.line,'--tl-hWeight':s.hWeight,'--tl-hStyle':s.hItalic?'italic':'normal','--tl-hCase':s.hCase,
  '--tl-bX':s.bFocusX+'%','--tl-bY':s.bFocusY+'%','--tl-bShade':s.bShade+'%','--tl-bAlignX':s.bAlignX,'--tl-bAlignY':s.bAlignY,'--tl-font':body.family,'--tl-hFont':head.family};
 style.textContent=body.face+head.face+`:root{${Object.entries(vars).map(([k,v])=>`${k}:${v}!important`).join(';')};color-scheme:${mode()}}`;
 custom.textContent=s.css;
 document.body.classList.toggle('tl-font',body.family!=='inherit');
 Object.values(GROUPS).flat().filter(f=>f.type==='check').forEach(f=>document.body.classList.toggle('tl-no-'+f.key,!s[f.key]));
 decorate();
}
function decorate() {
 document.querySelectorAll('#chat .mes').forEach(m=>{
  const src=m.querySelector('.avatar img')?.getAttribute('src'); if(!src) return;
  const user=m.getAttribute('is_user')==='true';
  const u=new URL(src,location.href), file=u.searchParams.get('file'), type=u.searchParams.get('type');
  const full=file&&(type==='avatar'?'/characters/':type==='persona'?'/User Avatars/':null);
  const q=v=>`url("${v.replace(/["\\\n]/g,encodeURIComponent)}")`;
  m.style.setProperty('--tl-img',(full?q(encodeURI(full)+encodeURIComponent(file))+',':'')+q(src));
  m.classList.toggle('tl-banner',user?s.bUser:s.bChar);
  const over=s.chars[m.getAttribute('ch_name')];
  if(over&&!user) m.style.setProperty('--tl-quote',over); else m.style.removeProperty('--tl-quote');
 });
}
function el(tag, props={}, ...kids) { const n=Object.assign(document.createElement(tag),props); n.append(...kids); return n; }
const row=(label,input)=>el('label',{className:'tl-row'},el('span',{textContent:label}),input);
const button=(text,fn)=>el('button',{type:'button',className:'menu_button',textContent:text,onclick:fn});
const set=(obj,k,v)=>{obj[k]=v;save();apply();};
function section(title, ...kids){ return el('details',{className:'tl-sec'},el('summary',{textContent:title}),...kids); }
function field(f) {
 let i;
 if(f.type==='select'){ i=el('select',{className:'text_pole'},...f.opts.map(o=>el('option',{value:o,textContent:o.replace('flex-','')}))); i.value=s[f.key]; i.onchange=()=>set(s,f.key,i.value); }
 else if(f.type==='check'){ i=el('input',{type:'checkbox',checked:s[f.key]}); i.onchange=()=>set(s,f.key,i.checked); }
 else if(f.type==='text'){ i=el('input',{type:'text',className:'text_pole',value:s[f.key]}); i.onchange=()=>set(s,f.key,i.value.trim()); }
 else if(f.type==='file'){
  i=el('input',{type:'file',accept:'.ttf,.otf,.woff,.woff2'});
  i.onchange=()=>{const file=i.files[0]; if(!file) return; if(file.size>1.5e6) return toastr.warning('Please use a font under 1.5 MB');
   const r=new FileReader(); r.onload=()=>set(s,f.key,r.result); r.readAsDataURL(file);};
  return el('div',{},row(f.label,i),button('Remove uploaded font',()=>{i.value='';set(s,f.key,'');}));
 } else {
  const out=el('output',{textContent:s[f.key]});
  i=el('input',{type:'range',min:f.min,max:f.max,step:f.step,value:s[f.key]});
  i.oninput=()=>{out.textContent=i.value;set(s,f.key,Number(i.value));};
  return row(f.label,el('span',{className:'tl-range'},i,out));
 }
 return row(f.label,i);
}
function render(open=[]) {
 const root=document.getElementById('tailor-body'); root.textContent='';
 const m=el('select',{className:'text_pole'},...['dark','light','auto'].map(v=>el('option',{value:v,textContent:v})));
 m.value=s.mode; m.onchange=()=>{set(s,'mode',m.value);redraw();};
 root.append(field(C('enabled','Theme on',true)),row('Mode',m));
 root.append(section(`Colours (${mode()} mode)`,...COLORS.map(([k,label])=>{
  const i=el('input',{type:'color',value:s[mode()][k]}); i.oninput=()=>set(s[mode()],k,i.value); return row(label,i); })));
 Object.entries(GROUPS).forEach(([t,list])=>root.append(section(t,...list.map(field))));
 const name=ctx().characters?.[ctx().characterId]?.name;
 const col=el('input',{type:'color',value:s.chars[name]||s[mode()].quote});
 col.oninput=()=>set(s.chars,name,col.value);
 root.append(section('This character',...(name?[row(name+' dialogue colour',col),button('Use the default colour',()=>{delete s.chars[name];save();apply();redraw();})]:[el('small',{textContent:'Open a character chat first.'})])));
 const css=el('textarea',{className:'text_pole',rows:6,value:s.css,placeholder:'.tailor .mes_text { }'}); css.onchange=()=>set(s,'css',css.value);
 root.append(section('Custom CSS',css));
 const file=el('input',{type:'file',accept:'.json',hidden:true});
 file.onchange=async()=>{try{s=merge(JSON.parse(await file.files[0].text()));save();apply();redraw();}catch{toastr.error('That is not a Tailor preset');}};
 const box=el('textarea',{className:'text_pole',rows:4,placeholder:'Preset text appears here, or paste one in'});
 root.append(section('Presets and reset',
  button('Export file',()=>{const a=el('a',{href:URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'})),download:'tailor-preset.json'});a.click();}),
  button('Import file',()=>file.click()),file,button('Show as text',()=>{box.value=JSON.stringify(s);box.select();}),
  button('Load from text',()=>{try{s=merge(JSON.parse(box.value));save();apply();redraw();}catch{toastr.error('That is not a Tailor preset');}}),box,
  button('Reset everything',()=>{if(confirm('Reset all Tailor settings?')){s=defaults();save();apply();redraw();}})));
 root.querySelectorAll('details').forEach((d,i)=>d.open=open[i]);
}
const redraw=()=>render([...document.querySelectorAll('#tailor-body details')].map(d=>d.open));

jQuery(()=>{
 s=merge(ctx().extensionSettings[KEY]);
 const host=document.getElementById('extensions_settings2')||document.getElementById('extensions_settings');
 host.insertAdjacentHTML('beforeend','<div id="tailor-settings" class="inline-drawer"><div class="inline-drawer-toggle inline-drawer-header"><b>Tailor (theme)</b><div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div></div><div class="inline-drawer-content" id="tailor-body"></div></div>');
 render(); apply();
 let queued=false;
 const queue=()=>{if(queued||!s.enabled)return;queued=true;requestAnimationFrame(()=>{queued=false;decorate();});};
 const chat=document.getElementById('chat');
 if(chat) new MutationObserver(queue).observe(chat,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
 const {eventSource,eventTypes,event_types}=ctx();
 eventSource.on((eventTypes||event_types).CHAT_CHANGED,()=>{redraw();queue();});
 media.addEventListener('change',()=>{apply();redraw();});
});
})();
