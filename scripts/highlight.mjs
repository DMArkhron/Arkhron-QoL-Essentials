// Destaque da interface: aponta um botão, item ou mensagem na tela das outras pessoas.
// Adaptado do Remote Highlight UI 2.3.7, © 2022 itamarcu/shemetz, licença MIT (LICENSES/Remote-Highlight-UI.MIT.txt).
import {HIGHLIGHT_DURATION,FAILED_DURATION,DEFAULT_COLOR,highlightColor,LEVELS,MODIFIERS,canHighlight,modifiersMatch,normalizeHighlight} from "./highlight-model.mjs";
import {uniqueSelector} from "./highlight-selector.mjs";
import {cancelCanvasMode} from "./table-tools.mjs";
const ID="arkhron-qol",CHANNEL="module."+ID,ORIGINAL="remote-highlight-ui",TOOL="arkhronHighlight",PADDING=5;
let tr=key=>key,installed=false,tool=false,swallow=null,target=null,box=null,preview=null,shown=null,lastSent=null;
const pointer={x:0,y:0};
const get=key=>game.settings.get(ID,key);
const allowed=(user=game.user)=>canHighlight(user,get("highlightLevel"));
const originalActive=()=>game.modules.get(ORIGINAL)?.active===true;
const isBoard=element=>element===(canvas?.app?.canvas??canvas?.app?.view??null)||element?.id==="board";
const under=(x,y)=>{const element=document.elementFromPoint(x,y);return !element||element===document.documentElement||element===document.body||isBoard(element)?null:element;};
export const isHighlightAvailable=()=>installed&&allowed();

/* -------------------------------------------- */
/*  Desenho                                     */
/* -------------------------------------------- */

function makeBox(cls){const node=document.createElement("div");node.className=cls;node.hidden=true;node.setAttribute("aria-hidden","true");document.body.append(node);return node;}
function place(node,rect){
  const values={left:rect.left-PADDING,top:rect.top-PADDING,width:rect.width+2*PADDING,height:rect.height+2*PADDING};
  for(const [key,value] of Object.entries(values)){const text=Math.round(value)+"px";if(node.style[key]!==text)node.style[key]=text;}
}
function paintColor(value=get("highlightColor")){document.documentElement.style.setProperty("--aq-highlight-color",highlightColor(value));}
function hide(){if(shown)cancelAnimationFrame(shown.frame);shown=null;if(box)box.hidden=true;}
function follow(now){
  if(!shown)return;
  // A janela pode ter sido redesenhada durante o destaque.
  if(!shown.element.isConnected)shown.element=resolve(shown.selector);
  const rect=shown.element?.getBoundingClientRect();
  if(now>=shown.until||!rect||!rect.width&&!rect.height){hide();return;}
  place(box,rect);shown.frame=requestAnimationFrame(follow);
}
function show(id,element,selector){
  hide();setTool(false);
  box.className="aq-highlight";
  // Começa do tamanho da tela e se fecha sobre o elemento.
  box.style.transition="none";place(box,{left:0,top:0,width:innerWidth,height:innerHeight});box.hidden=false;void box.offsetWidth;box.style.transition="";
  shown={id,element,selector,until:performance.now()+HIGHLIGHT_DURATION,frame:requestAnimationFrame(follow)};
}
function resolve(selector){try{return document.querySelector(selector);}catch{return null;}}

/* -------------------------------------------- */
/*  Trazer o elemento para a vista              */
/* -------------------------------------------- */

function openTabs(element){
  const tabs=[];for(let node=element.parentElement;node;node=node.parentElement)if(node.matches(".tab[data-tab]"))tabs.unshift(node);
  for(const node of tabs){
    const tab=node.dataset.tab,group=node.dataset.group;
    if(node.closest("#sidebar")&&Object.hasOwn(ui.sidebar?.constructor?.TABS??ui.sidebar?.TABS??{},tab)){
      if(ui.sidebar.tabGroups?.primary!==tab)ui.sidebar.changeTab(tab,"primary");
      if(!ui.sidebar.expanded)ui.sidebar.expand();
      continue;
    }
    if(node.classList.contains("active"))continue;
    const app=foundry.applications.instances.get(node.closest(".application")?.id);
    if(app)app.changeTab(tab,group??"primary");
    else ui.windows?.[node.closest(".app[data-appid]")?.dataset.appid]?.activateTab?.(tab,group?{group}:{});
  }
}
function scrollTo(element){
  const smooth=!matchMedia("(prefers-reduced-motion: reduce)").matches;
  let inner=element;
  for(let node=element.parentElement;node&&node!==document.body;node=node.parentElement){
    if(node.scrollHeight<=node.clientHeight||!/(auto|scroll)/.test(getComputedStyle(node).overflowY))continue;
    const a=inner.getBoundingClientRect(),b=node.getBoundingClientRect();
    if(a.top<b.top||a.bottom>b.bottom)node.scrollBy({top:a.top+a.height/2-b.top-b.height/2,behavior:smooth?"smooth":"instant"});
    inner=node;
  }
}
/** Mostra na própria tela. Devolve falso se o elemento não existe ou não pode ser visto. */
function reveal({id,selector}){
  const element=resolve(selector);if(!element)return false;
  try{openTabs(element);}catch(error){console.warn(ID,error);}
  const current=element.isConnected?element:resolve(selector),rect=current?.getBoundingClientRect();
  if(!rect||!rect.width&&!rect.height)return false;
  scrollTo(current);show(id,current,selector);return true;
}

