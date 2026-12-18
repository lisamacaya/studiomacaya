import { olivePose } from './leaf-motion.js'

// Coordinates in the desktop canopy crop, top left (1050,50).
// Each shoot inherits the frame of the previous fork. Nested blades rotate
// about their petioles. Segments meet on the wood, away from leaf edges.
// [name,parent,hinge x/y, blade model (or -1 for wood), perimeter]
const sprigs = [
  // High and outer-right cast shadows, behind the living plant.
  ['upperWall','',876,713,-1,[769,658,814,526,806,444,767,428,816,384,865,392,835,270,911,234,1078,212,1142,267,1160,345,1115,407,1006,413,959,447,891,567,849,652]],
  ['rightWall','',884,763,-1,[899,703,876,625,855,556,949,541,1008,520,1113,496,1198,477,1326,504,1320,645,1187,673,1056,672,964,702]],
  ['leftWall','',760,721,-1,[550,505,550,447,638,498,699,523,780,453,834,477,820,625,744,679,663,637]],
  // Left cutting, including the low sprig where the stems meet.
  ['L0','',682,709,-1,[504,696,546,612,607,624,650,652,587,569,608,514,670,553,671,634,684,649,718,577,755,529,772,536,728,602,705,661,695,705,667,705]],
  ['L1','L0',610,566,-1,[591,593,540,582,489,550,348,624,332,551,332,482,407,457,510,388,579,399,675,472,719,538,708,552,653,550,614,549,621,562,608,576]],
  ['L2','L1',513,546,-1,[505,544,444,514,412,492,364,482,333,567,301,559,221,471,232,419,270,404,285,368,309,302,371,285,380,365,476,330,474,398,525,515,526,527,514,549]],
  ['L3','L2',275,413,-1,[6,78,184,71,231,174,326,196,401,263,398,299,342,354,302,386,284,417,263,421,117,456,51,434]],
  // Three left subdivisions separated precisely at a fork.
  ['L4','L3',169,279,-1,[9,63,189,67,225,176,279,230,254,267,190,281,169,280,99,265,33,267]],
  ['tip','L4',115,175,0,[115,175,111,149,121,118,166,86,190,94,167,136,140,170,117,179]],
  ['bud','L4',98,152,1,[95,154,72,124,81,92,105,77,110,140,100,153]],
  ['arc','L4',138,235,2,[136,235,104,232,50,259,32,236,48,204,86,195,119,209,139,234]],
  ['spire','L3',270,370,1,[267,368,255,312,281,253,306,251,293,327,273,367]],
  ['fan','L3',276,366,3,[277,365,300,327,333,313,388,324,388,345,345,349,303,367]],
  ['under','L2',343,446,2,[346,447,321,462,263,473,233,461,256,439,297,433,330,439]],
  ['fine','L2',355,417,0,[354,417,350,387,375,350,410,336,422,346,368,412]],
  ['pale','L2',414,449,6,[413,451,405,431,415,396,453,364,481,358,448,413,417,450]],
  ['spear','L2',504,526,4,[504,525,481,493,472,442,489,397,502,431,503,479,506,519]],
  ['low','L1',550,545,3,[550,544,555,502,577,475,615,470,624,483,598,514,554,536]],
  ['hanging','L1',482,546,7,[483,546,465,583,415,611,424,569,448,552,477,546]],
  ['rim','L0',638,675,2,[639,675,570,689,522,695,536,667,587,651,625,665]],
  // Carry the entire diagonal stem past the C2 hinge. A gap here leaves
  // part of the original photograph visible between the moving pieces.
  ['C0','',751,714,-1,[751,710,696,693,718,631,748,646,728,605,686,530,694,421,726,408,740,457,723,515,785,554,773,606,779,693,758,708]],
  ['C1','C0',707,450,-1,[687,450,648,264,625,146,726,144,789,177,814,230,850,258,842,287,831,316,797,348,753,398,802,389,774,434,730,441,722,464,700,465]],
  ['C2','C1',833,274,-1,[765,109,854,86,912,7,1068,18,1046,232,900,245,868,251,832,283,823,270,808,234]],
  ['C3','C2',887,211,-1,[886,211,844,158,834,111,894,14,1056,16,1052,181,965,186,930,188,893,211]],
  ['sky','C3',980,99,3,[979,100,992,67,1043,39,1082,50,1061,72,1007,86,985,99]],
  ['crown','C3',974,101,4,[974,102,962,82,967,47,981,35,989,71,985,84]],
  ['turn','C3',949,156,7,[948,157,982,144,1010,151,1022,190,980,174,962,159]],
  ['back','C2',854,214,5,[855,216,836,203,786,140,783,125,811,130,846,158,859,197]],
  ['lip','C2',901,225,6,[900,224,942,193,997,205,1003,223,963,224,922,231]],
  ['upright','C1',721,251,1,[720,253,701,218,707,178,726,163,729,208,722,251]],
  ['inside','C1',755,289,2,[756,289,711,304,665,304,681,276,721,265,747,283]],
  ['small','C1',728,436,0,[727,436,741,410,786,395,792,413,749,443]],
  // Right cutting and leaves nearest the overlapping stems.
  ['R0','',787,708,-1,[777,710,794,659,801,613,825,574,885,536,930,585,847,653,797,707]],
  ['R1','R0',847,590,-1,[772,600,816,532,821,437,891,417,993,442,1015,463,1017,523,1057,571,986,583,922,581,844,605]],
  ['R2','R1',1008,543,-1,[999,546,1008,517,1026,414,1111,411,1180,335,1289,371,1228,495,1123,512,1018,548]],
  ['outer','R2',1171,427,6,[1171,427,1202,396,1264,382,1279,399,1238,417,1181,429]],
  ['wisp','R2',1147,447,7,[1147,447,1178,438,1215,460,1218,495,1196,473,1156,449]],
  ['lower','R2',1100,477,7,[1102,478,1150,473,1176,509,1153,499,1103,481]],
  ['inner','R1',881,503,5,[880,504,850,489,831,452,832,408,849,423,876,462]],
  ['twig','R1',908,479,1,[909,481,892,454,903,429,930,395,922,454]],
]

