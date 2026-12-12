/* =========================================================
   main.js — 進行と入力
   ゲーム状態・操作・毎フレームの更新・画面下の表示
   ========================================================= */
/* ---------- 状態 ---------- */
const G={state:'title',money:0,balls:[],holds:[],spin:null,jp:null,rush:0,jpN:0,spins:0,sinceHit:0,
  flash:0,flashC:'#fff',shake:0,push:false,banner:null,parts:[],warps:[],lastFire:-9,time:0,
  prev:[2,4,7],prevRedSeven:false,overT:0,maxMoney:0,gap:0,hf:0,snd:true,vib:true,startT:0,debug:false,playT:0,timeLimit:TIME_LIMIT,
  chain:0,rushHit:false,disp:0,pops:[],rainbow:0,gainAcc:0,gainT:0};
const DBG={paused:false,speed:1,reopenAfterDemo:false};
let best=0;try{best=+localStorage.getItem('otoshidama-final-money-best')||0}catch(e){}

/* ---------- 入力 ---------- */
const btn=$('#btn'),fireSrc=new Set();
function down(src){S.init();if(G.state!=='play')return;if(src!=='cv'&&G.push){doPush();return}fireSrc.add(src)}
const up=src=>fireSrc.delete(src);
for(const [el,src] of [[btn,'btn'],[cv,'cv']]){
  el.addEventListener('pointerdown',e=>{e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch(_){}down(src)});
  el.addEventListener('pointerup',()=>{up(src);S.init()});
  for(const ev of ['pointercancel','lostpointercapture'])el.addEventListener(ev,()=>up(src));
  el.addEventListener('contextmenu',e=>e.preventDefault());
}
addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'){if(e.target.closest&&e.target.closest('.tog,.ov,.debug'))return;e.preventDefault();if(!e.repeat)down('key')}});
addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='Enter')up('key')});
addEventListener('blur',()=>fireSrc.clear());
const sndB=$('#snd'),vbB=$('#vb');
sndB.onclick=()=>{G.snd=!G.snd;S.mutePreview(!G.snd);sndB.setAttribute('aria-pressed',G.snd);if(G.snd)S.init();else{S.stopBlackout();S.stopMatch();S.stopFanDrop();try{speechSynthesis.cancel()}catch(e){}}
  S.syncBgm(G,paused()||DBG.paused||!!document.hidden)};
if(!canVib){G.vib=false;vbB.hidden=true;vbB.disabled=true;vbB.title='この端末は振動に対応していません';vbB.setAttribute('aria-pressed','false')}
vbB.onclick=()=>{G.vib=!G.vib;vbB.setAttribute('aria-pressed',G.vib);vib(30)};

/* ---------- ゲームの開始・終了 ---------- */
const nickIn=$('#nick');
try{nickIn.value=localStorage.getItem('otoshidama-name')||''}catch(e){}
const timeMinutes=$('#timeMinutes'),timeSeconds=$('#timeSeconds');
let selectedTimeLimit=TIME_LIMIT;
try{const saved=Number(localStorage.getItem('otoshidama-time-limit'));
  if(Number.isInteger(saved)&&saved>=1&&saved<=MAX_TIME_LIMIT)selectedTimeLimit=saved}catch(e){}
