const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function app(initial={},storage=true){
  const elements=new Map(),saved=new Map(Object.entries(initial)),timers=[],listeners={},submissions=[];
  const el=id=>{
    if(elements.has(id))return elements.get(id);
    const element={hidden:['#over','#cashOv','#rankOv'].includes(id),value:'',disabled:false,style:{},events:{},
      classList:{toggle(){},add(){},remove(){}},setAttribute(){},append(){},focus(){},
      addEventListener(name,fn){this.events[name]=fn}};
    elements.set(id,element);return element;
  };
  const context=vm.createContext({
    document:{hidden:false,querySelector:el,createElement:()=>({})},
    localStorage:{getItem(k){if(!storage)throw Error('Unavailable');return saved.get(k)},
      setItem(k,v){if(!storage)throw Error('Unavailable');saved.set(k,String(v))}},
    performance:{now:()=>0},requestAnimationFrame(){},setTimeout:fn=>timers.push(fn),
    addEventListener:(name,fn)=>(listeners[name]??=[]).push(fn),
    cv:el('#cv'),S:new Proxy({},{get:()=>()=>{}}),canVib:false,vib(){},resize(){},render(){},banner(){},burst(){},
    cleanName:s=>s||'名無し',RK:{start(){},tick(){},leave(){},render(){},async submit(...args){submissions.push(args);return{rank:1}}},
    phys(){},newBall:()=>({}),stageBall:()=>({})
  });
  const run=code=>vm.runInContext(code,context);
  for(const name of ['config','main'])run(fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8'));
  return{run,el,saved,timers,listeners,submissions,get G(){return run('G')},
    setTime(m,s){el('#timeMinutes').value=String(m);el('#timeSeconds').value=String(s);return run('updateTimeSettings()')},
    start(){el('#pochi').events.click();timers.shift()?.()}};
}

test('初期値3分で始まり、1分ずつ暦が進み、3分で終了する',async()=>{
  const a=app();assert.equal(a.el('#timeMinutes').value,'3');assert.equal(a.el('#timeSeconds').value,'0');
  assert.equal(a.el('#calLeft').textContent,'残り3:00');a.start();
  assert.equal(a.G.timeLimit,180);assert.equal(a.run('calendar(60).day'),'1月2日');
  assert.equal(a.run('calendar(120).day'),'1月3日');assert.equal(a.run('calendar(180).clock'),'24:00');
  a.run('tickClock(60)');assert.equal(a.G.state,'play');
  a.run('tickClock(119.9)');assert.equal(a.G.state,'play');
  a.run('tickClock(.1)');assert.equal(a.G.state,'over');
  await new Promise(r=>setImmediate(r));assert.equal(a.submissions.length,1);
});

for(const [m,s,total] of [[0,1,1],[1,0,60],[2,30,150],[5,45,345],[60,0,3600]]){
  test('設定した'+m+'分'+s+'秒で終了し、もう一回にも引き継ぐ',()=>{
    const a=app();assert.equal(a.setTime(m,s),true);a.start();assert.equal(a.G.timeLimit,total);
    a.run('tickClock('+(total-.01)+')');assert.equal(a.G.state,'play');
    a.run('tickClock(.02)');assert.equal(a.G.state,'over');
    a.el('#again').onclick();assert.equal(a.G.timeLimit,total);assert.equal(a.G.playT,0);
  });
}

test('設定値を保存し、再読み込みで復元する',()=>{
  const a=app();a.setTime(4,20);
  const b=app(Object.fromEntries(a.saved));assert.equal(b.el('#timeMinutes').value,'4');
  assert.equal(b.el('#timeSeconds').value,'20');b.start();assert.equal(b.G.timeLimit,260);
});

test('不正な入力では開始せず、保存済みの有効な設定を壊さない',()=>{
  const a=app();
  for(const [m,s] of [['',0],[0,''],[0,0],[-1,0],[1,-1],[0,60],[60,1],[61,0],[1.5,0],[0,.5],['NaN',0]]){
    assert.equal(a.setTime(m,s),false);assert.equal(a.el('#pochi').disabled,true);
    a.el('#pochi').events.click();assert.equal(a.G.state,'title');assert.equal(a.timers.length,0);
    assert.equal(a.saved.get('otoshidama-time-limit'),'180');
  }
  assert.equal(a.setTime(3,0),true);a.start();assert.equal(a.G.state,'play');
});

test('不正な保存値や保存不可のブラウザでも初期値で遊べる',()=>{
  for(const value of ['NaN','0','-10','3601','1.5']){
    const a=app({'otoshidama-time-limit':value});assert.equal(a.G.timeLimit,180);
  }
  const a=app({},false);a.setTime(2,0);a.start();assert.equal(a.G.timeLimit,120);
});

test('ゲーム途中の設定変更は進行中の制限時間を変えず、次の開始で適用する',()=>{
  const a=app();a.start();a.run('tickClock(20)');a.setTime(10,0);
  assert.equal(a.G.timeLimit,180);assert.equal(a.run('calendar(G.playT).left'),160);
  a.run('newGame()');assert.equal(a.G.timeLimit,600);assert.equal(a.G.playT,0);
});

test('終了画面から設定へ戻り、別の時間で新しいゲームを始める',()=>{
  const a=app();a.start();a.run('tickClock(180)');a.el('#changeTime').onclick();
  assert.equal(a.G.state,'title');assert.equal(a.el('#title').hidden,false);assert.equal(a.el('#over').hidden,true);
  assert.equal(a.G.spin,null);assert.equal(a.G.jp,null);
  a.setTime(0,30);a.start();assert.equal(a.G.timeLimit,30);assert.equal(a.G.state,'play');
});

test('開始アニメーション中の時間設定は固定し、非表示中やデバッグ中は時計を止める',()=>{
  const a=app();a.setTime(2,30);a.el('#pochi').events.click();
  assert.equal(a.el('#timeMinutes').disabled,true);a.setTime(5,0);a.timers.shift()();
  assert.equal(a.G.timeLimit,150);assert.equal(a.el('#timeMinutes').disabled,false);
  a.run('document.hidden=true;loop(50)');assert.equal(a.G.playT,0);
  a.run('document.hidden=false;G.debug=true;tickClock(300)');assert.equal(a.G.playT,0);
});