// A single small load at the rim, with slightly more bend at each fork.
// Uneven shoulders and a late second displacement are informed by tracking
// motion relative to the wood in the reference footage (see README). No steady wind indoors.
function load(t) {
  const pulse=(at,width)=>Math.exp(-Math.pow((t-at)/width,2))
  if(t<=0||t>=7)return 0
  const edge=Math.min(1,t/.36,(7-t)/.9)
  return ( .29*pulse(.42,.24)+.96*pulse(.97,.41)
    -.28*pulse(1.55,.31)+.39*pulse(2.06,.42)-.155*pulse(2.9,.48)
    +.087*pulse(3.52,.38)+.135*pulse(4.38,.52)-.054*pulse(5.19,.53)
    +.022*pulse(5.84,.41))*edge*edge*(3-2*edge)
}
function pose(t) {
  const a=load(t), b=load(t-.12), d=load(t-.29)
  const l=.00495*a,c=.00465*(b*.67+load(t-.42)*.33),r=.00375*d
  const fine=olivePose(t)
  const angles={
    L0:l,L1:.0017*load(t-.03),L2:.00155*load(t-.052),
    L3:.0031*load(t-.078),L4:.0035*load(t-.109),
    C0:c,C1:.0022*load(t-.18),C2:.0024*load(t-.26),C3:.0032*load(t-.33),
    R0:r,R1:.0024*load(t-.37),R2:.004*load(t-.42)
  }
  return withShadows(angles,fine,.0008*b)
}