function parseTimeLimit(minutes,seconds){
  if(String(minutes).trim()===''||String(seconds).trim()==='')return null;
  const m=Number(minutes),s=Number(seconds),total=m*60+s;
  return Number.isInteger(m)&&Number.isInteger(s)&&m>=0&&s>=0&&s<60&&total>=1&&total<=MAX_TIME_LIMIT?total:null;
}
const timeText=seconds=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
function updateTimeSettings(){
  const seconds=parseTimeLimit(timeMinutes.value,timeSeconds.value),valid=seconds!==null;
  $('#pochi').disabled=!valid;
  const hint=$('#timeLimitHint');
  hint.textContent=valid?'1秒〜60分で設定できます':'1秒〜60分の範囲で、分・秒を整数で入力してください';
  hint.classList.toggle('invalid',!valid);
  timeMinutes.setAttribute('aria-invalid',!valid);timeSeconds.setAttribute('aria-invalid',!valid);
  if(!valid)return false;
  selectedTimeLimit=seconds;
  const m=Math.floor(seconds/60),s=seconds%60;
  $('#timeLimitLabel').textContent=(m?m+'分':'')+(s?s+'秒':'');
  if(G.state==='title'){G.timeLimit=seconds;$('#calLeft').textContent='残り'+timeText(seconds)}
  try{localStorage.setItem('otoshidama-time-limit',seconds)}catch(e){}
  return true;
}
timeMinutes.value=String(Math.floor(selectedTimeLimit/60));timeSeconds.value=String(selectedTimeLimit%60);
for(const input of [timeMinutes,timeSeconds])input.addEventListener('input',updateTimeSettings);
updateTimeSettings();
function newGame(timeLimit=selectedTimeLimit){
  S.stopBlackout();S.stopMatch();S.stopPreview();S.stopFanDrop();S.stopBgm();
  G.name=cleanName(nickIn.value);try{localStorage.setItem('otoshidama-name',nickIn.value.trim())}catch(e){}
  Object.assign(G,{state:'play',money:START_MONEY,balls:[],holds:[],spin:null,jp:null,rush:0,jpN:0,spins:0,sinceHit:0,push:false,banner:null,parts:[],warps:[],overT:0,maxMoney:START_MONEY,gap:0,startT:G.time,chain:0,rushHit:false,disp:START_MONEY,pops:[],rainbow:0,gainAcc:0,gainT:0,debug:false,playT:0,timeLimit});
  Object.assign(DBG,{paused:false,speed:1,reopenAfterDemo:false});S.previewSpeed(1);fireSrc.clear();
  Object.assign(G,{prev:[2,4,7],prevRedSeven:false,flash:0,shake:0,hf:0,lastFire:-9});
  $('#over').hidden=true;$('#title').hidden=true;RK.start(G.name)}
const pochi=$('#pochi');let opening=false;
pochi.addEventListener('click',()=>{if(opening||!updateTimeSettings())return;
  const timeLimit=selectedTimeLimit;opening=true;timeMinutes.disabled=timeSeconds.disabled=true;S.init();pochi.classList.add('open');S.gold();vib(60);
  setTimeout(()=>{newGame(timeLimit);banner('お年玉 ¥5,000 GET!','#ffd700');burst(50);opening=false;timeMinutes.disabled=timeSeconds.disabled=false;pochi.classList.remove('open')},1300)});
$('#again').onclick=()=>{S.init();newGame();banner('お年玉 ¥5,000 GET!','#ffd700');burst(50);S.gold()};
$('#changeTime').onclick=()=>{Object.assign(G,{state:'title',playT:0,spin:null,jp:null,holds:[],balls:[],warps:[],push:false});fireSrc.clear();
  $('#over').hidden=true;$('#title').hidden=false;updateTimeSettings();timeMinutes.focus()};
// kind: 'broke'(所持金ゼロ) | 'cash'(精算) | 'time'(三が日が終わった)
async function gameOver(kind='broke'){
  S.stopBlackout();S.stopMatch();S.stopPreview();S.stopFanDrop();S.stopBgm();
  DBG.reopenAfterDemo=false;
  G.state='over';fireSrc.clear();G.push=false;
  if(kind==='cash'||kind==='time'){S.end();vib(80)}else{S.over();vib([300])}
  const score=G.money;
  if(!G.debug&&score>best){best=score;try{localStorage.setItem('otoshidama-final-money-best',best)}catch(e){}}
  const c=calendar(G.playT);
  $('#overTitle').innerHTML=kind==='time'?'三が日、<br>おしまい！':kind==='cash'?'精算しました':'お年玉、<br>ぜんぶ使っちゃった…';
  const rows=[['最終所持金',yen(score)],['最高所持金',yen(G.maxMoney)],['大当たり',G.jpN+'回'],['総回転数',G.spins+'回'],['過ごした日',kind==='time'?'三が日ぜんぶ':c.day+' '+c.clock+'まで'],['自己ベスト',yen(best)]];
  const st=$('#stats');st.textContent='';
  for(const [a,b] of rows){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=a;dd.textContent=b;st.append(dt,dd)}
  const msg=$('#overMsg');msg.textContent='ランキングに登録中…';
  $('#over').hidden=false;$('#cashOv').hidden=true;
  if(G.debug){msg.textContent='デバッグプレイのため記録は保存しません';return}
  const r=await RK.submit(G.name,score,G.jpN,G.money);
  msg.textContent=r.rank?`${r.shared?'みんなの':'この端末の'}ランキング ${r.rank}位${r.shared&&!r.newBest?'（自己ベストは更新ならず）':'！'}`:'';
}

