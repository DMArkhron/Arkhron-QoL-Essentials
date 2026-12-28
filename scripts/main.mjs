import {MODES,createClock,readClock,displayClock,changeClock,visibleClocks,clampHudPosition} from "./model.mjs";
import {LANGUAGES,translate} from "./i18n.mjs";
import {registerTableSettings,initTableTools,tableAPI} from "./table-tools.mjs";
import {registerGMVision,toggleGMVision,isGMVisionAvailable,isGMVisionActive} from "./gm-vision.mjs";
import {registerHighlight,toggleHighlight,isHighlightAvailable} from "./highlight.mjs";
const ID="arkhron-qol";
const tr=key=>translate(key,game.settings.get(ID,"language"));
const {ApplicationV2,HandlebarsApplicationMixin,DialogV2}=foundry.applications.api;
const Base=HandlebarsApplicationMixin(ApplicationV2);
const isGM=()=>!!game.user?.isGM;
const prefs=k=>game.settings.get(ID,k);
const now=()=>Number.isFinite(game.time?.serverTime)?game.time.serverTime:Date.now();
const worldKey=()=>game.world.id;
const privateList=()=>isGM()?(prefs("privateClocks")[worldKey()]??[]):[];
const publicList=()=>prefs("publicClocks")??[];
const clocks=()=>visibleClocks(publicList(),privateList(),isGM());
let panel,hud,queue=Promise.resolve(),audio,seen=new Map(),interval;
let positions={},positionQueue=Promise.resolve(),drag=null,hudPending=false;
const layoutKey=()=>worldKey()+":"+game.user.id;
const safe=fn=>{queue=queue.then(fn).catch(error=>{console.error(ID,error);ui.notifications.error(tr("Não foi possível salvar o relógio."));});return queue;};
async function savePrivate(list){const values=foundry.utils.deepClone(prefs("privateClocks"));values[worldKey()]=list;await game.settings.set(ID,"privateClocks",values);}
async function saveList(list,pub){if(pub)await game.settings.set(ID,"publicClocks",list);else await savePrivate(list);}
function unlockAudio(){try{audio??=new (window.AudioContext??window.webkitAudioContext)();if(audio.state==="suspended")audio.resume().catch(()=>{});}catch{}}
function chime(){
  if(!prefs("sound")||!audio||audio.state!=="running")return;
  for(const [i,hz] of [660,880,990].entries()){
    const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+i*.19;osc.type="sine";osc.frequency.value=hz;gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.12,t+.025);gain.gain.exponentialRampToValueAtTime(.0001,t+.18);osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.2);
  }
}
function updateClockNode(node,c,t){
  const s=displayClock(c,t);node.querySelector("[data-value]").textContent=s.text;const status=node.querySelector("[data-status]");if(status)status.textContent=tr(s.status);
  node.classList.toggle("is-done",s.done);node.classList.toggle("is-running",s.running);
  const bar=node.querySelector("[data-progress]");if(bar)bar.style.width=(s.progress??0)+"%";
  const toggle=node.querySelector('[data-action="toggle"]');if(toggle){toggle.disabled=s.done;toggle.title=s.running?tr("Pausar"):tr("Iniciar / retomar");toggle.innerHTML=(s.running?'<i class="fa-solid fa-pause"></i> ':'<i class="fa-solid fa-play"></i> ')+tr(s.running?"Pausar":"Iniciar");}
}
function tick(checkAlarms=true){
  const list=clocks(),t=now(),byId=new Map(list.map(c=>[c.id,c]));
  for(const root of [hud,panel?.rendered?panel.element:null])if(root)for(const node of root.querySelectorAll("[data-clock]")){const c=byId.get(node.dataset.clock);if(c)updateClockNode(node,c,t);}
  if(!checkAlarms)return;
  for(const c of list){
    const done=readClock(c,t).done,previous=seen.get(c.id);
    if(previous===false&&done&&c.alarm){ui.notifications.info(c.title+" — "+tr("concluído!"));chime();}
    seen.set(c.id,done);
  }
  for(const id of seen.keys())if(!byId.has(id))seen.delete(id);
}
function make(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
function savePositions(){
  const snapshot={...positions},key=layoutKey();
  positionQueue=positionQueue.then(async()=>{const all=foundry.utils.deepClone(prefs("hudPositions"));all[key]=snapshot;await game.settings.set(ID,"hudPositions",all);}).catch(error=>{console.error(ID,error);ui.notifications.warn(tr("Não foi possível memorizar a posição dos relógios."));});
}
function setHudPosition(row,pos){
  const clamped=clampHudPosition(pos,{width:innerWidth,height:innerHeight},{width:row.offsetWidth,height:row.offsetHeight});
  row.style.left=clamped.x+"px";row.style.top=clamped.y+"px";return clamped;
}
function bindDrag(row,handle,id){
  handle.addEventListener("pointerdown",event=>{
    if(event.button!==0||drag)return;
    event.preventDefault();event.stopPropagation();
    const r=row.getBoundingClientRect();row.classList.add("aq-positioned","aq-dragging");hud.append(row);
    setHudPosition(row,{x:r.left,y:r.top});
    drag={id,row,pointer:event.pointerId,dx:event.clientX-r.left,dy:event.clientY-r.top,moved:false,startX:event.clientX,startY:event.clientY};
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener("pointermove",event=>{
    if(drag?.pointer!==event.pointerId||drag.row!==row)return;
    event.preventDefault();event.stopPropagation();
    if(Math.abs(event.clientX-drag.startX)+Math.abs(event.clientY-drag.startY)>3)drag.moved=true;
    if(drag.moved)setHudPosition(row,{x:event.clientX-drag.dx,y:event.clientY-drag.dy});
  });
  const finish=event=>{
    if(drag?.pointer!==event.pointerId||drag.row!==row)return;
    event.stopPropagation();const moved=drag.moved;drag=null;row.classList.remove("aq-dragging");
    if(handle.hasPointerCapture(event.pointerId))handle.releasePointerCapture(event.pointerId);
    if(moved){positions[id]={x:parseFloat(row.style.left),y:parseFloat(row.style.top)};savePositions();}
    if(hudPending||!moved){hudPending=false;renderHud();}
  };
  handle.addEventListener("pointerup",finish);handle.addEventListener("pointercancel",finish);handle.addEventListener("lostpointercapture",finish);
  handle.addEventListener("click",event=>event.stopPropagation());
  handle.addEventListener("contextmenu",event=>{event.preventDefault();event.stopPropagation();});
}
function renderHud(){
  if(drag){hudPending=true;return;}
  hud?.remove();hud=null;
  const list=clocks();if(!prefs("showHud")||!list.length)return;
  hud=make("aside","aq-hud");hud.setAttribute("aria-label",tr("Relógios da sessão"));
  const defaults=make("div","aq-hud-default");hud.append(defaults);document.body.append(hud);
  for(const c of list){
    const row=make("div","aq-hud-clock");row.dataset.clock=c.id;
    const handle=make("div","aq-hud-handle");handle.title=tr("Arraste para mover este relógio");const grip=make("i","fa-solid fa-grip-vertical");grip.setAttribute("aria-hidden","true");handle.append(grip,make("span","aq-hud-title",c.title));
    if(!c.public){const lock=make("i","fa-solid fa-lock");lock.title=tr("Privado");handle.append(lock);}
    row.append(handle);const value=make("strong","aq-hud-value");value.dataset.value="";row.append(value);const status=make("small","aq-status");status.dataset.status="";row.append(status);
    if(c.mode==="countdown"||c.mode==="counter"&&c.target){const track=make("div","aq-progress");const b=make("span");b.dataset.progress="";track.append(b);row.append(track);}
    if(positions[c.id]){row.classList.add("aq-positioned");hud.append(row);setHudPosition(row,positions[c.id]);}else defaults.append(row);
    bindDrag(row,handle,c.id);
  }
  tick(false);
}
function refresh(){renderHud();if(panel?.rendered)panel.render();tick();}
async function mutate(id,action){
  if(!isGM())return;
  await safe(async()=>{
    const c=clocks().find(x=>x.id===id);if(!c)return;
    const {public:pub,...raw}=c,source=pub?publicList():privateList();
    if(action==="delete"){await saveList(source.filter(x=>x.id!==id),pub);return;}
    if(action==="visibility"){
      // Copy before removing to avoid data loss on partial save.
      const other=pub?privateList():publicList();await saveList([...other.filter(x=>x.id!==id),raw],!pub);await saveList(source.filter(x=>x.id!==id),pub);return;
    }
    const next=changeClock(raw,action,now());await saveList(source.map(x=>x.id===id?next:x),pub);
  });
}
class ClockPanel extends Base{
  get title(){return tr("Arkhron — Relógios");}
  static DEFAULT_OPTIONS={id:"arkhron-qol-clock-panel",window:{title:"Arkhron — Relógios",resizable:true},position:{width:580,height:650},classes:["aq-app"]};
  static PARTS={main:{template:"modules/"+ID+"/templates/clocks.hbs"}};
  async _prepareContext(){return {gm:isGM(),clocks:clocks().map(c=>({...c,...displayClock(c,now()),modeName:tr(MODES[c.mode]),status:tr(displayClock(c,now()).status),counter:c.mode==="counter",progressBar:c.mode==="countdown"||c.mode==="counter"&&c.target,stepLabel:c.step}))};}
  _onRender(context,options){
    super._onRender(context,options);const root=this.element;
    root.querySelector("[data-reset-layout]")?.addEventListener("click",()=>{positions={};savePositions();renderHud();});
    const form=root.querySelector("[data-create]");
    if(form){
      const toggle=()=>{const m=form.elements.mode.value;form.querySelector("[data-duration]").hidden=m!=="countdown";form.querySelector("[data-counter]").hidden=m!=="counter";form.querySelector("[data-start]").hidden=m==="counter";};
      form.elements.mode.addEventListener("change",toggle);toggle();
      form.addEventListener("submit",event=>{event.preventDefault();if(!isGM()||!form.reportValidity())return;unlockAudio();const e=form.elements;
        const pub=e.shared.checked;const data={title:e.title.value.trim()||tr(MODES[e.mode.value]),mode:e.mode.value,durationMs:(Number(e.minutes.value)*60+Number(e.seconds.value))*1000,initial:e.initial.value,target:e.target.value,step:e.step.value,autoStart:e.autoStart.checked,alarm:e.alarm.checked};
        if(data.mode==="countdown"&&data.durationMs<1000){ui.notifications.warn(tr("Informe ao menos um segundo."));return;}
        const c=createClock(data,foundry.utils.randomID(),now());safe(async()=>{await saveList([...(pub?publicList():privateList()),c],pub);});
      });
      for(const b of root.querySelectorAll("[data-preset]"))b.addEventListener("click",()=>{form.elements.mode.value="countdown";form.elements.minutes.value=b.dataset.preset;form.elements.seconds.value=0;toggle();});
    }
    for(const b of root.querySelectorAll("[data-action]"))b.addEventListener("click",async()=>{if(!isGM())return;unlockAudio();const id=b.closest("[data-clock]")?.dataset.clock;if(!id)return;const action=b.dataset.action;if(action==="delete"&&!await DialogV2.confirm({window:{title:tr("Excluir relógio?")},content:"<p>"+tr("Remover este relógio do painel?")+"</p>"}))return;await mutate(id,action);});
    tick(false);
  }
}
function openClocks(){unlockAudio();panel??=new ClockPanel();panel.render({force:true});}
Hooks.once("init",()=>{
  game.settings.register(ID,"language",{name:"QoL Essentials — Language / Idioma / Язык",hint:"Português (Brasil) • English • Español • Русский • Deutsch • Français • Italiano",scope:"client",config:true,type:String,choices:LANGUAGES,default:"en",requiresReload:true});
  registerTableSettings(tr);
  registerGMVision(tr);
  registerHighlight(tr);
  Handlebars.registerHelper("aqT",tr);
  game.settings.register(ID,"publicClocks",{scope:"world",config:false,type:Array,default:[],onChange:refresh});
  game.settings.register(ID,"privateClocks",{scope:"client",config:false,type:Object,default:{},onChange:refresh});
  game.settings.register(ID,"hudPositions",{scope:"client",config:false,type:Object,default:{}});
  game.settings.register(ID,"showHud",{name:tr("Exibir relógios na cena"),hint:tr("Mostra os relógios disponíveis em um painel móvel."),scope:"client",config:true,type:Boolean,default:true,onChange:renderHud});
  game.settings.register(ID,"sound",{name:tr("Som dos alarmes"),hint:tr("Reproduzir um toque quando um relógio com alarme for concluído."),scope:"client",config:true,type:Boolean,default:true});
});
const availability={toggleGMVision:isGMVisionAvailable,toggleHighlight:isHighlightAvailable};
Hooks.once("ready",()=>{game.modules.get(ID).api={openClocks,...tableAPI,toggleGMVision,isGMVisionActive,toggleHighlight,isToolEnabled:method=>Object.hasOwn(availability,method)?availability[method]():tableAPI.isToolEnabled(method)};initTableTools();positions={...(prefs("hudPositions")[layoutKey()]??{})};document.addEventListener("pointerdown",unlockAudio,{once:true});window.addEventListener("resize",()=>{if(!drag)renderHud();});renderHud();tick();interval=setInterval(tick,250);});
