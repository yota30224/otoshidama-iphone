/* =========================================================
   lottery.js — 抽選と大当たり
   保留・当否・リーチ/SP・大当たりラウンド・RUSHの進行
   ========================================================= */
/* ---------- 抽選 ---------- */
function newHold(){const r=Math.random(),q=Math.random();let c=0;
  if(r<P_N)c=q<.1?4:q<.45?3:q<.7?2:q<.85?1:0;else c=q<.015?3:q<.045?2:q<.105?1:0;
  return{r,color:c}}
function enqueueHold(hold){
  if(G.holds.length>=4)return;
  // 保留の順番が来るまでRUSHが続くと保証できる場合だけ、RUSHの当たり範囲を使う。
  const rushRenewal=G.jp?.kaku||G.spin?.h.kaku;
  const guaranteedRush=(rushRenewal?RUSH_N:G.rush)>G.holds.length;
  if(hold.r<(guaranteedRush?P_R:P_N)){
    hold.fanAt=G.time;
    if(!G.holds.some(item=>item.fanAt!==undefined))S.playFanDrop();
  }
  G.holds.push(hold);
}

function canStartHold(hold){
  if(hold.fanAt===undefined)return true;
  if(hold.fanExitAt===undefined){
    const rotationStart=hold.fanAt+FAN_DROP.fallTime+FAN_DROP.restTime;
    // 次の一周の終わりまで待ち、着地時と同じ向きから引き上げる。
    const turns=Math.max(FAN_DROP.minTurns,Math.ceil((G.time-rotationStart)/FAN_DROP.turnTime));
    hold.fanExitAt=rotationStart+turns*FAN_DROP.turnTime;
  }
  return G.time>=hold.fanExitAt+FAN_DROP.riseTime;
}
function chooseNextPreview(win) {
  const {weak, strong} = NEXT_PREVIEWS;

  // 当否を決めた後、当たりでは強予告、はずれでは弱予告を相対的に出やすくする。
  const chance = win ? 'onWin' : 'onMiss';
  const roll = Math.random();
  if (roll < strong[chance]) return strong;
  if (roll < strong[chance] + weak[chance]) return weak;
  return null;
}

