/* =========================================================
   ranking.js — ランキング（リアルタイム）
   claude.ai の共有ページでは参加者みんなの記録を共有(db)。
   プレイ中も数秒ごとに所持金を送るので、順位がその場で動く。
   ファイルを直接開いたときなどは、この端末内(localStorage)に保存。
   記録 = ゲーム終了時の所持金（自己ベスト）
   ========================================================= */
const cleanName=s=>String(s??'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,10)||'名無し';
const LIVE_MS=45000;      // 最後の送信からこの時間内なら「プレイ中」
const SYNC_MIN=8000;      // 変化があるときの送信間隔
const SYNC_KEEP=20000;
const QUERY_N=100;        // 読み込む人数（50人テストで30人では足りなかったため）    // 変化がなくても「プレイ中」を保つための送信間隔

const RK={
  mode:'local',db:null,uid:null,rows:[],loaded:false,note:'',canWrite:true,lastAt:0,
  KEY:'otoshidama-rank',
  mine:null,startBest:0,sentKey:'',lastSync:0,busy:false,
  run:null,      // プレイ中の {name,best,jp,cur}
  prevRank:0,stripT:0,flashT:0,

  local(){try{const a=JSON.parse(localStorage.getItem(this.KEY)||'[]');return Array.isArray(a)?a.filter(r=>r&&typeof r.best==='number').map(r=>({...r,name:cleanName(r.name)})):[]}catch(e){return[]}},
  saveLocal(a){try{localStorage.setItem(this.KEY,JSON.stringify(a))}catch(e){}},
  isLive(r){return r.live>0&&Date.now()-r.live<LIVE_MS},

  async init(){
    this.render();
    const c=window.claude;if(!c||typeof c.use!=='function')return;
    let db=null,user=null;
    try{[db,user]=await Promise.all([c.use('db'),c.use('user')])}catch(e){}
    let uid=null;try{uid=user?await user.id():null}catch(e){}
    if(!db||!uid)return;
    this.db=db;this.uid=uid;this.mode='shared';this.note='読み込み中…';
    try{if(await user.can('data.write')===false)this.canWrite=false}catch(e){}
    const timer=setTimeout(()=>{if(!this.loaded){this.note='ランキングにまだ接続できません';this.render()}},10000);
    db.collection('scores').orderBy('best','desc').limit(QUERY_N).onSnapshot(s=>{
      this.rows=s.docs.map(d=>{const v=d.data()||{};return{id:d.id,name:cleanName(v.name),best:Math.max(0,+v.best||0),jp:Math.max(0,+v.jp||0),cur:Math.max(0,+v.cur||0),live:+v.live||0}});
      if(!s.metadata.fromCache){this.loaded=true;clearTimeout(timer);if(this.note==='読み込み中…'||this.note.startsWith('ランキングにまだ'))this.note=''}
      this.render();
    },()=>{clearTimeout(timer);this.note='ランキングを読み込めませんでした';this.render()});
    this.loadMine();
    this.render();
    // 「プレイ中」の印は時間で消えるので、ときどき描き直す
    setInterval(()=>{if(!$('#rankOv').hidden)this.render()},5000);
  },

  // 自分の保存済み記録（最初に一度だけ読む）
  async loadMine(){
    if(this.mine)return this.mine;
    try{const s=await this.db.doc('scores/'+this.uid).get(),v=s.exists?(s.data()||{}):{};
      this.mine={best:Math.max(0,+v.best||0),jp:+v.jp||0,at:+v.at||0}}catch(e){return null}
    return this.mine;
  },

  // 自分の記録を書く。best は自己ベストを下回らない
  async write(live){
    const m=await this.loadMine();if(!m)throw{code:'unavailable'};
    const r=this.run;let best=m.best,jp=m.jp,at=m.at;
    if(r.best>best){best=r.best;jp=r.jp;at=Date.now()}
    const key=JSON.stringify([r.name,best,jp,r.cur,!!live]);
    if(live&&key===this.sentKey&&Date.now()-this.lastSync<SYNC_KEEP)return;
    this.lastSync=Date.now();
    await this.db.doc('scores/'+this.uid).set({name:r.name,best,jp,at,cur:r.cur,live:live?Date.now():0});
    this.sentKey=key;Object.assign(m,{best,jp,at});
  },
  fail(e){
    if(e&&e.code==='invalid_argument')this.canWrite=false;
    this.note=e&&e.code==='quota_exceeded'?'ランキングがいっぱいで登録できませんでした':'ランキングに登録できませんでした';
    this.render();
  },
  get sharing(){return this.mode==='shared'&&this.canWrite},

  // ゲーム開始時
  async start(name){
    this.run={name:cleanName(name),best:0,jp:0,cur:START_MONEY};
    this.prevRank=0;this.lastSync=0;this.sentKey='';
    this.startBest=this.mode==='shared'?((await this.loadMine())||{best:0}).best:0;
  },

  // 毎フレーム呼ぶ。プレイ中は所持金を間引いて送る（デバッグプレイは送らない）
  tick(g){
    if(g.state==='play'&&this.run&&!g.debug){
      Object.assign(this.run,{best:g.money,jp:g.jpN,cur:g.money});
      const now=Date.now();
      if(this.sharing&&!this.busy&&now-this.lastSync>=SYNC_MIN){
        this.busy=true;this.write(true).catch(e=>this.fail(e)).finally(()=>{this.busy=false});
      }
    }
    if(performance.now()-this.stripT>400){this.stripT=performance.now();this.strip(g)}
  },

  // ページを閉じるとき：プレイ中の印を消す（届かなくても45秒で自然に消える）
  leave(){if(this.sharing&&this.run&&this.mine)this.write(false).catch(()=>{})},

  // 今のプレイ（または自己ベスト）を全体に並べたときの順位
  myScore(){const r=this.run;return Math.max(r?r.best:0,this.mode==='shared'?(this.mine?this.mine.best:0):0)},
  rankOf(score){
    if(this.mode==='shared')return this.rows.filter(r=>r.id!==this.uid&&r.best>score).length+1;
    return this.local().filter(r=>r.best>score).length+1;
  },

  // ゲーム終了時に呼ぶ。戻り値 {rank, newBest, shared}
  async submit(name,best,jp,cur){
    name=cleanName(name);const at=Date.now();this.lastAt=at;
    this.run={name,best,jp,cur};
    const loc=this.local();loc.push({name,best,jp,at});loc.sort((a,b)=>b.best-a.best||a.at-b.at);
    const top=loc.slice(0,20);this.saveLocal(top);
    let res={rank:top.findIndex(r=>r.at===at)+1||null,newBest:true,shared:false};
    if(this.sharing){
      while(this.busy)await new Promise(r=>setTimeout(r,50));
      try{
        await this.write(false);
        const my=Math.max(best,this.mine.best);
        res={rank:this.rankOf(my),newBest:best>this.startBest,shared:true};
      }catch(e){this.fail(e)}
    }
    this.run=null;this.render();return res;
  },

  /* ---------- 画面上部のライブ表示 ---------- */
  strip(g){
    const el=$('#live');if(!el)return;
    const shared=this.mode==='shared',play=g.state==='play'&&this.run;
    const now=Date.now(),others=shared?this.rows.filter(r=>r.id!==this.uid):[];
    const liveN=others.filter(r=>this.isLive(r)).length+(play&&shared?1:0);
    const score=this.myScore(),has=play||score>0;
    const rank=has?this.rankOf(score):0;
    const full=shared&&this.rows.length>=QUERY_N&&rank>QUERY_N;
    // 表示テキスト
    const tag=shared?(liveN?`${liveN}人プレイ中`:'みんな'):'この端末';
    const me=!has?'まだ記録なし':full?'あなた 圏外':`あなた ${rank}位`;
    let top='';
    const list=shared?this.rows:this.local();
    if(has&&rank===1){
      const second=list.find(r=>shared?r.id!==this.uid:true);
      top=second?`2位まで +${yen(Math.max(0,score-second.best))}`:'トップ！';
    }else if(has){
      const above=list.filter(r=>(shared?r.id!==this.uid:true)&&r.best>score).pop();
      top=above?`${rank-1}位 ${above.name}まで ${yen(above.best-score)}`:'';
    }else if(list[0])top=`1位 ${list[0].name} ${yen(list[0].best)}`;
    this.board();
    const mc=has&&!full&&rank<=3?'me r'+rank:'me',meEl=$('#lvMe');if(meEl&&meEl.className!==mc)meEl.className=mc;
    setText('#lvTag',tag);setText('#lvMe',(has&&!full&&rank<=3?['👑 ','🥈 ','🥉 '][rank-1]:'')+me);setText('#lvTop',top);
    el.classList.toggle('on',shared&&liveN>0);
    // 順位が動いたら光らせる
    if(play&&rank&&!full){
      if(this.prevRank&&rank!==this.prevRank){
        const up=rank<this.prevRank;el.classList.remove('up','dn');void el.offsetWidth;el.classList.add(up?'up':'dn');
        clearTimeout(this.flashT);this.flashT=setTimeout(()=>el.classList.remove('up','dn'),1400);
        if(up){vib(25);if(rank<=3)banner(`ランキング ${rank}位に浮上！`,'#ffd700')}
      }
      this.prevRank=rank;
    }
  },

  /* ---------- 常時表示：流れる帯（スマホ）と横の一覧（PC） ---------- */
  boardKey:'',
  board(){
    const shared=this.mode==='shared',rows=(shared?this.rows:this.local()).slice(0,20);
    const all=shared?this.rows:this.local(),mi=all.findIndex(r=>shared?r.id===this.uid:r.at===this.lastAt),me=mi>=0?all[mi]:null;
    const key=JSON.stringify([shared,this.lastAt,mi,me&&[me.best,me.cur,me.live>0],rows.map(r=>[r.id||r.at,r.name,r.best,r.jp,shared&&this.isLive(r)?r.cur:-1])]);
    if(key===this.boardKey)return;this.boardKey=key;
    this.list($('#sideList'),10);
    setText('#sideTitle',shared?'みんなのランキング':'この端末のランキング');
    const tk=$('#tk');if(!tk)return;tk.textContent='';
    const one=()=>{const g=document.createElement('span');g.className='grp';
      if(!rows.length){const s=document.createElement('span');s.textContent=shared&&!this.loaded?'ランキング読み込み中…':'まだ記録がありません。最初の1位になろう！';g.append(s)}
      rows.forEach(r=>{const s=document.createElement('span'),live=shared&&this.isLive(r),i=all.filter(x=>x.best>r.best).length;
        s.className=['it',i<3?'r'+(i+1):'',(shared?r.id===this.uid:r.at===this.lastAt)?'me':'',live?'live':''].join(' ').trim();
        s.textContent=`${i+1}位 ${r.name} ${yen(r.best)}${live?'（いま'+yen(r.cur)+'）':''}`;g.append(s)});
      return g};
    tk.append(one(),one());
    // 文字数に合わせて流れる速さをそろえる（1秒に約50px）
    // 中身が変わっても流れている位置は飛ばさない
    requestAnimationFrame(()=>{
      const d=Math.max(8,tk.scrollWidth/2/50),anim=()=>tk.getAnimations?tk.getAnimations()[0]:null;
      let a=anim(),p=0;if(a&&this.tkDur)p=((+a.currentTime||0)/1000%this.tkDur)/this.tkDur;
      tk.style.animationDuration=d+'s';this.tkDur=d;
      a=anim();if(a)a.currentTime=p*d*1000;
    });
  },

  list(el,n){
    if(!el)return;el.textContent='';
    const shared=this.mode==='shared',all=shared?this.rows:this.local(),rows=all.slice(0,n);
    if(!rows.length){const li=document.createElement('li');li.className='empty';li.textContent=shared&&!this.loaded?'読み込み中…':'まだ記録がありません';el.append(li);return}
    const isMe=r=>shared?r.id===this.uid:r.at===this.lastAt;
    const row=r=>{
      const li=document.createElement('li'),live=shared&&this.isLive(r),i=all.filter(x=>x.best>r.best).length;
      li.className=[i<3?'r'+(i+1):'',isMe(r)?'me':'',live?'live':''].join(' ').trim();
      const cells=[['rk',i+1],['nm',r.name],['sc',yen(r.best)],['jp',live?'いま'+yen(r.cur):'大当り'+r.jp]];
      for(const [c,t] of cells){const s=document.createElement('span');s.className=c;s.textContent=t;li.append(s)}
      el.append(li);
    };
    rows.forEach(r=>row(r));
    // 自分が表示範囲より下なら、「…」のあとに自分の行を足す
    const mi=all.findIndex(isMe);
    if(mi>=n){const g=document.createElement('li');g.className='gap';g.textContent='…';el.append(g);row(all[mi])}
  },
  render(){
    const t=$('#rankTitle');if(!t)return;
    const shared=this.mode==='shared';
    t.textContent=shared?'みんなのランキング':'この端末のランキング';
    $('#rankNote').textContent=this.note||(shared
      ?(this.canWrite?'ランキングはゲーム終了時の所持金です。プレイ中の人は●印と今の所持金が出ます。ニックネームと記録は、このページを開ける人全員に表示されます':'ランキングはゲーム終了時の所持金です。閲覧のみの権限なので、記録は登録されません')
      :'ゲーム終了時の所持金ランキングです。claude.ai の共有ページで開くと、みんなとリアルタイムで競えます');
    this.list($('#rankList'),20);this.list($('#overRank'),5);
    this.boardKey='';this.board();
  }
};
const setTextC={};
function setText(id,v){if(setTextC[id]!==v){setTextC[id]=v;const e=$(id);if(e)e.textContent=v}}
RK.init();
