import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,harvest,sell,buy,buyTool,restore,bagCount} from '../dist/engine.js';
import {restoreGuide,advanceGuide,journeyGoal} from '../dist/progression.js';
import {MARKET} from '../dist/navigation.js';

test('first-basket guide advances through real harvest, sale and purchase without granting rewards',()=>{
 const s=freshState();s.guide=restoreGuide(s);assert.equal(s.guide.step,0);
 harvest(s,0);advanceGuide(s,'harvest');assert.equal(s.guide.step,1);assert.equal(s.coins,0);
 for(let i=1;i<6;i++)harvest(s,0);advanceGuide(s,'harvest');assert.equal(s.guide.step,2);
 s.player={x:20,z:20};assert.equal(sell(s,MARKET),0);advanceGuide(s,'sale');assert.equal(s.guide.step,2);
 Object.assign(s.player,MARKET);sell(s,MARKET);advanceGuide(s,'sale');assert.equal(s.guide.step,3);assert.equal(s.coins,36);
 assert.equal(buy(s,'basket'),false);advanceGuide(s,'upgrade');assert.equal(s.guide.step,3);
 for(let i=0;i<8;i++)harvest(s,0);sell(s,MARKET);assert.equal(buy(s,'basket'),true);advanceGuide(s,'upgrade');assert.equal(s.guide.step,4);assert.equal(s.coins,4);
});
test('guide restores skipped and completed progress; old saves infer experience and preserve harvest count',()=>{
 const s=freshState();harvest(s,0);s.guide={step:1,hidden:true};const n=restore(JSON.stringify(s));assert.equal(n.cut,1);assert.deepEqual(restoreGuide(n),{step:1,hidden:true});assert.equal(bagCount(n),1);
 delete n.guide;n.coins=500;buyTool(n,1);assert.deepEqual(restoreGuide(n),{step:4,hidden:true});
 assert.equal(restoreGuide(freshState(),{step:99}).step,0);assert.equal(restoreGuide({...freshState(),earned:60}).step,3);
});
test('early sale and early upgrades do not trap the guide in a previous step',()=>{
 const s=freshState();s.guide=restoreGuide(s);harvest(s,0);Object.assign(s.player,MARKET);sell(s,MARKET);advanceGuide(s,'sale');assert.equal(s.guide.step,3);
 s.coins=120;buyTool(s,1);advanceGuide(s,'upgrade');assert.equal(s.guide.step,4);advanceGuide(s,'harvest');assert.equal(s.guide.step,4);
});
test('journey goals distinguish spendable coins from inventory and advance after ownership changes',()=>{
 const s=freshState();let g=journeyGoal(s);assert.equal(g.name,'木柄小铲');assert.equal(g.cost,120);
 for(let i=0;i<18;i++)harvest(s,0);g=journeyGoal(s);assert.equal(g.ready,false);assert.equal(g.packed,108);assert.equal(g.progress,0);
 s.coins=120;g=journeyGoal(s);assert.equal(g.ready,true);buyTool(s,1);assert.equal(journeyGoal(s).kind,'basket');
 buy(s,'basket');assert.equal(journeyGoal(s).kind,'basket'); // failed purchase cannot advance
 s.coins=100;buy(s,'basket');assert.equal(journeyGoal(s).kind,'soil');
});
