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
const adventureButtons=['treasure','puzzle','rocket'].map(kind=>Object.assign(new El('button'),{dataset:{adventureKind:kind}}));
const local=new Map();
const ctx=vm.createContext({assert,console,document:{getElementById:el,createElement:t=>new El(t),documentElement:new El('html'),querySelectorAll:q=>q.includes('level')?levels:q.includes('grade')?grades:q.includes('term')?terms:q.includes('unit-subject')?subjects:q.includes('adventure-kind')?adventureButtons:modes},localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v)},window:{scrollTo(){}},setTimeout:()=>0,clearTimeout(){},Audio:class{play(){return Promise.resolve();}pause(){}}});
vm.runInContext(code,ctx);
vm.runInContext(`
stats.sound=false;
$('puzzle-source-image').src='data:image/jpeg;base64,test';
function solve(wrong=false){const q=questions[index];if(wrong){const n=q.options.findIndex(v=>v!==q.answer);$('options').children[n].click();assert.ok(!answered);}const n=q.options.indexOf(q.answer);const old=stats.stars;$('options').children[n].click();assert.equal(stats.stars,old+1);assert.ok(answered);$('options').children[n].click();assert.equal(stats.stars,old+1);$('next').click();assert.equal(screen,'adventure');assert.equal(adventureState.phase,'reward');}
// Map exploration: the user chooses different places and opens the final chest.
startAdventure('treasure',{grade:2,term:'A',level:'easy',subject:'math',unit:2});
assert.equal(screen,'adventure');assert.equal(adventureState.tiles.length,12);assert.ok(questions.every(q=>q.grade===2&&q.term==='A'&&q.subject==='math'&&q.unit===2));
const chosen=[7,1,8,2,9,5,10,0];for(let i=0;i<8;i++){assert.equal(index,i);assert.equal(adventureState.phase,'select');beginAdventureQuestion(chosen[i]);assert.equal(screen,'game');solve(i===0);assert.equal(adventureState.loot.length,i+1);assert.ok(adventureState.tiles[chosen[i]].opened);nextQuestion();assert.equal(adventureState.loot.length,i+1);if(i===7){handleAdventureAction();assert.ok(adventureState.openedChest);assert.equal(screen,'adventure');}handleAdventureAction();}
assert.equal(screen,'summary');assert.equal($('summary-title').textContent,'宝箱开启！');assert.equal(earned,8);assert.equal(roundFirst,7);assert.equal(stats.stars,8);assert.equal(unitRecord({grade:2,term:'A',subject:'math',unit:2,level:'easy'},false).passes,1);assert.equal(pendingWrongRecords('all').length,1);
// Puzzle: answer earns an unplaced piece, wrong slots never count as knowledge mistakes.
startAdventure('puzzle',{grade:1,term:'B',level:'hard',subject:'mix',unit:null});assert.equal(screen,'adventure');assert.equal(new Set(adventureState.order).size,8);assert.equal(questions.filter(q=>q.subject==='math').length,4);assert.equal(questions.filter(q=>q.subject==='english').length,4);
for(let i=0;i<8;i++){handleAdventureAction();assert.equal(screen,'game');solve(false);assert.ok(!adventureState.rewardDone);const correctSlot=adventureState.order[index];const wrongSlot=Array.from({length:8},(_,n)=>n).find(n=>n!==correctSlot&&!adventureState.placed.has(n));const prev=adventureState.placed.size;if(wrongSlot!==undefined){completePuzzleSlot(wrongSlot);assert.equal(adventureState.placed.size,prev);assert.ok(!adventureState.rewardDone);handleAdventureAction();assert.equal(index,i);assert.equal(screen,'adventure');}completePuzzleSlot(correctSlot);assert.equal(adventureState.placed.size,prev+1);completePuzzleSlot(correctSlot);assert.equal(adventureState.placed.size,prev+1);handleAdventureAction();}
assert.equal(screen,'summary');assert.equal($('summary-title').textContent,'拼图完成！');assert.equal(adventureState.placed.size,8);assert.equal(stats.stars,16);assert.equal(pendingWrongRecords('all').length,1);
// Rocket: eight component decisions and a separate launch action.
startAdventure('rocket',{grade:5,term:'B',level:'hard',subject:'english',unit:2});assert.ok(questions.every(q=>q.grade===5&&q.term==='B'&&q.subject==='english'&&q.unit===2));
for(let i=0;i<8;i++){handleAdventureAction();assert.equal(screen,'game');solve(false);const before=Object.keys(adventureState.parts).length;chooseRocketPart(3);assert.equal(Object.keys(adventureState.parts).length,before);chooseRocketPart(i%2);assert.equal(Object.keys(adventureState.parts).length,i+1);chooseRocketPart((i+1)%2);assert.equal(Object.keys(adventureState.parts).length,i+1);if(i===7){handleAdventureAction();assert.ok(adventureState.launched);assert.equal(screen,'adventure');}handleAdventureAction();}
assert.equal(screen,'summary');assert.equal($('summary-title').textContent,'发射成功！');assert.equal(stats.stars,24);assert.equal(stats.rounds,3);assert.equal(Object.keys(adventureState.parts).length,8);assert.equal(unitRecord({grade:5,term:'B',subject:'english',unit:2,level:'hard'},false).passes,1);
// Replay preserves scope; returning home keeps saved school records and clears the unfinished game session.
replayRound();assert.equal(screen,'adventure');assert.equal(adventureState.kind,'rocket');assert.equal(Object.keys(adventureState.parts).length,0);assert.equal(questions[0].unit,2);goHome();assert.equal(screen,'home');assert.equal(adventureState,null);assert.equal(stats.stars,24);
selectGrade(3);selectTerm('A');selectDifficulty('easy');openAdventureSetup('puzzle');assert.ok($('adventure-setup').open);$('adventure-subject').value='english';refreshAdventureScope();assert.ok(!$('adventure-unit-wrap').hidden);$('adventure-unit').value='4';startAdventureFromSetup();assert.ok(!$('adventure-setup').open);assert.equal(adventureState.kind,'puzzle');assert.ok(questions.every(q=>q.unit===4&&q.subject==='english'));goHome();
selectGrade(0);openAdventureSetup('treasure');assert.ok($('adventure-unit-wrap').hidden);startAdventureFromSetup();assert.ok(questions.every(q=>q.grade===0));goHome();
startSemester('math');assert.equal(screen,'game');assert.equal(adventureState,null);assert.ok($('game-question-context').hidden);const persisted=JSON.parse(localStorage.getItem('star-island-v1'));assert.equal(persisted.stars,24);assert.equal(persisted.rounds,3);
console.log('PASS: all 3 interactive game modes, 24 answer/reward cycles, puzzle matching and hints, rocket parts and launch, treasure map/chest, replay, scope selection, grade-0 support, school progress and wrongbook persistence.');
`,ctx);