// An impulse at the vase travels up the stems. The short, stiff shoots
// settle first, with a little higher-frequency motion at the leaf tips.
function tapPose(t) {
  function ring(delay,hz,damping) {
    const age=t-delay
    return age<=0 ? 0 : Math.sin(age*2*Math.PI*hz)*Math.exp(-damping*age)
  }
  const angles={
    L0:.009*ring(0,1.65,3.1),L1:.003*ring(.02,1.65,3.2),
    L2:.003*ring(.045,1.7,3.3),L3:.004*ring(.065,1.8,3.5),L4:.005*ring(.09,2,3.8),
    C0:.008*ring(0,2,3.5),C1:.003*ring(.03,2,3.6),
    C2:.004*ring(.055,2.1,3.8),C3:.005*ring(.08,2.3,4),
    R0:.008*ring(0,2.3,4),R1:.004*ring(.025,2.3,4),R2:.006*ring(.05,2.5,4.2)
  }
  const fine=Array.from({length:8},(_,i)=>.063*ring(.065+.011*(i%4),3.6+.24*i,4.8))
  return withShadows(angles,fine,.001*ring(.03,1.65,3.2))
}

function withShadows(angles,fine,leftBend) {
  const {L0:l,C0:c,R0:r}=angles
  angles.leftWall=(l+leftBend)*1.08
  angles.upperWall=1.06*(c+.75*angles.C1+.47*angles.C2+.24*angles.C3)+fine[3]*.08
  angles.rightWall=1.07*(r+.68*angles.R1+.33*angles.R2)+fine[6]*.07
  return {angles,fine}
}

// Keep only samples needed for piecewise linear playback. The pivot-to-tip
// distances differ, so fine blades can tolerate a larger angular error.
function keyframes(values, tolerance) {
  const keys=[]
  function visit(start,end){
    let delta=tolerance, peak=-1
    const slope=(values[end]-values[start])/(end-start)
    for(let i=start+1;i<end;i++){
      const err=Math.abs(values[i]-values[start]-(i-start)*slope)
      if(err>delta){delta=err;peak=i}
    }
    if(peak>=0){
      visit(start,peak)
      visit(peak,end)
    }else keys.push([start/(values.length-1),values[start]])
  }
  visit(0,values.length-1)
  keys.push([1,values[values.length-1]])
  return keys
}

