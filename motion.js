function trajectory(w,h,x,y,size,rng){
  const angle=rng()*Math.PI*2;
  const distance=Math.min(w,h)*(.32+.32*rng());
  const dx=distance*Math.cos(angle),dy=distance*Math.sin(angle);
  const spin=(rng()<.5?-1:1)*(480+600*rng());
  const twist=360+540*rng();
  const peak=Math.min(330,h*.35)*(0.7+.3*rng());
  function reflect(start,d,limit){
    const pad=Math.min(limit*.15,size*.45,start,limit-start);
    const span=limit-2*pad;
    return span-Math.abs(((start-pad+d+2*span)%(2*span))-span)+pad-start;
  }
  return t=>{
    const travel=1-Math.exp(-1.9*t);
    let u=t,duration=.92;
    while(u>=duration && duration>.045){u-=duration;duration*=.49}
    const height=Math.max(0,4*peak*u*(duration-u)/(.92*.92));
    return {x:reflect(x,dx*travel,w),y:reflect(y,dy*travel,h),h:height,
      pitch:twist*travel,yaw:spin*.66*travel,roll:spin*travel,
      alpha:Math.min(1,Math.max(0,(1.8-t)*4))};
  };
}
if(typeof module!=="undefined")module.exports=trajectory;
