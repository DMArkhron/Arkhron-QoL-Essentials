import {test} from "node:test";
import assert from "node:assert/strict";
import {createClock,readClock,changeClock,displayClock,visibleClocks,clampHudPosition} from "../scripts/model.mjs";
test("countdown sync and expiry",()=>{
 const c=createClock({mode:"countdown",durationMs:30000,autoStart:true},"one",1000);
 assert.equal(displayClock(c,12500).text,"00:19");assert.equal(readClock(c,31000).done,true);
 assert.equal(displayClock(c,50000).text,"00:00");
});
test("pause resume and restart preserve elapsed",()=>{
 let c=createClock({mode:"stopwatch",autoStart:true},"two",100);
 c=changeClock(c,"toggle",10000);assert.equal(readClock(c,20000).elapsed,9900);
 c=changeClock(c,"toggle",20000);assert.equal(readClock(c,22000).elapsed,11900);
 c=changeClock(c,"restart",30000);assert.equal(readClock(c,30000).elapsed,0);
});
test("counter target and reset",()=>{
 let c=createClock({mode:"counter",initial:1,target:6,step:2},"three",0);
 for(let i=0;i<3;i++)c=changeClock(c,"plus",0);
 assert.equal(c.count,7);assert.equal(readClock(c,0).done,true);
 c=changeClock(c,"minus",0);assert.equal(readClock(c,0).done,false);
 assert.equal(changeClock(c,"reset",0).count,1);
});
test("private clocks never enter player view",()=>{
 assert.deepEqual(visibleClocks([{id:"public"}],[{id:"secret"}],false).map(c=>c.id),["public"]);
 assert.deepEqual(visibleClocks([{id:"public"}],[{id:"secret"}],true).map(c=>c.id),["public","secret"]);
});
test("HUD drag keeps the clock in viewport and adapts to smaller screen",()=>{
 const card={width:150,height:100};
 assert.deepEqual(clampHudPosition({x:320,y:240},{width:800,height:600},card),{x:320,y:240});
 assert.deepEqual(clampHudPosition({x:900,y:-20},{width:800,height:600},card),{x:650,y:0});
 assert.deepEqual(clampHudPosition({x:700,y:500},{width:600,height:400},card),{x:450,y:300});
});
