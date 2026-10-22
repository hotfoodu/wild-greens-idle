import {GUIDE_STEPS,restoreGuide,advanceGuide,journeyGoal} from './progression.js?v=7';
import {bagCount,bagValue,capacity} from './engine.js?v=7';

export function createProgressionUI({getState,seek,returnHome,openShop,openMap,modal,save}){
 const $=id=>document.getElementById(id),panel=document.createElement('section');panel.className='first-basket';panel.id='firstBasket';panel.setAttribute('aria-label','第一篮野菜引导');
 panel.innerHTML='<div class="guide-heading"><span>第一篮野菜</span><div id="guideDots" aria-label="引导进度"></div><button id="guideSkip">暂时跳过</button></div><div class="guide-body"><span class="guide-number" id="guideNumber">01</span><div><h3 id="guideTitle"></h3><p id="guideCopy"></p></div><button id="guideAction" class="guide-action"></button></div>';
 $('fieldWrap').before(panel);
 const toggle=document.createElement('button');toggle.id='guideToggle';toggle.className='guide-toggle';toggle.textContent='新手引导';document.querySelector('.field-heading').append(toggle);
 const journey=document.createElement('div');journey.className='journey-next';journey.innerHTML='<div><small>下一步，慢慢来</small><strong id="journeyName"></strong><span id="journeyBenefit"></span></div><div class="journey-money"><span id="journeyMoney"></span><small id="journeyPacked"></small><button id="journeyAction"></button></div><div class="journey-meter"><i id="journeyFill"></i></div>';panel.after(journey);
 const cue=document.createElement('div');cue.id='fieldNotice';cue.className='field-notice';cue.hidden=true;cue.setAttribute('role','status');$('fieldWrap').append(cue);
 let focused=null,cueUntil=0,cueText='',lastStep=-1,goal;
 function focus(el){focused?.classList.remove('guide-focus');focused=el;focused?.classList.add('guide-focus');el?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}
 function routeGoal(){if(!goal)return;if(goal.kind==='scene')openMap(goal.id);else {openShop(goal.kind==='tool'?'gear':goal.kind==='basket'||goal.kind==='soil'?'land':'crew');focus(document.querySelector(goal.kind==='tool'?`[data-tool="${goal.id}"]`:`[data-item="${goal.kind}"]`));}}
 $('guideSkip').onclick=()=>{getState().guide.hidden=true;focused?.classList.remove('guide-focus');save();update();};
 $('guideAction').onclick=()=>{focused?.classList.remove('guide-focus');const s=getState(),step=s.guide.step;if(step<2)seek();else if(step===2)returnHome();else if(step===3){if(s.coins>=80){openShop('gear');focus($('bagPanel'));}else if(s.coins+bagValue(s)>=80)returnHome();else seek();}else{s.guide.hidden=true;focused?.classList.remove('guide-focus');save();update();}};
 toggle.onclick=()=>{const s=getState();modal('<span class="modal-eyebrow">YOUR FIRST BASKET</span><h2 class="modal-title">第一篮野菜，慢慢来。</h2><ol class="guide-review">'+GUIDE_STEPS.map((p,i)=>'<li><b>'+p.title+'</b><p>'+p.copy+'</p></li>').join('')+'</ol><p class="modal-copy">中键 / 右键拖动转向，滚轮缩放。升级不清空背包；满包后助手也会暂停。</p>'+(s.guide.step<4?'<button class="primary" id="guideResume">继续第 '+(s.guide.step+1)+' 步</button>':'<p class="guide-completed">你已学会采集、售卖与升级，接下来按自己的节奏探索吧。</p>'));
  if($('guideResume'))$('guideResume').onclick=()=>{s.guide.hidden=false;$('modal').close();save();update();focus(panel);};};
 $('journeyAction').onclick=routeGoal;
 function notify(text){cueText=text;cueUntil=performance.now()+3800;cue.textContent=text;cue.hidden=false;}
 function update(context={}){
  const s=getState();s.guide=restoreGuide(s);const step=s.guide.step,p=GUIDE_STEPS[step];panel.hidden=s.guide.hidden;if(!s.guide.hidden)$('harvestHint').classList.add('hidden');
  if(lastStep!==step){lastStep=step;$('guideNumber').textContent=step<4?'0'+(step+1):'✓';$('guideTitle').textContent=p?.title||'第一篮，完成啦';$('guideAction').textContent=p?.action||'继续探索';$('guideSkip').hidden=step===4;$('guideDots').innerHTML=GUIDE_STEPS.map((_,i)=>'<i class="'+(i<step?'done':i===step?'current':'')+'" aria-label="第 '+(i+1)+' 步'+(i<step?'已完成':i===step?'进行中':'')+'"></i>').join('');}
  $('guideCopy').textContent=step===1?`已装 ${Math.min(6,bagCount(s))} / 6 株。`+p.copy:step===3?`现有 ${Math.floor(s.coins)} 金币，背包待售 ${Math.floor(bagValue(s))} 金币。`+p.copy:p?.copy||'收获会一点点变成更好的工具和新的风景。看看下方的下一步目标，也可以自由逛逛。';
  if(step===3)$('guideAction').textContent=s.coins>=80?'选择第一次升级':s.coins+bagValue(s)>=80?'回去售卖，再升级':'再采一株';
  goal=journeyGoal(s);journey.hidden=!goal||(!s.guide.hidden&&step<4);if(goal){$('journeyName').textContent=goal.name;$('journeyBenefit').textContent=goal.benefit;$('journeyMoney').textContent=goal.ready?'金币已足够，可以升级':`还需 ${Math.ceil(goal.remaining)} 金币`;$('journeyPacked').textContent=`口袋 ${Math.floor(s.coins)} / ${goal.cost} · 背包待售 ${Math.floor(goal.packed)}`;$('journeyFill').style.width=goal.progress*100+'%';$('journeyAction').textContent=goal.action;journey.classList.toggle('ready',goal.ready);$('goalTitle').textContent=goal.name;$('goalDesc').textContent=goal.benefit+' · '+(goal.ready?'金币已足够':`还需 ${Math.ceil(goal.remaining)} 金币`);}
  const full=bagCount(s)>=capacity(s),persistent=full?'背包满了 · 按 R 或点击回收购站，售卖后继续':context.returning?'正在步行回收购站，抵达后自动售卖':null,text=performance.now()<cueUntil?cueText:persistent;cue.hidden=!text;if(text&&cue.textContent!==text)cue.textContent=text;cue.classList.toggle('warning',full);
 }
 return {update,notify,event(event){const s=getState();if(advanceGuide(s,event)){save();if(s.guide.step===4)notify('第一次升级完成 · 去看看下一片春天吧');}},review:()=>toggle.click()};
}