// Portrait and landscape share the same cuttings. Only their placement changes.
function separate(image,phone) {
  const sx=x=>phone ? x*.85-12.5 : x+1050
  const sy=y=>phone ? y*.85026+707.44 : y+50
  const w=image.width,h=image.height
  const c=new OffscreenCanvas(w+9,h).getContext('2d',{willReadFrequently:true})
  c.drawImage(image,0,0)
  const layers=[]
  for(const [id,parent,px,py,leaf,outline] of sprigs){
    const xs=outline.filter((_,i)=>!(i%2)).map(sx),ys=outline.filter((_,i)=>i%2).map(sy)
    const x=Math.max(0,Math.floor(Math.min(...xs))-2),y=Math.floor(Math.min(...ys))-2
    if(x>=w || (parent && !layers.some(l=>l.id===parent)))continue
    const width=Math.min(Math.ceil(Math.max(...xs))+2,w+9)-x,height=Math.ceil(Math.max(...ys))+2-y
    const shadow=id.endsWith('Wall')
    const local=new OffscreenCanvas(width,height).getContext('2d',{willReadFrequently:true})
    local.beginPath()
    xs.forEach((u,i)=>local.lineTo(u-x,ys[i]-y))
    local.closePath()
    if(shadow){
      local.shadowBlur=22
      local.shadowColor='#000'
      local.shadowOffsetX=width
      local.clearRect(0,0,width,height)
      local.translate(-width,0)
      local.beginPath()
      xs.forEach((u,i)=>local.lineTo(u-x,ys[i]-y))
      local.closePath()
    }
    local.fill()
    const mask=local.getImageData(0,0,width,height)
    local.resetTransform()
    layers.push({id,parent,leaf,x,y,width,height,shadow,mask,ox:sx(px),oy:sy(py)})
  }
  const x0=phone?0:1050, y0=phone?698:50
  const W=w-x0+9,H=Math.ceil(sy(709))-y0
  if(phone)c.drawImage(image,w-1,y0,1,H,w, y0,9,H)
  const original=c.getImageData(x0,y0,W,H)
  const pixels=original.data
  // Composite masks from the wall forwards, retaining only one owner
  // for each pixel. Tiny overlap at pivots keeps the fine twigs connected.
  const owner=new Uint8Array(W*H)
  const density=new Uint8Array(W*H)
  let shadows
  for(let n=0;n<layers.length;n++){
    const l=layers[n]
    if(!l.shadow&&!shadows)shadows=owner.slice()
    const mask=l.mask.data
    for(let j=0;j<l.height;j++){
      const yy=j+l.y-y0
      if(yy<0||yy>=H)continue
      let k=(j*l.width)*4+3
      for(let i=0,p=yy*W+l.x-x0;i<l.width;i++,k+=4,p++){
        if(!mask[k] || (!l.shadow && mask[k]<128))continue
        if(l.shadow&&density[p]>mask[k])continue
        owner[p]=n+1
        density[p]=mask[k]
      }
    }
    mask.fill(0)
  }
  // Soft taupe cast shadows pass behind the sharper, greener foliage.
  // Keep that light on the wall when a branch crosses it.
  for(let p=0;p<owner.length;p++){
    if(!owner[p])continue
    const i=p*4
    if(shadows[p] && pixels[i]>171 && pixels[i]-pixels[i+1]>=23 && pixels[i+1]-pixels[i+2]<33)owner[p]=shadows[p]
  }
  const cover=c.createImageData(W,H)
  for(let p=0;p<owner.length;p++){
    if(!owner[p])continue
    const i=p*4, l=layers[owner[p]-1]
    const col=p%W,row=Math.floor(p/W)
    const u=col+x0,v=row+y0
    const red=pixels[i]
    const wallR=226-5*col/W
    const depth=wallR-red
    if(depth<4 || !pixels[i+3]) continue
    const wash=Math.min(1,(depth-3)/9)*(l.shadow?density[p]/255:1)
    const a=Math.min(1,depth/(l.shadow?66:90))*wash
    const q=((v-l.y)*l.width+u-l.x)*4
    const dest=l.mask.data
    for(let k=0;k<3;k++){
      const bg=wallR-22*k
      cover.data[i+k]=bg
      const behind=pixels[i+k]+wash*(bg-pixels[i+k])
      dest[q+k]=behind+(pixels[i+k]-behind)/a
    }
    cover.data[i+3]=255*wash
    dest[q+3]=255*a
    // Let each twig extend just beneath its neighbour at a fork. Without
    // this one-pixel overlap, bilinear sampling opens pale hairline cracks.
    if(a>.51){
      for(const neighbor of [p-W,p+W,p-1,p+1]){
        const other=layers[owner[neighbor]-1]
        if(!other || other===l || other.shadow || l.shadow)continue
        const X=u-other.x,Y=v-other.y
        if(X<0||Y<0||X>=other.width||Y>=other.height)continue
        const r=(Y*other.width+X)*4
        const out=other.mask.data
        out[r]=dest[q];out[r+1]=dest[q+1];out[r+2]=dest[q+2];out[r+3]=dest[q+3]
      }
    }
  }
  const poses=Array.from({length:211},(_,i)=>pose(i/30))
  const taps=Array.from({length:97},(_,i)=>tapPose(i/60))
  layers.forEach((l,k)=>{
    function track(frames){
      const samples=frames.map(({angles,fine},i)=>{
        if(l.leaf<0)return angles[l.id]
        const extra=frames[Math.max(0,i-1-k%4)].fine[(l.leaf+3)%8]
        return fine[l.leaf]*(.32+.11*(k%3)) + extra*(k%2 ? .09 : -.09)
      })
      return keyframes(samples,l.leaf<0 ? .000055 : .00032)
    }
    l.arc=track(poses)
    l.tap=track(taps)
  })
  const background=cover
  for(const layer of layers){
    layer.texture=layer.mask
    delete layer.mask
  }
  return {x0,y0,background,layers}
}

self.onmessage=async ({data:{photo,phone}})=>{
  let image
  try{
    const response=await fetch(photo,{cache:'force-cache',mode:'same-origin'})
    image=await createImageBitmap(await response.blob())
    const result=separate(image,phone)
    self.postMessage(result,[result.background,...result.layers.map(l=>l.texture)].map(part=>part.data.buffer))
  } catch(e) {
    self.postMessage({error:String(e)})
  } finally {
    image?.close()
    self.close()
  }
}
