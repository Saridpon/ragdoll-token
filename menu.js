import {DURATION,flight} from "./board-motion.js";
const id="io.github.lawnnice.ragdoll";
const valid=t=>t?.type==="IMAGE"&&t.layer==="CHARACTER"&&!t.locked&&t.visible;
const seedAt=(seed,index)=>(seed+Math.imul(index,2654435761))>>>0;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export function register(obr){
  const scene=obr.scene.items,busy=new Set();
  async function run(items,mode){
    const ids=[...new Set(items.filter(valid).map(t=>t.id))].filter(key=>!busy.has(key));
    if(!ids.length)return;
    ids.forEach(key=>busy.add(key));
    let stop;
    try{
      const current=(await scene.getItems(ids)).filter(valid);
      if(!current.length)return;
      const maps=await scene.getItems(t=>t.layer==="MAP"&&t.type==="IMAGE");
      const mapBounds=await Promise.all(maps.map(t=>scene.getItemBounds([t.id])));
      const seed=Math.floor(Math.random()*4294967296);
      const plans=await Promise.all(current.map(async(t,i)=>{
        const b=await scene.getItemBounds([t.id]);
        const map=mapBounds.find(m=>m.center&&b.center.x>=m.min.x&&b.center.x<=m.max.x&&b.center.y>=m.min.y&&b.center.y<=m.max.y);
        return flight(t,b,map,seedAt(seed,i));
      }));
      const [update,end]=await obr.interaction.startItemInteraction(current);
      stop=end;
      const start=performance.now();
      // Native board interaction interpolates snapshots for every connected player.
      while(true){
        const elapsed=Math.min(DURATION,(performance.now()-start)/1000);
        update(draft=>{
          for(let i=0;i<draft.length;i++){
            const f=plans[i].sample(elapsed,mode);
            draft[i].position=f.position;draft[i].scale=f.scale;draft[i].rotation=f.rotation;
          }
        });
        if(elapsed>=DURATION)break;
        await wait(16);
      }
      const live=await scene.getItems(current.map(t=>t.id));
      const liveIds=new Set(live.map(t=>t.id));
      if(mode==="destroy"){
        await scene.deleteItems(current.map(t=>t.id).filter(key=>liveIds.has(key)));
      }else{
        const landing=new Map(current.map((t,i)=>[t.id,plans[i].landing]));
        // Commit only position. The permanent token retains its identity, artwork,
        // attachments, stats, metadata, scale, visibility and rotation.
        await scene.updateItems(live,draft=>{
          for(const t of draft)if(landing.has(t.id))t.position=landing.get(t.id);
        });
      }
      await wait(100);
    }catch(error){
      await obr.notification.show("Ragdoll Token: "+error.message,"ERROR");
    }finally{
      try{stop?.()}finally{ids.forEach(key=>busy.delete(key))}
    }
  }
  const filter={every:[{key:"type",value:"IMAGE"},{key:"layer",value:"CHARACTER"}]};
  return Promise.all([
    obr.contextMenu.create({id,icons:[{icon:"/ragdoll-token/icon.svg",label:"Dramatic Destroy",filter}],
      onClick:({items})=>run(items,"destroy")}),
    obr.contextMenu.create({id:id+"/defeat",icons:[{icon:"/ragdoll-token/icon.svg",label:"Dramatic Defeat",filter}],
      onClick:({items})=>run(items,"defeat")})
  ]);
}
