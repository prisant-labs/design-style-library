/* Synthetic session. Only stable keys enter the hash. */
(() => {
const {styles,draw}=Prints;
const {status}=DSLControls;
const $=s=>document.querySelector(s);
const main=$('#main');
const saved=new Set(), compare=new Set();
const views={browse:'Explore',saved:'Saved',compare:'Compare',mix:'Mixer',interfaces:'Interfaces'};
const state={q:'',filter:'All',list:false,layout:0,color:1,pick:1,selected:[true,false,true],side:0,reverse:false};
let view,key,entry='',mobile=matchMedia('(max-width:60rem)');
const name=i=>styles[i].name;
const check=(i,set)=>set.has(i);
const choice=(label,c,on)=>'<button type="button" class="ds-choice" data-command="'+c+'" aria-pressed="'+on+'">'+label+'</button>';
const button=(label,c,extra='',primary=false)=>'<button type="button" class="ds-btn'+(primary?' ds-primary':'')+'" data-command="'+c+'" '+extra+'>'+label+'</button>';
const go=(label,hash,primary=false)=>'<a class="ds-btn'+(primary?' ds-primary':'')+'" href="#'+hash+'">'+label+'</a>';
const heading=(title,description)=>'<div class="ds-stack"><h1 class="ds-title" tabindex="-1">'+title+'</h1><p class="ds-lead">'+description+'</p></div>';
const feedback='<p role="status" id="notice" class="ds-status"></p>';
const image=i=>'<img class="ds-art" width="900" height="600" src="art/'+styles[i].id+'.svg" alt="'+styles[i].alt+'">';
function nav(){
 $('#routes').innerHTML=Object.entries(views).map(([k,v])=>'<a class="ds-tab" href="#'+k+'" '+(view===k?'aria-current="page"':'')+'>'+v+(k==='saved'&&saved.size?' ('+saved.size+')':k==='compare'&&compare.size?' ('+compare.size+')':'')+'</a>').join('');
}
function actions(i){
 return '<div class="ds-row">'+['save','compare'].map((c,n)=>{
  let set=n?compare:saved,on=check(i,set),label=n?'Compare':'Save';
  return button(label,c+'-'+i,'aria-label="'+label+' '+name(i)+'" aria-pressed="'+on+'"'+(n&&!on&&set.size===3?' disabled title="Remove a comparison first"':''));
 }).join('')+'</div>';
}
function card(i){
 return '<article class="ds-card"><a class="ds-open" href="#guide/'+styles[i].id+'">'+image(i)+'<div><h2 class="ds-name">'+name(i)+'</h2><p class="ds-note">'+styles[i].type+'</p></div></a>'+actions(i)+'</article>';
}
function browse(){
 const s=view==='saved';
 return heading(s?'Saved prints':'Coastal prints',s?'Open a bookmarked print or choose up to three for comparison.':'Open a print to see how it works.')+
 (!s?'<div class="ds-bar edge"><label class="ds-label">Search prints<input class="ds-input" type="search" id="search" placeholder="Try moon or tile" maxlength="100"></label><div class="ds-row" role="group" aria-label="Drawing method">'+['All','Graphic','Line'].map(f=>choice(f,'filter-'+f,state.filter===f)).join('')+'</div></div>':'')+
 '<div class="ds-bar"><p class="ds-name" id="total" role="status"></p><div class="ds-row" aria-label="Layout" role="group">'+choice('Grid','grid',!state.list)+choice('List','list',state.list)+'</div></div>'+feedback+'<div id="results"></div>';
}
function results(){
 const s=view==='saved';
 const list=s?[...saved]:styles.map((_,i)=>i).filter(i=>{
  const x=styles[i];return (!state.q||[x.name,x.type,x.alt].join(' ').toLowerCase().includes(state.q.toLowerCase().trim()))&&(state.filter==='All'||x.family===state.filter);
 });
 $('#total').textContent=list.length+' print'+(list.length===1?'':'s')+(compare.size===3?' · Compare full. Remove one to add another.':'');
 $('#results').className=list.length?'ds-grid '+(state.list?'list':'tiles'):'ds-stack';
 $('#results').innerHTML=list.length?list.map(card).join(''):'<section class="ds-stack ds-empty"><h2 class="ds-sub">'+(s?'Nothing saved yet':'No matching prints')+'</h2><p class="ds-copy">'+(s?'Choose Save on any print to keep it here.':'Try a shorter phrase or include both drawing methods.')+'</p><div>'+(s?go('Explore prints','browse',true):button('Clear all','clear','',true))+'</div></section>';
}
function guide(){
 const x=styles[key];
 return '<div class="ds-bar">'+button('← Back to '+(entry==='saved'?'Saved':entry==='compare'?'Compare':'Explore'),'back')+actions(key)+'</div>'+feedback+
 '<div class="ds-stack split"><figure class="ds-stack">'+image(key)+'<figcaption class="ds-note">Original study · Design Style Library</figcaption></figure><div class="ds-stack"><span class="ds-tag">'+x.type+'</span>'+heading(name(key),x.rule)+
 '<h2 class="ds-name">Look closer</h2><div class="palette" aria-hidden="true">'+x.colors.map(c=>'<i style="background:'+c+'"></i>').join('')+'</div><p class="ds-note">'+x.colors.join(' · ')+'</p>'+
 '<div class="ds-row">'+button('Use in Mixer','use-'+key,'',true)+button('Try these colors','trial-'+key,'aria-haspopup="dialog"')+'</div><p class="ds-note">Use in Mixer replaces both layout and colors. A color preview keeps the current layout.</p></div></div>'+picker();
}
function comparison(){
 const ids=compare.size?[...compare]:[0,1,2];
 return heading('Compare prints',compare.size?'Follow the horizon from one print to the next. Your saved prints stay in their original order.':'Sample trio. Choose Compare on a print to start your own set.')+
 '<div class="ds-row">'+go('Choose prints','browse')+go('Choose from Saved','saved')+(compare.size?button('Clear comparison','reset'):'')+'</div>'+feedback+
 '<div class="ds-grid">'+ids.map((i,n)=>'<article class="ds-stack"><label class="ds-label">Position '+(n+1)+select('swap-'+n,i,ids)+'</label><a class="ds-open" href="#guide/'+styles[i].id+'">'+image(i)+'<h2 class="ds-name">'+name(i)+'</h2></a><p class="ds-copy">'+styles[i].rule+'</p><div class="ds-row">'+button('Use in Mixer','use-'+i,'',true)+(compare.size?button('Remove','remove-'+i,'aria-label="Remove '+name(i)+'"'):'')+'</div></article>').join('')+'</div>';
}
function select(id,i,omit=[]){
 return '<select class="ds-input" id="'+id+'">'+styles.map((x,k)=>omit.includes(k)&&i!==k?'':'<option value="'+k+'" '+(k===i?'selected':'')+'>'+x.name+'</option>').join('')+'</select>';
}
function piece(c){
 return '<div class="piece" role="img" aria-label="'+name(state.layout)+' composition in '+name(c)+' colors">'+draw(state.layout,c)+'</div>';
}
const recipe=c=>name(state.layout)+' layout · '+name(c)+' colors';
function picker(){
 return '<dialog class="ds-dialog" id="picker" aria-labelledby="trialTitle"><div class="ds-stack"><div class="ds-bar"><h2 id="trialTitle" class="ds-sub">Try a palette</h2>'+button('Cancel','cancel','autofocus')+'</div><div id="trial"></div><label class="ds-label">Colors from'+select('colors',state.color)+'</label><p id="preview" class="ds-note" role="status"></p><div>'+button('Apply to Mixer','apply','',true)+'</div></div></dialog>';
}
function preview(){
 $('#trial').innerHTML=piece(state.pick);
 $('#preview').textContent=recipe(state.pick)+'. Preview only.';
}
function mixer(){
 return heading('Style mixer','Change the composition, then audition a palette before committing it.')+
 '<div class="ds-stack split"><figure class="ds-stack"><div id="proof">'+piece(state.color)+'</div><figcaption id="caption" class="ds-note">'+recipe(state.color)+'</figcaption></figure><section class="ds-panel ds-stack"><h2 class="ds-sub">Ingredients</h2><label class="ds-label">Layout from'+select('layout',state.layout)+'</label>'+button('Try another palette','trial-'+state.color,'aria-haspopup="dialog"')+
 '<hr style="width:100%;border:none;border-top:1px solid var(--ds-color-line)"><h2 class="ds-name">Export print</h2><p class="ds-note">One offline HTML file with this print, recipe and credit. No searches or collections.</p>'+button('Download HTML','download','',true)+feedback+'</section></div>'+picker();
}
function download(){
 const file='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+recipe(state.color)+' · Design Style Library</title><style>body{margin:5vw auto;padding:0 5vw;max-width:900px;background:#fbfaf7;color:#1c1c1a;font:1rem/1.5 Arial,sans-serif}svg{width:100%;height:auto}h1{font-size:1.5rem}</style><h1>'+recipe(state.color)+'</h1>'+piece(state.color)+'<p>Original print study · Design Style Library</p></html>';
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([file],{type:'text/html;charset=utf-8'}));
 link.download=styles[state.layout].id+'-'+styles[state.color].id+'.html';
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
 status($('#notice'),'Download requested. Reopen the HTML to check your print.');
}
const studies=['Ledger','Notebook'];
function interfaces(){
 return heading('Compare interfaces','Select a walk in either study. Both lists share the same three walks and selection.')+
 '<div class="ds-bar picker"><div class="ds-row">'+button('Reverse order','reverse')+button('Clear selection','none')+'</div><div id="sides" class="ds-row" role="group" aria-label="Visible study"></div></div><p id="count" class="ds-status" role="status"></p><div class="ds-stack related">'+studies.map((s,i)=>'<section id="study'+i+'" class="ds-stack"><h2 class="ds-name">'+s+'</h2><iframe class="study" title="'+s+' walk selector" src="study-'+i+'.html"></iframe></section>').join('')+'</div>';
}
function arrange(){
 if(view!=='interfaces')return;
 const order=state.reverse?[1,0]:[0,1];
 const sides=$('#sides');
 sides.innerHTML=order.map(i=>choice(studies[i],'side-'+i,i===state.side)).join('');
 sides.hidden=!mobile.matches;
 const group=$('.related');
 if(group.firstChild.id!=='study'+order[0])group.prepend($('#study'+order[0]));
 studies.forEach((_,i)=>$('#study'+i).hidden=mobile.matches&&i!==state.side);
 sync();
}
function sync(){
 if(view!=='interfaces')return;
 $('#count').textContent=state.selected.filter(Boolean).length+' of 3 selected'+(mobile.matches?' · Showing '+studies[state.side]:' · Both studies');
 document.querySelectorAll('.study').forEach(frame=>frame.contentWindow.postMessage({checks:state.selected},'*'));
}
window.addEventListener('message',e=>{
 if(view!=='interfaces')return;
 const frame=[...document.querySelectorAll('.study')].find(f=>f.contentWindow===e.source);
 if(!frame||!e.data)return;
 const {row,on,height}=e.data;
 if(Number.isInteger(height)&&height>0&&height<8000)frame.style.height=height+'px';
 if(Number.isInteger(row)&&row>=0&&row<3&&typeof on==='boolean')state.selected[row]=on;
 if(e.data.ready||row!==undefined)sync();
});
mobile.addEventListener('change',arrange);
function render(focus=''){
 nav();
 main.innerHTML=view==='guide'?guide():view==='compare'?comparison():view==='mix'?mixer():view==='interfaces'?interfaces():browse();
 if($('#search'))$('#search').value=state.q;
 if($('#results'))results();
 arrange();
 document.title=$('h1').textContent+' · Design Style Library';
 if(focus)($(focus)||$('h1')).focus();
}
function route(){
 const raw=location.hash.slice(1)||'browse';
 const [part,id,...tail]=raw.split('/');
 key=styles.findIndex(x=>x.id===id);
 const invalid=part==='guide'?key<0||tail.length:!Object.hasOwn(views,raw);
 view=invalid?'browse':part;main.dataset.view=view;
 if(invalid)history.replaceState({},'','#browse');
 entry=history.state?.from||'';
 render(history.state?.focus||'h1');
 if(invalid)status($('#notice'),'That example is unavailable. Choose a print below.',true);
 if(!history.state?.focus)scrollTo(0,0);
}
function visit(hash,focus=''){
 history.replaceState({...history.state,focus},'');
 history.pushState({from:view},'','#'+hash);
 route();
}
window.addEventListener('popstate',route);
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');
 if(!a||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return;
 e.preventDefault();
 if(a.hash==='#main'){main.focus();return}
 visit(a.hash.slice(1),a.closest('#routes')?'#routes [href="'+a.hash+'"]':'main [href="'+a.hash+'"]');
});
main.addEventListener('input',e=>{
 if(e.target.id==='search'){state.q=e.target.value;results()}
});
main.addEventListener('change',e=>{
 const el=e.target,i=Number(el.value);
 if(el.id==='colors'){state.pick=i;preview()}
 if(el.id==='layout'){
  state.layout=i;$('#proof').innerHTML=piece(state.color);
  $('#caption').textContent=recipe(state.color);status($('#notice'),recipe(state.color));
 }
 if(el.id.startsWith('swap-')){
  const ids=compare.size?[...compare]:[0,1,2];
  ids[Number(el.id.split('-')[1])]=i;
  compare.clear();ids.forEach(k=>compare.add(k));render('#'+el.id);
  status($('#notice'),name(i)+' added to comparison.');
 }
});
main.addEventListener('click',e=>{
 const b=e.target.closest('button[data-command]');
 if(!b)return;
 const cmd=b.dataset.command,[act,v]=cmd.split('-'),i=Number(v),ref='[data-command="'+cmd+'"]';
 if(act==='back'){if(entry)history.back();else visit('browse');return}
 if(act==='save'||act==='compare'){
  const set=act==='save'?saved:compare;
  const on=!set.has(i);
  if(on&&act==='compare'&&set.size===3)return;
  if(on)set.add(i);else set.delete(i);
  const rows=[...document.querySelectorAll('.ds-card')],n=rows.indexOf(b.closest('.ds-card'));
  if(view==='saved'&&act==='save'&&!on){
   render();(document.querySelectorAll('.ds-card .ds-open')[Math.min(n,saved.size-1)]||$('.ds-empty a')).focus();
  }else render(ref);
  status($('#notice'),name(i)+(on?' added to ':' removed from ')+(act==='save'?'Saved.':'Compare.')+(compare.size===3?' All positions filled. Remove one to change your set.':''));
 }else if(['filter','grid','list','clear'].includes(act)){
  if(act==='clear'){state.q='';state.filter='All'}
  else if(act==='filter')state.filter=v;
  else state.list=act==='list';
  render(act==='clear'?'#search':ref);
 }else if(act==='use'){
  state.layout=state.color=i;visit('mix',ref);
 }else if(act==='trial'){
  state.pick=i;$('#colors').value=i;preview();$('#picker').showModal();
 }else if(act==='cancel')$('#picker').close();
 else if(act==='apply'){
  $('#picker').close();state.color=state.pick;
  if(view==='mix')render('[data-command^="trial-"]');
  else visit('mix','[data-command^="trial-"]');
  status($('#notice'),'Applied '+name(state.color)+' colors.');
 }else if(act==='download')download();
 else if(act==='remove'||act==='reset'){
  if(act==='reset')compare.clear();else compare.delete(i);
  render('#swap-0');status($('#notice'),compare.size?'Print removed.':'Comparison cleared. Showing samples.');
 }else if(act==='none'){state.selected.fill(false);sync()}
 else if(act==='side'){state.side=i;arrange();$(ref).focus()}
 else if(act==='reverse'){state.reverse=!state.reverse;state.side=state.reverse?1:0;arrange()}
});
route();
})();
