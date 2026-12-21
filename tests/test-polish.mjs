import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=fs.readFileSync('star-island.html','utf8');
const code=html.match(/<script>\s*([\s\S]+?)<\/script>/)[1];
const elements=new Map();
class El {
 constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.attributes={};this.style={setProperty(){}};this.listeners={};this.hidden=false;this.disabled=false;this._text='';this.className='';this.classList={add:(v)=>this.className+=' '+v,toggle:()=>{}};}
 set textContent(v){this._text=String(v);this.children=[];}
 get textContent(){return this._text+this.children.map(v=>v.textContent).join('');}
 querySelector(sel){if(!this[sel])this[sel]=new El();return this[sel];}
 setAttribute(k,v){this.attributes[k]=v;}
 append(...els){this.children.push(...els);}
 replaceChildren(...els){this.children=els;}
 addEventListener(e,fn){this.listeners[e]=fn;}
 click(){if(!this.disabled)this.listeners.click?.();}
 focus(){}
 scrollIntoView(){}
 getBoundingClientRect(){return {left:0,top:0,width:50,height:50};}
 remove(){}
 showModal(){this.open=true;}
 close(){this.open=false;}
}
const el=id=>{if(!elements.has(id))elements.set(id,new El());return elements.get(id);};
const levels=['easy','hard'].map(level=>Object.assign(new El('button'),{dataset:{level}}));
const modes=['math','english','mix'].map(mode=>Object.assign(new El('button'),{dataset:{mode}}));
const grades=Array.from({length:6},(_,grade)=>Object.assign(new El('button'),{dataset:{grade:String(grade)}}));
const terms=['A','B'].map(term=>Object.assign(new El('button'),{dataset:{term}}));
const subjects=['math','english'].map(unitSubject=>Object.assign(new El('button'),{dataset:{unitSubject}}));
const adventureButtons=['runner','maze','shop','treasure','puzzle','rocket'].map(kind=>Object.assign(new El('button'),{dataset:{adventureKind:kind}}));
const pages=['play','study','growth'].map(homePage=>Object.assign(new El('button'),{dataset:{homePage}}));
const local=new Map();
const ctx=vm.createContext({assert,console,document:{getElementById:el,createElement:t=>new El(t),documentElement:new El('html'),querySelectorAll:q=>q.includes('home-page')?pages:q.includes('level')?levels:q.includes('grade')?grades:q.includes('term')?terms:q.includes('unit-subject')?subjects:q.includes('adventure-kind')?adventureButtons:modes},localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v)},window:{scrollTo(){}},setTimeout:()=>0,clearTimeout(){},Audio:class{play(){return Promise.resolve();}pause(){}}});
vm.runInContext(code,ctx);
vm.runInContext(`
stats.sound=false;
const nav=document.querySelectorAll('[data-home-page]');
nav[1].click();assert.equal(homePage,'study');assert.ok($('home-play').hidden);assert.ok(!$('home-study').hidden);assert.ok($('home-growth').hidden);assert.equal(nav[1].attributes['aria-pressed'],'true');
$('settings-open').click();assert.ok($('learning-settings').open);
selectGrade(4);selectTerm('B');selectDifficulty('hard');assert.equal($('context-grade').textContent,'四年级 · 下册');assert.equal($('context-level').textContent,'能力挑战');$('settings-done').click();assert.ok(!$('learning-settings').open);
nav[2].click();assert.ok($('learning-context').hidden);assert.equal($('badge-cabinet').children.length,6);assert.ok($('home-study').hidden);assert.ok(!$('home-growth').hidden);
$('brand').click();assert.equal(homePage,'play');assert.ok(!$('learning-context').hidden);
startDirect('runner',{grade:1,term:'A',level:'easy',subject:'math',unit:null});
for(let i=0;i<8;i++){
 const q=questions[index],correct=q.options.indexOf(q.answer);
 const track=$('direct-board').children[0].children[1];assert.ok(track.listeners.pointerdown);assert.ok(track.listeners.pointerup);
 if(i===0){const prev=activeDirect().selected;
  track.listeners.pointerdown({pointerType:'touch',pointerId:1,clientX:10,clientY:10});
  track.listeners.pointerup({pointerType:'touch',pointerId:1,clientX:90,clientY:12});
  assert.equal(activeDirect().selected,(prev+1)%q.options.length);
  // An up swipe commits the selected lane; choose the correct lane first.
  activeDirect().selected=correct;activeDirect().runnerLane=correct;
  const newTrack=$('direct-board').children[0].children[1];
  newTrack.listeners.pointerdown({pointerType:'touch',pointerId:2,clientX:50,clientY:90});
  newTrack.listeners.pointerup({pointerType:'touch',pointerId:2,clientX:50,clientY:10});
 }else runnerPick(correct);
 assert.ok(answered);assert.equal(activeDirect().mission.gates,i+1);$('direct-continue').click();
}
assert.equal(screen,'summary');assert.equal(gameRewardTotals().coins,150);assert.equal(gameRewardTotals().badges.size,3);
assert.ok(gameRewardTotals().badges.has('perfect'));assert.ok(gameRewardTotals().badges.has('streak-three'));assert.ok(gameRewardTotals().badges.has('forest-runner'));
const savedRows=validBackupRows(JSON.parse(localStorage.getItem(LOCAL_BACKUP_KEY)).rows);
const saved=LocalProgress.combineContributions(savedRows);assert.equal(Object.keys(saved.gameRewards).length,1);
assert.equal(Object.values(saved.gameRewards)[0].coins,150);
const merged=LocalProgress.mergeLatestRows(savedRows,savedRows);assert.equal(Object.keys(LocalProgress.combineContributions(merged).gameRewards).length,1);
goHome();nav[2].click();assert.equal($('growth-coins').textContent,'150');assert.equal($('growth-badges').textContent,'3/6');
assert.equal($('badge-cabinet').children.filter(x=>x.className.includes('unlocked')).length,3);
startDirect('maze',{grade:1,term:'A',level:'easy',subject:'math',unit:null});
const maze=activeDirect().maze;const queue=[[cellKey(...maze.pos),[]]],seen=new Set([cellKey(...maze.pos)]);
let gemPath=null;while(queue.length){const [key,path]=queue.shift();if(key===maze.gemKey){gemPath=path;break;}const [x,y]=key.split(',').map(Number);for(const [dx,dy] of Object.values(MAZE_DIRECTIONS)){const next=cellKey(x+dx,y+dy);if(seen.has(next)||maze.cells.get(next)?.type!=='floor')continue;seen.add(next);queue.push([next,[...path,[dx,dy]]]);}}
assert.ok(gemPath?.length);
const [dx,dy]=gemPath[0];const map=$('direct-board').children[0].children[0];map.listeners.pointerdown({pointerType:'touch',pointerId:3,clientX:100,clientY:100});map.listeners.pointerup({pointerType:'touch',pointerId:3,clientX:100+dx*50,clientY:100+dy*50});assert.equal(cellKey(...maze.pos),cellKey(3+dx,3+dy));
for(const dir of gemPath.slice(1))mazeMove(...dir);
assert.equal(activeDirect().mission.gems,1);assert.equal(activeDirect().mission.coins,5);assert.ok(maze.gemCollected);const last=gemPath.at(-1);mazeMove(-last[0],-last[1]);mazeMove(...last);assert.equal(activeDirect().mission.gems,1);
console.log('PASS navigation, settings, swipe controls, coins, badges, gem collection, record persistence and duplicate backup protection');
`,ctx);
