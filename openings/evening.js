export default function setupEvening(stage) {
  scenes[2].steadyLamp=true
  // The two invitations have different line lengths and nib silhouettes.
  // Each gets its own reflection so they can run independently.
  function makeInk(button,id){
    const word=button.querySelector('span')
    const rule=word.querySelector('.pen-rule')
    const nib=word.querySelector('.pen-nib')
    const flash=document.createElement('span')
    flash.className='sheen'
    flash.setAttribute('aria-hidden','true')
    word.append(flash)
    rule.insertAdjacentHTML('beforeend', `
      <defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="-26" x2="26" y1="0" y2="0">
        <stop stop-color="#ffd281" stop-opacity="0"/><stop offset=".37" stop-color="#ffdea5"/>
        <stop offset=".5" stop-color="#fffdf1"/><stop offset=".63" stop-color="#ffe8b7"/>
        <stop offset="1" stop-color="#ffcb7c" stop-opacity="0"/>
      </linearGradient></defs>
      <use href="#ink" class="glint" stroke="url(#${id})"/>`)
    const ink=rule.querySelector('.glint')
    const reflection=rule.querySelector('linearGradient')
    const outline=nib.querySelector('path') || document.querySelector('#nib path')
    const edge=outline.cloneNode()
    edge.setAttribute('d','M'+outline.getAttribute('d').split('M')[1])
    edge.setAttribute('class','glint')
    edge.setAttribute('stroke','#fff6d8')
    edge.setAttribute('pathLength','1')
    edge.setAttribute('stroke-dasharray','.24 1.3')
    nib.append(edge)
    let wasWet=false
    return (phase,strength)=>{
      const amount=easeLight((phase-.25)/.52)*(1-easeLight((phase-2.15)/.9))*strength
      if(!amount&&!wasWet)return
      wasWet=!!amount
      const sweep=easeLight((phase-.32)/1.68)
      const glint=Math.exp(-(((phase-1.93)/.33)**2))
      reflection.setAttribute('gradientTransform','translate('+(82+120*sweep)+' 0)')
      ink.style.opacity=amount
      flash.style.opacity=glint*amount
      edge.style.strokeDashoffset=String(.24-1.3*easeLight((phase-1.72)/.97))
      edge.style.opacity=amount*.96
    }
  }

  const dialog=document.getElementById('inquiry')
  const invitation=document.querySelector('header .invite')
  const headerInk=makeInk(invitation,'daylight-ink')
  const lampInk=makeInk(document.querySelector('#begin'),'lamplight-ink')
  let headerStart=null
  function startGlint(){
    if(paused || document.hidden || dialog.open || headerStart!==null)return
    if(document.documentElement.classList.contains('arriving'))return
    if(invitation.getBoundingClientRect().bottom<=0)return
    headerStart=performance.now()
    frame()
  }
  scenes[0].onArrival = startGlint
  invitation.addEventListener('pointerenter',event=>{
    if(event.pointerType==='mouse'&&hoverMouse.matches)startGlint()
  })
  invitation.addEventListener('focus',()=>{
    if(invitation.matches(':focus-visible'))startGlint()
  })
  function paintHeader(stamp,reduced){
    if(headerStart===null)return false
    const phase=.2+max(0,stamp-headerStart)/1000
    if(reduced || phase>=3.05 || dialog.open || bounds[0].bottom<=0){
      headerStart=null
      headerInk(0,0)
      return false
    }
    headerInk(phase,1)
    return true
  }

  let writing=false,inkTime=0
  new IntersectionObserver(([entry])=>{
    writing=entry.isIntersecting
    if(!writing)inkTime=0
    frame()
  },{threshold:.4}).observe(document.querySelector('#begin span'))
  function wetInk(dt,on){
    if(writing&&(inkTime>0||on>.8||manual))inkTime+=dt
    lampInk(inkTime%4.5,writing ? .28+.72*on : 0)
  }

  function pool(c,x,y,rx,ry,tint,strength,angle=0){
    if(strength<=.001)return
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.scale(rx,ry)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,tint)
    g.addColorStop(.48,tint+'87')
    g.addColorStop(1,tint+'00')
    c.globalAlpha=clamp(strength)
    c.fillStyle=g
    c.fillRect(-1,-1,2,2)
    c.restore()
  }
  // The lamp and furniture interrupt light falling on the plaster.
  const shade=new Path2D('M1261 231 Q1415 218 1576 231 L1669 516 C1616 534 1240 534 1165 516 Z')
  const base=new Path2D('M1401 527 L1401 544 L1368 551 L1370 558 Q1372 611 1366 629 C1311 662 1264 713 1270 798 Q1271 846 1308 897 L1313 924 Q1414 954 1510 921 L1515 900 Q1560 843 1554 777 C1550 698 1502 661 1459 628 L1453 556 L1459 550 L1425 543 L1425 527Z')
  const books=new Path2D('M939 858L964 858L978 834L1216 839L1208 890L1256 889L1250 972L950 961Z')
  function wallOnly(c){
    c.save()
    c.globalCompositeOperation='destination-out'
    for(const o of [shade,base,books])c.fill(o)
    c.fillRect(0,886,1900,280)
    c.restore()
  }

  // Directional branches with a curved midrib, lance-shaped leaves and
  // a different penumbra for each distance from the wall.
  function twig(seed,blur){
    const size=640
    const a=document.createElement('canvas')
    a.width=a.height=size
    const c=a.getContext('2d')
    let n=seed
    const rand=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
    c.translate(60,325)
    c.lineCap='round'
    c.fillStyle=c.strokeStyle='#141c28'
    function leaf(x,y,ang,l){
      c.save();c.translate(x,y);c.rotate(ang)
      const w=l*(.13+rand()*.065),d=(rand()-.5)*l*.32
      c.beginPath()
      c.moveTo(0,0)
      c.bezierCurveTo(l*.4,d-w,l*.74,d-w*.8,l,0)
      c.bezierCurveTo(l*.7,d+w*.75,l*.43,d+w,0,0)
      c.fill()
      c.restore()
    }
    function bud(x,y,ang,len,count){
      c.save();c.translate(x,y);c.rotate(ang)
      const d=(rand()-.5)*len*.38
      c.lineWidth=len*.012
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len/2,d,len,0);c.stroke()
      for(let j=0;j<count;j++){
        const u=.2+j*.76/count
        const side=j%2?1:-1
        leaf(len*u,2*d*u*(1-u),side*(.38+.77*rand()),55+rand()*65)
      }
      leaf(len,0,rand()*.36-.18,74+rand()*38)
      c.restore()
    }
    c.lineWidth=5
    c.beginPath();c.moveTo(-80,-58);c.bezierCurveTo(68,-20,125,22,310,4);c.stroke()
    bud(54,-12,-.78,181,5)
    bud(126,0,.58,204,6)
    bud(195,6,-.49,175,5)
    bud(287,5,.09,166,6)
    const out=document.createElement('canvas')
    out.width=out.height=size
    const oc=out.getContext('2d')
    oc.shadowOffsetX=size;oc.shadowBlur=blur;oc.shadowColor='#151720'
    oc.drawImage(a,-size,0)
    return out
  }
  // The shade is a truncated cone. The binding keeps its original dark edge.
  const linen=new Path2D('M1260 234 Q1417 220 1577 234 L1669 517 C1560 531 1255 528 1165 514 Z')

  // Cache the effect of the bulb in the photograph's coordinate system.
  // The shade cuts off some of the lateral spill onto the wall. The open
  // top and bottom still throw light onto the plaster and the tabletop.
  function bulb(){
    const c=buffer(1320,900)
    c.translate(-580,0)
    pool(c,1415,342,708,592,'#532707',.14)
    pool(c,1050,342,384,222,'#421b0c',.13,-.12)
    pool(c,1770,363,346,235,'#4f230e',.18,.12)
    wallOnly(c)
    c.save()
    c.clip(linen)
    // Concentrate the light in the linen without flattening the pleats.
    const edge=c.createLinearGradient(1180,0,1654,0)
    for(const [x,opacity] of [[0,.4],[.16,.2],[.34,0],[.63,0],[.86,.22],[1,.42]]){
      edge.addColorStop(x,'rgba(95,39,9,'+opacity+')')
    }
    c.fillStyle=edge
    c.fillRect(1160,220,520,316)
    pool(c,1410,348,218,192,'#fff3c9',.62)
    pool(c,1410,351,112,104,'#fffbe6',.26)
    c.restore()
    c.canvas.className='lamplight'
    stage.append(c.canvas)
    return c.canvas
  }

  // Sample the very same moving canopy at the depth of the lampshade.
  // At either edge the surface falls away, bringing the shadow nearer
  // its position on the plaster. Align strip boundaries to canvas pixels.
  function shadeProjection(c,field){
    const sx=c.canvas.width/1320,sy=c.canvas.height/900
    const fx=field.width/1320,fy=field.height/900
    const top=Math.floor(218*sy),height=Math.ceil(318*sy)
    const strips=[]
    function depth(x){
      const u=(x/sx+580-1416)/258
      return 1-u*u
    }
    for(let x=Math.floor((1164-580)*sx);x<(1670-580)*sx;x+=6){
      const a=depth(x),b=depth(x+6)
      const left=x/sx+118+a*86
      const right=(x+6)/sx+118+b*86
      const y=top/sy+68+(a+b)*30
      strips.push([left*fx,y*fy,(right-left)*fx,x])
    }
    return direct=>{
      c.save()
      c.clip(shade)
      pool(c,1295,282,420,365,'#9ebbd8',.315*(1-direct),-.28)
      pool(c,1390,451,305,155,'#b7bed0',.055*(1-direct))
      c.globalAlpha=.84-.55*direct
      c.resetTransform()
      for(const [u,v,w,x] of strips)c.drawImage(field,u,v,w,height*fy/sy,x,top,6,height)
      c.restore()
    }
  }

  function olive(){
    const c=buffer(898,612)
    const field=buffer(660,450)
    c.setTransform(898/1320,0,0,612/900,-580*898/1320,0)
    field.setTransform(.5,0,0,.5,-290,0)
    stage.append(c.canvas)
    const warm=bulb()
    const project=shadeProjection(c,field.canvas)
    const limbs=[
      [twig(705,15),680,-103,.80,1.14,.82],
      [twig(222,8),973,-130,1.04,.82,.83],
      [twig(461,12),1900,-65,2.22,.91,.94],
      [twig(273,22),1975,164,2.57,.92,.68],
      [twig(383,15),2010,317,2.73,1.20,.86],
      [twig(811,28),2015,725,3.01,1.08,.56]
    ]
    // Outdoor light loses contrast where the bulb reaches the plaster.
    const wash=buffer(c.canvas.width,c.canvas.height)
    wash.setTransform(c.getTransform())
    const fill=wash.createRadialGradient(1415,345,76,1415,345,648)
    fill.addColorStop(0,'#000')
    fill.addColorStop(.35,'#0000009e')
    fill.addColorStop(1,'#00000049')
    wash.fillStyle=fill
    wash.fillRect(580,0,1320,900)
    let lastDirect
    return (t,on)=>{
      const direct=easeLight(dimmer/.68)
      if(lastDirect!==direct){
        warm.style.opacity=String(direct)
        lastDirect=direct
      }
      c.clearRect(580,0,1320,900)
      field.clearRect(580,0,1320,900)
      const still=document.documentElement.dataset.light==='still'
      const wind=still?stillAir(t):sin(t*1.04)+sin(t*.71-1.4)*.58+sin(2.07*t+.3)*.23
      const push=still?0:sin(t*.33)*.7+sin(t*.489)*.38
      const through=still ? .5 : easeLight((1+sin(.384*t+.13))/2)
      for(let i=0;i<limbs.length;i++){
        const [image,x,y,angle,k,density]=limbs[i]
        // Opposite pivots bend in the same direction. The shade and ceramic
        // reflections are sampled from this same softened field.
        const turn=still ? (x<1415?-.025:.025)*wind :
          .053*wind+.048*sin(t*.94+i*2.7)+.023*sin(t*2.27+i)
        field.save()
        field.translate(x+15*push,y)
        field.rotate(angle+turn)
        field.scale(k,k)
        field.globalAlpha=density*(still ? .38 : 1)
        field.drawImage(image,-60,-325)
        field.restore()
      }
      // The cool ambient light recedes before the wall turns amber.
      const cool=1-.91*easeLight(dimmer/.73)
      pool(c,1180+118*push,102,660,334,'#9dbee0',.24*cool*(.6+through*.5),-.41)
      pool(c,1708+50*push,170,540,292,'#aec6ec',.30*cool*(.79+through*.21),-.59)
      pool(c,1095+32*wind,254,490,132,'#c0dcff',.25*cool*through,-.48)
      pool(c,1660,492,450,346,'#a3bddd',.14*cool)
      c.save()
      c.globalCompositeOperation='source-atop'
      c.globalAlpha=.91
      c.drawImage(field.canvas,580,0,1320,900)
      c.globalCompositeOperation='source-over'
      c.globalAlpha=.19*(.75+.25*through)
      c.drawImage(field.canvas,580,0,1320,900)
      c.restore()
      wallOnly(c)
      // A small cool reflection grazes the ceramic shoulder in the dark.
      c.save()
      c.clip(base)
      pool(c,1336,660,130,194,'#93afcc',.085*(1-on),.53)
      c.globalCompositeOperation='source-atop'
      c.globalAlpha=.52
      c.drawImage(field.canvas,358,-136,1320,900)
      c.restore()
      project(direct)
      if(on>0){
        c.save()
        c.globalCompositeOperation='destination-out'
        c.globalAlpha=on
        c.drawImage(wash.canvas,580,0,1320,900)
        c.restore()
      }
    }
  }

  // Share the page's 30fps clock. The shade sprites are created just once,
  // when the visitor first reaches Contact, and move even with the lamp off.
  let renderOlive, lastPaint = 0, time = 0
  document.addEventListener('visibilitychange', () => { lastPaint = 0 })
  quiet.addEventListener('change', () => { lastPaint = inkTime = 0 })

  return function paintEvening(stamp, roomBounds) {
    const glinting = paintHeader(stamp, paused)
    const visible=isVisible(roomBounds)
    if ((!visible && !writing) || !lit.naturalWidth) {
      lastPaint = 0
      return glinting
    }
    const elapsed = lastPaint ? min(.075, (stamp - lastPaint) / 1000) : 0
    if (!paused && lastPaint && elapsed < .031) return true
    lastPaint = stamp
    time += elapsed
    const on = easeLight(dimmer)
    if (visible) {
      renderOlive ??= olive()
      renderOlive(paused ? 2.4 : time, on)
    }
    wetInk(paused ? 0 : elapsed, on)
    return !paused
  }
}
