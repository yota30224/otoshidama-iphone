/* =========================================================
   sound.js — 音と振動
   効果音はWeb Audioで合成。BGM・復活の暗転音・次回予告はファイル再生。振動もここ
   ========================================================= */
const canVib=!!navigator.vibrate;
const vib=p=>{if(G.vib&&canVib)try{navigator.vibrate(p)}catch(e){}};

// 次回予告の音声。初回のユーザー操作(S.init)で読み込む。Audioが使えない環境では音なしで演出だけ進める。
let previewAudio = null, previewTracks = [], previewRate = 1, previewPrepared = false, previewTicket = 0;
function loadPreview() {
  if (previewAudio || typeof Audio !== 'function') return;
  try {
    previewAudio = new Audio('assets/next-preview.m4a');
    previewTracks = [previewAudio, new Audio('assets/next-preview-drum.mp3')];
    for (const track of previewTracks) { track.preload = 'auto'; track.playbackRate = previewRate; }
  } catch (e) { previewAudio = null; previewTracks = []; }
}

/* ---------- サウンド (WebAudioで合成) ---------- */
const S={c:null,m:null,lc:0,nb:null,blackoutAudio:null,audioTicket:0,
  fanAudio:null,fanAudioPrepared:false,fanAudioActive:false,fanAudioTicket:0,
  matchAudio:null,matchTicket:0,
  prepareMatch(){if(this.matchAudio||!G.snd||typeof Audio!=='function')return;
    try{const a=new Audio('audio/symbol-match.mp3');this.matchAudio=a;a.preload='auto';a.muted=true;a.volume=0;
      const ticket=++this.matchTicket,done=()=>{if(ticket!==this.matchTicket)return;
        a.pause();try{a.currentTime=0}catch(e){}a.volume=.6;a.muted=false};
      Promise.resolve(a.play()).then(done,done);
    }catch(e){this.matchAudio=null}},
  stopMatch(){this.matchTicket++;const a=this.matchAudio;if(!a)return;
    a.pause();try{a.currentTime=0}catch(e){}},
  match(){if(!G.snd)return;this.prepareMatch();const a=this.matchAudio;if(!a)return;
    this.stopMatch();a.muted=false;a.volume=.6;
    try{Promise.resolve(a.play()).catch(()=>{})}catch(e){}},
  bgmTracks:null,bgmKey:null,bgmJP:null,bgmPaused:false,
  prepareBgm(){
    if(!G.snd||typeof Audio!=='function')return;
    if(this.bgmTracks){
      // 自動再生が拒否された場合は、次のユーザー操作で再試行できるようにする。
      if(this.bgmKey&&this.bgmTracks[this.bgmKey]?.blocked){this.bgmKey=null;this.syncBgm(G,this.bgmPaused)}
      return;
    }
    this.bgmTracks={};
    for(const [key,src,volume] of [['normal','audio/bgm-normal.wav',.18],['jackpot','audio/bgm-jackpot.wav',.25]]){
      try{const audio=new Audio(src),track={audio,volume,ticket:0,blocked:false};
        this.bgmTracks[key]=track;audio.preload='auto';audio.loop=true;audio.muted=true;audio.volume=0;
        const ticket=++track.ticket,done=()=>{if(track.ticket!==ticket)return;
          audio.pause();try{audio.currentTime=0}catch(e){}audio.volume=volume;audio.muted=false};
        Promise.resolve(audio.play()).then(done,done);
      }catch(e){}
    }
  },
  stopBgm(reset=true){
    this.bgmKey=null;
    if(reset)this.bgmJP=null;
    for(const track of Object.values(this.bgmTracks||{})){
      track.ticket++;track.audio.pause();
      if(reset)try{track.audio.currentTime=0}catch(e){}
    }
  },
  syncBgm(g=G,paused=false){
    this.bgmPaused=paused;
    if(!this.bgmTracks)return;
    // 新しい大当たりは曲の先頭から。ラウンド間では再スタートさせない。
    if(g.jp!==this.bgmJP){
      this.bgmJP=g.jp;
      if(g.jp&&this.bgmTracks.jackpot){const track=this.bgmTracks.jackpot;
        track.ticket++;track.audio.pause();try{track.audio.currentTime=0}catch(e){}
        if(this.bgmKey==='jackpot')this.bgmKey=null;
      }
    }
    const s=g.spin,preview=this.previewActive||(s&&s.previewEnd!=null&&s.t>=NEXT_PREVIEW_TIMING.start&&s.t<s.previewEnd),
      blackout=s&&(s.F>0||(s.reviveAt!=null&&s.t>=s.T3+REVIVAL.blackoutDelay));
    let key=null;
    if(g.state==='play'&&g.snd&&!paused&&!preview&&!blackout){
      key=g.jp?(['open','iv'].includes(g.jp.ph)?'jackpot':null):'normal';
    }
    if(key&&this.bgmTracks[key]){
      const duck=key==='normal'&&s&&s.final&&s.h.sp&&s.t>=s.T2+1;
      this.bgmTracks[key].audio.volume=duck?.08:this.bgmTracks[key].volume;
    }
    if(key===this.bgmKey)return;
    this.stopBgm(false);this.bgmKey=key;
    const track=key&&this.bgmTracks[key];if(!track)return;
    const ticket=++track.ticket;track.blocked=false;track.audio.muted=false;
    const failed=()=>{if(ticket===track.ticket)track.blocked=true};
    try{Promise.resolve(track.audio.play()).catch(failed)}catch(e){failed()}
  },
  previewActive: false,
  preparePreview() {
    if (!G.snd || previewPrepared || this.previewActive) return;
    loadPreview();
    if (!previewTracks.length) return;
    previewPrepared = true;
    const ticket = ++previewTicket;
    for (const track of previewTracks) {
      // iPhoneではvolume=0だけに頼らず、初回タップ中にミュート再生する。
      track.muted = true;
      const done = () => { if (ticket !== previewTicket) return;
        track.pause(); try { track.currentTime = 0; } catch (e) {} track.muted = !G.snd; };
      const failed = () => { previewPrepared = false; done(); };
      try { Promise.resolve(track.play()).then(done, failed); } catch (e) { failed(); }
    }
  },
  playPreview() {
    if (G.state !== 'play') return;
    loadPreview();
    previewTicket++;this.previewActive = true;
    for (const track of previewTracks) {
      try { track.currentTime = 0; } catch (e) {}
      track.muted = !G.snd;
      Promise.resolve(track.play()).catch(() => {});
    }
  },
  stopPreview() {
    if (!this.previewActive) return;
    this.previewActive = false;
    for (const track of previewTracks) track.pause();
  },
  pausePreview(paused) {
    if (!this.previewActive) return;
    for (const track of previewTracks) {
      if (paused) track.pause();
      else if (!track.ended) Promise.resolve(track.play()).catch(() => {});
    }
  },
  previewDuration() {
    return previewAudio && Number.isFinite(previewAudio.duration) ? previewAudio.duration : NEXT_PREVIEW_TIMING.audioDuration;
  },
  previewTime() {
    if (!this.previewActive || !previewAudio || previewAudio.paused || previewAudio.ended || previewAudio.error) return null;
    return previewAudio.currentTime;
  },
  mutePreview(mute) { for (const track of previewTracks) track.muted = mute; },
  previewSpeed(speed) { previewRate = speed; for (const track of previewTracks) track.playbackRate = speed;
    if(this.fanAudio)this.fanAudio.playbackRate=speed; },
  init(){this.prepareBgm();this.prepareBlackout();this.prepareFanDrop();this.prepareMatch();this.preparePreview();if(this.c){if(['suspended','interrupted'].includes(this.c.state))try{Promise.resolve(this.c.resume()).catch(()=>{})}catch(e){}return}
    try{const C=window.AudioContext||window.webkitAudioContext;this.c=new C();this.m=this.c.createGain();this.m.gain.value=.6;this.m.connect(this.c.destination);
      const len=this.c.sampleRate*.5|0;this.nb=this.c.createBuffer(1,len,this.c.sampleRate);const d=this.nb.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1}catch(e){this.c=null}},
  ok(){return G.snd&&this.c},
  // 初回のユーザー操作で先読み・無音再生し、遅れて始まる演出でも鳴らせるようにする。
  // HTMLAudioを使うことで、index.htmlをfile://で開いた場合にも読み込める。
  prepareBlackout(){if(this.blackoutAudio||!G.snd)return;
    try{const a=new Audio('audio/revival-blackout.mp3');this.blackoutAudio=a;a.preload='auto';a.muted=true;a.volume=0;
      const ticket=++this.audioTicket,done=()=>{if(ticket===this.audioTicket){a.pause();try{a.currentTime=0}catch(e){}a.volume=.6;a.muted=false}};
      Promise.resolve(a.play()).then(done,done);
    }catch(e){this.blackoutAudio=null}},
  stopBlackout(){this.audioTicket++;const a=this.blackoutAudio;if(!a)return;
    a.pause();try{a.currentTime=0}catch(e){}},
  blackout(){if(!G.snd)return;const a=this.blackoutAudio;
    if(!a){this.freeze();return}this.stopBlackout();const ticket=++this.audioTicket;
    const failed=()=>{if(ticket===this.audioTicket&&G.snd)this.freeze()};
    try{a.muted=false;a.volume=.6;Promise.resolve(a.play()).catch(failed)}catch(e){failed()}},
  preloadFanDrop(){
    if(this.fanAudio||typeof Audio!=='function')return;
    try{
      const audio=new Audio('assets/fan-drop.m4a');
      audio.preload='auto';audio.playbackRate=previewRate;this.fanAudio=audio;
    }catch(e){}
  },
  prepareFanDrop(){
    if(this.fanAudioPrepared||!G.snd)return;
    this.preloadFanDrop();
    const audio=this.fanAudio;
    if(!audio)return;
    try{
      this.fanAudioPrepared=true;audio.muted=true;
      const ticket=++this.fanAudioTicket;
      const ready=()=>{if(this.fanAudioTicket===ticket){audio.pause();audio.currentTime=0;audio.muted=false}};
      Promise.resolve(audio.play()).then(ready,ready).catch(()=>{});
    }catch(e){this.fanAudioPrepared=false;audio.muted=false}
  },
  playFanDrop(){
    if(!G.snd)return;
    this.prepareFanDrop();
    const audio=this.fanAudio;
    if(!audio)return;
    this.stopFanDrop();
    audio.muted=false;this.fanAudioActive=true;
    this.pauseFanDrop(false);
  },
  stopFanDrop(){
    this.fanAudioTicket++;this.fanAudioActive=false;
    const audio=this.fanAudio;
    if(audio){audio.pause();try{audio.currentTime=0}catch(e){}}
  },
  pauseFanDrop(paused){
    const audio=this.fanAudio;
    if(!this.fanAudioActive||audio.ended)return;
    if(paused){this.fanAudioTicket++;audio.pause();return}
    if(!audio.paused)return;
    const ticket=++this.fanAudioTicket;
    const failed=()=>{if(ticket===this.fanAudioTicket)this.fanAudioActive=false};
    try{Promise.resolve(audio.play()).catch(failed)}catch(e){failed()}
  },
  tone(f,d,o={}){if(!this.ok())return;const c=this.c,t0=c.currentTime+(o.at||0),os=c.createOscillator(),g=c.createGain();
    os.type=o.type||'square';os.frequency.setValueAtTime(f,t0);if(o.to)os.frequency.exponentialRampToValueAtTime(o.to,t0+d);
    const v=o.v??.06;g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(v,t0+(o.a||.004));g.gain.exponentialRampToValueAtTime(.0001,t0+d);
    os.connect(g);g.connect(this.m);os.start(t0);os.stop(t0+d+.05)},
  noise(d,o={}){if(!this.ok())return;const c=this.c,t0=c.currentTime+(o.at||0),s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    s.buffer=this.nb;f.type=o.ft||'bandpass';f.frequency.value=o.f||3000;f.Q.value=o.q||1;g.gain.setValueAtTime(o.v??.1,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+d);
    s.connect(f);f.connect(g);g.connect(this.m);s.start(t0);s.stop(t0+d+.02)},
  clink(){if(!this.ok())return;const n=this.c.currentTime;if(n-this.lc<.03)return;this.lc=n;this.tone(rnd(3200,5400),.035,{type:'sine',v:.028})},
  fire(){this.noise(.05,{f:1800,q:2,v:.05});this.tone(140,.05,{type:'triangle',v:.05,to:70})},
  heso(){this.tone(1568,.08,{v:.045});this.tone(2093,.16,{v:.045,at:.07})},
  pocket(){this.tone(1046,.06,{v:.04});this.tone(1318,.1,{v:.04,at:.05})},
  holdUp(c){const f=[0,880,988,1175,1568][c];this.tone(f,.12,{type:'triangle',v:.09});this.tone(f*1.5,.22,{type:'triangle',v:.09,at:.1})},
  stop(){this.tone(260,.07,{v:.06,to:160});this.noise(.04,{f:2500,v:.05})},
  pseudo(n){const notes=n===3?[659,988,1318,1568,1976]:[523,784,1046,1318];
    this.noise(.22,{f:1400,v:.12});notes.forEach((f,i)=>this.tone(f,.24,{type:'triangle',v:.09,at:i*.09}));
    this.tone(180,.45,{type:'sawtooth',v:.04,to:n===3?880:660})},
  reach(){[659,698,880,988,1046,1318].forEach((f,i)=>this.tone(f,.16,{type:'sawtooth',v:.035,at:i*.07}));this.tone(220,.6,{type:'square',v:.035,to:440,at:.1})},
  drum(){this.tone(110,.25,{type:'sine',v:.22,to:55});this.noise(.08,{f:400,v:.08,ft:'lowpass'})},
  sp(){this.drum();this.tone(330,.9,{type:'sawtooth',v:.04,to:660,at:.05});[659,880,988,1318].forEach((f,i)=>this.tone(f,.2,{type:'triangle',v:.05,at:.3+i*.12}))},
  pushOn(){for(let i=0;i<4;i++)this.tone(1760,.06,{v:.05,at:i*.09})},
  push(w){this.noise(.35,{f:900,q:.7,v:.28});this.tone(w?523:330,.5,{type:'sawtooth',v:.07,to:w?1046:165})},
  lose(){[523,440,349,294].forEach((f,i)=>this.tone(f,.18,{type:'triangle',v:.06,at:i*.12}))},
  revive(){this.stopBlackout();this.noise(.45,{f:1200,q:.6,v:.2});
    this.tone(110,.65,{type:'sawtooth',v:.06,to:880});
    [523,784,1046,1318,1568,2093].forEach((f,i)=>this.tone(f,.3,{type:'triangle',v:.1,at:.12+i*.09}))},
  freeze(){this.tone(55,1,{type:'sine',v:.18})},
  gold(){[1046,1318,1568,2093,2637].forEach((f,i)=>this.tone(f,.32,{type:'triangle',v:.06,at:i*.05}))},
  fanfare(ch=1){const k=Math.pow(2,Math.min(ch-1,6)*2/12),m=[[523,.12],[659,.12],[784,.12],[1046,.3],[880,.12],[1046,.12],[1175,.12],[1318,.55]];let t=0;
    m.forEach(([f,d])=>{this.tone(f*k,d+.05,{v:.055,at:t});this.tone(f*k/2,d+.05,{type:'triangle',v:.07,at:t});t+=d});this.noise(.7,{f:6000,q:.5,v:.06})},
  open(rd=1){const k=Math.pow(2,Math.min(rd-1,12)/12);this.tone(880*k,.08,{v:.05});this.tone(1320*k,.12,{v:.05,at:.08})},
  close(){this.tone(660,.1,{v:.05,to:440})},
  // 1ラウンドの中で入るたびに音が上がっていく
  pay(n=1){const f=1046*Math.pow(2,Math.min(n-1,10)/12);this.tone(f,.09,{type:'square',v:.04});this.tone(f*2,.12,{type:'sine',v:.04,at:.04});for(let i=0;i<2;i++)this.tone(rnd(2600,3800),.05,{type:'sine',v:.03,at:.06+i*.04})},
  full(){[1568,1976,2349,3136].forEach((f,i)=>this.tone(f,.14,{type:'triangle',v:.06,at:i*.05}))},
  end(){[784,988,1175,1568].forEach((f,i)=>this.tone(f,.25,{type:'triangle',v:.07,at:i*.1}))},
  over(){[392,370,349,330,262].forEach((f,i)=>this.tone(f,.3,{type:'triangle',v:.07,at:i*.22}))},
  say(t){if(!G.snd)return;try{const s=window.speechSynthesis;if(!s)return;s.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';u.rate=1.15;u.pitch=1.4;s.speak(u)}catch(e){}}
};