/* -------------------------------------------- */
/*  Envio e recebimento                         */
/* -------------------------------------------- */

function send(element){
  if(!element||!isHighlightAvailable())return;
  const selector=uniqueSelector(element);
  const data=normalizeHighlight({kind:"highlight",id:foundry.utils.randomID(),to:target,selector});
  if(!data)return;
  lastSent=data.id;
  game.socket.emit(CHANNEL,{...data,from:game.user.id});
  reveal(data);
}
function onSocket(raw,userId){
  const data=normalizeHighlight(raw);if(!data||data.to&&data.to!==game.user.id)return;
  // O servidor informa quem enviou; o campo "from" é só reserva.
  const sender=game.users.get(typeof userId==="string"?userId:raw.from);
  if(!sender||sender.id===game.user.id)return;
  if(data.kind==="highlight-failed"){
    if(data.id!==lastSent||shown?.id!==data.id)return;
    box.classList.add("aq-highlight-failed");shown.until=Math.min(shown.until,performance.now()+FAILED_DURATION);return;
  }
  if(!get("receiveHighlights")||!allowed(sender))return;
  if(!reveal(data)){hide();game.socket.emit(CHANNEL,{kind:"highlight-failed",id:data.id,to:sender.id,from:game.user.id});}
}

/* -------------------------------------------- */
/*  Ferramenta e mouse                          */
/* -------------------------------------------- */

function setTool(on){
  on=!!on&&isHighlightAvailable();if(tool===on)return;
  tool=on;if(preview)preview.hidden=true;
  if(on){cancelCanvasMode();ui.notifications.info(tr("Destaque ativo: clique em algo da interface; Esc para sair."));}
  const entry=ui.controls?.controls?.tokens?.tools?.[TOOL];
  if(entry){entry.active=on;ui.controls.render();}
}
export function toggleHighlight(){setTool(!tool);}
const stop=event=>{event.preventDefault();event.stopImmediatePropagation();};
const isOwnButton=element=>!!element?.closest?.('[data-tool="'+TOOL+'"]');
function onGesture(event){
  if(!tool){
    // Resto do clique que escolheu o elemento: o botão destacado não pode ser acionado.
    if(swallow&&event.type!=="pointerdown"&&event.button===0){stop(event);if(event.type==="click")endSwallow();}
    else if(event.type==="pointerdown")endSwallow();
    return;
  }
  if(event.button!==0||isOwnButton(event.target))return;
  stop(event);
  if(event.type!=="pointerup"&&!(event.type==="pointerdown"&&isBoard(event.target)))return;
  const element=event.type==="pointerup"?under(event.clientX,event.clientY):null;
  endSwallow();swallow=setTimeout(endSwallow,300);
  if(element)send(element);
  setTool(false);
}
function endSwallow(){clearTimeout(swallow);swallow=null;}
function onMove(event){
  pointer.x=event.clientX;pointer.y=event.clientY;
  if(!tool)return;
  const element=under(pointer.x,pointer.y);
  preview.hidden=!element||isOwnButton(element);if(!preview.hidden)place(preview,element.getBoundingClientRect());
}
const isShortcut=event=>event.button!==0&&(event.button!==2||get("highlightRightClick"))&&isHighlightAvailable()&&modifiersMatch(event,get("highlightModifiers"))&&!isBoard(event.target);
function onAuxClick(event){if(!isShortcut(event))return;stop(event);send(under(event.clientX,event.clientY));}
// Evita a rolagem automática do clique do meio e o menu do botão direito.
function onAuxDown(event){if(event.button===1&&isShortcut(event))event.preventDefault();}
function onMenu(event){if(event.button===2&&isShortcut(event))stop(event);}
function onKey(event){if(event.key==="Escape"&&tool){stop(event);setTool(false);}}

