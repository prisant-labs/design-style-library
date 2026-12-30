const boxes=Array.from(document.querySelectorAll('input'));
const connected=parent!==window;
function count(){
 const n=boxes.filter(el=>el.checked).length;
 document.querySelector('p').textContent=n+' walk'+(n===1?'':'s')+' selected';
}
boxes.forEach((box,row)=>box.addEventListener('change',()=>{
 count();
 if(connected)parent.postMessage({row,on:box.checked},'*');
}));
if(connected){
 addEventListener('message',e=>{
  if(e.source!==parent||!Array.isArray(e.data?.checks)||e.data.checks.length!==3)return;
  boxes.forEach((box,i)=>box.checked=e.data.checks[i]===true);
  count();
 });
 new ResizeObserver(()=>parent.postMessage({height:Math.ceil(document.body.getBoundingClientRect().height)},'*')).observe(document.body);
 parent.postMessage({ready:true},'*');
}
