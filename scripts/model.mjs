const bounded=(v,min,max,fallback=0)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.trunc(Number(v)))):fallback;
export const MODES=Object.freeze({countdown:"Temporizador",stopwatch:"Cronômetro",counter:"Contador"});
export function createClock(data,id,now){
  const mode=Object.hasOwn(MODES,data.mode)?data.mode:"countdown";
  const durationMs=bounded(data.durationMs,1000,86400000,60000);
  const initial=bounded(data.initial,0,999999);
  return {id,title:String(data.title??"").trim().slice(0,100)||MODES[mode],mode,durationMs,
    initial,count:initial,target:bounded(data.target,0,999999),step:bounded(data.step,1,99999,1),
    elapsedMs:0,startedAt:mode!=="counter"&&data.autoStart?now:null,alarm:!!data.alarm,createdAt:now};
}
export function readClock(c,now){
  const elapsed=Math.max(0,c.elapsedMs+(c.startedAt===null?0:Math.max(0,now-c.startedAt)));
  const done=c.mode==="countdown"?elapsed>=c.durationMs:c.mode==="counter"?c.target>0&&c.count>=c.target:false;
  const running=c.mode!=="counter"&&c.startedAt!==null&&!done;
  const value=c.mode==="countdown"?Math.max(0,c.durationMs-elapsed):c.mode==="stopwatch"?elapsed:c.count;
  const progress=c.mode==="countdown"?Math.min(100,elapsed/c.durationMs*100):c.mode==="counter"&&c.target?Math.min(100,c.count/c.target*100):null;
  return {elapsed,done,running,value,progress};
}
export function formatTime(ms,roundUp=false){
  const s=Math.max(0,roundUp?Math.ceil(ms/1000):Math.floor(ms/1000));
  const m=Math.floor(s/60)%60,h=Math.floor(s/3600);
  const pad=n=>String(n).padStart(2,"0");
  return h?pad(h)+":"+pad(m)+":"+pad(s%60):pad(m)+":"+pad(s%60);
}
export function displayClock(c,now){
  const state=readClock(c,now);
  return {...state,text:c.mode==="counter"?String(c.count)+(c.target?" / "+c.target:""):formatTime(state.value,c.mode==="countdown"),status:state.done?"Concluído":c.mode==="counter"?"Contagem manual":state.running?"Em andamento":state.elapsed?"Pausado":"Pronto"};
}
export function changeClock(c,action,now){
  const s=readClock(c,now);
  switch(action){
    case "toggle":
      if(c.mode==="counter"||s.done)return c;
      return s.running?{...c,elapsedMs:s.elapsed,startedAt:null}:{...c,startedAt:now};
    case "reset":return {...c,elapsedMs:0,startedAt:null,count:c.initial};
    case "restart":return {...c,elapsedMs:0,startedAt:c.mode==="counter"?null:now,count:c.initial};
    case "plus":return c.mode==="counter"?{...c,count:bounded(c.count+c.step,0,999999)}:c;
    case "minus":return c.mode==="counter"?{...c,count:bounded(c.count-c.step,0,999999)}:c;
    case "alarm":return {...c,alarm:!c.alarm};
    default:return c;
  }
}
export function visibleClocks(publicClocks,privateClocks,isGM){
  return [...publicClocks.map(c=>({...c,public:true})),...(isGM?privateClocks.filter(c=>!publicClocks.some(p=>p.id===c.id)).map(c=>({...c,public:false})):[])];
}
export function clampHudPosition(position,viewport,card){
  const limit=(v,max)=>Math.round(Math.max(0,Math.min(Math.max(0,max),Number.isFinite(v)?v:0)));
  return {x:limit(position.x,viewport.width-card.width),y:limit(position.y,viewport.height-card.height)};
}
