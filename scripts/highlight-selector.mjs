// Descreve um elemento da tela com um seletor que também funcione na tela dos outros.
// Adaptado do Remote Highlight UI 2.3.7, © 2022 itamarcu/shemetz, licença MIT (LICENSES/Remote-Highlight-UI.MIT.txt).
const ATTRIBUTES=new Set(["data-control","data-tool","data-tab","data-pack","data-skill","data-ability","data-property","data-sort-name","data-action","data-trait","data-folder","data-src","data-uuid","data-application-part"]);
// Estados que mudam de uma tela para outra.
const LOCAL_CLASSES=/^(active|open|hidden|selected|expanded|collapsed|context|hover|minimized|maximized|disabled|loading)$|^aq-|hidden-to-others/;
// O Foundry numera algumas janelas por ordem de abertura; o número difere entre as telas.
const LOCAL_ID=/(^|-)app-\d+$/;
const find=(root,selector)=>{try{return root.querySelectorAll(selector);}catch{return [];}};

function describe(element,root,child,nth){
  if(element===root.documentElement||!element.parentElement)return element.localName;
  const unique=text=>find(root,text+child).length===1;
  let text=element.localName;
  if(element.id&&!LOCAL_ID.test(element.id)){text+="#"+CSS.escape(element.id);if(unique(text))return text;}
  for(const {name,value} of element.attributes){
    const useful=ATTRIBUTES.has(name)||name.startsWith("data-")&&name.endsWith("-id")||name==="name"&&/^(input|select|textarea|button)$/.test(element.localName);
    if(!useful)continue;
    text+="["+name+"=\""+CSS.escape(value)+"\"]";if(unique(text))return text;
  }
  for(const name of element.classList)if(!LOCAL_CLASSES.test(name))text+="."+CSS.escape(name);
  if(unique(text))return text;
  if(nth&&element.parentElement.children.length>1){
    text+=":nth-child("+([...element.parentElement.children].indexOf(element)+1)+")";
    if(unique(text))return text;
  }
  const step=" > "+text;
  return describe(element.parentElement,root,step+child,nth)+step;
}
export function uniqueSelector(element,root=document){
  const same=text=>{const found=find(root,text);return found.length===1&&found[0]===element;};
  // Posição na lista só em último caso: a lista de cada pessoa pode ser diferente.
  let selector=describe(element,root,"",false);
  if(!same(selector))selector=describe(element,root,"",true);
  if(!same(selector))return null;
  const parts=selector.split(" > ");
  if(parts.length>2){const short=parts[0]+" "+parts.at(-1);if(same(short))selector=short;}
  const loose=selector.replace(/:nth-child\(\d+\)/g,"");
  return same(loose)?loose:selector;
}