/* -------------------------------------------- */
/*  Lista de jogadores                          */
/* -------------------------------------------- */

function setTarget(id){target=id;paintTarget();}
function paintTarget(){
  for(const node of document.querySelectorAll("#players [data-user-id]"))node.classList.toggle("aq-highlight-target",node.dataset.userId===target);
}
function onUserMenu(_app,items){
  const add=(label,icon,visible,action)=>items.push(game.release.generation>=14
    ?{label:tr(label),icon,visible,onClick:(_event,li)=>action(li.dataset.userId)}
    :{name:tr(label),icon:'<i class="'+icon+'"></i>',condition:visible,callback:li=>action(li.dataset.userId)});
  add("Destacar só para esta pessoa","fa-solid fa-bullseye",li=>isHighlightAvailable()&&li.dataset.userId!==game.user.id&&li.dataset.userId!==target,setTarget);
  add("Voltar a destacar para todos","fa-solid fa-ban",li=>isHighlightAvailable()&&li.dataset.userId===target,()=>setTarget(null));
}

/* -------------------------------------------- */
/*  Registro                                    */
/* -------------------------------------------- */

export function registerHighlight(translate){
  tr=translate;
  const option=(key,name,hint,data)=>game.settings.register(ID,key,{name:tr(name),hint:tr(hint),config:true,...data});
  option("remoteHighlight","Destacar interface","Aponta um botão, item ou mensagem na tela dos outros: use a ferramenta nos controles de token ou Ctrl + clique do meio.",{scope:"world",type:Boolean,default:true,requiresReload:true});
  option("highlightLevel","Quem pode destacar","Define quem pode enviar destaques para a tela dos outros.",{scope:"world",type:String,default:"trusted",choices:Object.fromEntries(Object.entries(LEVELS).map(([key,label])=>[key,tr(label)])),requiresReload:true});
  option("highlightColor","Cor do destaque","Cor do contorno na tela de todos. O aviso de falha continua vermelho.",{scope:"world",type:new foundry.data.fields.ColorField({nullable:true,initial:DEFAULT_COLOR}),default:DEFAULT_COLOR,onChange:value=>{if(installed)paintColor(value);}});
  option("receiveHighlights","Receber destaques","Mostra na sua tela os destaques enviados por outras pessoas.",{scope:"client",type:Boolean,default:true});
  option("highlightModifiers","Teclas para destacar com o mouse","Segure estas teclas e use o clique do meio para destacar.",{scope:"client",type:String,default:"Control",choices:{...MODIFIERS}});
  option("highlightRightClick","Destacar também com o botão direito","Com as mesmas teclas, o botão direito destaca em vez de abrir o menu.",{scope:"client",type:Boolean,default:false});
  const bind=(key,name,action)=>game.keybindings.register(ID,key,{name:tr(name),editable:[],onDown:()=>{if(!isHighlightAvailable())return false;action();return true;}});
  bind("toggleHighlight","Ligar ou desligar o destaque da interface",toggleHighlight);
  bind("instantHighlight","Destacar o que está sob o cursor",()=>send(under(pointer.x,pointer.y)));
  Hooks.once("setup",installHighlight);
}
function installHighlight(){
  if(!get("remoteHighlight"))return;
  if(originalActive()){
    if(game.user.isGM)Hooks.once("ready",()=>ui.notifications.warn(tr("O módulo Remote Highlight UI está ativo; o destaque do QoL Essentials ficou desligado para evitar conflito.")));
    return;
  }
  installed=true;box=makeBox("aq-highlight");preview=makeBox("aq-highlight-preview");paintColor();
  game.socket.on(CHANNEL,onSocket);
  for(const type of ["pointerdown","mousedown","pointerup","mouseup","click"])document.addEventListener(type,onGesture,true);
  document.addEventListener("pointermove",onMove,{capture:true,passive:true});
  document.addEventListener("mousedown",onAuxDown,true);
  document.addEventListener("auxclick",onAuxClick,true);
  document.addEventListener("contextmenu",onMenu,true);
  document.addEventListener("keydown",onKey,true);
  Hooks.on("getUserContextOptions",onUserMenu);
  Hooks.on("renderPlayers",paintTarget);
  Hooks.on("userConnected",(user,connected)=>{if(!connected&&user.id===target)setTarget(null);});
  Hooks.on("getSceneControlButtons",controls=>{
    const tools=controls.tokens?.tools;if(!tools||!allowed())return;
    tools[TOOL]={name:TOOL,title:tr("Destacar interface"),icon:"fa-solid fa-highlighter",order:Object.keys(tools).length,toggle:true,active:tool,visible:true,onChange:(_event,active)=>setTool(active??!tool)};
  });
}
