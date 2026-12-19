const DURATION=1.95;
function seeded(seed){
  let state=seed>>>0;
  return ()=>{
    state=(state+0x6d2b79f5)>>>0;
    let z=state;
    z=Math.imul(z^(z>>>15),z|1);
    z^=z+Math.imul(z^(z>>>7),z|61);
    return ((z^(z>>>14))>>>0)/4294967296;
  };
}
function flight(token,bounds,mapBounds,seed){
  const random=seeded(seed);
  const size=Math.max(1,bounds.width,bounds.height);
  const angle=random()*Math.PI*2;
  const distance=size*(3+random()*4);
  const spin=(random()<.5?-1:1)*(540+random()*540);
  const pitch=3+random()*3;
  const yaw=2+random()*3;
  const peak=size*(1.1+random()*.75);
  const origin={...token.position};
  const scale={...token.scale};
  const rotation=token.rotation??0;
  const dx=Math.cos(angle)*distance,dy=Math.sin(angle)*distance;
  // Reflect the token's center inside its source map (account for token size).
  function axis(start,delta,lo,hi,pad){
    if(!Number.isFinite(lo)||!Number.isFinite(hi)||hi-lo<=2*pad||start<lo+pad||start>hi-pad)return delta;
    lo+=pad;hi-=pad;
    const span=hi-lo, v=((start-lo+delta)%(2*span)+2*span)%(2*span);
    return lo+(v<=span?v:2*span-v)-start;
  }
  function ground(t){
    const p=Math.min(1,Math.max(0,t/DURATION));
    const travel=1-Math.pow(1-p,2.65);
    return {x:origin.x+axis(bounds.center.x,dx*travel,mapBounds?.min.x,mapBounds?.max.x,bounds.width/2),
      y:origin.y+axis(bounds.center.y,dy*travel,mapBounds?.min.y,mapBounds?.max.y,bounds.height/2)};
  }
  const landing=ground(DURATION);
  function sample(t,mode="defeat"){
    const p=Math.min(1,Math.max(0,t/DURATION));
    const position=ground(t);
    let u=Math.max(0,t),duration=.86,amplitude=peak;
    while(u>=duration&&duration>.045){u-=duration;duration*=.5;amplitude*=.26}
    const height=p===1?0:Math.max(0,4*amplitude*u*(duration-u)/(duration*duration));
    const settle=Math.min(1,Math.max(0,(p-.78)/.22));
    const decay=1-settle*settle*(3-2*settle);
    // Squash/flip the native token like a tumbling disc, then restore it flat.
    const growth=1+height/size*.26;
    const f=1-Math.pow(1-p,1.8);
    const sx=(1-decay)+decay*Math.cos(f*Math.PI*pitch);
    const sy=(1-decay)+decay*Math.cos(f*Math.PI*yaw);
    const fade=mode==="destroy"?Math.max(.012,1-Math.max(0,(p-.80)/.20)):1;
    return {position:{x:position.x,y:position.y-height*.55},
      rotation:rotation+spin*f*decay,
      scale:{x:scale.x*growth*(Math.abs(sx)<.04?.04:sx)*fade,
        y:scale.y*growth*(Math.abs(sy)<.04?.04:sy)*fade},
      height};
  }
  return {landing,sample};
}
export {DURATION,flight};
