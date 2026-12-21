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
const local=new Map();
const ctx=vm.createContext({assert,console,document:{getElementById:el,createElement:t=>new El(t),documentElement:new El('html'),querySelectorAll:q=>q.includes('level')?levels:q.includes('grade')?grades:q.includes('term')?terms:q.includes('unit-subject')?subjects:modes},localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v)},window:{scrollTo(){}},setTimeout:()=>0,clearTimeout(){},Audio:class{play(){return Promise.resolve();}pause(){}}});
vm.runInContext(code,ctx);
vm.runInContext(`
let total=0,mathUnits=0,englishUnits=0;
function verify(q){assert.ok(q.title&&q.tip&&q.explain);assert.ok(q.options.length>=3&&q.options.length<=4,JSON.stringify(q));assert.equal(new Set(q.options).size,q.options.length,JSON.stringify(q));assert.ok(q.options.includes(q.answer),JSON.stringify(q));assert.ok(AUDIO[q.audio],q.audio);if(q.targetAudio)assert.ok(AUDIO[q.targetAudio],q.targetAudio);if(q.promptAudio)assert.ok(AUDIO[q.promptAudio],q.promptAudio);if(q.type==='listen')for(const option of q.options)assert.ok((q.pictureItems||WORDS).find(w=>w.word===option),option);total++;}
for(const g of [1,2,3,4,5])for(const term of ['A','B'])for(const subject of ['math','english']){
 const units=getUnits(g,term,subject);if(subject==='math')mathUnits+=units.length;else englishUnits+=units.length;
 for(const [i,unit] of units.entries())for(const level of ['easy','hard']){
  for(let n=0;n<70;n++){
   try{const list=questionsForUnit(g,term,subject,i,level,8);assert.equal(list.length,8);for(const q of list){verify(q);assert.equal(q.grade,g);assert.equal(q.term,term);assert.equal(q.subject,subject);assert.equal(q.unit,i);assert.equal(q.unitName,unit.name);assert.equal(q.level,level);}}
   catch(err){console.log('FAILED UNIT',g,term,subject,i,unit.name,level);throw err;}
  }
 }
 for(const level of ['easy','hard']){const list=createSemesterRound(subject,g,term,level);assert.equal(list.length,8);list.forEach(verify);assert.ok(list.every(q=>q.grade===g&&q.term===term&&q.subject===subject));}
}
for(const g of [1,2,3,4,5])for(const term of ['A','B'])for(const level of ['easy','hard']){const list=createSemesterRound('mix',g,term,level);assert.equal(list.filter(q=>q.subject==='math').length,4);assert.equal(list.filter(q=>q.subject==='english').length,4);list.forEach(verify);}
console.log('PASS '+mathUnits+' math units, '+englishUnits+' English units; '+total+' generated questions with valid choices, answer keys, audio and unit tags');
stats.sound=false;
function answerCurrent(wrongFirst=false){const q=questions[index],choices=$('options').children;if(wrongFirst){const wrong=q.options.findIndex(x=>x!==q.answer);choices[wrong].click();assert.ok(choices[wrong].disabled);}const correct=q.options.indexOf(q.answer);choices[correct].click();assert.ok(answered);$('next').click();}
selectGrade(1);selectTerm('A');selectDifficulty('easy');assert.equal(document.documentElement.dataset.difficulty,'easy');assert.equal($('unit-grid').children.length,MATH_UNITS[1].A.length);selectSubject('english');assert.equal($('unit-grid').children.length,EN_UNITS[1].A.length);selectSubject('math');
startUnit('math',3);const savedQuestion=questions[0];const key=wrongKey(savedQuestion);const wrongChoice=questions[0].options.findIndex(v=>v!==questions[0].answer);$('options').children[wrongChoice].click();assert.ok(stats.learning.wrong[key]);assert.ok(!stats.learning.wrong[key].mastered);assert.equal(JSON.parse(localStorage.getItem('star-island-v1')).learning.wrong[key].wrongCount,1);
let r=unitRecord(savedQuestion);assert.equal(r.attempted,1);assert.equal(r.first,0);const correct=questions[0].options.indexOf(questions[0].answer);$('options').children[correct].click();$('next').click();for(let i=1;i<8;i++)answerCurrent(i===1);assert.equal(screen,'summary');r=unitRecord(savedQuestion);assert.equal(r.attempted,8);assert.equal(r.completed,8);assert.equal(r.first,6);assert.equal(r.passes,1);assert.equal(r.rounds,1);assert.equal($('summary-first').textContent,'6/8');assert.equal($('summary-title').textContent,'闯关成功！');assert.equal(pendingWrongRecords('all').length,2);
// A wrong response during review does not clear a saved mistake. A later independent correct response does.
startReview([key]);answerCurrent(true);assert.equal(screen,'summary');assert.equal(stats.learning.wrong[key].mastered,false);assert.equal(stats.learning.wrong[key].reviewCount,1);
startReview([key]);answerCurrent(false);assert.equal(stats.learning.wrong[key].mastered,true);assert.equal(stats.learning.wrong[key].reviewCount,2);assert.equal($('summary-first').textContent,'1/1');assert.equal(pendingWrongRecords('all').length,1);
goHome();openWrongbook();assert.ok($('wrong-dialog').open);assert.equal($('wrong-list').children.length,1);$('wrong-filter').value='mastered';renderWrongbook();assert.equal($('wrong-list').children.length,1);assert.ok($('wrong-review-all').disabled);$('wrong-dialog').close();
selectGrade(5);selectTerm('B');selectSubject('math');selectDifficulty('hard');assert.equal(document.documentElement.dataset.difficulty,'hard');assert.equal($('difficulty-current').textContent,'当前：能力挑战');assert.equal($('unit-grid').children.length,MATH_UNITS[5].B.length);startUnit('math',3);const hardKey=unitRecordKey(5,'B','math',3,'hard');for(let i=0;i<8;i++)answerCurrent(i<2);assert.equal(stats.learning.units[hardKey].passes,0);assert.equal(stats.learning.units[hardKey].bestFirst,6);assert.equal($('summary-title').textContent,'太厉害啦！');replayRound();for(let i=0;i<8;i++)answerCurrent(i===0);assert.equal(stats.learning.units[hardKey].passes,1);assert.equal(stats.learning.units[hardKey].bestFirst,7);assert.equal($('summary-title').textContent,'闯关成功！');
goHome();openLearningProgress();assert.ok($('learning-dialog').open);assert.equal($('progress-units').textContent,'1/6');assert.equal($('progress-unit-list').children.length,MATH_UNITS[5].B.length);assert.equal($('progress-completed').textContent,'16');$('learning-dialog').close();
selectGrade(0);startSemester('mix');for(let i=0;i<8;i++)answerCurrent();assert.equal(screen,'summary');
selectGrade(2);selectTerm('B');selectDifficulty('easy');startSemester('mix');for(let i=0;i<8;i++)answerCurrent();assert.equal(screen,'summary');
const persisted=JSON.parse(localStorage.getItem('star-island-v1'));assert.equal(persisted.grade,2);assert.equal(persisted.term,'B');assert.equal(persisted.learning.units[hardKey].passes,1);assert.equal(persisted.learning.wrong[key].mastered,true);assert.ok(persisted.learning.days[dateKey()].completed>0);
// A local backup imported twice must never duplicate progress. A second device can contribute new progress.
const oldStars=stats.stars;const currentEnvelope={format:'star-island-local-backup-v2',rows:backupClone(backupRows)};assert.equal(importLocalEnvelope(currentEnvelope),false);assert.equal(stats.stars,oldStars);
const extra=LocalProgress.blankContribution();extra.stars=3;extra.math=3;extra.first=2;extra.byGrade['2']={math:3,english:0,first:2,rounds:0};const fromTablet={format:'star-island-local-backup-v2',rows:[{deviceId:'writer-12345678-1234-4234-8234-123456789abc',version:1,data:extra}]};assert.equal(importLocalEnvelope(fromTablet),true);assert.equal(stats.stars,oldStars+3);assert.equal(importLocalEnvelope(fromTablet),false);assert.equal(stats.stars,oldStars+3);
const oldFile={format:'star-island-progress-v1',sourceId:'12345678-1234-4234-8234-123456789abd',version:7,exportedAt:7,state:{stars:4,math:4,first:4,grade:1,term:'A',level:'easy',learning:{units:{},wrong:{},days:{},reviewRounds:0}}};assert.equal(importLocalEnvelope(oldFile),true);assert.equal(stats.stars,oldStars+7);assert.equal(importLocalEnvelope(oldFile),false);assert.equal(stats.stars,oldStars+7);
assert.ok(JSON.parse(localStorage.getItem('star-island-local-progress-v2')).rows.length>=3);
console.log('PASS local backups merge across devices, old backup import, and duplicate import is ignored');
// Verify migration from old statistics and persisted learning data.
const prior=stats.learning;stats.learning=newLearning();loadLearning(persisted);assert.equal(stats.learning.units[hardKey].passes,1);assert.equal(stats.learning.wrong[key].mastered,true);assert.equal(stats.learning.reviewRounds,prior.reviewRounds);
console.log('PASS unit gates (6/8 and 7/8), difficulty UI, saved mistakes, review mastery, all progress filters, term and grade switches, mixed course, reload persistence');
`,ctx);
console.log('PASS JS syntax and interactive handlers');
