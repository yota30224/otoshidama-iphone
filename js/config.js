/* =========================================================
   config.js — 調整値
   確率・料金・盤面の座標など。数値を変えるならまずここ
   ========================================================= */
const $=s=>document.querySelector(s);
/* ---------- 定数 ---------- */
const W=400,H=460,CX=200,CY=228,R=188,BR=4,NR=2.3,GRAV=820,E_N=.42,E_W=.3,DT=1/240;
const RAIL_R=R-6,IN_R=R-14,D2R=Math.PI/180;
const FRAME={x:112,y:74,w:176,h:136,r:18};
const LCD={x:122,y:84,w:156,h:116};
const HESO={x:200,y:250};
const POCK=[{x:72,y:282},{x:328,y:282}];
const FUNNEL_GAP=[[0,.2],[.32,.58],[.7,1]];
const ATT={x:150,y:334,w:100,h:6,r:3};
const COST=4,HESO_PAY=12,POCK_PAY=20,ATT_PAY=60,START_MONEY=5000;
const P_N=1/45,P_R=1/10,RUSH_N=10,ATT_MAX=8;
/* テンポ：SPEEDは玉の動きの速さ(軌道は同じ)、FIRE_GAPは発射間隔(秒)、RAIL_MAXは同時に発射レール上にいられる玉の数 */
const SPEED=1.35,FIRE_GAP=.13,RAIL_MAX=4;
/* 制限時間の初期値(秒)。開始画面で変更でき、設定時間で三が日が過ぎる。 */
const TIME_LIMIT=180,MAX_TIME_LIMIT=3600,DAYS=['元日','1月2日','1月3日'];
const NEXT_PREVIEWS = {
  weak: {title: '獅子舞、来日', onWin: .20, onMiss: .009},
  strong: {title: '獅子舞の戰い', onWin: .35, onMiss: .0025}
};
const NEXT_PREVIEW_TIMING = {start: .3, openingDuration: .5, titleDuration: 3, audioDuration: 12.811};
const FUJI_RAINBOW = {onWin: .25, sweepDuration: 1.8};
const FAN_DROP = {fallTime: .36, restTime: 2, turnTime: .84, minTurns: 2, riseTime: .36, width: 282};
const GROUP_PREVIEW = {
  normal: {onWin: .814, onMiss: .02131},
  rush: {onWin: .68, onMiss: .00863},
  duration: 2,
  stopGap: .04
};
// 通常時のリーチで疑似連を選ぶ確率。当否を決めた後の演出抽選のみ。
const PSEUDO={win:.6,lose:.18,hotLose:.45,thirdWin:.6,thirdLose:.25};
// フリーズ以外の当たりの一部を、はずれ→暗転→復活で告知する（秒）。
const REVIVAL={rate:.2,blackoutDelay:.9,delay:2.2,duration:1.8};
// 強い演出を伴う7テンパイの一部だけを紅白にする。当否の再抽選はしない。
const RED_SEVEN={win:.12,lose:.01};
const LAUNCH={a0:232,a1:256,v0:90,v1:250};
const HOLDC=['#ffffff','#3aa0ff','#3ad06a','#ff3030','#ffd700'];
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const yen=n=>'¥'+Math.round(n).toLocaleString('ja-JP');
const dC=(x,y)=>Math.hypot(x-CX,y-CY);

