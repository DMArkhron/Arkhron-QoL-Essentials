import {STROKE_LIFETIME,PING_LIFETIME,MAX_POINTS,MAX_STROKES,normalizeStroke,handQueue,pingPosition,strokeOpacity} from "./table-model.mjs";
import {renderHands,removeHands,portrait} from "./hands-view.mjs";
const ID="arkhron-qol",CHANNEL="module."+ID;
let tr,layer,mode=null,stroke=null,oldCursor="",board,handDialog=null;
const drawings=new Map(),pings=new Map(),recent=new Map();
let fadeFrame=null, selectedControl=null;
const controlSelection=()=>[ui.controls?.control?.name??ui.controls?.activeControl,
 ui.controls?.tool?.name??ui.controls?.activeTool];
const enabled=k=>game.settings.get(ID,k);
const current=()=>canvas?.ready?canvas.scene?.id:null;
const authorColor=()=>{const c=game.user.color;const n=typeof c==="number"?c:Number.parseInt(String(c).replace(/^#/,""),16);return Number.isFinite(n)?n&0xffffff:0xe4bc75;};
const escape=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function canvasBoard(){return canvas?.app?.canvas??canvas?.app?.view??document.querySelector("#board");}
function point(event){const p=new PIXI.Point();const events=canvas.app.renderer.events;if(events?.mapPositionToPoint){events.mapPositionToPoint(p,event.clientX,event.clientY);return canvas.stage.toLocal(p);}return canvas.canvasCoordinatesFromClient({x:event.clientX,y:event.clientY});}
function clearGraphic(g){if(g&&!g.destroyed){g.parent?.removeChild(g);g.destroy();}}
function makeLayer(){if(!current())return;layer=new PIXI.Container();layer.name=ID+"-temporary";layer.eventMode="none";layer.interactiveChildren=false;layer.zIndex=1000001;canvas.stage.addChild(layer);}
function drawGraphic(g,points,color){if(!g||g.destroyed||!points.length)return;g.clear();const width=4/(Math.abs(canvas.stage.scale.x)||1);g.lineStyle(width+3/(Math.abs(canvas.stage.scale.x)||1),0x0b0e13,.85);g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);g.lineStyle(width,color,1);g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);}
function removeStroke(id){const entry=drawings.get(id);if(!entry)return;clearTimeout(entry.timer);clearGraphic(entry.graphics);drawings.delete(id);}
function updateFade(now){
 fadeFrame=null;
 for(const [id,entry] of drawings){const opacity=strokeOpacity(now-entry.started);if(opacity<=0||entry.graphics.destroyed)removeStroke(id);else entry.graphics.alpha=opacity;}
 if(drawings.size)fadeFrame=requestAnimationFrame(updateFade);
}
function showStroke(raw){
 if(!enabled("temporaryDrawing")||!layer||layer.destroyed)return;
 const data=normalizeStroke(raw,current());if(!data||drawings.has(data.id))return;
 while(drawings.size>=MAX_STROKES)removeStroke(drawings.keys().next().value);
 const g=new PIXI.Graphics();g.eventMode="none";layer.addChild(g);drawGraphic(g,data.points,data.color);
 drawings.set(data.id,{graphics:g,started:performance.now(),timer:setTimeout(()=>removeStroke(data.id),STROKE_LIFETIME)});
 if(fadeFrame===null)fadeFrame=requestAnimationFrame(updateFade);
}
export {endMode as cancelCanvasMode};
function endMode(){if(stroke){clearGraphic(stroke.graphics);stroke=null;}if(board)board.style.cursor=oldCursor;board=null;mode=null;selectedControl=null;}
function startMode(next){
 if(mode===next){endMode();return;}
 endMode();if(!current())return ui.notifications.warn(tr("Abra uma cena primeiro."));
 board=canvasBoard();if(!board)return;
 oldCursor=board.style.cursor;board.style.cursor="crosshair";mode=next;selectedControl=controlSelection();
 ui.notifications.info(tr(next==="draw"?"Lápis ativo: arraste no mapa; Esc para sair.":"Ping do mestre: clique no mapa; Esc para cancelar."));
}
function releaseAfterSelection(){
 if(!selectedControl)return;
 const selection=controlSelection();
 if(selection.some((value,index)=>value!==selectedControl[index]))endMode();
}
function onDown(e){
 releaseAfterSelection();
 if(!mode||!current()||e.button!==0||e.target!==board)return;
 e.preventDefault();e.stopImmediatePropagation();
 const p=point(e);
 if(mode==="ping"){endMode();if(game.user.isGM&&enabled("enhancedPing"))void canvas.ping({x:p.x,y:p.y},{duration:PING_LIFETIME});return;}
 if(stroke||!enabled("temporaryDrawing")||!layer)return;
 const g=new PIXI.Graphics();g.eventMode="none";layer.addChild(g);
 stroke={graphics:g,points:[[p.x,p.y]],color:authorColor(),pointer:e.pointerId,sceneId:current()};
}
function onMove(e){
 if(!stroke||stroke.pointer!==e.pointerId)return;
 e.preventDefault();e.stopImmediatePropagation();const p=point(e),last=stroke.points.at(-1);
 if(Math.hypot(p.x-last[0],p.y-last[1])<2||stroke.points.length>=MAX_POINTS)return;
 stroke.points.push([p.x,p.y]);drawGraphic(stroke.graphics,stroke.points,stroke.color);
}
function onUp(e){
 if(!stroke||stroke.pointer!==e.pointerId)return;
 e.preventDefault();e.stopImmediatePropagation();const s=stroke;stroke=null;clearGraphic(s.graphics);
 if(e.type==="pointercancel"||s.points.length<2||s.sceneId!==current())return;
 const data={kind:"stroke",sceneId:s.sceneId,id:foundry.utils.randomID(),points:s.points,color:s.color};
 showStroke(data);game.socket.emit(CHANNEL,data);
}
function updatePings(){
 const view=canvasBoard(),rect=view?.getBoundingClientRect();if(!rect||!canvas.stage)return;
 const screen=canvas.app.renderer.screen??canvas.app.screen;
 const sidebar=document.querySelector("#sidebar")?.getBoundingClientRect();
 const usableWidth=sidebar&&sidebar.width>0&&sidebar.left>rect.left?Math.min(rect.width,sidebar.left-rect.left):rect.width;
 for(const p of pings.values()){
   const global=canvas.stage.toGlobal(new PIXI.Point(p.x,p.y)),x=global.x*rect.width/(screen?.width||rect.width),y=global.y*rect.height/(screen?.height||rect.height);
   const location=pingPosition(x,y,usableWidth,rect.height);if(!location)continue;
   p.node.style.left=rect.left+location.x+"px";p.node.style.top=rect.top+location.y+"px";p.node.classList.toggle("aq-ping-offscreen",location.offscreen);p.node.style.setProperty("--angle",location.angle+"deg");
 }
}
function removePing(id){const p=pings.get(id);if(p){clearTimeout(p.timer);p.node.remove();pings.delete(id);}}
function highlightPing(user,position){
 if(!enabled("enhancedPing")||!user?.isGM||!current()||!Number.isFinite(position?.x)||!Number.isFinite(position?.y))return;
 const key=user.id+":"+Math.round(position.x)+":"+Math.round(position.y),now=Date.now();
 if(now-(recent.get(key)??0)<300)return;recent.set(key,now);
 for(const [k,t] of recent)if(now-t>PING_LIFETIME)recent.delete(k);
 while(pings.size>=8)removePing(pings.keys().next().value);
 const id=foundry.utils.randomID(),node=document.createElement("div");node.className="aq-gm-ping";node.setAttribute("role","status");
 const ring=document.createElement("div");ring.className="aq-ping-ring";const arrow=document.createElement("div");arrow.className="aq-ping-arrow";arrow.textContent="➤";const label=document.createElement("strong");label.textContent=tr("Ping do mestre");node.append(ring,arrow,label);document.body.append(node);
 pings.set(id,{x:position.x,y:position.y,node,timer:setTimeout(()=>removePing(id),PING_LIFETIME)});updatePings();
}
function wrapPings(){
 const CanvasClass=foundry.canvas.Canvas,Controls=foundry.canvas.layers.ControlsLayer;
 const wrap=(proto,method,path,sideEffect,prepare=args=>args)=>{
   if(typeof proto?.[method]!=="function")return;
   const effect=args=>{try{sideEffect(...args);}catch(err){console.warn(ID,err);}};
   if(game.modules.get("lib-wrapper")?.active&&globalThis.libWrapper?.register){try{globalThis.libWrapper.register(ID,path,function(wrapped,...args){effect(args);return wrapped(...prepare(args));},"WRAPPER");return;}catch(err){console.warn(ID,err);}}
   try{const prev=proto[method];proto[method]=function(...args){effect(args);return prev.apply(this,prepare(args));};}catch(err){console.warn(ID,err);}
 };
 wrap(CanvasClass?.prototype,"ping","foundry.canvas.Canvas.prototype.ping",position=>highlightPing(game.user,position),args=>game.user.isGM&&enabled("enhancedPing")?[args[0],{...args[1],duration:PING_LIFETIME},...args.slice(2)]:args);
 wrap(Controls?.prototype,"handlePing","foundry.canvas.layers.ControlsLayer.prototype.handlePing",(user,position,data)=>{if(!data?.scene||data.scene===current())highlightPing(user,position);},args=>args[0]?.isGM&&enabled("enhancedPing")&&(!args[2]?.scene||args[2].scene===current())?[args[0],args[1],{...args[2],pull:true},...args.slice(3)]:args);
}
function clearScene(){endMode();if(fadeFrame!==null){cancelAnimationFrame(fadeFrame);fadeFrame=null;}for(const id of [...drawings.keys()])removeStroke(id);for(const id of [...pings.keys()])removePing(id);recent.clear();clearGraphic(layer);layer=null;}
async function sendNotice(kind){
 const flag=kind==="pause"?"safetyPause":"raisedHand";
 if(!enabled(kind==="pause"?"safetyTools":"handTools"))return;
 const title=tr(kind==="pause"?"Pausa de segurança":"Mão levantada"),body=tr(kind==="pause"?"Vamos pausar a mesa. Não é necessário explicar o motivo.":"Gostaria de falar quando houver uma oportunidade.");
 await ChatMessage.create({speaker:ChatMessage.getSpeaker({alias:game.user.name}),content:'<div class="aq-table-notice '+(kind==="pause"?"aq-safety":"aq-hand")+'"><strong><i class="fa-solid '+(kind==="pause"?"fa-hand":"fa-hand-paper")+'"></i> '+escape(title)+'</strong><p>'+escape(body)+'</p></div>',flags:{[ID]:{[flag]:true}}});
}
const raised=()=>handQueue(game.users.map(u=>({id:u.id,name:u.name,isGM:u.isGM,active:u.active,hand:u.getFlag(ID,"raisedHand")})),game.world.id);
const cssColor=c=>{const text=typeof c==="string"?c:c?.css;return /^#[0-9a-f]{6}$/i.test(text??"")?text:"#e4bc75";};
async function lowerHand(id){const user=game.users.get(id);if(user&&enabled("handTools")&&(game.user.isGM||user.id===game.user.id))await user.unsetFlag(ID,"raisedHand");}
function renderRaisedHands(){
 if(!enabled("handTools")){removeHands();return;}
 const entries=raised().map(({id,name,hand})=>{const user=game.users.get(id),actor=user?.character;return {id,name,character:actor&&actor.name!==name?actor.name:"",image:portrait(actor?.img,user?.avatar),color:cssColor(user?.color),at:hand.at,canLower:game.user.isGM||id===game.user.id};});
 renderHands(entries,{tr,now:()=>game.time.serverTime??Date.now(),onLower:lowerHand,onMore:game.user.isGM?openHands:null});
}
const QueueBase=foundry.applications.api.HandlebarsApplicationMixin(foundry.applications.api.ApplicationV2);
class SpeakingQueue extends QueueBase{
 static DEFAULT_OPTIONS={id:"arkhron-speaking-queue",classes:["aq-app","aq-queue"],window:{title:"Speaking queue",resizable:true},position:{width:390,height:360}};
 static PARTS={main:{template:"modules/arkhron-qol/templates/speaking-queue.hbs"}};
 get title(){return tr("Fila de fala");}
 async _prepareContext(){return {title:tr("Fila de fala"),hint:tr("Selecione quem recebeu a palavra para baixar sua mão."),empty:tr("Nenhuma mão levantada."),ack:tr("Baixar mão"),users:raised().map((u,i)=>({...u,number:i+1}))};}
 _onRender(context,options){super._onRender(context,options);for(const b of this.element.querySelectorAll("[data-ack]"))b.addEventListener("click",async()=>{if(!game.user.isGM)return;await lowerHand(b.dataset.ack);this.render();});}
}
function openHands(){if(!game.user.isGM||!enabled("handTools"))return;handDialog??=new SpeakingQueue();handDialog.render({force:true});}
async function toggleHand(){
 if(!enabled("handTools"))return;
 const previous=game.user.getFlag(ID,"raisedHand");
 if(previous?.worldId===game.world.id){await game.user.unsetFlag(ID,"raisedHand");ui.notifications.info(tr("Mão abaixada."));}
 else{await game.user.setFlag(ID,"raisedHand",{worldId:game.world.id,at:game.time.serverTime??Date.now()});await sendNotice("hand");ui.notifications.info(tr("Mão levantada"));}
 renderRaisedHands();
}
export function registerTableSettings(translate){
 tr=translate;
 for(const [key,label,hint] of [["temporaryDrawing","Lápis temporário","Permite desenhos compartilhados por cinco segundos."],["enhancedPing","Ping destacado do mestre","Realça pings do mestre por quatro segundos e centraliza a câmera."],["safetyTools","Pausa de segurança","Permite solicitar uma pausa no chat."],["handTools","Levantar a mão","Permite entrar na fila de fala."]])game.settings.register(ID,key,{name:tr(label),hint:tr(hint),scope:"world",config:true,type:Boolean,default:true,requiresReload:true});
}
export function initTableTools(){
 game.socket.on(CHANNEL,data=>{if(data?.kind==="stroke")showStroke(data);});
 document.addEventListener("pointerdown",onDown,true);document.addEventListener("pointermove",onMove,true);document.addEventListener("pointerup",onUp,true);document.addEventListener("pointercancel",onUp,true);
 document.addEventListener("click",e=>{
  if(mode&&e.target?.closest?.("#scene-controls button, #scene-controls [data-tool], #scene-controls [data-control], .ah-tool-flyout button"))endMode();
 },true);
 Hooks.on("renderSceneControls",releaseAfterSelection);
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&mode){endMode();e.preventDefault();e.stopPropagation();}},true);
 Hooks.on("canvasReady",()=>{clearScene();makeLayer();});Hooks.on("canvasTearDown",clearScene);Hooks.on("canvasPan",updatePings);window.addEventListener("resize",updatePings);
 Hooks.on("createChatMessage",message=>{if(message.getFlag(ID,"safetyPause")&&enabled("safetyTools"))ui.notifications.warn(tr("Pausa de segurança")+" — "+tr("Vamos pausar a mesa. Não é necessário explicar o motivo."),{permanent:false});else if(message.getFlag(ID,"raisedHand")&&enabled("handTools"))ui.notifications.info((message.author?.name??message.speaker?.alias??"")+" — "+tr("Mão levantada"));});
 Hooks.on("renderPlayers",renderRaisedHands);Hooks.on("updateUser",()=>{renderRaisedHands();if(handDialog?.rendered)handDialog.render();});Hooks.on("userConnected",()=>{renderRaisedHands();if(handDialog?.rendered)handDialog.render();});
 wrapPings();if(current())makeLayer();renderRaisedHands();
}
export const tableAPI={togglePencil:()=>{if(enabled("temporaryDrawing"))startMode("draw");},masterPing:()=>{if(game.user.isGM&&enabled("enhancedPing"))startMode("ping");},requestPause:()=>sendNotice("pause"),toggleHand,openHands,isToolEnabled:method=>{const key={togglePencil:"temporaryDrawing",masterPing:"enhancedPing",requestPause:"safetyTools",toggleHand:"handTools",openHands:"handTools"}[method];return !key||enabled(key);}};
