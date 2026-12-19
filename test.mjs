import assert from "node:assert/strict";
import {DURATION,flight} from "./board-motion.js";
import {register} from "./menu.js";
const token={type:"IMAGE",layer:"CHARACTER",visible:true,locked:false,id:"npc",scale:{x:1,y:1},image:{url:"test"},position:{x:250,y:250},rotation:23,metadata:{hp:5}};
const bounds={center:{x:250,y:250},width:80,height:80};
const map={min:{x:0,y:0},max:{x:500,y:500},center:{x:250,y:250}};
let landings=new Set();
for(let i=0;i<1000;i++){
 const f=flight(token,bounds,map,i);
 const g=flight(token,bounds,map,i);
 assert.deepEqual(f.landing,g.landing);
 landings.add(JSON.stringify(f.landing));
 const end=f.sample(DURATION,"defeat");
 assert.deepEqual(end.position,f.landing);
 assert.deepEqual(end.scale,token.scale);
 assert.equal(end.rotation,token.rotation);
 assert(f.sample(.43).height>0 && f.sample(.86).height===0 && f.sample(1).height>0);
 assert(f.sample(DURATION,"destroy").scale.x<.02);
 for(let j=0;j<=195;j++){
  const p=f.sample(j/100);
  assert([p.position.x,p.position.y,p.scale.x,p.scale.y,p.rotation].every(Number.isFinite));
  assert(p.position.x>=39.999&&p.position.x<=460.001);
  assert(p.position.y+p.height*.55>=39.999&&p.position.y+p.height*.55<=460.001);
 }
}
assert(landings.size>990);
const originals=[token,{...token,id:"npc2",position:{x:340,y:300}}];
let items=structuredClone(originals), menus=[], frames=[],stopCount=0,deleteCount=0,errors=[];
const sdk={contextMenu:{create:m=>menus.push(m)},scene:{items:{
 getItems:filter=>typeof filter==="function"?[{id:"map",layer:"MAP",type:"IMAGE"}].filter(filter):items.filter(t=>filter.includes(t.id)),
 getItemBounds:ids=>ids[0]==="map"?map:{...bounds,center:items.find(t=>t.id===ids[0]).position},
 deleteItems:ids=>{deleteCount++;items=items.filter(t=>!ids.includes(t.id))},
 updateItems:(selected,fn)=>{fn(items.filter(t=>selected.some(s=>s.id===t.id)))}
}},interaction:{startItemInteraction:async selected=>{
 const draft=structuredClone(selected);
 return [fn=>{fn(draft);frames.push(structuredClone(draft))},()=>stopCount++];
}},notification:{show:m=>errors.push(m)}};
await register(sdk);
const destroy=menus.find(m=>m.icons[0].label==="Dramatic Destroy");
const defeat=menus.find(m=>m.icons[0].label==="Dramatic Defeat");
await defeat.onClick({items:[{...token,locked:true}]});assert.equal(stopCount,0);
await Promise.all([defeat.onClick({items}),defeat.onClick({items})]);
assert.equal(stopCount,1);assert.equal(deleteCount,0);assert.equal(items.length,2);
assert(frames.length>10);assert.equal(frames[0].length,2);
for(let i=0;i<items.length;i++){
 assert.notDeepEqual(items[i].position,originals[i].position);
 assert.deepEqual({...items[i],position:originals[i].position},originals[i]);
 assert.deepEqual(frames.at(-1)[i].position,items[i].position);
}
await destroy.onClick({items});assert.equal(stopCount,2);assert.equal(deleteCount,1);assert.equal(items.length,0);assert.deepEqual(errors,[]);
console.log("PASS 1000 board flights, map bounds, repeatable landings, defeat preserving IDs and metadata, multi-select, destroy, duplicate click and locked tokens");
