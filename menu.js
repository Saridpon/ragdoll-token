const id = "io.github.lawnnice.ragdoll";
const valid = t => t?.type === "IMAGE" && t.layer === "CHARACTER" && !t.locked && t.visible;
export function register(obr) {
  let active = false;
  return obr.contextMenu.create({
    id,
    icons: [{icon:"icon.svg",label:"Dramatic Destroy",filter:{
      roles:["GM"],max:1,every:[
        {key:"type",value:"IMAGE"},{key:"layer",value:"CHARACTER"},
        {key:"locked",value:false},{key:"visible",value:true}
      ]
    }}],
    async onClick({items}) {
      if(active || items.length!==1 || !valid(items[0])) return;
      active = true;
      const key = crypto.randomUUID();
      const bus = new BroadcastChannel(key);
      let timer;
      try {
        if(await obr.player.getRole()!=="GM") return;
        const token = items[0];
        const scene = obr.scene.items;
        const bounds = await scene.getItemBounds([token.id]);
        const center = await obr.viewport.transformPoint(bounds.center);
        const zoom = await obr.viewport.getScale();
        const ready = new Promise((resolve,reject)=>{
          timer=setTimeout(()=>reject(Error("Animation timed out")),10000);
          bus.onmessage=({data})=>{
            if(data==="hello") bus.postMessage({src:token.image.url,...center,
              size:zoom*Math.max(bounds.width,bounds.height),rotation:token.rotation,
              flip:Math.sign(token.scale.x),vertical:Math.sign(token.scale.y)});
            if(data==="ready") resolve();
            if(data==="error") reject(Error("Could not load the token artwork"));
          };
        });
        await Promise.all([ready,obr.modal.open({id,url:"effect.html?key="+key,
          fullScreen:true,hidePaper:true,hideBackdrop:true,disablePointerEvents:true})]);
        clearTimeout(timer);
        const [current]=await scene.getItems([token.id]);
        if(!valid(current)||current.image.url!==token.image.url ||
           current.position.x!==token.position.x || current.position.y!==token.position.y)
          throw Error("Token changed during launch");
        await scene.deleteItems([token.id]);
        bus.postMessage("launch");
        await new Promise(resolve=>setTimeout(resolve,2000));
      } catch(error) {
        console.error(error);
        await obr.notification.show("Ragdoll Token • "+error.message,"ERROR");
      } finally {
        clearTimeout(timer);
        bus.close();
        active=false;
        await obr.modal.close(id);
      }
    }
  });
}
