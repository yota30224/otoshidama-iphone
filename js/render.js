/* =========================================================
   render.js — 描画
   盤面の背景・液晶演出・玉・パーティクルの描画
   ========================================================= */
const cv=$('#cv'),ctx=cv.getContext('2d');
if(!ctx.roundRect){CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath()}}

const groupImages = Object.fromEntries(['fuji', 'hawk', 'eggplant'].map(name => {
  const image = new Image();
  image.src = `assets/group-${name}.png`;
  return [name, image];
}));
// キャラクター、先頭からの距離、液晶内の高さ、描画幅。
const groupSprites = [
  ['hawk', 0, 28, 44], ['eggplant', 9, 79, 30], ['fuji', 25, 54, 52],
  ['hawk', 44, 20, 34], ['fuji', 56, 89, 44], ['eggplant', 70, 46, 33],
  ['hawk', 89, 67, 41], ['fuji', 98, 27, 40], ['eggplant', 110, 85, 29],
  ['eggplant', 126, 24, 25], ['hawk', 138, 51, 48], ['fuji', 153, 85, 46],
  ['eggplant', 174, 58, 32], ['hawk', 194, 27, 44], ['fuji', 211, 76, 48],
  ['eggplant', 229, 42, 29], ['fuji', 247, 88, 41], ['hawk', 270, 53, 46],
  ['fuji', 288, 25, 43], ['eggplant', 315, 71, 32]
];
const groupTravel = LCD.w + Math.max(...groupSprites.map(([, offset, , width]) => offset + width));
const fanImage = new Image();
fanImage.src = 'assets/fan-drop.png';

/* ---------- 描画 ---------- */
let DPR=1,bg=null,ballSpr=null;
function resize(){
  const st=$('#stage').getBoundingClientRect(),s=Math.max(.05,Math.min((st.width-30)/W,(st.height-22)/H));
  cv.style.width=W*s+'px';cv.style.height=H*s+'px';
  DPR=Math.min(3,(devicePixelRatio||1)*s);cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);bg=null;ballSpr=null;
}
addEventListener('resize',resize);
if(typeof ResizeObserver==='function')new ResizeObserver(resize).observe($('#stage'));
function makeBall(){const s=Math.ceil((BR*2+2)*DPR),c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d'),r=s/2;
  const gr=g.createRadialGradient(r*.7,r*.6,r*.1,r,r,r);gr.addColorStop(0,'#fff');gr.addColorStop(.35,'#dfe3ea');gr.addColorStop(.8,'#6b7280');gr.addColorStop(1,'#2a2f38');
  g.fillStyle=gr;g.beginPath();g.arc(r,r,r*.92,0,7);g.fill();ballSpr=c}
function gold(g,y0,y1){const gr=g.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,'#fff6c0');gr.addColorStop(.45,'#ffcf3a');gr.addColorStop(1,'#a8700c');return gr}
function cloud(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='rgba(255,215,110,.22)';g.strokeStyle='rgba(255,225,140,.75)';g.lineWidth=1.4/s;
  g.beginPath();g.arc(-14,0,10,Math.PI,0);g.arc(4,-4,13,Math.PI,0);g.arc(22,0,9,Math.PI,0);g.lineTo(-24,0);g.closePath();g.fill();g.stroke();
  for(const [cx,cy,r] of [[-14,0,5],[4,-4,7],[22,0,4]]){g.beginPath();g.arc(cx,cy,r,Math.PI*.9,Math.PI*2.1);g.stroke()}g.restore()}
function ume(g,x,y,s){g.save();g.translate(x,y);g.fillStyle='rgba(255,170,200,.85)';for(let i=0;i<5;i++){const a=i*Math.PI*2/5-Math.PI/2;g.beginPath();g.arc(Math.cos(a)*s,Math.sin(a)*s,s*.75,0,7);g.fill()}
  g.fillStyle='#ffe066';g.beginPath();g.arc(0,0,s*.45,0,7);g.fill();g.restore()}