function decide(h){
  const inRush=G.rush>0,p=inRush?P_R:P_N;
  h.win=h.r<p;h.kaku=h.win&&(inRush||Math.random()<.5);
  h.preview = chooseNextPreview(h.win);
  h.freeze=!h.preview&&h.win&&Math.random()<.08;
  const groupRates=inRush?GROUP_PREVIEW.rush:GROUP_PREVIEW.normal;
  h.groupPreview=!h.preview&&!h.freeze&&Math.random()<(h.win?groupRates.onWin:groupRates.onMiss);
  h.reach=!!h.preview||h.groupPreview||h.win||h.color>0||Math.random()<.09;
  h.sp=!!h.preview||(h.reach&&Math.random()<(h.win?.72:h.color>=3?.8:h.color===2?.5:.22));
  const q=Math.random();
  h.omi=Math.random()<(h.win?.45:h.sp?.2:.03)?(h.win?(q<.55?'大吉':q<.85?'中吉':'吉'):(q<.7?'吉':q<.97?'中吉':'大吉')):null;
  h.pochi=Math.random()<(h.win?.35:h.reach?.12:.015);
  h.pseudo=1;
  if(!inRush&&h.reach&&Math.random()<(h.win?PSEUDO.win:h.color>=2?PSEUDO.hotLose:PSEUDO.lose)){
    h.pseudo=Math.random()<(h.win?PSEUDO.thirdWin:PSEUDO.thirdLose)?3:2;
    if(h.pseudo===3)h.sp=true;
  }
  if(h.win){const n=h.kaku?pick([1,3,5,7,9]):pick([2,4,6,8]);h.nums=[n,n,n]}
  else if(h.reach){const n=1+(Math.random()*9|0);let m=n+(Math.random()<.5?-1:1);m=(m+8)%9+1;h.nums=[n,m,n]}
  else{const l=1+(Math.random()*9|0);let r=l;while(r===l)r=1+(Math.random()*9|0);h.nums=[l,1+(Math.random()*9|0),r]}
  h.revive=h.win&&!h.freeze&&Math.random()<REVIVAL.rate;
  h.rainbow=h.win&&Math.random()<FUJI_RAINBOW.onWin;
  // フリーズは暗転解除と同時に図柄を揃えるため、他の発展演出を挟まない。
  if(h.freeze){h.pseudo=1;h.sp=false;h.omi=null;h.pochi=false}
  h.redSeven=h.reach&&h.nums[0]===7&&(h.sp||h.pseudo===3||h.color>=3||h.revive||h.freeze)&&
    Math.random()<(h.win?RED_SEVEN.win:RED_SEVEN.lose);
}
function startSpin(h){
  const inRush=G.rush>0;
  decide(h);
  if(h.debugSetup)h.debugSetup(h);
  if(inRush)G.rush--;G.spins++;G.sinceHit++;if(inRush&&h.win)G.rushHit=true;
  if(h.fanAt!==undefined){
    const nextFan=G.holds.find(hold=>hold.fanAt!==undefined);
    if(nextFan){nextFan.fanAt=G.time;S.playFanDrop()}
  }
  G.spin={h,inRush,fast:inRush||G.holds.length>=2,chain:1};
  setSpinCycle(G.spin,G.prev);
}
// 疑似変動では同じ当否と保留を使い、回転数・RUSH残数を増減させない。
function setSpinCycle(s,prev){
  const h=s.h,final=h.freeze||s.chain===h.pseudo,fast=s.fast,F=h.freeze?2.4:0;
  const previewEnd=s.chain===1&&h.preview&&!h.freeze?NEXT_PREVIEW_TIMING.start+S.previewDuration():null;
  const intro=previewEnd??F;
  const groupPlaying=s.chain===1&&h.groupPreview;
  let T1=groupPlaying?GROUP_PREVIEW.duration+GROUP_PREVIEW.stopGap:intro+(fast?.3:.55);
  let T2=groupPlaying?T1+(fast?.3:.6):intro+(fast?.5:.9),T3,end,pushAt=null;
  if(h.freeze){T1=T2=T3=F;end=F+1.2}
  else if(!final){T3=T2+.45;end=T3+1.4}
  else if(!h.reach){T3=T2+(fast?.18:.3);end=T3+(fast?.12:.22)}
  else if(!h.sp){T3=T2+2.2;end=T3+(h.win?.45:.5)}
  else{pushAt=T2+3.6;T3=pushAt+.7;end=T3+(h.win?.9:1)}
  const reviveAt=final&&h.revive?T3+REVIVAL.delay:null;
  if(reviveAt!==null)end=reviveAt+REVIVAL.duration;
  const n=1+(Math.random()*9|0),nums=final?
    (h.revive?[h.nums[0],h.nums[0]%9+1,h.nums[2]]:h.nums):[n,7,n%9+1];
  Object.assign(s,{final,reach:final&&h.reach&&!h.freeze,t:0,F,T1,T2,T3,end,pushAt,pushed:false,pw:0,
    showWin:h.win&&!h.revive,reviveAt,revived:false,previewEnd,
    fin:nums.map(n=>n-1+2700),prev:prev.slice(),ev:{},beat:-1});
}
function doPush(){const s=G.spin;if(!G.push||!s)return;G.push=false;s.pushed=true;s.t=s.pushAt+1e-4;
  S.push(s.showWin);vib(s.showWin?[150,60,250]:120);G.flash=.9;G.flashC=s.showWin?'#ffd700':'#ffffff';if(s.showWin){burst(40);G.shake=.4}}
