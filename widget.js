/* OnboardX floating assistant: one widget, bottom-left, on every page and role.
   History lives in sessionStorage: survives page-to-page navigation in the tab, cleared on refresh. */
(function(){
if(window.__obxWidget) return; window.__obxWidget=1;
var API='https://ahmedalsayed102005.app.n8n.cloud/webhook/ox-ask';
var KEY='onboardx_chat_v1', OPEN='obx_chat_open';
var T={
 ar:{title:'مساعد OnboardX',sub:'اسأل عن أي طلب أو حالة',ph:'اكتب سؤالك...',send:'إرسال',open:'افتح المساعد',close:'إغلاق',clear:'مسح المحادثة',
  hi:'أهلا! أنا مساعد OnboardX. اسألني عن أي طلب برقمه، أو عن إحصاءات النظام والحالات المعلقة.',
  none:'مقدرتش ألاقي إجابة للسؤال ده.',err:'تعذر الاتصال بالمنظومة. اتأكد من الشبكة وجرب تاني.',
  chips:['كام طلب النهاردة؟','إيه الحالات المحتاجة مراجعة؟','إزاي أتابع طلبي؟','كام طلب مقبول؟']},
 en:{title:'OnboardX Assistant',sub:'Ask about any case or status',ph:'Type your question...',send:'Send',open:'Open assistant',close:'Close',clear:'Clear chat',
  hi:'Hi! I am the OnboardX assistant. Ask me about any case by its code, or about system stats and pending cases.',
  none:'I could not find an answer to that.',err:'Could not reach the system. Check your connection and try again.',
  chips:['How many applications today?','Which cases need review?','How do I track my application?','How many are approved?']}
};
var CHIPQ={'How many applications today?':'كام طلب النهاردة؟','Which cases need review?':'إيه الحالات المحتاجة مراجعة؟','How do I track my application?':'إزاي أتابع طلبي؟','How many are approved?':'كام طلب مقبول؟'};
function lang(){return document.documentElement.lang==='en'?'en':'ar'}
function rnd(){return 'web-'+Math.random().toString(36).slice(2,10)}
var nav=null;try{nav=(performance.getEntriesByType('navigation')[0]||{}).type}catch(e){}
if(nav==='reload'){try{sessionStorage.removeItem(KEY);sessionStorage.removeItem(KEY+'_sid');sessionStorage.removeItem(OPEN)}catch(e){}}
var SID='';try{SID=sessionStorage.getItem(KEY+'_sid')||rnd();sessionStorage.setItem(KEY+'_sid',SID)}catch(e){SID=rnd()}
var hist=[];try{hist=JSON.parse(sessionStorage.getItem(KEY)||'[]')}catch(e){hist=[]}
function save(){try{sessionStorage.setItem(KEY,JSON.stringify(hist))}catch(e){}}

var css=document.createElement('style');
css.textContent=[
'#obxw,#obxw *{box-sizing:border-box}',
'#obxw{--w-bg:#fff;--w-ink:#12203A;--w-mut:#64708A;--w-line:#E1E7F2;--w-me:#2A55F5;--w-meink:#fff;--w-bot:#F1F4FB;--w-head:linear-gradient(135deg,#12315A,#2A55F5);--w-shadow:0 18px 50px rgba(18,32,58,.28);position:fixed;left:18px;bottom:18px;z-index:2147483000;font-family:"IBM Plex Sans Arabic",Inter,system-ui,sans-serif;direction:ltr}',
'[data-theme=dark] #obxw{--w-bg:#0F1830;--w-ink:#E8EEFF;--w-mut:#9AA8C7;--w-line:rgba(255,255,255,.12);--w-me:#5B82FF;--w-meink:#fff;--w-bot:#18244A;--w-head:linear-gradient(135deg,#1B2B66,#5B82FF);--w-shadow:0 18px 50px rgba(0,0,0,.6)}',
'#obxw .fab{width:58px;height:58px;border-radius:50%;border:0;cursor:pointer;background:var(--w-head);color:#fff;box-shadow:var(--w-shadow);display:flex;align-items:center;justify-content:center;transition:transform .15s}',
'#obxw .fab:hover{transform:scale(1.06)}#obxw .fab svg{width:28px;height:28px}',
'#obxw .panel{display:none;position:absolute;left:0;bottom:70px;width:370px;height:520px;max-height:calc(100vh - 110px);background:var(--w-bg);color:var(--w-ink);border:1px solid var(--w-line);border-radius:18px;box-shadow:var(--w-shadow);overflow:hidden;flex-direction:column}',
'#obxw.open .panel{display:flex}#obxw.open .fab .i-chat{display:none}#obxw:not(.open) .fab .i-x{display:none}',
'#obxw .hd{display:flex;align-items:center;gap:10px;padding:12px 14px;background:var(--w-head);color:#fff}',
'#obxw .hd .t{flex:1;min-width:0}#obxw .hd b{display:block;font-size:15px;font-weight:700}#obxw .hd small{opacity:.85;font-size:12px}',
'#obxw .hd button{background:rgba(255,255,255,.16);border:0;color:#fff;border-radius:9px;padding:6px 9px;cursor:pointer;font-size:12px;font-family:inherit}',
'#obxw .msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:9px}',
'#obxw .m{max-width:86%;padding:9px 12px;border-radius:14px;font-size:14px;line-height:1.6;white-space:pre-wrap;word-break:break-word;unicode-bidi:plaintext}',
'#obxw .m.me{align-self:flex-end;background:var(--w-me);color:var(--w-meink);border-bottom-right-radius:4px}',
'#obxw .m.bot{align-self:flex-start;background:var(--w-bot);color:var(--w-ink);border-bottom-left-radius:4px}',
'#obxw .m a{color:inherit;text-decoration:underline}',
'#obxw .dots span{display:inline-block;width:6px;height:6px;margin:0 2px;border-radius:50%;background:var(--w-mut);animation:obxd 1s infinite}#obxw .dots span:nth-child(2){animation-delay:.15s}#obxw .dots span:nth-child(3){animation-delay:.3s}',
'@keyframes obxd{0%,60%,100%{opacity:.25}30%{opacity:1}}',
'#obxw .chips{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 8px}',
'#obxw .chips button{border:1px solid var(--w-line);background:transparent;color:var(--w-ink);border-radius:999px;padding:5px 10px;font-size:12px;cursor:pointer;font-family:inherit}',
'#obxw .ft{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--w-line);background:var(--w-bg)}',
'#obxw .ft input{flex:1;min-width:0;border:1px solid var(--w-line);background:var(--w-bg);color:var(--w-ink);border-radius:12px;padding:10px 12px;font-size:14px;font-family:inherit;outline:none}',
'#obxw .ft input:focus{border-color:var(--w-me)}',
'#obxw .ft button{border:0;background:var(--w-me);color:#fff;border-radius:12px;padding:0 14px;cursor:pointer;font-weight:600;font-family:inherit}',
'#obxw[dir=rtl] .m,#obxw[dir=rtl] .hd,#obxw[dir=rtl] .ft input,#obxw[dir=rtl] .chips{direction:rtl}',
'@media(max-width:520px){#obxw{left:12px;bottom:12px}#obxw .panel{position:fixed;left:10px;right:10px;bottom:84px;width:auto;height:min(540px,calc(100vh - 110px))}}',
'@media(max-width:520px){html,body{overflow-x:clip!important}}',
'@media print{#obxw{display:none!important}}'
].join('\n');
document.head.appendChild(css);

var root=document.createElement('div');root.id='obxw';root.setAttribute('translate','no');
root.innerHTML='<div class="panel" role="dialog"><div class="hd"><div class="t"><b></b><small></small></div><button type="button" class="clr"></button><button type="button" class="cls">&#10005;</button></div><div class="msgs"></div><div class="chips"></div><form class="ft"><input type="text" autocomplete="off"><button type="submit"></button></form></div>'
+'<button type="button" class="fab"><svg class="i-chat" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.5 7.2L4 20l1-4.2A8 8 0 1 1 21 12z"/><circle cx="9" cy="12" r=".9" fill="currentColor"/><circle cx="13" cy="12" r=".9" fill="currentColor"/><circle cx="17" cy="12" r=".9" fill="currentColor"/></svg><svg class="i-x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
document.body.appendChild(root);
var $=function(s){return root.querySelector(s)};
var msgs=$('.msgs'),inp=$('.ft input');

function setOpen(v){root.classList.toggle('open',v);try{sessionStorage.setItem(OPEN,v?'1':'0')}catch(e){}if(v){setTimeout(function(){msgs.scrollTop=msgs.scrollHeight},30)}}
function labels(){
 var L=T[lang()];root.setAttribute('dir',lang()==='ar'?'rtl':'ltr');
 $('.hd b').textContent=L.title;$('.hd small').textContent=L.sub;inp.placeholder=L.ph;$('.ft button').textContent=L.send;
 $('.clr').textContent=L.clear;$('.cls').setAttribute('aria-label',L.close);$('.fab').setAttribute('aria-label',L.open);
 var c=$('.chips');c.innerHTML='';L.chips.forEach(function(q){var b=document.createElement('button');b.type='button';b.textContent=q;b.onclick=function(){ask(q)};c.appendChild(b)});
}
function addMsg(text,me,persist){
 var d=document.createElement('div');d.className='m '+(me?'me':'bot');d.textContent=text;
 if(!me){var ids=Array.from(new Set((text.match(/OBX-[A-Z0-9]+/gi)||[]).map(function(x){return x.toUpperCase()}))).slice(0,4);
  if(ids.length){var s=document.createElement('div');s.style.cssText='margin-top:6px;font-size:12px;opacity:.85';s.appendChild(document.createTextNode(lang()==='en'?'Source: ':'المصدر: '));
   ids.forEach(function(id,i){if(i)s.appendChild(document.createTextNode(' · '));var a=document.createElement('a');a.href='https://ahmdelsayed.github.io/onboardx/cases.html?id='+id;a.textContent=id;s.appendChild(a)});d.appendChild(s)}}
 msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight;
 if(persist!==false){hist.push({t:text,me:me});save()}
 return d;
}
function typing(){var d=document.createElement('div');d.className='m bot';d.innerHTML='<span class="dots"><span></span><span></span><span></span></span>';msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight;return d}
var busy=false;
async function ask(q){
 q=(q||'').trim();if(!q||busy)return;busy=true;inp.value='';
 addMsg(q,true);var t=typing();
 var send=CHIPQ[q]||q;
 try{
  var r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session_id:SID,question:send,lang:lang(),history:hist.slice(0,-1).slice(-12).map(function(h){return {role:h.me?'user':'assistant',content:String(h.t).slice(0,1200)}})})});
  var d=await r.json();t.remove();addMsg(d.answer||T[lang()].none,false);
 }catch(e){t.remove();addMsg(T[lang()].err,false)}
 busy=false;
}
function clearChat(){hist=[];save();SID=rnd();try{sessionStorage.setItem(KEY+'_sid',SID)}catch(e){}render()}
function render(){msgs.innerHTML='';if(hist.length){hist.forEach(function(h){addMsg(h.t,h.me,false)})}else{addMsg(T[lang()].hi,false,false)}}
$('.fab').onclick=function(){setOpen(!root.classList.contains('open'))};
$('.cls').onclick=function(){setOpen(false)};
$('.clr').onclick=clearChat;
$('.ft').addEventListener('submit',function(e){e.preventDefault();ask(inp.value)});
labels();render();
try{if(sessionStorage.getItem(OPEN)==='1'||location.hash==='#assistant')setOpen(true)}catch(e){}
new MutationObserver(function(){labels();if(!hist.length)render()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang','dir']});
window.obxAssistant={open:function(){setOpen(true)}};
})();
