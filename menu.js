const id = "io.github.lawnnice.ragdoll";
const valid = t => t?.type === "IMAGE" && t.layer === "CHARACTER" && !t.locked && t.visible;
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
export function register(obr) {
  const pending=new Map();
  const send=data=>obr.broadcast.sendMessage(id,data,{destination:"REMOTE"});
  const scene=obr.scene.items;

  async function play(event,local) {
    const key=crypto.randomUUID();
    const modal=id+"/"+key;
    const bus=new BroadcastChannel(key);
    let timer,opened=false;
    try {
      const [token]=await scene.getItems([event.token]);
      if(!valid(token))return;
      const bounds=await scene.getItemBounds([token.id]);
      const center=await obr.viewport.transformPoint(bounds.center);
      const zoom=await obr.viewport.getScale();
      if(local)await send({kind:"prepare",token:token.id,nonce:event.nonce,seed:event.seed});
      const ready=new Promise((resolve,reject)=>{
        timer=setTimeout(()=>reject(Error("Animation timed out")),10000);
        bus.onmessage=({data})=>{
          if(data==="hello")bus.postMessage({src:token.image.url,...center,seed:event.seed,
            size:zoom*Math.max(bounds.width,bounds.height),rotation:token.rotation,
            flip:Math.sign(token.scale.x),vertical:Math.sign(token.scale.y)});
          if(data==="ready")resolve();
          if(data==="error")reject(Error("Could not load the token artwork"));
        };
      });
      opened=true;
      await Promise.all([ready,obr.modal.open({id:modal,url:"effect.html?v=11&key="+key,
        fullScreen:true,hidePaper:true,hideBackdrop:true,disablePointerEvents:true}),
        local?wait(350):Promise.resolve()]);
      clearTimeout(timer);
      if(local){
        const [current]=await scene.getItems([token.id]);
        if(!valid(current)||current.image.url!==token.image.url ||
           current.position.x!==token.position.x || current.position.y!==token.position.y)
          throw Error("Token changed during launch");
        await scene.deleteItems([token.id]);
        if((await scene.getItems([token.id])).length)throw Error("Check token edit permissions");
        event.start=Date.now()+140;
        await send({kind:"launch",nonce:event.nonce,start:event.start}).catch(console.warn);
      } else {
        const result=await Promise.race([event.signal,wait(11000)]);
        if(!result)return;
        event.start=result;
      }
      await wait(Math.max(0,Math.min(250,event.start-Date.now())));
      bus.postMessage("launch");
      await wait(2050);
    }catch(error){
      if(local){
        await send({kind:"cancel",nonce:event.nonce}).catch(console.warn);
        await obr.notification.show("Ragdoll Token • "+error.message,"ERROR");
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
    if(data.kind==="prepare" && typeof data.token==="string" && Number.isInteger(data.seed)
        && !pending.has(k) && pending.size<12){
      const signal=new Promise(resolve=>pending.set(k,resolve));
      play({...data,signal},false).finally(()=>pending.delete(k));
    }else if(data.kind==="launch"||data.kind==="cancel"){
      pending.get(k)?.(data.kind==="launch"?data.start:null);
    }
  });
  const busy=new Set();
  return obr.contextMenu.create({
    id,
    icons:[{icon:"icon.svg",label:"Dramatic Destroy",filter:{
      max:1,every:[{key:"type",value:"IMAGE"},{key:"layer",value:"CHARACTER"},
        {key:"locked",value:false},{key:"visible",value:true}]
    }}],
    async onClick({items}){
      if(items.length!==1||!valid(items[0])||busy.has(items[0].id))return;
      const token=items[0].id;
      busy.add(token);
      try{await play({token,nonce:crypto.randomUUID(),seed:Math.floor(Math.random()*4294967296)},true)}
      finally{busy.delete(token)}
    }
  });
}
