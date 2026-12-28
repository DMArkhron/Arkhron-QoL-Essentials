// Regras do destaque da interface, sem depender do Foundry.
export const HIGHLIGHT_DURATION=3000;
export const FAILED_DURATION=700;
export const MAX_SELECTOR=2000;
export const DEFAULT_COLOR="#ffc65e";
/** O Foundry pode devolver texto ou um objeto Color; vazio ou inválido volta à cor padrão. */
export function highlightColor(value){
 const text=typeof value==="string"?value:value?.css;
 return /^#[0-9a-f]{6}$/i.test(text??"")?text.toLowerCase():DEFAULT_COLOR;
}
export const LEVELS=Object.freeze({gm:"Somente o mestre",trusted:"Mestre e jogadores confiáveis",player:"Todos"});
export const MODIFIERS=Object.freeze({"Control":"Ctrl","Control+Shift":"Ctrl + Shift","Shift":"Shift"});
export function canHighlight(user,level){
 if(!user)return false;
 return level==="player"||!!user.isGM||level!=="gm"&&!!user.isTrusted;
}
export function modifiersMatch(event,setting){
 const wanted=String(setting).split("+");
 return (!!event.ctrlKey||!!event.metaKey)===wanted.includes("Control")&&!!event.shiftKey===wanted.includes("Shift")&&!event.altKey;
}
const isId=v=>typeof v==="string"&&v.length>0&&v.length<=64;
export function normalizeHighlight(data){
 if(!data||!isId(data.id)||data.to!=null&&!isId(data.to))return null;
 const to=data.to??null;
 if(data.kind==="highlight-failed")return to?{kind:data.kind,id:data.id,to}:null;
 if(data.kind!=="highlight"||typeof data.selector!=="string"||!data.selector||data.selector.length>MAX_SELECTOR)return null;
 return {kind:data.kind,id:data.id,to,selector:data.selector};
}
