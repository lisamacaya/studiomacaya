export default function setupEvening(stage) {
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
  function olive(){
    // Paint just the plaster above the desk at 68% of source resolution.
    const c = buffer(898, 612)
    c.setTransform(898 / 1320, 0, 0, .68, -580 * 898 / 1320, 0)
    stage.append(c.canvas)
    const limbs=[
      [twig(705,15),680,-103,.80,1.14,.82],
      [twig(222,8),973,-130,1.04,.82,.83],
      [twig(461,12),1900,-65,2.22,.91,.94],
      [twig(273,22),1975,164,2.57,.92,.68]
    ]
    return (t,on)=>{
      c.clearRect(580,0,1320,900)
      const wind=sin(t*1.04)+sin(t*.71-1.4)*.58+sin(2.07*t+.3)*.23
      const push=sin(t*.33)*.7+sin(t*.489)*.38
      const through=easeLight((1+sin(.384*t+.13))/2)
      // Cool exterior light survives the dimmer, strongest in the shadows.
      pool(c,1180+118*push,102,660,334,'#9dbee0',(.24-.1*on)*(.6+through*.5),-.41)
      pool(c,1708+50*push,170,540,292,'#aec6ec',(.3-.17*on)*(.79+through*.21),-.59)
      pool(c,1095+32*wind,254,490,132,'#c0dcff',(.07+.18*(1-on))*through,-.48)
      for(let i=0;i<limbs.length;i++){
        const [image,x,y,angle,k,density]=limbs[i]
        const phase=t*.94+i*2.7
        c.save()
        c.globalCompositeOperation='source-atop'
        c.translate(x+15*push,y)
        c.rotate(angle+.053*wind+.048*sin(phase)+.023*sin(t*2.27+i))
        c.scale(k,k)
        c.globalAlpha=density*.9
        c.drawImage(image,-60,-325)
        c.globalCompositeOperation='source-over'
        c.globalAlpha=density*(.115+.14*on)*(.69+.31*through)
        c.drawImage(image,-60,-325)
        c.restore()
      }
      wallOnly(c)
    }
  }

  // Share the page's 30fps clock. The shade sprites are created just once,
  // when the visitor first reaches Contact, and move even with the lamp off.
  let renderOlive, lastPaint = 0, time = 0
  document.addEventListener('visibilitychange', () => { lastPaint = 0 })
  quiet.addEventListener('change', () => { lastPaint = inkTime = 0 })

  return function paintEvening(stamp, roomBounds) {
    const glinting = paintHeader(stamp, paused)
    if (!isVisible(roomBounds) || !lit.naturalWidth) {
      lastPaint = 0
      return glinting
    }
    const elapsed = lastPaint ? min(.075, (stamp - lastPaint) / 1000) : 0
    if (!paused && lastPaint && elapsed < .031) return true
    lastPaint = stamp
    time += elapsed
    const on = easeLight(dimmer)
    renderOlive ??= olive()
    renderOlive(paused ? 2.4 : time, on)
    wetInk(paused ? 0 : elapsed, on)
    return !paused
  }
}