/* ---------- 精算・ランキング画面 ---------- */
const cashBtn=$('#cashBtn'),cashOv=$('#cashOv'),rankOv=$('#rankOv');
cashBtn.onclick=()=>{if(G.state!=='play')return;fireSrc.clear();
  $('#cashMsg').textContent=`今の所持金 ${yen(G.money)}／最高 ${yen(G.maxMoney)}。精算時の所持金がランキングに載ります。`;
  cashOv.hidden=false;$('#cashNo').focus()};
$('#cashNo').onclick=()=>{cashOv.hidden=true};
$('#cashYes').onclick=()=>{if(G.state==='play')gameOver('cash')};
const openRank=()=>{fireSrc.clear();RK.render();rankOv.hidden=false;$('#rankClose').focus()};
$('#rkBtn').onclick=openRank;$('#live').onclick=openRank;$('#overRk').onclick=openRank;
$('#rankClose').onclick=()=>{rankOv.hidden=true};
addEventListener('keydown',e=>{if(e.key==='Escape'){rankOv.hidden=true;cashOv.hidden=true}});
const paused=()=>G.state==='play'&&(!rankOv.hidden||!cashOv.hidden);

/* ---------- 払い出しの見せ方 ---------- */
const moneyEl=$('#money');
function moneyPop(n){
  const el=document.createElement('span');el.className='mpop'+(n>=500?' big':'');el.textContent='+'+yen(n);
  moneyEl.parentElement.append(el);setTimeout(()=>el.remove(),1000);
  moneyEl.classList.remove('bump');void moneyEl.offsetWidth;moneyEl.classList.add('bump');
}

/* ---------- 三が日の時計 ---------- */
// プレイ経過秒を、元日0:00から1月3日24:00までの暦に置き換える
function calendar(t){
  const k=Math.min(1,Math.max(0,t/G.timeLimit)),day=Math.min(DAYS.length-1,k*DAYS.length|0),
    min=k>=1?24*60:Math.floor((k*DAYS.length-day)*24*60);
  return{k,i:day,day:DAYS[day],clock:(min/60|0)+':'+String(min%60).padStart(2,'0'),left:Math.max(0,Math.ceil(G.timeLimit-t))};
}
// 通常プレイ中だけ時間が進む（デバッグ中・精算確認中・ランキング表示中は止まる）
function tickClock(dt){
  if(G.state!=='play'||G.debug)return;
  const before=calendar(G.playT).i;G.playT+=dt;const c=calendar(G.playT);
  if(G.playT>=G.timeLimit){gameOver('time');return}
  if(c.i!==before){banner(c.day==='1月3日'?'1月3日 最終日！':c.day+' になりました','#ffd700');S.gold();vib(40)}
}