function updSpin(dt){
  const s=G.spin,h=s.h;
  if(s.pushAt!==null&&!s.pushed&&s.t+dt>=s.pushAt){s.t=s.pushAt;if(!G.push){G.push=true;S.pushOn();vib([30,30,30,30,30])}s.pw+=dt;if(s.pw>3.5)doPush();return}
  const previousTime = s.t;
  s.t += dt;
  if (s.previewEnd !== null && previousTime < s.previewEnd) {
    const start = NEXT_PREVIEW_TIMING.start;
    if (previousTime < start && s.t >= start) {
      s.t = start;
      S.playPreview();
    } else if (previousTime >= start) {
      const audioTime = S.previewTime();
      if (audioTime !== null) s.t = Math.max(previousTime, start + audioTime);
      if (s.t >= s.previewEnd) S.stopPreview();
    }
  }
  const t=s.t,E=s.ev,once=(k,c,f)=>{if(c&&!E[k]){E[k]=1;f()}};
  once('fz',s.F>0&&t>.05,()=>S.freeze());
  once('yk',s.chain===1&&!h.preview&&t>s.F+.15,()=>{if(h.omi)S.gold();if(h.pochi)S.holdUp(3)});
  once('l',!h.freeze&&t>=s.T1,()=>S.stop());
  once('r',!h.freeze&&t>=s.T2,()=>{S.stop();if(s.reach){S.reach();S.say('リーチ');vib([40,40,40])}});
  once('sp',!h.freeze&&s.final&&h.sp&&t>=s.T2+1,()=>{S.sp();vib([80,60,80])});
  if(!h.freeze&&s.final&&h.sp&&t>=s.T2+1.4&&t<s.pushAt){const b=Math.floor((t-s.T2-1.4)/.45);if(b>s.beat){s.beat=b;S.drum()}}
  once('m',t>=s.T3,()=>{S.stop();if(s.final){if(s.showWin){S.match();G.flash=.8;G.flashC='#fff'}else if(h.reach)S.lose()}});
  once('fz2',s.F>0&&t>=s.F,()=>{G.flash=.8;G.flashC='#ffd700';S.gold();vib([300])});
  once('next',!s.final&&t>=s.T3+.25,()=>{
    S.pseudo(s.chain+1);S.say('続く');vib(s.chain===2?[100,50,180]:[60,40,100]);
    G.flash=.55;G.flashC=s.chain===2?'#ff5050':'#65ffad';G.shake=.25;
  });
  once('blackout',s.reviveAt!==null&&t>=s.T3+REVIVAL.blackoutDelay,()=>S.blackout());
  once('revive',s.reviveAt!==null&&t>=s.reviveAt,()=>{
    s.revived=true;s.showWin=true;s.fin=h.nums.map(n=>n-1+2700);
    G.push=false;G.flash=1;G.flashC='#ffd700';G.shake=.65;
    S.revive();S.match();S.say('復活');vib([100,50,100,50,300]);burst(65);
  });
  if(t>=s.end&&!s.final){const prev=s.fin.slice();s.chain++;setSpinCycle(s,prev);return}
  if(t>=s.end){G.prev=s.fin.slice();G.prevRedSeven=!!h.redSeven;G.spin=null;G.gap=.12;
    if(h.win)startJP(h.kaku,h.nums,h.redSeven,h.rainbow);else if(s.inRush&&G.rush===0){banner(G.chain>1?`RUSH終了 ${G.chain}連チャン！`:'RUSH終了','#8fd3ff');G.chain=0}}
}
function startJP(k,nums=G.prev.map(digitOf),red=G.prevRedSeven,rainbow=false){
  const seven=nums.length===3&&nums.every(n=>n===7);
  // 7揃いの特典は図柄そのものから保証し、演出の経路に依存させない。
  k=k||seven;
  G.chain=G.rushHit?G.chain+1:1;G.rushHit=false;
  G.jpN++;G.sinceHit=0;G.jp={kaku:k,seven,redSeven:seven&&!!red,N:k?10:5,rd:0,ph:'intro',t:0,cnt:0,pay:0,shown:0,rainbow};
  S.fanfare(G.chain);if(!seven)S.say(G.chain>1?G.chain+'連チャン':k?'確変大当たり':'大当たり');
  vib(G.chain>1?[120,50,120,50,120,50,400]:[200,80,200,80,400]);
  G.flash=1;G.flashC='#ffffff';burst(90+Math.min(G.chain,8)*20);G.shake=.7+Math.min(G.chain,6)*.1;G.rainbow=k?2.5:0;
  if(G.chain>1)banner(`${G.chain}連チャン！！`,'#ffd700');
}
function updJP(dt){
  const j=G.jp;j.t+=dt;
  if(j.ph==='intro'&&j.t>1.8){j.ph='open';j.rd=1;j.t=0;j.cnt=0;S.open(1)}
  else if(j.ph==='open'&&(j.cnt>=ATT_MAX||j.t>22)){S.close();j.t=0;
    if(j.rd>=j.N){j.ph='end';S.end();moneyPop(j.pay);if(j.kaku){S.say('ラッシュ突入');vib([100,50,100,50,100,50,300]);burst(70);G.flash=.8;G.flashC='#ffd700';G.rainbow=2}}else{j.ph='iv';if(j.cnt>=ATT_MAX){S.full();burst(24,200,ATT.y);G.flash=.35;G.flashC='#ffd700'}}}
  else if(j.ph==='iv'&&j.t>.5){j.ph='open';j.rd++;j.t=0;j.cnt=0;S.open(j.rd)}
  else if(j.ph==='end'&&j.t>2.2){if(j.kaku)G.rush=RUSH_N;G.jp=null;G.gap=.2}
  // 獲得額の表示はカウントアップ
  j.shown=Math.min(j.pay,j.shown+Math.max(30,(j.pay-j.shown)*dt*8));
}
function banner(txt,c){G.banner={txt,c,t:0}}
function pop(x,y,txt,c,big=0){if(G.pops.length<40)G.pops.push({x,y,txt,c,big,t:0})}
function burst(n,x=200,y=142){for(let i=0;i<n&&G.parts.length<320;i++){const a=rnd(0,Math.PI*2),v=rnd(80,330);
  G.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-130,l:rnd(1.4,2.8),c:Math.random()<.4?'coin':pick(['#ff3b3b','#ffd23a','#ffffff','#ff8ad0','#3ad06a']),r:rnd(0,6),vr:rnd(-10,10),s:rnd(3,6)})}}

