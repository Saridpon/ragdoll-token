import assert from "node:assert/strict";
import trajectory from "./motion.js";
import {register} from "./menu.js";
for(let i=0;i<1000;i++){
 const x=Math.random()*800,y=Math.random()*600;
 const f=trajectory(800,600,x,y,90,Math.random);
 assert(f(.46).h>100 && f(.92).h===0 && f(1.1).h>0 && f(1.8).alpha===0);
 for(let j=0;j<=180;j++){
  const p=f(j/100);
  assert(Object.values(p).every(Number.isFinite));
  assert(x+p.x>=-1e-6 && x+p.x<=800.001 && y+p.y>=-1e-6 && y+p.y<=600.001);
 }
}
const token={type:"IMAGE",layer:"CHARACTER",visible:true,id:"npc",scale:{x:1,y:1},image:{url:"test"},position:{x:0,y:0}};
const tokens=[token,{...token,id:"npc2"},{...token,id:"npc3"}];
let peers=[],deleted=[],launch=[],failed=false,denied=false,partial=false;
function client(role){
 let peer;
 return register({contextMenu:{create:m=>m},
 broadcast:{onMessage:(_,cb)=>peers.push({role,cb}),sendMessage:async(_,data)=>{for(const p of peers)if(p.role!==role)p.cb({data,senderId:role})}},
 scene:{items:{getItemBounds:()=>({center:token.position,width:80,height:80}),getItems:ids=>tokens.filter(t=>ids.includes(t.id)&&!deleted.includes(t.id)),deleteItems:ids=>{if(!denied)deleted.push(...(partial?ids.slice(0,1):ids))}}},
 viewport:{transformPoint:p=>p,getScale:()=>1},notification:{show:()=>{}},
 modal:{open:({url})=>{
 peer=new BroadcastChannel(new URL(url,"https://example.org").searchParams.get("key"));
 let descriptors;
 peer.onmessage=({data})=>{if(data.kind==="launch")launch.push({role,descriptors,tokens:data.tokens});else {descriptors=data;peer.postMessage(failed?"error":"ready")}};
 peer.postMessage("hello");
 },close:()=>peer?.close()}});
}
const gm=client("GM"),player=client("PLAYER");
for(const items of [[],[{...token,locked:true}],[{...token,layer:"MAP"}]])await gm.onClick({items});
failed=true;await player.onClick({items:tokens});failed=false;
denied=true;await player.onClick({items:tokens});denied=false;
assert.deepEqual(deleted,[]);assert.deepEqual(launch,[]);
for(const actor of [player,gm]){
 await Promise.all([actor.onClick({items:tokens}),actor.onClick({items:tokens})]);
 assert.deepEqual(deleted,tokens.map(t=>t.id));assert.equal(launch.length,2);
 assert.deepEqual(launch[0].descriptors,launch[1].descriptors);
 assert.equal(new Set(launch[0].descriptors.map(t=>t.seed)).size,3);
 assert.deepEqual(launch[0].tokens,tokens.map(t=>t.id));
 deleted=[];launch=[];
}
partial=true;await player.onClick({items:tokens});assert.deepEqual(deleted,["npc"]);
assert.equal(launch.length,2);assert.deepEqual(launch[0].tokens,["npc"]);assert.deepEqual(launch[1].tokens,["npc"]);
console.log("PASS 1000 flights, batch of 3, both initiators, independent seeds, partial permissions, failures and duplicate clicks");
