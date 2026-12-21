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
const local=new Map();
const ctx=vm.createContext({assert,console,document:{getElementById:el,createElement:t=>new El(t),documentElement:new El('html'),querySelectorAll:q=>q.includes('level')?levels:q.includes('grade')?grades:q.includes('term')?terms:q.includes('unit-subject')?subjects:q.includes('adventure-kind')?adventureButtons:modes},localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v)},window:{scrollTo(){}},setTimeout:()=>0,clearTimeout(){},Audio:class{play(){return Promise.resolve();}pause(){}}});
vm.runInContext(code,ctx);
vm.runInContext(`
stats.sound=false;let checked=0;const seenKinds=new Set();
for(let grade=0;grade<=5;grade++)for(const term of ['A','B'])for(const level of ['easy','hard'])for(const subject of ['math','english','mix'])for(let n=0;n<60;n++){
 const qs=createShopRound(subject,grade,term,level);assert.equal(qs.length,8);if(subject==='mix')assert.equal(qs.filter(q=>q.subject==='math').length,4);
 for(const q of qs){assert.equal(q.grade,grade);assert.equal(q.term,term);assert.ok(q.options.length>=3&&q.options.length<=4,JSON.stringify(q));assert.equal(new Set(q.options).size,q.options.length,JSON.stringify(q));assert.ok(q.options.includes(q.answer),JSON.stringify(q));assert.ok(AUDIO[q.audio],q.audio);if(q.targetAudio)assert.ok(AUDIO[q.targetAudio],q.targetAudio);if(grade)assert.ok(q.unit>=0&&q.unit<getUnits(grade,term,q.subject).length,JSON.stringify(q));else assert.equal(q.unit,-1);const t=q.shop;seenKinds.add(t.kind);
 if(t.kind==='cash'){assert.equal(t.receipt.paid-t.receipt.cost,t.change);assert.ok(t.change>0);assert.equal(String(t.change/100),q.answer);let remaining=t.change;let count=0;for(const coin of [...t.denominations].sort((a,b)=>b-a)){while(remaining>=coin){remaining-=coin;count++;}}assert.equal(remaining,0);assert.ok(count<=30);}
 else{assert.ok(t.items.length>=3&&t.items.length<=4);assert.equal(new Set(t.items.map(p=>p.id)).size,t.items.length);if(t.kind==='combo'){assert.equal(t.ids.length,2);assert.equal(t.items.filter(p=>t.ids.includes(p.id)).reduce((sum,p)=>sum+p.price,0),t.budget);let valid=0;for(let i=0;i<t.items.length;i++)for(let j=i+1;j<t.items.length;j++)if(t.items[i].price+t.items[j].price===t.budget)valid++;assert.equal(valid,1);}else if(t.kind==='order-list'){assert.equal(Object.keys(t.targets).length,2);for(const [id,qty] of Object.entries(t.targets)){assert.ok(t.items.some(p=>p.id===id));assert.ok(qty>0&&qty<=4);}}else{assert.ok(t.qty>0&&t.qty<=24);assert.ok(t.items.some(p=>p.id===t.targetId));if(t.kind==='budget'){const p=t.items.find(p=>p.id===t.targetId);assert.equal(Math.floor(t.budget/p.price),t.qty);}}}checked++;
 }
}
assert.ok(seenKinds.size>=5);console.log('PASS '+checked+' simulated shopping tasks; all six grades, both terms, both levels and three subjects; correct prices, money change, unique combinations, audio, unit tags');
selectGrade(2);selectTerm('A');selectDifficulty('easy');openAdventureSetup('runner');assert.ok($('adventure-setup').open);$('adventure-subject').value='math';refreshAdventureScope();assert.ok(!$('adventure-unit-wrap').hidden);$('adventure-unit').value='2';startAdventureFromSetup();assert.equal(screen,'direct-game');assert.equal(activeDirect().kind,'runner');assert.equal(activeDirect().selected,activeDirect().runnerLane);assert.ok(questions.every(q=>q.unit===2&&q.subject==='math'));
for(let i=0;i<8;i++){const q=questions[index];assert.equal(index,i);if(i===0){const wrong=q.options.findIndex(x=>x!==q.answer);runnerPick(wrong);assert.ok(!answered);assert.ok(activeDirect().failed.has(wrong));assert.equal(pendingWrongRecords('all').length,1);runnerPick(wrong);assert.equal(stats.stars,0);}const correct=q.options.indexOf(q.answer);runnerPick(correct);assert.ok(answered&&activeDirect().cleared);assert.equal(stats.stars,i+1);runnerPick(correct);assert.equal(stats.stars,i+1);assert.equal(screen,'direct-game');$('direct-continue').click();}
assert.equal(screen,'summary');assert.equal($('summary-title').textContent,'跑酷通关！');assert.equal(roundFirst,7);assert.equal(unitRecord({grade:2,term:'A',subject:'math',unit:2,level:'easy'},false).passes,1);
function pathToGate(gate){const m=activeDirect().maze,start=cellKey(...m.pos),goal=cellKey(gate.x,gate.y),queue=[[start,[]]],seen=new Set([start]);while(queue.length){const [key,path]=queue.shift();if(key===goal)return path;const [x,y]=key.split(',').map(Number);for(const [dx,dy] of Object.values(MAZE_DIRECTIONS)){const next=cellKey(x+dx,y+dy);if(seen.has(next)||!m.cells.has(next))continue;const cell=m.cells.get(next);if(cell.type==='gate'&&next!==goal)continue;seen.add(next);queue.push([next,[...path,[dx,dy]]]);}}throw Error('No route to gate '+goal);}
startDirect('maze',{grade:3,term:'B',subject:'mix',level:'hard',unit:null});for(let i=0;i<8;i++){const q=questions[index],correct=q.options.indexOf(q.answer);assert.equal(screen,'direct-game');const m=activeDirect().maze;assert.ok(m.gates.length===q.options.length);for(const gate of m.gates)assert.ok(pathToGate(gate).length>=2);if(i===1){const wrong=m.gates.find(g=>g.index!==correct);const path=pathToGate(wrong);path.forEach(([dx,dy])=>mazeMove(dx,dy));assert.ok(activeDirect().failed.has(wrong.index));assert.ok(!answered);}const gate=m.gates.find(g=>g.index===correct);pathToGate(gate).forEach(([dx,dy])=>mazeMove(dx,dy));assert.ok(answered&&activeDirect().cleared);assert.equal(activeDirect().maze.pos[0],gate.x);$('direct-continue').click();}
assert.equal(screen,'summary');assert.equal($('summary-title').textContent,'走出迷宫！');assert.equal(stats.stars,16);assert.equal(pendingWrongRecords('all').length,2);
function solveShop(){const q=questions[index],t=q.shop;if(t.kind==='cash'){let remaining=t.change;for(const coin of [...t.denominations].sort((a,b)=>b-a)){while(remaining>=coin){shopCoin(coin);remaining-=coin;}}assert.equal(remaining,0);}else if(t.kind==='combo'){for(const id of t.ids)shopAdjust(id,1);}else if(t.kind==='order-list'){for(const [id,qty] of Object.entries(t.targets))for(let i=0;i<qty;i++)shopAdjust(id,1);}else for(let i=0;i<t.qty;i++)shopAdjust(t.targetId,1);shoppingCheckout();assert.ok(answered&&activeDirect().cleared);shoppingCheckout();$('direct-continue').click();}
selectGrade(5);selectTerm('B');selectDifficulty('hard');openAdventureSetup('shop');$('adventure-subject').value='math';refreshAdventureScope();assert.ok($('adventure-unit-wrap').hidden);startAdventureFromSetup();assert.equal(activeDirect().kind,'shop');for(let i=0;i<8;i++){const q=questions[index];if(i===0){const wrong=q.shop.items.find(p=>p.id!==q.shop.targetId);shopAdjust(wrong.id,1);shoppingCheckout();assert.ok(!answered);shopAdjust(wrong.id,-1);}solveShop();}assert.equal(screen,'summary');assert.equal($('summary-title').textContent,'星星商店营业成功！');assert.equal(stats.stars,24);assert.equal(pendingWrongRecords('all').length,3);
startDirect('shop',{grade:4,term:'A',level:'hard',subject:'english',unit:null});assert.ok(questions.some(q=>q.shop.kind==='order-list'));for(let i=0;i<8;i++)solveShop();assert.equal(screen,'summary');assert.equal(stats.stars,32);assert.equal(stats.rounds,4);replayRound();assert.equal(screen,'direct-game');assert.equal(activeDirect().kind,'shop');goHome();assert.equal(activeDirect(),null);
// Check that existing after-question adventure modes remain available.
startAdventure('puzzle',{grade:0,term:'A',subject:'mix',level:'easy',unit:null});assert.equal(screen,'adventure');goHome();startSemester('math');assert.equal(screen,'game');assert.ok(!activeDirect());
const stored=JSON.parse(localStorage.getItem('star-island-v1'));assert.equal(stored.stars,32);assert.equal(stored.rounds,4);assert.ok(stored.learning.wrong);console.log('PASS 4 full direct-mode rounds (runner, maze, math shop, English shop), wrong attempts, stepwise maze movement, cart and cash arithmetic, replay, unit passes, saved progress, and existing modes.');
`,ctx);
