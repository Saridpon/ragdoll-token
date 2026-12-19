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
let peers=[],deleted=[],launch=[],failed=false,denied=false;
function client(role){
 let peer;
 return register({contextMenu:{create:m=>m},player:{getRole:()=>role},
 broadcast:{onMessage:(_,cb)=>peers.push({role,cb}),sendMessage:async(_,data)=>{for(const p of peers)if(p.role!==role)p.cb({data,senderId:role})}},
 scene:{items:{getItemBounds:()=>({center:token.position,width:80,height:80}),getItems:()=>deleted.length?[]:[token],deleteItems:ids=>{if(!denied)deleted.push(...ids)}}},
 viewport:{transformPoint:p=>p,getScale:()=>1},notification:{show:()=>{}},
 modal:{open:({url})=>{
 peer=new BroadcastChannel(new URL(url,"https://example.org").searchParams.get("key"));
 let seed;
 peer.onmessage=({data})=>{if(data==="launch")launch.push({role,seed});else {seed=data.seed;peer.postMessage(failed?"error":"ready")}};
 peer.postMessage("hello");
 },close:()=>peer?.close()}});
}
const gm=client("GM"),player=client("PLAYER");
for(const items of [[],[token,token],[{...token,locked:true}],[{...token,layer:"MAP"}]])await gm.onClick({items});
failed=true;await player.onClick({items:[token]});failed=false;
denied=true;await player.onClick({items:[token]});denied=false;
assert.deepEqual(deleted,[]);assert.deepEqual(launch,[]);
for(const actor of [player,gm]){
 await Promise.all([actor.onClick({items:[token]}),actor.onClick({items:[token]})]);
 assert.deepEqual(deleted,["npc"]);assert.equal(launch.length,2);
 assert.equal(launch[0].seed,launch[1].seed);assert.notEqual(launch[0].role,launch[1].role);
 deleted=[];launch=[];
}
console.log("PASS 1000 flights, two clients, both initiators, permissions, failures and duplicate clicks");
