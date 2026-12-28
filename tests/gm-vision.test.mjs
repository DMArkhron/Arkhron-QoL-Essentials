import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHatchFilter,extendMaskingFilter} from "../scripts/gm-vision.mjs";
import {translationKeys} from "../scripts/i18n.mjs";

let run=0;
async function boot({isGM=true,enabled=true,noCanvas=false,original=false,active=false}={}){
 const hooks={},values={"core.noCanvas":noCanvas,"arkhron-qol.gmVision":enabled,"arkhron-qol.gmVisionActive":active},defs={},bindings={},warnings=[];
 const add=(name,fn)=>(hooks[name]??=[]).push(fn);
 globalThis.Hooks={on:add,once:add};
 globalThis.PIXI={AlphaFilter:class {alpha=1;},LegacyGraphics:class {beginFill(){return this;}drawShape(){return this;}endFill(){return this;}}};
 class Base{static create(){return new this();}apply(){}}
 class Masking{static FILTER_MODES={ILLUMINATION:1};static defaultUniforms={mode:0};static fragmentHeader="HEADER";static fragmentPostProcess(){return "POST";}}
 class Token{constructor(o){Object.assign(this,{detectionFilter:null,sees:true,document:{hidden:false},renderFlags:{set:f=>{this.flagged=f;}}},o);}get isVisible(){this.detectionFilter=null;return this.sees;}}
 globalThis.foundry={canvas:{rendering:{filters:{AbstractBaseFilter:Base}}},helpers:{interaction:{KeyboardManager:{MODIFIER_KEYS:{CONTROL:"Control"}}}}};
 globalThis.CONFIG={Token:{objectClass:Token},Canvas:{visualEffectsMaskingFilter:Masking}};
 globalThis.ui={controls:{element:null},notifications:{warn:m=>warnings.push(m)}};
 globalThis.canvas={ready:true,dimensions:{rect:{}},perception:{update(f){this.last=f;}},tokens:{placeables:[]},effects:{visionSources:[{active:true}],illumination:{filter:{uniforms:{}}},darkness:{filter:{alpha:1}}}};
 globalThis.game={release:{generation:14},user:{isGM},modules:new Map([["gm-vision",{active:original}]]),
  settings:{register:(id,k,d)=>{defs[k]=d;},get:(id,k)=>values[id+"."+k],set:async(id,k,v)=>{values[id+"."+k]=v;defs[k].onChange?.(v);}},
  keybindings:{register:(id,k,d)=>{bindings[k]=d;}}};
 const mod=await import("../scripts/gm-vision.mjs?run="+(++run));
 mod.registerGMVision(key=>key);
 const fire=(name,...args)=>{for(const fn of hooks[name]??[])fn(...args);};
 fire("setup");
 return {mod,fire,values,defs,bindings,warnings,Token,token:o=>new CONFIG.Token.objectClass(o)};
}

test("GM vision is off for players, without canvas, when disabled and beside the original module",async()=>{
 for(const options of [{isGM:false},{noCanvas:true},{enabled:false},{original:true}]){
  const t=await boot(options);
  assert.equal(CONFIG.Token.objectClass,t.Token);
  assert.equal(t.mod.isGMVisionAvailable(),false);
  assert.equal(t.bindings.toggleGMVision.onDown(),false);
  await t.mod.toggleGMVision();
  assert.equal(t.values["arkhron-qol.gmVisionActive"],false);
  t.fire("ready");
  assert.equal(t.warnings.length,options.original?1:0);
 }
});
test("tokens follow Foundry while off and are revealed with hatching while on",async()=>{
 const t=await boot();
 const unseen=t.token({sees:false}),hidden=t.token({document:{hidden:true}}),plain=t.token({}),filtered=t.token({sees:false,isFilteredOut:true}),culled=t.token({sees:false,_testCulled:()=>true}),config=t.token({sees:false,_preview:{previewType:"config"}});
 assert.equal(unseen.isVisible,false);assert.equal(hidden.isVisible,true);assert.equal(hidden.detectionFilter,null);
 canvas.tokens.placeables=[unseen,hidden];
 assert.equal(t.bindings.toggleGMVision.onDown(),true);await null;
 assert.equal(t.mod.isGMVisionActive(),true);
 assert.deepEqual(canvas.perception.last,{refreshVision:true});assert.deepEqual(hidden.flagged,{refreshVisibility:true});
 assert.equal(unseen.isVisible,true);assert.ok(unseen.detectionFilter);
 assert.equal(hidden.isVisible,true);assert.ok(hidden.detectionFilter);
 assert.equal(plain.isVisible,true);assert.equal(plain.detectionFilter,null);
 for(const token of [filtered,culled,config])assert.equal(token.isVisible,false);
 canvas.effects.visionSources=[];assert.equal(unseen.isVisible,false);
});
test("toggling updates fog, light and darkness, and survives a closed canvas",async()=>{
 const t=await boot();let fog;
 t.fire("drawCanvasVisibility",{addChild:g=>fog=g});assert.equal(fog.visible,false);
 const native={blendMode:7},layer={filter:native,filters:[native]};
 t.fire("drawCanvasDarknessEffects",layer);assert.equal(layer.filters[0],layer.filter);assert.notEqual(layer.filter,native);assert.equal(layer.filter.blendMode,7);
 await t.mod.toggleGMVision();
 assert.equal(fog.visible,true);assert.equal(canvas.effects.illumination.filter.uniforms.arkhronGMVision,true);assert.equal(canvas.effects.darkness.filter.alpha,.5);
 await t.mod.toggleGMVision();
 assert.equal(fog.visible,false);assert.equal(canvas.effects.darkness.filter.alpha,1);
 globalThis.canvas={ready:false};await t.mod.toggleGMVision();assert.equal(t.mod.isGMVisionActive(),true);
});
test("shader hooks match each Foundry generation and texts are translated",()=>{
 class Base{}
 assert.ok(createHatchFilter(Base,13).vertexShader.includes("vOffset"));
 assert.equal(createHatchFilter(Base,14).vertexShader,undefined);
 class Masking{static FILTER_MODES={ILLUMINATION:1};static defaultUniforms={mode:0};static fragmentHeader="HEADER";static fragmentPostProcess(){return "POST";}}
 const Ext=extendMaskingFilter(Masking);
 assert.match(Ext.fragmentHeader,/HEADER[\s\S]+uniform bool arkhronGMVision/);assert.match(Ext.fragmentPostProcess([]),/POST[\s\S]+mode == 1 && arkhronGMVision/);assert.equal(Ext.defaultUniforms.mode,0);
 const source=readFileSync(new URL("../scripts/gm-vision.mjs",import.meta.url),"utf8");
 for(const [,key] of source.matchAll(/tr\("([^"]+)"\)/g))assert.ok(translationKeys.includes(key),key);
});