function traceFuji(g) {
  g.beginPath();g.moveTo(20,432);g.lineTo(168,338);g.lineTo(184,332);g.lineTo(200,336);
  g.lineTo(216,331);g.lineTo(232,338);g.lineTo(380,432);g.closePath();
}
function paintFujiSnow(g) {
  g.fillStyle='#f4f7ff';g.beginPath();g.moveTo(168,338);g.lineTo(184,332);g.lineTo(200,336);
  g.lineTo(216,331);g.lineTo(232,338);g.lineTo(256,354);g.lineTo(240,352);g.lineTo(228,360);
  g.lineTo(214,350);g.lineTo(200,362);g.lineTo(188,350);g.lineTo(172,360);g.lineTo(160,352);
  g.lineTo(144,354);g.closePath();g.fill();
}
function paintDrain(g) {
  g.fillStyle='#120406';g.beginPath();g.ellipse(200,410,26,8,0,0,7);g.fill();
  g.strokeStyle='#d9b24a';g.lineWidth=1.5;g.stroke();
}
function paintAttackerFrame(g) {
  g.fillStyle='rgba(20,3,6,.55)';g.beginPath();g.roundRect(ATT.x-8,ATT.y-10,ATT.w+16,24,6);
  g.fill();g.strokeStyle='#ffd34a';g.lineWidth=2;g.stroke();
}
function makeBG(){
  const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const g=c.getContext('2d');g.scale(DPR,DPR);
  g.fillStyle='#8c0f16';g.fillRect(0,0,W,H);
  for(let y=-6,row=0;y<H+20;y+=9,row++)for(let x=(row%2)*12-12;x<W+24;x+=24){
    g.beginPath();g.arc(x,y,12,Math.PI,0);g.fillStyle='#8c0f16';g.fill();g.strokeStyle='rgba(255,205,100,.32)';g.lineWidth=1;
    for(let k=0;k<3;k++){g.beginPath();g.arc(x,y,11.5-k*3.6,Math.PI,0);g.stroke()}}
  g.save();g.beginPath();g.arc(CX,CY,R+1,0,7);g.clip();
  const sky=g.createLinearGradient(0,CY-R,0,CY+R);sky.addColorStop(0,'#0f2466');sky.addColorStop(.4,'#33409a');sky.addColorStop(.66,'#c4568a');sky.addColorStop(.83,'#f59a52');sky.addColorStop(1,'#ffd57a');
  g.fillStyle=sky;g.fillRect(0,0,W,H);
  g.fillStyle='rgba(255,255,255,.7)';for(let i=0;i<40;i++){const x=(i*97)%380+10,y=(i*53)%150+45;g.globalAlpha=.3+(i%5)*.12;g.fillRect(x,y,1.4,1.4)}g.globalAlpha=1;
  const sg=g.createRadialGradient(200,372,8,200,372,130);sg.addColorStop(0,'rgba(255,245,190,1)');sg.addColorStop(.28,'rgba(255,120,60,.95)');sg.addColorStop(1,'rgba(255,80,60,0)');
  g.fillStyle=sg;g.beginPath();g.arc(200,372,130,0,7);g.fill();
  const fj=g.createLinearGradient(0,330,0,430);fj.addColorStop(0,'#3b5bb5');fj.addColorStop(1,'#142a66');
  g.fillStyle=fj;traceFuji(g);g.fill();paintFujiSnow(g);
  [[60,120,1],[330,110,.9],[70,260,.8],[332,250,.85],[110,390,.7],[296,392,.7],[200,300,.6]].forEach(a=>cloud(g,...a));
  [[44,170,3.2],[350,190,3],[120,300,2.6],[280,290,2.6],[60,350,2.4],[340,345,2.4]].forEach(a=>ume(g,...a));
  g.restore();
  g.lineWidth=5;g.strokeStyle='#d9dde5';g.beginPath();g.arc(CX,CY,R+2.5,0,7);g.stroke();
  g.lineWidth=1.2;g.strokeStyle='#7a808c';g.beginPath();g.arc(CX,CY,R+5,0,7);g.stroke();
  g.lineWidth=3;g.strokeStyle='#e6e9ef';g.beginPath();g.arc(CX,CY,IN_R,118*D2R,228*D2R);g.stroke();
  paintDrain(g);
  // 役物フレーム
  g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=8;g.shadowOffsetY=3;g.fillStyle=gold(g,FRAME.y,FRAME.y+FRAME.h);g.beginPath();g.roundRect(FRAME.x,FRAME.y,FRAME.w,FRAME.h,FRAME.r);g.fill();g.restore();
  g.fillStyle='#b3121a';g.beginPath();g.roundRect(LCD.x-4,LCD.y-4,LCD.w+8,LCD.h+8,10);g.fill();
  g.fillStyle='#7a0a00';g.font='9px "Dela Gothic One",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('お と し だ ま',200,FRAME.y+FRAME.h-3.5);
  g.fillStyle='#ffe38a';g.fillText('寿',FRAME.x+7,FRAME.y+12);g.fillText('福',FRAME.x+FRAME.w-7,FRAME.y+12);
  // ワープ口
  g.fillStyle='#1a0306';g.beginPath();g.ellipse(FRAME.x+1,129,4,10,0,0,7);g.fill();g.strokeStyle='#fff3b0';g.lineWidth=1.5;g.stroke();
  // ステージ
  g.fillStyle=gold(g,210,216);g.beginPath();g.moveTo(168,210);g.quadraticCurveTo(200,220,232,210);g.lineTo(232,213);g.quadraticCurveTo(200,224,168,213);g.closePath();g.fill();
  // へそ
  g.fillStyle='#d01a22';g.beginPath();g.moveTo(189,252);g.lineTo(211,252);g.lineTo(208,268);g.lineTo(192,268);g.closePath();g.fill();
  g.strokeStyle='#ffe08a';g.lineWidth=2;g.stroke();g.fillStyle='#1a0306';g.fillRect(194,251,12,4);
  g.fillStyle='#ffe08a';g.font='6px "Dela Gothic One",sans-serif';g.fillText('START',200,262);
  // 一般入賞口
  for(const p of POCK){g.fillStyle='#2a6be0';g.beginPath();g.moveTo(p.x-9,p.y+2);g.lineTo(p.x+9,p.y+2);g.lineTo(p.x+7,p.y+17);g.lineTo(p.x-7,p.y+17);g.closePath();g.fill();g.strokeStyle='#ffe08a';g.lineWidth=1.5;g.stroke();g.fillStyle='#10051a';g.fillRect(p.x-5,p.y+1,10,4)}
  // アタッカー枠
  paintAttackerFrame(g);
  // 道（ガイドレール）
  g.lineCap='round';for(const s of SEGS){g.strokeStyle='rgba(60,20,0,.55)';g.lineWidth=4.5;g.beginPath();g.moveTo(s.x1+.6,s.y1+1.2);g.lineTo(s.x2+.6,s.y2+1.2);g.stroke();
    g.strokeStyle='#f0c850';g.lineWidth=3;g.beginPath();g.moveTo(s.x1,s.y1);g.lineTo(s.x2,s.y2);g.stroke();g.strokeStyle='#fff4c0';g.lineWidth=1;g.beginPath();g.moveTo(s.x1,s.y1-.8);g.lineTo(s.x2,s.y2-.8);g.stroke()}
  // 釘
  for(const n of nails){g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(n.x+.8,n.y+1.2,NR,0,7);g.fill();
    const gr=g.createRadialGradient(n.x-.8,n.y-.8,.2,n.x,n.y,NR);gr.addColorStop(0,'#fffbe6');gr.addColorStop(.5,'#e8c35a');gr.addColorStop(1,'#7a5410');g.fillStyle=gr;g.beginPath();g.arc(n.x,n.y,NR,0,7);g.fill()}
  bg=c;
}
function T(s,x,y,sz,fill,stroke,lw){ctx.font=`${sz}px "Dela Gothic One","Zen Maru Gothic",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
  if(stroke){ctx.lineJoin='round';ctx.lineWidth=lw||sz*.2;ctx.strokeStyle=stroke;ctx.strokeText(s,x,y)}ctx.fillStyle=fill;ctx.fillText(s,x,y)}
const digitOf=k=>((Math.floor(k)%9)+9)%9+1;
function numFill(n,y,s){const g=ctx.createLinearGradient(0,y-s/2,0,y+s/2);
  const c=n===7?['#fffbd0','#ffd23a','#c06a00']:n%2?['#ffc0b0','#ff2a2a','#8a0010']:['#d0f0ff','#2a9aff','#0a3a9a'];
  g.addColorStop(0,c[0]);g.addColorStop(.5,c[1]);g.addColorStop(1,c[2]);return g}
// 紅白の帯を7の形に切り抜き、金縁・梅・水引で正月の祝い図柄にする。
function drawSeven(x,y,s){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  ctx.lineJoin='round';ctx.beginPath();
  ctx.moveTo(-.29,-.37);ctx.lineTo(.3,-.37);ctx.lineTo(.3,-.19);
  ctx.lineTo(.01,.38);ctx.lineTo(-.25,.38);ctx.lineTo(.03,-.14);ctx.lineTo(-.29,-.14);ctx.closePath();
  ctx.lineWidth=.16;ctx.strokeStyle='#580b18';ctx.stroke();
  ctx.lineWidth=.1;ctx.strokeStyle='#f4cb72';ctx.stroke();
  ctx.fillStyle='#fffaf3';ctx.fill();
  ctx.save();ctx.clip();ctx.rotate(-Math.PI/6);ctx.fillStyle='#d91b35';
  for(let i=-5;i<=5;i++)ctx.fillRect(-1,i*.22,2,.11);
  ctx.restore();
  // 水引の蝶結び。細部は図柄サイズに合わせて縮小される。
  ctx.strokeStyle='#b78224';ctx.lineWidth=.035;ctx.beginPath();
  ctx.moveTo(-.23,-.24);ctx.lineTo(.23,-.24);
  ctx.moveTo(0,-.24);ctx.bezierCurveTo(-.23,-.44,-.27,-.08,0,-.24);
  ctx.bezierCurveTo(.23,-.44,.27,-.08,0,-.24);ctx.stroke();
  // 右肩の紅梅に白い縁を付け、小さい表示でも紅白が残るようにする。
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5-Math.PI/2;
    ctx.beginPath();ctx.arc(.24+Math.cos(a)*.055,-.34+Math.sin(a)*.055,.045,0,Math.PI*2);
    ctx.fillStyle='#cb1430';ctx.fill();ctx.strokeStyle='#fffaf3';ctx.lineWidth=.014;ctx.stroke()}
  ctx.beginPath();ctx.arc(.24,-.34,.025,0,Math.PI*2);ctx.fillStyle='#ffd567';ctx.fill();
  ctx.restore();
}
function digit(n,x,y,s,a=1,red=false){ctx.save();ctx.globalAlpha=a;
  if(n===7&&red)drawSeven(x,y,s);else T(String(n),x,y,s,numFill(n,y,s),'#1a0505',s*.16);
  ctx.restore()}
function reel(cx,yc,cell,sz,p,off,red=false){const k=Math.floor(p),fr=p-k;for(let d=-1;d<=2;d++)digit(digitOf(k+d),cx,yc+fr*cell-d*cell+off,sz,d===0?1:.9,red&&d===0)}
function redSevenReel(i,s){
  if(!s)return !!G.prevRedSeven&&digitOf(G.prev[i])===7;
  return !!s.h.redSeven&&s.final&&s.t>=[s.T1,s.T3,s.T2][i]&&digitOf(reelPos(i,s))===7;
}
function rays(cx,cy,n,rot,c){ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.fillStyle=c;for(let i=0;i<n;i++){const a=i*2*Math.PI/n;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,240,a,a+Math.PI/n);ctx.closePath();ctx.fill()}ctx.restore()}
function reelPos(i,s){
  if(!s)return G.prev[i];
  const t=s.t,tt=t-s.F,Ts=[s.T1,s.T3,s.T2][i];
  if(tt<0)return s.prev[i];
  if(t>=Ts)return s.fin[i];
  if(i===1&&s.reach&&t>=s.T2){const rem=Ts-t;return s.fin[1]-rem*(1.4+2.4*rem)}
  return s.prev[i]+tt*15;
}
function bnc(i,s){if(!s||s.F>0)return 0;const Ts=[s.T1,s.T3,s.T2][i],d=s.t-Ts;return d>=0&&d<1?Math.sin(d*22)*Math.exp(-d*9)*5:0}
function shishi(x,y,s,open){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  ctx.fillStyle='#1f7a3a';ctx.beginPath();ctx.ellipse(0,26,58,24,0,0,7);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=2;for(const [a,b] of [[-36,26],[-12,34],[14,28],[38,32]]){ctx.beginPath();ctx.arc(a,b,6,0,Math.PI*1.5);ctx.stroke()}
  const jy=open*24;
  ctx.fillStyle='#3a0006';ctx.beginPath();ctx.roundRect(-28,0,56,10+jy,6);ctx.fill();
  ctx.save();ctx.translate(0,jy);ctx.fillStyle='#c81414';ctx.beginPath();ctx.roundRect(-32,4,64,18,10);ctx.fill();
  ctx.fillStyle='#fff';for(let i=-3;i<=3;i++){ctx.beginPath();ctx.moveTo(i*8-3.5,5);ctx.lineTo(i*8+3.5,5);ctx.lineTo(i*8,-2);ctx.fill()}ctx.restore();
  ctx.fillStyle='#d81818';ctx.beginPath();ctx.roundRect(-38,-38,76,42,16);ctx.fill();
  ctx.fillStyle='#1a1a1a';ctx.beginPath();ctx.ellipse(-30,-40,10,6,-.4,0,7);ctx.ellipse(30,-40,10,6,.4,0,7);ctx.fill();
  ctx.fillStyle='#fff';for(let i=-3;i<=3;i++){ctx.beginPath();ctx.moveTo(i*8-3.5,2);ctx.lineTo(i*8+3.5,2);ctx.lineTo(i*8,9);ctx.fill()}
  for(const sx of [-16,16]){ctx.fillStyle='#ffd23a';ctx.beginPath();ctx.arc(sx,-20,9,0,7);ctx.fill();ctx.fillStyle='#111';ctx.beginPath();ctx.arc(sx+(sx<0?2:-2),-19,4,0,7);ctx.fill();
    ctx.strokeStyle='#111';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(sx-10,-32);ctx.quadraticCurveTo(sx,-38,sx+10,-31);ctx.stroke()}
  ctx.fillStyle='#ffd23a';ctx.beginPath();ctx.ellipse(0,-6,9,6,0,0,7);ctx.fill();
  ctx.restore();
}
function omikuji(res,k){
  const s=Math.min(1,k*4);ctx.save();ctx.translate(200,LCD.y+LCD.h/2);ctx.scale(s,s);ctx.rotate((1-s)*.6);
  ctx.fillStyle='#fffaf0';ctx.strokeStyle='#c01020';ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-30,-46,60,92,4);ctx.fill();ctx.stroke();
  ctx.fillStyle='#c01020';ctx.fillRect(-30,-46,60,18);T('おみくじ',0,-37,10,'#fff');
  const col=res==='大吉'?'#d00000':res==='中吉'?'#d06000':'#333';
  if(res.length===2){T(res[0],0,-5,24,col);T(res[1],0,24,24,col)}else T(res,0,10,34,col);
  ctx.restore()}
function pochiFall(tt){for(let i=0;i<9;i++){const ph=(tt-.1)*1.3-i*.07;if(ph<0||ph>1.2)continue;
  const x=LCD.x+14+(i*41)%(LCD.w-28),y=LCD.y-24+ph*(LCD.h+48);ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(ph*6+i)*.5);
  ctx.fillStyle='#e01b24';ctx.fillRect(-8,-11,16,22);ctx.fillStyle='#ffd23a';ctx.fillRect(-8,-4,16,3);T('寿',0,5,7,'#ffd23a');ctx.restore()}}
function drawNextPreview(spin) {
  const {x, y, w, h} = LCD;
  const cx = x + w / 2, cy = y + h / 2;
  const {start, openingDuration, titleDuration} = NEXT_PREVIEW_TIMING;
  const elapsed = spin.t - start;
  ctx.fillStyle = '#000';
  ctx.fillRect(x, y, w, h);

  if (elapsed < openingDuration) {
    T('予告', cx, cy, 60, '#fff');
    return;
  }

  if (spin.t >= spin.previewEnd - titleDuration) {
    T(spin.h.preview.title, cx, cy, 21, '#fff');
    return;
  }

  const motionTime = elapsed - openingDuration;
  const side = Math.sin(motionTime * Math.PI / 1.15);
  const roar = Math.max(0, (Math.abs(side) - .72) / .28);
  const strong = spin.h.preview === NEXT_PREVIEWS.strong;
  ctx.fillStyle = strong ? '#360b09' : '#152b28';
  ctx.fillRect(x, y, w, h);
  rays(cx, cy, 12, motionTime * .4, strong ? 'rgba(255,188,70,.22)' : 'rgba(170,235,220,.12)');
  const headX = cx + side * 32 + Math.sin(motionTime * 50) * roar * 2;
  shishi(headX, cy - 2, .76 + roar * .12, roar);
}

function drawPseudo(s){
  const L=LCD,next=s.chain+1,c=next===3?'#ff5050':'#65ffad';
  // 中図柄を「続」に置き換え、仮停止から再始動を予告する。
  ctx.fillStyle='#091a25';ctx.fillRect(180,L.y+28,40,57);
  T('続',200,L.y+56,36,c,'#001319',5);
  if(s.t<s.T3+.25)return;
  ctx.fillStyle='rgba(6,10,24,.92)';ctx.fillRect(L.x,L.y+17,L.w,L.h-33);
  rays(200,L.y+56,12,G.time*(next===3?1.5:1),'rgba(255,230,140,.16)');
  const k=1+.04*Math.sin(G.time*18);
  ctx.save();ctx.translate(200,L.y+49);ctx.scale(k,k);
  T('継続！',0,0,31,c,'#001319',6);ctx.restore();
  T(`疑似${next}連へ`,200,L.y+81,17,'#fff','#001319',4);
}
function drawRevival(s){
  const L=LCD;
  if(!s.revived){
    ctx.fillStyle='#000';ctx.fillRect(L.x,L.y,L.w,L.h);
    T('・・・',200,L.y+L.h/2,16,'#777');return;
  }
  ctx.fillStyle='#750817';ctx.fillRect(L.x,L.y,L.w,L.h);
  rays(200,L.y+55,16,G.time*1.4,'rgba(255,215,60,.5)');
  const k=1+.05*Math.sin(G.time*20);
  ctx.save();ctx.translate(200,L.y+33);ctx.scale(k,k);
  T('復活！！',0,0,29,'#fff4a0','#c00000',6);ctx.restore();
  for(let i=0;i<3;i++)digit(s.h.nums[i],L.x+L.w*(1/6+i/3),L.y+76,38,1,s.h.redSeven);
}
function drawGroupPreview(spin) {
  // 通常変動でも短縮変動でも、左図柄が止まる直前に最後の一体が抜ける。
  const progress = spin.t / GROUP_PREVIEW.duration;
  if (progress >= 1) return;

  groupSprites.forEach(([name, offset, centerY, width], index) => {
    const image = groupImages[name];
    if (!image.naturalWidth) return;
    const x = LCD.x + LCD.w + offset - progress * groupTravel;
    if (x >= LCD.x + LCD.w || x + width <= LCD.x) return;

    const height = width * image.naturalHeight / image.naturalWidth;
    const sway = Math.sin(progress * Math.PI * 3 + index) * 3;
    ctx.drawImage(image, x, LCD.y + centerY - height / 2 + sway, width, height);
  });
}

function drawLCD(){
  const L=LCD,s=G.spin,j=G.jp,t=G.time;
  ctx.save();ctx.beginPath();ctx.roundRect(L.x,L.y,L.w,L.h,8);ctx.clip();
  const h=s&&s.h,inSP=s&&s.F===0&&s.final&&h.sp&&s.t>=s.T2+1,frz=s&&s.t<s.F;
  if (s && s.previewEnd !== null && s.t >= NEXT_PREVIEW_TIMING.start && s.t < s.previewEnd) {
    drawNextPreview(s);
    ctx.restore();
    return;
  }
  if(j){ctx.fillStyle=Math.floor(t*6)%2?'#a00010':'#d0101c';ctx.fillRect(L.x,L.y,L.w,L.h);rays(200,142,16,t*1.5,'rgba(255,215,60,.35)')}
  else if(frz){ctx.fillStyle='#000';ctx.fillRect(L.x,L.y,L.w,L.h)}
  else if(inSP){const g=ctx.createLinearGradient(0,L.y,0,L.y+L.h);g.addColorStop(0,'#2a0004');g.addColorStop(1,'#8a0010');ctx.fillStyle=g;ctx.fillRect(L.x,L.y,L.w,L.h);
    rays(200,L.y+L.h,14,t*.6,'rgba(255,200,60,.18)');
    let op=Math.abs(Math.sin(t*5))*.5;if(s.pushed&&s.t>=s.T3)op=s.showWin?1:0;else if(G.push)op=.15;
    shishi(200,L.y+L.h-30,.9,op)}
  else if(G.rush>0){ctx.fillStyle='#b0101a';ctx.fillRect(L.x,L.y,L.w,L.h);rays(200,142,14,t*.8,'rgba(255,215,80,.28)')}
  else{const g=ctx.createLinearGradient(0,L.y,0,L.y+L.h);g.addColorStop(0,'#0b1640');g.addColorStop(1,'#24448a');ctx.fillStyle=g;ctx.fillRect(L.x,L.y,L.w,L.h);
    ctx.fillStyle='rgba(255,255,255,.6)';for(let i=0;i<14;i++){const a=.3+.3*Math.sin(t*2+i);ctx.globalAlpha=a;ctx.fillRect(L.x+(i*53)%L.w,L.y+(i*31)%L.h,1.5,1.5)}ctx.globalAlpha=1}
  if(j)drawJP(j);
  else if(!frz){
    if(inSP){
      digit(digitOf(reelPos(0,s)),L.x+18,L.y+20,22,1,redSevenReel(0,s));digit(digitOf(reelPos(2,s)),L.x+L.w-18,L.y+20,22,1,redSevenReel(2,s));
      ctx.save();ctx.beginPath();ctx.rect(L.x+40,L.y+14,L.w-80,74);ctx.clip();reel(200,L.y+50,64,56,reelPos(1,s),bnc(1,s),redSevenReel(1,s));ctx.restore();
      const st=s.t-s.T2-1;
      if(st<1.4)T('獅子舞リーチ',200,L.y+L.h-14,17,'#ffd23a','#5a0000',5);
      if(G.push){const k=1+.12*Math.sin(t*25);ctx.save();ctx.translate(200,L.y+L.h/2+6);ctx.scale(k,k);T('PUSH!',0,0,34,'#ffe600','#d00000',8);ctx.restore();T('ボタンを押せ！',200,L.y+L.h-12,12,'#fff','#000',4)}
      else if(s.pushed&&s.t<s.T3){if(s.showWin){ctx.fillStyle='rgba(255,215,0,.9)';ctx.fillRect(L.x,L.y,L.w,L.h);T('大吉',200,L.y+L.h/2,56,'#d00000','#fff',8)}else T('吉',200,L.y+L.h/2+10,40,'#ddd','#333',6)}
      else if(s.t>=s.T3){if(s.showWin)T('大当たり！',200,L.y+L.h-14,20,'#ffe600','#d00000',6);else T('残念…',200,L.y+L.h-14,16,'#bbb','#000',4)}
    }else{
      if(s&&s.chain===1&&h.groupPreview)drawGroupPreview(s);
      const reach=s&&s.reach&&s.t>=s.T2&&s.t<s.T3;
      for(let i=0;i<3;i++){const cx=L.x+L.w*(1/6+i/3),x0=L.x+i*L.w/3+3;
        ctx.save();ctx.beginPath();ctx.roundRect(x0,L.y+16,L.w/3-6,L.h-36,6);
        ctx.fillStyle=reach&&i===1?`rgba(255,40,40,${.35+.25*Math.sin(t*14)})`:'rgba(0,0,0,.28)';ctx.fill();ctx.clip();
        let sz=46;if(reach&&i!==1)sz=46+Math.sin(t*12)*2;
        reel(cx,L.y+56,52,sz,reelPos(i,s),bnc(i,s),redSevenReel(i,s));ctx.restore()}
      if(s&&s.reach&&s.t>=s.T2&&s.t<s.T2+1.3&&Math.floor(t*8)%2===0)T('リーチ！',200,L.y+30,24,'#ff2020','#fff6b0',6);
      if(s&&s.final&&!s.showWin&&h.reach&&!h.sp&&s.t>=s.T3)T('はずれ',200,L.y+30,13,'#ccc','#000',3);
      if(s&&s.chain===1&&!h.freeze&&!h.preview){const tt=s.t-s.F;if(h.pochi&&tt>.1&&tt<1.6)pochiFall(tt);if(h.omi&&tt>.2&&tt<1.7)omikuji(h.omi,tt-.2)}
      if(!s&&!G.rush)T('おとしだま',200,L.y+10,9,'#ffd75a');
    }
    if(s&&!s.final&&s.t>=s.T3)drawPseudo(s);
    if(s&&s.reviveAt!==null&&s.t>=s.T3+REVIVAL.blackoutDelay)drawRevival(s);
  }
  if(!j){
    T('回転 '+G.sinceHit,L.x+24,L.y+9,8,'#fff');
    if(s&&s.chain>1)T(`疑似${s.chain}連`,200,L.y+9,10,s.chain===3?'#ff6060':'#65ffad','#000',2);
    if(G.rush>0||(s&&s.inRush)){ctx.fillStyle='#ffd23a';ctx.beginPath();ctx.roundRect(L.x+L.w-64,L.y+3,60,12,6);ctx.fill();T('RUSH 残り'+G.rush,L.x+L.w-34,L.y+9.5,8,'#a00000')}
    const y=L.y+L.h-9;ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(L.x,y-7,L.w,14);
    if(s){ctx.fillStyle=HOLDC[h.color];ctx.beginPath();ctx.arc(L.x+20,y,5.5,0,7);ctx.fill()}
    for(let i=0;i<4;i++){const x=200-24+i*16,hd=G.holds[i];ctx.beginPath();ctx.arc(x,y,4.5,0,7);
      if(hd){ctx.fillStyle=HOLDC[hd.color];if(hd.color===4){ctx.shadowColor='#ffd700';ctx.shadowBlur=8}ctx.fill();ctx.shadowBlur=0}else{ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1;ctx.stroke()}}
  }
  if(G.banner){const b=G.banner,a=Math.min(1,b.t*5,(2.4-b.t)*3);ctx.globalAlpha=a;ctx.fillStyle='rgba(0,0,0,.7)';ctx.fillRect(L.x,L.y+L.h/2-16,L.w,32);T(b.txt,200,L.y+L.h/2,16,b.c,'#000',4);ctx.globalAlpha=1}
  ctx.restore();
  const gl=ctx.createLinearGradient(L.x,L.y,L.x+L.w,L.y+L.h);gl.addColorStop(0,'rgba(255,255,255,.13)');gl.addColorStop(.4,'rgba(255,255,255,0)');ctx.fillStyle=gl;ctx.beginPath();ctx.roundRect(L.x,L.y,L.w,L.h,8);ctx.fill();
}
function drawJP(j){
  const L=LCD,t=G.time;
  if(j.ph==='intro'){const k=Math.min(1,j.t*3);ctx.save();ctx.translate(200,L.y+30);ctx.scale(k,k);
    if(G.chain>1){T(G.chain+'連チャン',0,-2,26+Math.sin(t*18)*2,`hsl(${(t*400)%360},100%,60%)`,'#000',7)}else T('大当たり',0,0,30,'#ffe600','#d00000',7);ctx.restore();
    for(let i=0;i<3;i++)digit(digitOf(G.prev[i]),L.x+L.w*(1/6+i/3),L.y+72,40,1,j.redSeven);
    if(j.redSeven||j.t>1)T(j.redSeven?'10R＋RUSH確定':j.kaku?'確変！RUSH確定':'通常 5R',200,L.y+L.h-14,j.redSeven?13:15,j.kaku?'#ffe600':'#fff','#000',5)}
  else if(j.ph==='end'){T('TOTAL',200,L.y+22,14,'#fff','#000',4);T(yen(j.shown),200,L.y+54,30+(j.shown<j.pay?Math.sin(t*40):0),'#ffe600','#7a0000',7);
    if(j.kaku){const k=1+.06*Math.sin(t*14);ctx.save();ctx.translate(200,L.y+90);ctx.scale(k,k);T('おとしだまRUSH',0,0,17,'#fff','#d00000',6);T('突入！！',0,18,14,'#ffe600','#000',4);ctx.restore()}
    else T('おつかれさま',200,L.y+92,15,'#fff','#000',4)}
  else{T(`ROUND ${j.rd}/${j.N}`,200,L.y+18,15,'#fff','#000',4);T(yen(j.shown),200,L.y+52,28,'#ffe600','#7a0000',7);
    for(let i=0;i<ATT_MAX;i++){ctx.fillStyle=i<j.cnt?'#ffe600':'rgba(0,0,0,.45)';ctx.beginPath();ctx.roundRect(200-55+i*11,L.y+76,9,9,2);ctx.fill()}
    if(j.ph==='open'&&Math.floor(t*4)%2===0)T('打ち続けて！ ▼',200,L.y+L.h-14,13,'#fff','#d00000',4);
    if(j.ph==='iv')T('NEXT ROUND',200,L.y+L.h-14,12,'#ffe600','#000',4)}
}
function drawAtt(){
  if(attOpen()){const a=.3+.25*Math.sin(G.time*14);ctx.fillStyle=`rgba(255,220,60,${a})`;ctx.beginPath();ctx.roundRect(ATT.x-6,ATT.y-12,ATT.w+12,24,6);ctx.fill();
    ctx.fillStyle='#1a0204';ctx.fillRect(ATT.x,ATT.y-3,ATT.w,10);
    ctx.fillStyle='#e0202a';ctx.beginPath();ctx.moveTo(ATT.x,ATT.y+7);ctx.lineTo(ATT.x+ATT.w,ATT.y+7);ctx.lineTo(ATT.x+ATT.w-8,ATT.y+14);ctx.lineTo(ATT.x+8,ATT.y+14);ctx.fill()}
  else{ctx.fillStyle='#e0202a';ctx.beginPath();ctx.roundRect(ATT.x,ATT.y,ATT.w,ATT.h,3);ctx.fill();ctx.strokeStyle='#ffe08a';ctx.lineWidth=1.2;ctx.stroke()}
}
function drawFujiRainbow() {
  const jackpotIntro = G.jp?.ph === 'intro' && G.jp.rainbow;
  if (G.state !== 'play' || !(G.spin?.h.rainbow || jackpotIntro)) return;

  const sweep = (G.time % FUJI_RAINBOW.sweepDuration) / FUJI_RAINBOW.sweepDuration;
  const hue = (G.time * 85) % 360;
  ctx.save();
  ctx.beginPath();ctx.arc(CX,CY,R,0,Math.PI*2);ctx.clip();
  traceFuji(ctx);ctx.clip();

  const spectrum = ctx.createLinearGradient(106, 356, 301, 414);
  for (let band = 0; band <= 6; band++) {
    spectrum.addColorStop(band / 6, `hsl(${band * 60 + hue}, 100%, 64%)`);
  }
  ctx.globalAlpha = .87;
  ctx.fillStyle = spectrum;ctx.fillRect(20, 330, 360, 102);

  const glintX = 45 + sweep * 310;
  const glint = ctx.createLinearGradient(glintX - 28, 0, glintX + 28, 0);
  glint.addColorStop(0, 'transparent');glint.addColorStop(.5, '#fff');glint.addColorStop(1, 'transparent');
  ctx.globalAlpha = .4;
  ctx.fillStyle = glint;ctx.fillRect(20, 330, 360, 102);
  paintFujiSnow(ctx);

  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#fff9e6';ctx.lineWidth = 2.5;traceFuji(ctx);ctx.stroke();
  paintAttackerFrame(ctx);
  paintDrain(ctx);
  ctx.restore();
}
function drawFanDrop(){
  if(G.state!=='play'||!fanImage.naturalWidth)return;
  const hold=G.holds.find(item=>item.fanAt!==undefined);
  if(!hold)return;

  const elapsed=G.time-hold.fanAt;
  const startY=CY-R-14;
  const fall=Math.min(1,elapsed/FAN_DROP.fallTime);
  const rising=hold.fanExitAt!==undefined&&G.time>=hold.fanExitAt;
  let pivotY=startY+(CY-startY)*fall*fall;
  let angle=Math.max(0,elapsed-FAN_DROP.fallTime-FAN_DROP.restTime)/FAN_DROP.turnTime*Math.PI*2;
  if(rising){
    const rise=(G.time-hold.fanExitAt)/FAN_DROP.riseTime;
    if(rise>=1)return;
    pivotY=CY+(startY-CY)*rise*rise*(3-2*rise);
    angle=0;
  }
  // 透明な余白を除いて描画し、素材の白い留め具を回転軸にする。
  const scale=FAN_DROP.width/1642;
  ctx.save();
  ctx.beginPath();ctx.arc(CX,CY,R,0,Math.PI*2);ctx.clip();
  ctx.translate(CX,pivotY);ctx.rotate(angle);
  ctx.drawImage(fanImage,13,202,1642,1116,-820*scale,-1033*scale,FAN_DROP.width,1116*scale);
  ctx.restore();
}
function render(){
  if(!bg)makeBG();if(!ballSpr)makeBall();
  ctx.setTransform(DPR,0,0,DPR,0,0);
  if(G.shake>0)ctx.translate(rnd(-3,3)*G.shake,rnd(-3,3)*G.shake);
  ctx.drawImage(bg,0,0,W,H);
  drawFujiRainbow();
  drawLCD();drawAtt();
  if(G.hf>0){ctx.fillStyle=`rgba(255,240,120,${G.hf*2})`;ctx.beginPath();ctx.arc(HESO.x,HESO.y+6,14,0,7);ctx.fill()}
  for(const w of G.warps){ctx.fillStyle=`rgba(180,240,255,${.9-w.t})`;ctx.beginPath();ctx.arc(FRAME.x+6+w.t*140,FRAME.y+FRAME.h-6,3,0,7);ctx.fill()}
  const bs=BR*2+2;for(const b of G.balls)ctx.drawImage(ballSpr,b.x-bs/2,b.y-bs/2,bs,bs);
  for(const p of G.parts){ctx.save();ctx.translate(p.x,p.y);ctx.globalAlpha=Math.min(1,p.l);
    if(p.c==='coin'){ctx.scale(Math.cos(p.r),1);ctx.fillStyle='#ffd23a';ctx.beginPath();ctx.arc(0,0,p.s,0,7);ctx.fill();ctx.strokeStyle='#a87000';ctx.lineWidth=1;ctx.stroke();ctx.fillStyle='#7a0f16';ctx.beginPath();ctx.arc(0,0,p.s*.32,0,7);ctx.fill()}
    else{ctx.rotate(p.r);ctx.scale(1,Math.cos(p.r*1.7));ctx.fillStyle=p.c;ctx.fillRect(-p.s/2,-p.s/4,p.s,p.s/2)}ctx.restore()}
  for(const p of G.pops){const a=Math.min(1,(.9-p.t)*3),k=p.big?1+Math.max(0,.25-p.t)*2:1;ctx.globalAlpha=a;ctx.save();ctx.translate(p.x,p.y);ctx.scale(k,k);T(p.txt,0,0,p.big?14:10,p.c,'#3a0000',p.big?4:3);ctx.restore()}
  ctx.globalAlpha=1;
  if(G.rainbow>0){ctx.globalAlpha=Math.min(.32,G.rainbow*.2);ctx.fillStyle=`hsl(${(G.time*540)%360},100%,60%)`;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1}
  if(G.flash>0){ctx.globalAlpha=G.flash*.6;ctx.fillStyle=G.flashC;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1}
  drawFanDrop();
}

