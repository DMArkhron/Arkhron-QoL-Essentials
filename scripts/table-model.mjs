export const STROKE_LIFETIME=5000;
export const STROKE_FADE_START=3000;
export function strokeOpacity(elapsed){return Math.max(0,Math.min(1,(STROKE_LIFETIME-elapsed)/(STROKE_LIFETIME-STROKE_FADE_START)));}
export const PING_LIFETIME=4000;
export const MAX_POINTS=256;
export const MAX_STROKES=24;
export function normalizeStroke(data,sceneId){
 if(!data||data.kind!=="stroke"||data.sceneId!==sceneId||typeof data.id!=="string"||data.id.length>64||!Array.isArray(data.points)||data.points.length<2||data.points.length>MAX_POINTS)return null;
 if(!data.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>typeof n==="number"&&Number.isFinite(n)&&Math.abs(n)<=1e6)))return null;
 const color=Number.isInteger(data.color)&&data.color>=0&&data.color<=0xffffff?data.color:0xf1c66f;
 return {id:data.id,sceneId,points:data.points,color};
}
export function handQueue(users,worldId){
 return users.filter(u=>u.active&&u.hand?.worldId===worldId&&Number.isFinite(u.hand.at))
  .sort((a,b)=>a.hand.at-b.hand.at||a.id.localeCompare(b.id));
}
export function pingPosition(x,y,width,height,margin=45){
 const finite=[x,y,width,height].every(Number.isFinite);
 if(!finite||width<=2*margin||height<=2*margin)return null;
 const offscreen=x<margin||y<margin||x>width-margin||y>height-margin;
 if(!offscreen)return {x,y,offscreen:false,angle:0};
 const cx=width/2,cy=height/2,dx=x-cx,dy=y-cy;
 const scale=Math.min((cx-margin)/Math.max(Math.abs(dx),.001),(cy-margin)/Math.max(Math.abs(dy),.001));
 return {x:cx+dx*scale,y:cy+dy*scale,offscreen:true,angle:Math.atan2(dy,dx)*180/Math.PI};
}
