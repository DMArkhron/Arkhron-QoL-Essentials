import {test} from "node:test";
import assert from "node:assert/strict";
import {initials,portrait} from "../scripts/hands-view.mjs";
test("hand portraits prefer the character and skip default or video images",()=>{
 assert.equal(portrait("a.webp","b.png"),"a.webp");assert.equal(portrait("icons/svg/mystery-man.svg","b.png"),"b.png");
 assert.equal(portrait("a.webm",null),null);assert.equal(portrait(undefined,""),null);
});
test("initials stand in for a missing portrait",()=>{
 assert.equal(initials("Gamemaster [Mestre]"),"G");assert.equal(initials("ana maria souza"),"AS");assert.equal(initials(""),"?");
});
