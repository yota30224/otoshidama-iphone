/* =========================================================
   board.js — 盤面と物理
   釘・レール・入賞口の配置と、玉の動き(物理演算)
   ========================================================= */
/* ---------- 釘 ---------- */
const nails=[],add=(x,y)=>nails.push({x,y});
for(let j=0,y=82;y<=190;y+=14,j++)for(let x=34+(j%2)*8;x<=100;x+=16)if(dC(x,y)<IN_R-14)add(x,y);
for(let j=0,y=82;y<=190;y+=14,j++)for(let x=366-(j%2)*8;x>=300;x-=16)if(dC(x,y)<R-13)add(x,y);
const SEGS=[];
const seg=(x1,y1,x2,y2,parts)=>{for(const [a,b] of parts){SEGS.push({x1:x1+(x2-x1)*a,y1:y1+(y2-y1)*a,x2:x1+(x2-x1)*b,y2:y1+(y2-y1)*b});SEGS.push({x1:400-(x1+(x2-x1)*a),y1:y1+(y2-y1)*a,x2:400-(x1+(x2-x1)*b),y2:y1+(y2-y1)*b})}};
seg(56,214,182,238,FUNNEL_GAP);
add(191,249);add(209,249);
POCK.forEach(p=>{add(p.x-9,p.y-1);add(p.x+9,p.y-1)});
seg(28,306,148,336,[[0,1]]);
const guideY=x=>306+(Math.min(x,400-x)-28)*30/120;
for(let j=0,y=266;y<=320;y+=14,j++)for(let x=30+(j%2)*9;x<=370;x+=18){
  if(dC(x,y)>(x<200?IN_R-14:R-13))continue;
  if(y>guideY(x)-12)continue;
  if(Math.abs(x-200)<26&&y<280)continue;
  if(x>140&&x<260&&y>312)continue;
  if(POCK.some(p=>Math.hypot(x-p.x,y-p.y)<23))continue;
  add(x,y);
}
const rail=[];
for(let a=118;a<=228;a+=2.2)rail.push({x:CX+Math.cos(a*D2R)*IN_R,y:CY+Math.sin(a*D2R)*IN_R});
const GRID={},gk=(i,j)=>(i+4)*100+j+4;
for(const n of nails.concat(rail)){const k=gk(n.x/16|0,n.y/16|0);(GRID[k]||(GRID[k]=[])).push(n)}
const RECTS=[FRAME,{x:191,y:258,w:18,h:10,r:3},...POCK.map(p=>({x:p.x-8,y:p.y+9,w:16,h:8,r:3}))];

/* ---------- 物理 ---------- */
let simAtt=null;
const attOpen=()=>simAtt!==null?simAtt:!!(G.jp&&G.jp.ph==='open');
function newBall(){return{rail:true,a:150*D2R,aE:rnd(LAUNCH.a0,LAUNCH.a1)*D2R,w:3.9,vE:rnd(LAUNCH.v0,LAUNCH.v1),x:0,y:0,vx:0,vy:0,still:0}}
const WARP=[122,134];
function stageBall(){return{rail:false,x:200+rnd(-24,24),y:219,vx:rnd(-30,30),vy:15,still:0}}
function hitRect(b,r,dt){
  const px=Math.max(r.x+r.r,Math.min(b.x,r.x+r.w-r.r)),py=Math.max(r.y+r.r,Math.min(b.y,r.y+r.h-r.r));
  let dx=b.x-px,dy=b.y-py,d=Math.hypot(dx,dy);const m=r.r+BR;if(d>=m)return;
  if(d<1e-6){dx=0;dy=-1;d=1}const nx=dx/d,ny=dy/d;b.x=px+nx*m;b.y=py+ny*m;
  const vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=(1+E_W)*vn*nx;b.vy-=(1+E_W)*vn*ny}
  if(ny<-.8)b.vx+=(b.x<r.x+r.w/2?-1:1)*300*dt;
}
function phys(b,dt,sim){
  if(b.rail){b.a+=b.w*dt;const ca=Math.cos(b.a),sa=Math.sin(b.a);b.x=CX+ca*RAIL_R;b.y=CY+sa*RAIL_R;
    if(b.a>=b.aE){b.rail=false;b.vx=-sa*b.vE;b.vy=ca*b.vE}return null}
  b.vy+=GRAV*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(b.y>402)return'out';
  if(Math.abs(b.x-HESO.x)<6&&b.y>HESO.y&&b.y<HESO.y+12)return'heso';
  for(const p of POCK)if(Math.abs(b.x-p.x)<6&&b.y>p.y&&b.y<p.y+12)return'pocket';
  const ao=attOpen();
  if(ao&&b.x>ATT.x&&b.x<ATT.x+ATT.w&&b.y>ATT.y-6&&b.y<ATT.y+8)return'att';
  if(b.x>102&&b.x<113&&b.y>WARP[0]&&b.y<WARP[1]){if(b.wp===undefined)b.wp=Math.random()<.5;if(b.wp)return'warp'}
  const dx=b.x-CX,dy=b.y-CY,d=Math.hypot(dx,dy);
  if(d>IN_R+2&&b.x<CX&&b.y>CY+Math.sin(228*D2R)*IN_R+6&&b.y<370&&b.vy>0)return'foul';
  if(d>R-BR){const nx=dx/d,ny=dy/d;b.x=CX+nx*(R-BR);b.y=CY+ny*(R-BR);const vn=b.vx*nx+b.vy*ny;if(vn>0){b.vx-=(1+E_W)*vn*nx;b.vy-=(1+E_W)*vn*ny}}
  const ci=b.x/16|0,cj=b.y/16|0,m=BR+NR,mm=m*m;
  for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){const L=GRID[gk(i,j)];if(!L)continue;
    for(const n of L){const ex=b.x-n.x,ey=b.y-n.y,d2=ex*ex+ey*ey;if(d2<mm&&d2>1e-6){
      const dd=Math.sqrt(d2),nx=ex/dd,ny=ey/dd;b.x=n.x+nx*m;b.y=n.y+ny*m;const vn=b.vx*nx+b.vy*ny;
      if(vn<0){b.vx-=(1+E_N)*vn*nx;b.vy-=(1+E_N)*vn*ny;b.vx=b.vx*.985+rnd(-6,6);b.vy*=.985;if(!sim&&vn<-70)S.clink()}}}}
  for(const r of RECTS)hitRect(b,r,dt);
  for(const g of SEGS){const ux=g.x2-g.x1,uy=g.y2-g.y1,l2=ux*ux+uy*uy,k=Math.max(0,Math.min(1,((b.x-g.x1)*ux+(b.y-g.y1)*uy)/l2)),
    qx=g.x1+ux*k,qy=g.y1+uy*k;let ex=b.x-qx,ey=b.y-qy,dd=Math.hypot(ex,ey);const m2=BR+1.5;
    if(dd<m2){if(dd<1e-6){ex=0;ey=-1;dd=1}const nx=ex/dd,ny=ey/dd;b.x=qx+nx*m2;b.y=qy+ny*m2;const vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=(1+E_W)*vn*nx;b.vy-=(1+E_W)*vn*ny;if(!sim&&vn<-90)S.clink()}}}
  const s2=b.vx*b.vx+b.vy*b.vy;
  if(s2>810000){const k=900/Math.sqrt(s2);b.vx*=k;b.vy*=k}
  if(s2<144){if((b.still+=dt)>2.5)return'out'}else b.still=0;
  return null;
}

