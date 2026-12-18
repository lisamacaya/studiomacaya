// The opening and returning focus share one set of articulated cuttings.
// Rebuild only when switching between the phone and landscape photographs.
export default function setupCuttings(home, workerPath) {
  if (!window.Worker || !window.OffscreenCanvas || !window.createImageBitmap) return
  function sprite(data) {
    const c = document.createElement('canvas')
    c.width=data.width
    c.height=data.height
    // A single CPU write per layer avoids a burst of GPU texture transfers.
    c.getContext('2d',{willReadFrequently:true}).putImageData(data,0,0)
    return c
  }
  function mount({layers,background,x0,y0}) {
    function addImage(parent,data,x,y) {
      const el=sprite(data)
      el.style.cssText='left:'+x+'px;top:'+y+'px;width:'+el.width+'px;height:'+el.height+'px'
      parent.append(el)
    }
    const nodes=new Map()
    const tracks=[]
    addImage(stage,background,x0,y0)
    for(const l of layers) {
      const joint=document.createElement('div')
      joint.dataset.joint=l.id
      joint.style.transformOrigin=l.ox+'px '+l.oy+'px'
      addImage(joint,l.texture,l.x,l.y)
      const parent=nodes.get(l.parent)||stage
      parent.append(joint)
      nodes.set(l.id,joint)
      tracks.push({joint,arc:l.arc,tap:l.tap})
    }
    return tracks
  }

  let stage, photo, pieces, worker, played=false
  let done=false, lastTap=-Infinity
  const running=new Set()
  const pot=document.createElement('button')
  pot.type='button'
  pot.id='pot'
  pot.setAttribute('aria-label','Gently shake the olive branches')
  pot.addEventListener('click',event=>{
    const now=performance.now()
    if(paused || !pieces.length || now-lastTap<280)return
    lastTap=now
    const box=pot.getBoundingClientRect()
    const direction=event.detail && event.clientX>box.left+box.width/2 ? -1 : 1
    sway(direction,1600,true)
  })
  function align(){
    if(!stage || !home.shadeReady || photo!==home.base.currentSrc)return
    const width=home.el.clientWidth,height=home.el.clientHeight
    const {dw,dx,dy}=heroCrop(home.base,width,height,home.portrait)
    const scale=dw/home.base.naturalWidth
    stage.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')'
    // Keep the button outside the aria-hidden photograph, but give it
    // the same crop and parallax origin as the vase underneath it.
    const [x,y,w,h]=home.portrait ? [435,1310,348,401] : [1576,759,410,471]
    const left=dx+x*scale,top=dy+y*scale
    Object.assign(pot.style,{
      left:left+'px',top:top+'px',width:w*scale+'px',height:h*scale+'px',
      transformOrigin:(width/2-left)+'px '+(height/2-top)+'px',
      transform:home.el.style.transform
    })
  }
  new ResizeObserver(align).observe(home.el)
  function stop(){
    if(stage)stage.hidden=true
    for(const group of running)for(const track of group)track.cancel()
    running.clear()
  }
  function clear(){
    stop()
    worker?.terminate()
    worker=null
    stage?.remove()
    pot.remove()
    home.pot=null
    stage=photo=null
    pieces=[]
    done=false
  }
  function init(){
    clear()
    stage=document.createElement('div')
    stage.className='cuttings'
    stage.style.opacity='0'
    stage.hidden=true
    photo=home.base.currentSrc
    home.base.after(stage)
    align()
  }
  // Pass the selected format's immutable URL. Even asking for a bitmap of
  // a decoded DOM image can block a frame in Chromium.
  function build(token) {
    function fallback(){
      if(stage!==token)return
      clear()
      home.stir=home.onWind=null
    }
    try{
      worker=new Worker(workerPath)
      worker.onerror=fallback
      worker.onmessage=({data})=>{
        if(stage!==token)return
        worker=null
        try {
          if(data.error){fallback();return}
          pieces=mount(data)
          home.pot=pot
          document.getElementById('home').append(pot)
          align()
        } catch {fallback()}
      }
      worker.postMessage({photo,phone:home.portrait})
    } catch {fallback()}
  }
  function sway(amount,duration=7000,tapped=false){
    const strength=amount*(home.portrait ? 1.24 : 1)
    const group=[]
    stage.hidden=false
    for(const {joint,arc,tap} of pieces) {
      if(tapped){
        // Rotate independently so a tap can ride on an existing breeze.
        const keys=tap.map(([offset,a])=>({offset,rotate:(a*strength).toFixed(6)+'rad'}))
        group.push(joint.animate(keys,{duration,composite:'add'}))
        continue
      }
      // A passing breeze keeps the original flex speed, but settles sooner.
      const keys=[]
      for(const [fraction,a] of arc){
        const offset=duration===7000 ? fraction : fraction*7000/duration
        if(offset>=1)break
        const tail=duration===7000 ? 1 : 1-fade(offset,.61,1)
        keys.push({offset,transform:'rotate('+(a*strength*tail).toFixed(6)+'rad)'})
      }
      keys.push({offset:1,transform:'rotate(0rad)'})
      group.push(joint.animate(keys,duration))
    }
    const reveal=stage.animate([{opacity:0},{opacity:1,offset:.04},{opacity:1,offset:.82},{opacity:0}],{duration,composite:'add'})
    group.push(reveal)
    running.add(group)
    for(const motion of group)motion.startTime=document.timeline.currentTime
    reveal.onfinish=()=>{
      running.delete(group)
      if(!running.size && stage)stage.hidden=true
    }
  }

  // The shadow field combines three waves. Only respond to a pronounced
  // turn that continues in the new direction for half a second.
  const dialog=document.getElementById('inquiry')
  let previous, direction=0, turn, restUntil=0
  function forgetWind(){
    previous=turn=undefined
    direction=0
  }
  if(new URLSearchParams(location.search).get('gusts')!=='off'){
    home.onWind=(wind,time)=>{
      if(!done || running.size || time<restUntil || !homeClear || returnLayer ||
          paused || document.hidden || dialog.open || !isVisible(bounds[0])){
        forgetWind()
        return
      }
      if(previous===undefined){previous=wind;return}
      const sign=Math.sign(wind-previous)
      if(!sign)return
      if(sign!==direction){
        turn=direction && Math.abs(previous)>1.5 ? {peak:previous,time} : null
        direction=sign
      }
      previous=wind
      if(!turn || time-turn.time<.5)return
      const peak=turn.peak
      turn=null
      if(Math.abs(wind-peak)<.26)return
      const power=clamp((Math.abs(peak)-1.5)/.42)
      restUntil=time+8.5+3*(1-power)
      sway(sign*(.3+.2*power),3800+700*power)
    }
  }
  document.addEventListener('visibilitychange',()=>{
    forgetWind()
    if(document.hidden)stop()
  })
  home.stir = () => {
    if(paused || !home.shadeReady) {
      if(stage)clear()
      return
    }
    if(!isVisible(bounds[0])){
      forgetWind()
      if(done)stop()
      done=false
      return
    }
    // Prepare behind the lens once the opaque part of the entrance is over.
    if(home.covered)return
    if(photo!==home.base.currentSrc){
      init()
      build(stage)
    }
    // Re-arm only while leaving. Ignore small changes of direction near
    // the top so the return cannot start a second gust.
    if(!homeClear && returnLayer?.position<.46){
      if(done)stop()
      done=false
      return
    }
    if(done || !pieces.length || !homeClear)return
    // The strongest bend is about 950 ms into the gesture. Let it meet
    // the sharp frame on both the 2.5 s opening and the shorter return.
    if(document.documentElement.classList.contains('arriving')){
      if((home.focusProgress ?? 0)<.62)return
    } else if(returnLayer && returnLayer.position<.54)return
    forgetWind()
    restUntil=t+8
    sway(played ? .75 : 1)
    played=done=true
  }
}
