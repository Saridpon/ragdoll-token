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
let role="GM",deleted=[],launched=0,failed=false,peer;
const token={type:"IMAGE",layer:"CHARACTER",visible:true,id:"npc",scale:{x:1,y:1},image:{url:"test"},position:{x:0,y:0}};
const menu=register({contextMenu:{create:m=>m},player:{getRole:()=>role},
 scene:{items:{getItemBounds:()=>({center:token.position,width:80,height:80}),getItems:()=>[token],deleteItems:ids=>deleted.push(...ids)}},
 viewport:{transformPoint:p=>p,getScale:()=>1},notification:{show:()=>{}},
 modal:{open:({url})=>{
 peer=new BroadcastChannel(url.split("=")[1]);
 peer.onmessage=({data})=>{if(data==="launch")launched++;else peer.postMessage(failed?"error":"ready")};
 peer.postMessage("hello");
 },close:()=>peer?.close()}});
assert.equal(menu.icons[0].label,"Dramatic Destroy");
for(const items of [[],[token,token],[{...token,locked:true}],[{...token,layer:"MAP"}]])await menu.onClick({items});
role="PLAYER"; await menu.onClick({items:[token]});
role="GM"; failed=true; await menu.onClick({items:[token]});
assert.deepEqual(deleted,[]);
failed=false; await Promise.all([menu.onClick({items:[token]}),menu.onClick({items:[token]})]);
assert.deepEqual(deleted,["npc"]);assert.equal(launched,1);
console.log("PASS 1000 flights and simulated menu, GM, lock, map, loading failure, double click, launch and deletion");
