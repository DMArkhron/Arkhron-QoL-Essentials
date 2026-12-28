import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {LEVELS,canHighlight,modifiersMatch,normalizeHighlight,MAX_SELECTOR,DEFAULT_COLOR,highlightColor} from "../scripts/highlight-model.mjs";
import {translationKeys} from "../scripts/i18n.mjs";
test("highlight permission follows the world level",()=>{
 const gm={isGM:true},trusted={isTrusted:true},player={};
 assert.deepEqual(["gm","trusted","player"].map(l=>[gm,trusted,player].map(u=>canHighlight(u,l))),[[true,false,false],[true,true,false],[true,true,true]]);
 assert.equal(canHighlight(undefined,"player"),false);
});
test("mouse shortcut needs exactly the chosen modifiers",()=>{
 assert.equal(modifiersMatch({ctrlKey:true},"Control"),true);assert.equal(modifiersMatch({metaKey:true},"Control"),true);
 for(const event of [{},{shiftKey:true},{ctrlKey:true,shiftKey:true},{ctrlKey:true,altKey:true}])assert.equal(modifiersMatch(event,"Control"),false);
 assert.equal(modifiersMatch({ctrlKey:true,shiftKey:true},"Control+Shift"),true);assert.equal(modifiersMatch({shiftKey:true},"Shift"),true);
});
test("highlight messages accept only bounded, well-formed data",()=>{
 assert.deepEqual(normalizeHighlight({kind:"highlight",id:"a",selector:"#x",extra:1}),{kind:"highlight",id:"a",to:null,selector:"#x"});
 assert.deepEqual(normalizeHighlight({kind:"highlight-failed",id:"a",to:"u"}),{kind:"highlight-failed",id:"a",to:"u"});
 for(const bad of [null,{},{kind:"stroke",id:"a"},{kind:"highlight",id:"a"},{kind:"highlight",id:"a",selector:5},{kind:"highlight",id:"a",selector:"x".repeat(MAX_SELECTOR+1)},{kind:"highlight",id:"a",to:{},selector:"#x"},{kind:"highlight-failed",id:"a"}])assert.equal(normalizeHighlight(bad),null);
});
test("highlight texts are translated",()=>{
 const source=readFileSync(new URL("../scripts/highlight.mjs",import.meta.url),"utf8");
 const keys=[...Object.values(LEVELS),...[...source.matchAll(/(?<!\.)\b(?:tr|add)\("([^"]+)"/g)].map(m=>m[1]),...[...source.matchAll(/option\("[^"]+","([^"]+)","([^"]+)"/g)].flatMap(m=>[m[1],m[2]]),...[...source.matchAll(/bind\("[^"]+","([^"]+)"/g)].map(m=>m[1])];
 assert.ok(keys.length>=19);for(const key of keys)assert.ok(translationKeys.includes(key),key);
});
test("highlight color accepts text or Color objects and falls back to the default",()=>{
 assert.equal(highlightColor("#33AAFF"),"#33aaff");assert.equal(highlightColor(Object.assign(new Number(0x33aaff),{css:"#33aaff"})),"#33aaff");
 for(const bad of [null,undefined,"","red","#fff;}",12])assert.equal(highlightColor(bad),DEFAULT_COLOR);
});
