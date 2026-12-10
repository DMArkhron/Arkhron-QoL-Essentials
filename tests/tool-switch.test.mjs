import {test} from "node:test";
import assert from "node:assert/strict";

test("switching scene or Hub tools restores the canvas cursor and native input", async () => {
 const events=new Map(), hooks=new Map();
 const board={style:{cursor:"grab"}};
 globalThis.document={addEventListener:(name,fn)=>events.set(name,fn),querySelector:()=>null};
 globalThis.window={addEventListener(){}};
 globalThis.game={settings:{get:(_id,key)=>key==="temporaryDrawing",register(){}},socket:{on(){}},user:{},modules:new Map()};
 globalThis.canvas={ready:true,scene:{id:"scene"},app:{canvas:board},stage:{addChild(){}}};
 globalThis.PIXI={Container:class {}};
 globalThis.ui={controls:{control:{name:"tokens"},tool:{name:"select"}},notifications:{info(){}}};
 globalThis.foundry={applications:{api:{ApplicationV2:class {},HandlebarsApplicationMixin:Base=>Base}},canvas:{layers:{}}};
 globalThis.Hooks={on:(name,fn)=>hooks.set(name,fn)};
 const {initTableTools,registerTableSettings,tableAPI}=await import("../scripts/table-tools.mjs");
 registerTableSettings(key=>key);
 initTableTools();
 for(const selector of ["#scene-controls",".ah-tool-flyout"]){
  tableAPI.togglePencil();
  assert.equal(board.style.cursor,"crosshair");
  events.get("click")({target:{closest:value=>value.includes(selector)}});
  assert.equal(board.style.cursor,"grab");
  events.get("pointerdown")({target:board,button:0,preventDefault:()=>assert.fail("native input intercepted")});
 }
 tableAPI.togglePencil();
 hooks.get("renderSceneControls")();
 assert.equal(board.style.cursor,"crosshair");
 ui.controls.tool={name:"ruler"};
 hooks.get("renderSceneControls")();
 assert.equal(board.style.cursor,"grab");
});
