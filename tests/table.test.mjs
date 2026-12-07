import {test} from "node:test";
import assert from "node:assert/strict";
import {normalizeStroke,MAX_POINTS,STROKE_LIFETIME,STROKE_FADE_START,strokeOpacity,PING_LIFETIME,handQueue,pingPosition} from "../scripts/table-model.mjs";
test("temporary pencil is opaque for three seconds then fades over two",()=>{
 assert.equal(STROKE_FADE_START,3000);
 assert.equal(strokeOpacity(0),1);assert.equal(strokeOpacity(3000),1);
 assert.equal(strokeOpacity(4000),.5);assert.equal(strokeOpacity(5000),0);assert.equal(strokeOpacity(6000),0);
});
test("temporary strokes accept only bounded, same-scene geometry",()=>{
 const stroke={kind:"stroke",sceneId:"a",id:"test",points:[[0,1],[3,4]],color:0xff0000};
 assert.equal(STROKE_LIFETIME,5000);assert.deepEqual(normalizeStroke(stroke,"a").points,stroke.points);
 assert.equal(normalizeStroke(stroke,"b"),null);assert.equal(normalizeStroke({...stroke,points:[[0,1],[Infinity,4]]},"a"),null);
 assert.equal(normalizeStroke({...stroke,points:Array(MAX_POINTS+1).fill([0,1])},"a"),null);
 assert.equal(normalizeStroke({...stroke,color:-1},"a").color,0xf1c66f);
});
test("ping marker remains inside viewport and points toward offscreen target",()=>{
 assert.equal(PING_LIFETIME,4000);
 assert.deepEqual(pingPosition(400,300,800,600),{x:400,y:300,offscreen:false,angle:0});
 assert.deepEqual(pingPosition(1000,300,800,600),{x:755,y:300,offscreen:true,angle:0});
 assert.ok(pingPosition(-100,300,800,600).x>=45);
});
test("speaking queue sorts active users including the GM by time and filters other worlds",()=>{
 const users=[{id:"b",active:true,hand:{worldId:"w",at:4}},{id:"a",active:true,hand:{worldId:"w",at:2}},{id:"offline",active:false,hand:{worldId:"w",at:1}},{id:"gm",active:true,isGM:true,hand:{worldId:"w",at:1}},{id:"other",active:true,hand:{worldId:"x",at:1}}];
 assert.deepEqual(handQueue(users,"w").map(u=>u.id),["gm","a","b"]);
});
