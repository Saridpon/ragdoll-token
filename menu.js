const id = "io.github.lawnnice.ragdoll";
const valid = t => t?.type === "IMAGE" && t.layer === "CHARACTER" && !t.locked && t.visible;
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
const seedAt=(seed,index)=> (seed+Math.imul(index,2654435761))>>>0;
export function register(obr) {
  const pending=new Map(), busy=new Set();
  const send=data=>obr.broadcast.sendMessage(id,data,{destination:"REMOTE"});
  const scene=obr.scene.items;
  async function play(event,local) {
    const key=crypto.randomUUID(), modal=id+"/"+key, bus=new BroadcastChannel(key);
    let timer,opened=false;
    try {
      const tokens=(await scene.getItems(event.tokens)).filter(valid);
      if(!tokens.length)return;
      if(local && tokens.length!==event.tokens.length)throw Error("Selection changed");
      const zoom=await obr.viewport.getScale();
      const descriptors=await Promise.all(tokens.map(async token=>{
        const bounds=await scene.getItemBounds([token.id]);
        const center=await obr.viewport.transformPoint(bounds.center);
        return {id:token.id,src:token.image.url,...center,
          seed:seedAt(event.seed,event.tokens.indexOf(token.id)),
          size:zoom*Math.max(bounds.width,bounds.height),rotation:token.rotation,
          flip:Math.sign(token.scale.x),vertical:Math.sign(token.scale.y)};
      }));
      if(local)await send({kind:"prepare",tokens:event.tokens,nonce:event.nonce,seed:event.seed});
      const ready=new Promise((resolve,reject)=>{
        timer=setTimeout(()=>reject(Error("Animation timed out")),15000);
        bus.onmessage=({data})=>{
          if(data==="hello")bus.postMessage(descriptors);
          if(data==="ready")resolve();
          if(data==="error")reject(Error("Could not load the token artwork"));
        };
      });
      opened=true;
      await Promise.all([ready,obr.modal.open({id:modal,url:"/ragdoll-token/effect.html?v=120&key="+key,
        fullScreen:true,hidePaper:true,hideBackdrop:true,disablePointerEvents:true}),
        local?wait(500):Promise.resolve()]);
      clearTimeout(timer);
      let launched;
      if(local){
        const current=await scene.getItems(event.tokens);
        if(tokens.some(token=>{
          const now=current.find(t=>t.id===token.id);
          return !valid(now)||now.image.url!==token.image.url||
            now.position.x!==token.position.x||now.position.y!==token.position.y;
        }))throw Error("Selection changed during launch");
        await scene.deleteItems(event.tokens);
        const remaining=new Set((await scene.getItems(event.tokens)).map(t=>t.id));
        launched=event.tokens.filter(id=>!remaining.has(id));
        if(!launched.length)throw Error("Check token edit permissions");
        event.start=Date.now()+140;
        await send({kind:"launch",nonce:event.nonce,start:event.start,tokens:launched}).catch(console.warn);
        if(remaining.size)await obr.notification.show("Some tokens could not be deleted. Check edit permissions.","WARNING");
      }else{
        const result=await Promise.race([event.signal,wait(16000)]);
        if(!result)return;
        event.start=result.start;
        launched=result.tokens;
      }
      await wait(Math.max(0,Math.min(250,event.start-Date.now())));
      bus.postMessage({kind:"launch",tokens:launched});
      await wait(2050);
    }catch(error){
      if(local){
        await send({kind:"cancel",nonce:event.nonce}).catch(console.warn);
        await obr.notification.show("Ragdoll Token: "+error.message,"ERROR");
      }
    }finally{
      clearTimeout(timer);
      bus.close();
      if(opened)await obr.modal.close(modal);
    }
  }
  obr.broadcast.onMessage(id,({data,senderId})=>{
    if(typeof data?.nonce!=="string")return;
    const k=senderId+"/"+data.nonce;
    if(data.kind==="prepare" && Array.isArray(data.tokens) && data.tokens.length
        && data.tokens.every(t=>typeof t==="string") && Number.isInteger(data.seed)
        && !pending.has(k) && pending.size<12){
      const signal=new Promise(resolve=>pending.set(k,resolve));
      play({...data,signal},false).finally(()=>pending.delete(k));
    }else if(data.kind==="launch"||data.kind==="cancel"){
      pending.get(k)?.(data.kind==="launch"&&Array.isArray(data.tokens)?data:null);
    }
  });
  return obr.contextMenu.create({
    id,
    icons:[{icon:"/ragdoll-token/icon.svg",label:"Dramatic Destroy",filter:{
      every:[{key:"type",value:"IMAGE"},{key:"layer",value:"CHARACTER"}]
    }}],
    async onClick({items}){
      const tokens=[...new Set(items.filter(valid).map(t=>t.id))].filter(id=>!busy.has(id));
      if(!tokens.length)return;
      tokens.forEach(id=>busy.add(id));
      try{await play({tokens,nonce:crypto.randomUUID(),seed:Math.floor(Math.random()*4294967296)},true)}
      finally{tokens.forEach(id=>busy.delete(id))}
    }
  });
}
