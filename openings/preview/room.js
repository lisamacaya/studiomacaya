export default function setupPhotograph(home, subject) {
  // Positions are in the 480 by 640 view of each original. One uniform scale
  // keeps the objects, their texture and their contact shadows in proportion.
  function layout(w,h,portrait) {
    if(subject==='cabinet'){
      const scale=portrait ? Math.min(w*.93/287,h*.373/230) : Math.max(h*.89/476,Math.min(h*.535/230,w*.435/287))
      return {x:w*(portrait ? .52:.736)-325*scale, y:h*(portrait ? .453:.133)-164*scale, scale, left:145,right:6}
    }
    if(subject==='bowl'){
      const scale=portrait ? Math.min(w/314,Math.max(w/476,h*.513/363)) : Math.max(h*.652/363,Math.min(h*.301/115,w*.42/270))
      return {x:portrait ? 0 : w-480*scale, y:h*(portrait ? .49:.355)-277*scale, scale, left:83,right:0, flip:!portrait}
    }
    const scale=portrait ? h*.429/392 : Math.max(h*.865/526, Math.min(w*.61/480, h*.665/392))
    return {x:w-480*scale, y:h*(portrait ? .454:.136)-114*scale, scale,left:165,right:0}
  }

  function drawPhotograph(ctx,img,portrait){
    const {width:w,height:h}=ctx.canvas
    const {x,y,scale,left,right,flip}=layout(w,h,portrait)
    const sw=img.naturalWidth||img.width,sh=img.naturalHeight||img.height
    ctx.imageSmoothingQuality='high'
    ctx.fillStyle='#d6d2ca'
    ctx.fillRect(0,0,w,h)
    // Continue only unoccupied wall and shelf into the negative space.
    // Overlap the join in that margin by one pixel, keeping the objects at photo scale.
    const edge=flip?sw-left*sw/480:0
    function region(sx,sy,cw,ch,px,py,dw,dh){
      if(flip){
        ctx.save()
        ctx.translate(px+dw,py)
        ctx.scale(-1,1)
        ctx.drawImage(img,sx,sy,cw,ch,0,0,dw,dh)
        ctx.restore()
      }else ctx.drawImage(img,sx,sy,cw,ch,px,py,dw,dh)
    }
    const photoW=480*scale,photoH=640*scale
    const leftW=left*scale,rightW=right*scale
    function row(sy,ch,py,dh){
      if(x>0)region(edge,sy,sw*left/480,ch,0,py,x+leftW+1,dh)
      const mid=x+leftW,last=x+photoW-rightW
      if(rightW && last<w)region(sw*(480-right)/480,sy,sw*right/480,ch,last-1,py,w-last+1,dh)
      region(flip?0:sw*left/480,sy,sw*(480-left-right)/480,ch,mid-.5,py,last-mid+1,dh)
      if(x<=0)region(edge,sy,sw*left/480,ch,x,py,leftW+.5,dh)
    }
    if(y>0) row(0,sh*.105,0,y+scale*67.2+1)
    const top=y>0 ? 67.2 : 0
    row(sh*top/640,sh*(640-top)/640,y+top*scale,photoH-top*scale)
    if(y+photoH<h)row(sh-16,16,y+photoH-1,h-y-photoH+1)
    // Warm the neutral plaster with the same light across all three studies.
    ctx.save()
    ctx.globalCompositeOperation='multiply'
    const light=ctx.createLinearGradient(0,0,w*.94,h*.32)
    light.addColorStop(0,'#ffebd3')
    light.addColorStop(.56,'#fff2e2')
    light.addColorStop(1,'#fff1df')
    ctx.fillStyle=light
    ctx.fillRect(0,0,w,h)
    ctx.globalCompositeOperation='screen'
    const wash=ctx.createRadialGradient(.24*w,.25*h,.02*w,.24*w,.25*h,.55*w)
    wash.addColorStop(0,'#ffedcf52')
    wash.addColorStop(1,'#ffebcf00')
    ctx.fillStyle=wash
    ctx.fillRect(0,0,w,h)
    ctx.restore()
  }

  function mount(){
    const holder=document.createElement('div')
    holder.className='photograph'
    const c=buffer(1,1)
    holder.append(c.canvas)
    home.el.prepend(holder)
    const tapers=subject==='candlesticks'?candlelight(home):null
    let previous='', photo
    function refresh(){
      const w=home.el.offsetWidth,h=home.el.offsetHeight
      if(!photo||!w||!h)return
      const ratio=Math.min(devicePixelRatio,Math.sqrt(3500000/(w*h)))
      const next=[w,h,ratio,phone.matches].join(',')
      if(next===previous)return
      c.canvas.width=Math.round(w*ratio)
      c.canvas.height=Math.round(h*ratio)
      drawPhotograph(c,photo,phone.matches)
      tapers?.(layout(w,h,phone.matches))
      previous=next
    }
    // A load event can precede the first drawable frame of an async image.
    // Build a decoded source once and keep it for subsequent viewport changes.
    async function prepare(){
      if(photo)return
      const img=home.base
      img.decoding='sync'
      try {
        await img.decode()
        photo=await createImageBitmap(img)
      } catch {
        if(!img.complete||!img.naturalWidth)return
        photo=img
      }
      refresh()
    }
    home.base.addEventListener('load',prepare)
    new ResizeObserver(refresh).observe(home.el)
    phone.addEventListener('change',refresh)
  }

  // Both wicks are attached to the photographic coordinates. Their light
  // belongs above the window shadow but underneath the returning focus layer.
  function candlelight(home){
    home.el.parentElement.removeAttribute('aria-hidden')
    const tapers = [[236,115,'tall'],[331,141,'short']].map(([x,y,name])=>{
      const button=document.createElement('button')
      button.className='taper '+name
      button.type='button'
      button.setAttribute('aria-label',(name==='tall'?'Tall':'Short')+' candle')
      button.setAttribute('aria-pressed','false')
      button.innerHTML='<span class="ember" aria-hidden="true"><span></span><svg viewBox="0 0 18 38" width="18" height="38"><path fill="#ffbf60" opacity=".65" d="M9 1 C11 12 17 18 16 26 Q15 36 9 37 C3 37 1 30 2 24 C3 15 8 10 9 1"/><path fill="#fff9cb" d="M9 5 C10 16 15 19 14 27 Q13 34 9 35 C4 34 3 29 4 24 C5 17 8 14 9 5"/><path fill="#fffdf0" d="M9 13 Q15 26 9 32 Q3 29 9 13"/><path d="M9 38L8 32" stroke="#482411" stroke-width="1.2" stroke-linecap="round"/></svg></span>'
      button.onclick=()=>button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'))
      home.el.append(button)
      return {x,y,button}
    })
    return ({x,y,scale})=>{
      for(const wick of tapers){
        const cx=x+wick.x*scale,cy=y+wick.y*scale
        const width=Math.max(44,60*scale)
        Object.assign(wick.button.style,{width:width+'px',height:(510-wick.y)*scale+21+'px',top:cy-21+'px',left:cx-width/2+'px'})
        wick.button.style.setProperty('--scale',scale)
      }
    }
  }

  mount()
  return drawPhotograph
}
