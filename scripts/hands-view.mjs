// Fila de mãos levantadas, junto da lista de jogadores: retrato, cor, ordem e tempo de espera.
import {formatTime} from "./model.mjs";
export const MAX_HANDS=5;
let known=new Set(),signature="",timer=null;
const make=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
const icon=cls=>{const node=make("i",cls);node.setAttribute("aria-hidden","true");return node;};

export function initials(name){
  const words=String(name??"").replace(/[\[(].*$/,"").trim().split(/\s+/).filter(Boolean);
  return ((words[0]?.[0]??"?")+(words.length>1?words.at(-1)[0]:"")).toUpperCase();
}
/** Retrato do personagem; sem ele, o avatar da pessoa. A silhueta padrão do Foundry não identifica ninguém. */
export function portrait(...images){return images.find(src=>typeof src==="string"&&src&&!/mystery-man|\.(webm|mp4|m4v|ogv)(\?|$)/i.test(src))??null;}

function face(entry){
  const node=make("span","aq-hand-face");
  const fallback=()=>node.replaceChildren(make("span","aq-hand-initials",initials(entry.name)));
  if(entry.image){const image=make("img");image.alt="";image.draggable=false;image.addEventListener("error",fallback,{once:true});image.src=entry.image;node.append(image);}else fallback();
  const badge=make("span","aq-hand-badge");badge.append(icon("fa-solid fa-hand"));
  const wrap=make("span","aq-hand-portrait");wrap.append(node,badge);return wrap;
}
function row(entry,index,{tr,onLower}){
  const node=make("li","aq-hand-row"+(index===0?" is-next":"")+(known.has(entry.id)?"":" is-new"));
  node.style.setProperty("--aq-user",entry.color);
  const text=make("span","aq-hand-text"),name=make("strong","",entry.name);name.title=entry.name;
  if(index===0)text.append(make("small","aq-hand-next",tr("Próximo a falar")));
  text.append(name);
  const details=make("small","aq-hand-details"),time=make("time","aq-hand-time");time.dataset.since=entry.at;details.append(time);
  if(entry.character){const who=make("span","aq-hand-character",entry.character);who.title=entry.character;details.append(who);}
  text.append(details);node.append(make("span","aq-hand-order",index+1),face(entry),text);
  if(entry.canLower){
    const button=make("button","aq-hand-lower");button.type="button";button.title=tr("Baixar mão");button.setAttribute("aria-label",tr("Baixar mão")+": "+entry.name);button.append(icon("fa-solid fa-check"));
    button.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();button.disabled=true;Promise.resolve(onLower(entry.id)).catch(error=>{button.disabled=false;console.error("arkhron-qol",error);});});
    node.append(button);
  }
  return node;
}
function tick(now){for(const node of document.querySelectorAll(".aq-hand-time"))node.textContent=formatTime(now()-Number(node.dataset.since));}
export function removeHands(){document.querySelector(".aq-raised-hands")?.remove();clearInterval(timer);timer=null;signature="";known=new Set();}

/** entries: [{id,name,character,image,color,at,canLower}], já em ordem. */
export function renderHands(entries,{tr,now,onLower,onMore}){
  if(!entries.length){removeHands();return;}
  const current=document.querySelector(".aq-raised-hands"),next=JSON.stringify([entries,!!onMore]);
  const players=document.querySelector("#players");
  // A lista de jogadores é redesenhada com frequência; sem mudança na fila, nada pisca.
  if(current&&next===signature&&current.parentElement===(players??document.body))return;
  const panel=make("section","aq-raised-hands"+(players?"":" aq-raised-fallback"));panel.setAttribute("role","status");
  const heading=make("header","aq-hands-heading");heading.append(icon("fa-solid fa-hand"),make("span","",tr("Fila de fala")),make("b","",entries.length));
  const list=make("ol","aq-hands-list");list.append(...entries.slice(0,MAX_HANDS).map((entry,index)=>row(entry,index,{tr,onLower})));
  panel.append(heading,list);
  if(entries.length>MAX_HANDS){
    const more=make(onMore?"button":"span","aq-hands-more","+"+(entries.length-MAX_HANDS));
    if(onMore){more.type="button";more.title=tr("Fila de fala");more.addEventListener("click",event=>{event.stopPropagation();onMore();});}
    panel.append(more);
  }
  current?.remove();
  // Antes da lista: o painel de jogadores não sai do lugar quando a fila cresce.
  if(players)players.prepend(panel);else document.body.append(panel);
  signature=next;known=new Set(entries.map(entry=>entry.id));tick(now);
  timer??=setInterval(()=>{if(document.querySelector(".aq-raised-hands"))tick(now);else removeHands();},1000);
}
