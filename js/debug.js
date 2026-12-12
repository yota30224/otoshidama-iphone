/* デバッグ操作は実際の進行関数を使う。操作したゲームの記録は保存しない。 */
const debugPanel=$('#debugPanel'),debugBtn=$('#debugBtn');
function toggleDebug(open=debugPanel.hidden,focusTarget=open?$('#debugEffect'):debugBtn){
  debugPanel.hidden=!open;debugBtn.setAttribute('aria-expanded',String(open));
  fireSrc.clear();debugHUD();resize();
  focusTarget.focus();
}
function debugReady(){
  S.init();if(G.state!=='play')newGame();
  G.debug=true;fireSrc.clear();$('#rankOv').hidden=true;$('#cashOv').hidden=true;
}
function debugClear(){
  S.stopBlackout();S.stopMatch();S.stopPreview();S.stopFanDrop();S.stopBgm();
  DBG.reopenAfterDemo=false;
  Object.assign(G,{spin:null,jp:null,holds:[],balls:[],warps:[],parts:[],rush:0,
    push:false,banner:null,flash:0,shake:0,hf:0,gap:0,overT:0,prev:[2,4,7],prevRedSeven:false,
    chain:0,rushHit:false,disp:G.money,pops:[],rainbow:0,gainAcc:0,gainT:0});
}
function debugEffectChange(){
  const effect=$('#debugEffect').value,onlyWin=['revival','pseudoRevival','freeze','rainbow','fanDrop'].includes(effect);
  $('#debugOutcome').querySelector('option[value="lose"]').disabled=onlyWin;
  if(onlyWin&&$('#debugOutcome').value==='lose')$('#debugOutcome').value='win';
}
function debugRun(){
  // 開封アニメーションの終了でデモが上書きされないようにする。
  if(opening)return;
  debugEffectChange();debugReady();debugClear();
  const effect=$('#debugEffect').value,outcome=$('#debugOutcome').value,
    win=outcome!=='lose',kaku=['kaku','seven','normalSeven'].includes(outcome),n=['seven','normalSeven'].includes(outcome)?7:kaku?3:4;
  const preview=effect==='previewWeak'?NEXT_PREVIEWS.weak:effect==='previewStrong'?NEXT_PREVIEWS.strong:null;
  const debugSetup=h=>Object.assign(h,{win,kaku,reach:win||effect!=='normal',preview,groupPreview:effect==='groupPreview',
    sp:!!preview||['sp','pseudo3','revival','pseudoRevival'].includes(effect),
    pseudo:effect==='pseudo2'?2:['pseudo3','pseudoRevival'].includes(effect)?3:1,
    freeze:effect==='freeze',revive:['revival','pseudoRevival'].includes(effect),
    rainbow:effect==='rainbow',
    omi:null,pochi:false,redSeven:outcome==='seven',nums:win?[n,n,n]:effect==='normal'?[2,4,6]:[n,n%9+1,n]});
  const hold={r:win?0:.999,color:0,debugSetup};
  if(effect==='fanDrop')enqueueHold(hold);
  else startSpin(hold);
  DBG.paused=false;
  DBG.reopenAfterDemo=true;
  toggleDebug(false,btn);
  hud();
}
function debugHUD(){
  if(DBG.reopenAfterDemo&&!G.spin&&!G.holds.some(hold=>hold.debugSetup)&&(!G.jp||G.jp.ph==='open')){
    DBG.reopenAfterDemo=false;
    if(debugPanel.hidden){toggleDebug(true);return}
  }
  $('#debugTag').hidden=!G.debug;
  debugBtn.textContent=G.debug?'デバッグ中':'デバッグ';
  $('#debugPause').textContent=DBG.paused?'再開':'一時停止';
  $('#debugPause').setAttribute('aria-pressed',String(DBG.paused));
  $('#debugSpeed').value=String(DBG.speed);
  for(const id of ['#debugRun','#debugPause','#debugStep','#debugHold','#debugMoney','#debugRush','#debugReset'])$(id).disabled=opening;
  $('#debugHold').disabled=opening||G.holds.length>=4;
  if(debugPanel.hidden)return;
  const s=G.spin,h=s&&s.h,j=G.jp;
  const previewPlaying=s&&s.previewEnd!==null&&s.t>=NEXT_PREVIEW_TIMING.start&&s.t<s.previewEnd;
  const phase=s?(G.push?'PUSH待ち':previewPlaying?'次回予告':s.revived?'復活告知':s.reviveAt!==null&&s.t>=s.T3+REVIVAL.blackoutDelay?'暗転':s.t>=s.T3?'図柄停止':s.t<s.F?'フリーズ':!s.final?'疑似変動':s.reach&&s.t>=s.T2?'リーチ':'変動中'):
    j?`大当たり ${j.ph} / ${j.rd}R / 入賞 ${j.cnt}`:'待機';
  const text=[`状態: ${G.state} / ${phase} / ${DBG.paused?'一時停止':DBG.speed+'倍速'}`,
    `当否: ${h?(h.win?(h.kaku?'確変当たり':'通常当たり'):'はずれ'):'—'} / 疑似連: ${s?s.chain+'/'+h.pseudo:'—'} / 復活: ${h&&h.revive?'あり':'なし'} / 紅白7: ${h&&h.redSeven||j&&j.redSeven?'あり':'なし'}`,
    `演出時間: ${s?s.t.toFixed(2)+' / '+s.end.toFixed(2)+'秒':'—'} / 保留: ${G.holds.length}/4 / 玉: ${G.balls.length} / RUSH: ${G.rush}`,
    `記録: ${G.debug?'テスト中（保存しません）':'通常プレイ'}`].join('\n');
  if($('#debugStatus').textContent!==text)$('#debugStatus').textContent=text;
}
debugBtn.onclick=()=>toggleDebug();$('#debugClose').onclick=()=>toggleDebug(false);
$('#debugEffect').onchange=debugEffectChange;$('#debugRun').onclick=debugRun;
$('#debugPause').onclick=()=>{if(opening)return;debugReady();DBG.paused=!DBG.paused;S.syncBgm(G,DBG.paused||paused()||!!document.hidden);hud()};
$('#debugStep').onclick=()=>{if(opening)return;debugReady();DBG.paused=true;S.syncBgm(G,true);
  S.pausePreview(true);S.pauseFanDrop(true);update(1/60);S.pausePreview(true);S.pauseFanDrop(true)};
$('#debugSpeed').onchange=e=>{if(opening){debugHUD();return}debugReady();
  const speed=Number(e.target.value);DBG.speed=[.25,.5,1,2,4].includes(speed)?speed:1;S.previewSpeed(DBG.speed);hud()};
$('#debugHold').onclick=()=>{if(opening)return;debugReady();if(G.holds.length<4)enqueueHold(newHold());hud()};
$('#debugMoney').onclick=()=>{if(opening)return;debugReady();G.money+=5000;G.maxMoney=Math.max(G.maxMoney,G.money);hud()};
$('#debugRush').onclick=()=>{if(opening)return;debugReady();debugClear();G.rush=RUSH_N;DBG.paused=false;hud()};
$('#debugReset').onclick=()=>{if(opening)return;newGame();$('#rankOv').hidden=true;$('#cashOv').hidden=true;hud()};
addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!debugPanel.hidden)toggleDebug(false);
  if(e.code==='KeyD'&&e.shiftKey&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&
    !e.target.closest('input,select,textarea,[contenteditable="true"]')){e.preventDefault();toggleDebug()}
});
debugEffectChange();debugHUD();