function onEvent(b,e){
  if(e==='heso'){G.money+=HESO_PAY;G.gainAcc+=HESO_PAY;pop(HESO.x,HESO.y-8,'+'+HESO_PAY,'#fff3b0');S.heso();vib(12);G.hf=.35;
    if(G.holds.length<4){const h=newHold();enqueueHold(h);if(h.color>0){S.holdUp(h.color);if(h.color>=3)vib([20,30,60])}}}
  else if(e==='pocket'){G.money+=POCK_PAY;G.gainAcc+=POCK_PAY;pop(b.x,b.y-10,'+'+POCK_PAY,'#bff7ff');S.pocket()}
  else if(e==='att'){const j=G.jp;j.cnt++;j.pay+=ATT_PAY;G.money+=ATT_PAY;G.gainAcc+=ATT_PAY;
    pop(rnd(ATT.x+15,ATT.x+ATT.w-15),ATT.y-10,'+¥'+ATT_PAY,'#ffe600',1);S.pay(j.cnt);vib(15);
    burst(6,b.x,ATT.y);if(G.parts.length<320)for(let i=0;i<2;i++)G.parts.push({x:b.x,y:ATT.y,vx:rnd(-60,60),vy:rnd(-260,-160),l:1.2,c:'coin',r:0,vr:rnd(-12,12),s:5})}
  else if(e==='warp'){G.warps.push({t:0})}
  else if(e==='foul'){G.money+=COST}
}