/* ---------- 更新 ---------- */
let acc=0;
function update(dt){
  G.time+=dt;tickClock(dt);
  if(G.state==='play'&&fireSrc.size&&G.money>=COST&&G.time-G.lastFire>=FIRE_GAP&&G.balls.filter(b=>b.rail).length<RAIL_MAX){
    G.lastFire=G.time;G.money-=COST;G.balls.push(newBall());S.fire()}
  acc+=dt*SPEED;
  while(acc>=DT){acc-=DT;
    for(let i=G.balls.length-1;i>=0;i--){const b=G.balls[i],e=phys(b,DT,false);if(e){G.balls.splice(i,1);if(e!=='out')onEvent(b,e)}}}
  for(let i=G.warps.length-1;i>=0;i--){const w=G.warps[i];w.t+=dt*SPEED;if(w.t>.6){G.warps.splice(i,1);G.balls.push(stageBall())}}
  if(G.gap>0)G.gap-=dt;
  if(G.spin)updSpin(dt);
  else if(!G.jp&&G.holds.length&&G.gap<=0&&G.state==='play'&&canStartHold(G.holds[0]))startSpin(G.holds.shift());
  if(G.jp)updJP(dt);
  for(let i=G.parts.length-1;i>=0;i--){const p=G.parts[i];p.vy+=300*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.99;p.r+=p.vr*dt;if((p.l-=dt)<=0)G.parts.splice(i,1)}
  G.flash=Math.max(0,G.flash-dt*1.6);G.shake=Math.max(0,G.shake-dt);G.hf=Math.max(0,G.hf-dt);
  if(G.banner&&(G.banner.t+=dt)>2.4)G.banner=null;
  for(let i=G.pops.length-1;i>=0;i--){const p=G.pops[i];p.t+=dt;p.y-=28*dt;if(p.t>.9)G.pops.splice(i,1)}
  G.rainbow=Math.max(0,G.rainbow-dt);
  // 所持金は増えるときだけパラパラと数え上げる
  if(G.money>G.disp)G.disp=Math.min(G.money,G.disp+Math.max(40,(G.money-G.disp)*dt*6));else G.disp=G.money;
  // 細かい払い出しはまとめて「+¥」で見せる
  if(G.gainAcc>0&&(G.gainT+=dt)>.35){moneyPop(G.gainAcc);G.gainAcc=0;G.gainT=0}
  G.maxMoney=Math.max(G.maxMoney,G.money);
  if(G.state==='play'&&G.money<COST&&!G.balls.length&&!G.warps.length&&!G.holds.length&&!G.spin&&!G.jp){if((G.overT+=dt)>1.2)gameOver()}else G.overT=0;
  hud();
}
const hudC={};
function setT(id,v){if(hudC[id]!==v){hudC[id]=v;$(id).textContent=v}}
function hud(){
  setT('#money',yen(G.disp));
  const d=G.state==='title'?0:G.money-START_MONEY;setT('#diff','収支 '+(d>0?'+':d<0?'−':'±')+Math.abs(d).toLocaleString('ja-JP'));
  const dc=d>0?'up':d<0?'dn':'';if(hudC.dc!==dc){hudC.dc=dc;$('#diff').className=dc}
  const c=calendar(G.playT);setT('#calDay',c.day);setT('#calClock',c.clock);setT('#calLeft',G.debug?'テスト中':'残り'+timeText(c.left));
  const cw=(c.k*100).toFixed(1)+'%';if(hudC.cw!==cw){hudC.cw=cw;$('#calFill').style.width=cw}
  const hurry=G.state==='play'&&!G.debug&&c.left<=10;if(hudC.hurry!==hurry){hudC.hurry=hurry;$('#cal').classList.toggle('hurry',hurry)}
  setT('#jpn',G.jpN+'回');setT('#spn',(G.debug?'テスト中 / ':'')+(G.rush>0?'RUSH 残り'+G.rush:'回転 '+G.sinceHit));
  const p=G.push;if(hudC.p!==p){hudC.p=p;btn.classList.toggle('push',p);$('#btxt').textContent=p?'PUSH!':'発射';$('#bsub').textContent=p?'押せ！':'長押し'}
  const on=fireSrc.has('btn');if(hudC.on!==on){hudC.on=on;btn.classList.toggle('on',on)}
  const cd=G.state!=='play';if(hudC.cd!==cd){hudC.cd=cd;cashBtn.disabled=cd}
  if(typeof debugHUD==='function')debugHUD();
}

let last=performance.now();
let wasPaused = false;
function loop(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  const isPaused = paused() || DBG.paused || !!document.hidden;
  if (isPaused !== wasPaused) { S.pausePreview(isPaused); S.pauseFanDrop(isPaused); }
  wasPaused = isPaused;
  if (!isPaused) {
    let remaining = dt * DBG.speed;
    while (remaining > 0) {
      const step = Math.min(.05, remaining);
      update(step);
      remaining -= step;
    }
  }
  S.syncBgm(G,isPaused||!!document.hidden);
  RK.tick(G);render();requestAnimationFrame(loop);
}
S.preloadFanDrop();
resize();
addEventListener('pagehide',()=>{fireSrc.clear();S.stopBgm();S.stopBlackout();S.stopMatch();S.pausePreview(true);S.pauseFanDrop(true);RK.leave()});
addEventListener('pageshow',()=>{last=performance.now();resize();S.syncBgm(G,paused()||DBG.paused||!!document.hidden)});
addEventListener('visibilitychange',()=>{
  const isPaused=paused()||DBG.paused||!!document.hidden;
  if(document.hidden){fireSrc.clear();S.stopBlackout();S.stopMatch()}
  S.syncBgm(G,isPaused);S.pausePreview(isPaused);S.pauseFanDrop(isPaused);
});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{bg=null});
requestAnimationFrame(loop);
