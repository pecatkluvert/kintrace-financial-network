import {types} from './data.mjs'
import {icon} from './icons.mjs'
export const shortMoney=v=>'$'+(v>=1e6?+(v/1e6).toFixed(3)+'M':v>=1000?+(v/1000).toFixed(2)+'k':v)
export const amount=v=>'$'+v.toLocaleString('en-AU')
export const edgeValue=e=>e.k==='own'?e.share+'%':e.k==='pay'?shortMoney(e.total):''
export const role=e=>e.k==='own'?'owns '+e.share+'% of':e.k==='pay'?'paid '+amount(e.total)+' to':'is a director of'
const cap=(v,min,max)=>Math.min(Math.max(v,min),max)
const mobilePositions=[
 [[41,44],[15,14],[43,0],[68,22],[88,5],[97,46],[91,94],[68,70],[42,100],[14,84],[0,48]],
 [[72,68],[0,8],[26,18],[47,43],[85,17],[56,0],[21,74],[1,44],[48,100],[100,45],[91,99]],
 [[29,36],[69,33],[48,80],[0,60],[44,0],[100,36],[95,88],[14,98],[2,11],[81,5]]
]
export function geometry(width,height,s,nodes,idx){
 const narrow=width<660,small=width<510
 const paddingX=small?44:narrow?56:Math.min(104,Math.max(77,width*.095))
 const size=small?34:cap(Math.min(width/18,height/12.5),39,54)
 const padTop=66+size*.5+((s.route||s.f.focus!==null||(width>520&&s.f.layers.pay&&[s.f.min,s.f.max,s.f.from,s.f.to].some(Boolean)))?33:0)
 const padBottom=(small?91:102)+size*.5
 const gh=Math.max(190,height-padTop-padBottom)
 const gw=Math.max(225,width-paddingX*2)
 const pts={}
 for(const n of nodes){
  const [x,y]=s.positions[n.id]|| (narrow?mobilePositions[idx][n.id]:[n.x,n.y])
  pts[n.id]={x:paddingX+x*gw/100,y:padTop+y*gh/100,r:(size+(s.pick?.node===n.id?(small?6:10):0))/2,person:n.kind==='Individual'}
 }
 return {pts,paddingX,padTop,gh,gw,size,small,narrow}
}
function mark(t){return `<marker id="tip-${t}" viewBox="0 0 10 10" refX="9.4" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10L2.3 5Z" fill="${types[t].color}"/></marker>`}
export const transform=s=>`translate(${s.pan.x},${s.pan.y}) scale(${s.z})`
function trim(p,x,y,extra){
 let dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy)||1
 let l=p.person?p.r:Math.min(p.r*1.23,p.r*d/(Math.max(Math.abs(dx),Math.abs(dy))||1))
 return {x:p.x+(l+extra)*dx/d,y:p.y+(l+extra)*dy/d}
}
export function drawGraph(svg,c,s,edges,geo){
 const {pts,size,small,narrow}=geo, onPath=s.route, sel=s.pick, edge=edges.find(e=>e.id===sel?.edge)
 const selected=i=>sel?.node===i
 const fs=small?11:narrow?12.5:cap(size*.31,13.5,15.5)
 const blocks=[],labels=[],links=[],vertices=[]
 for(const n of c.nodes){
  const p=pts[n.id]
  if(!p)continue
  const active=selected(n.id), {x,y,r,person}=p
  const faded=(onPath&&!onPath.vertices.includes(n.id))||(edge&&edge.a!==n.id&&edge.b!==n.id)
  const col=person?'#8450cf':'#316ae5', fill=person?'#f0e7ff':'#dfecff'
  const sz=r*1.12, lines=narrow?n.name.split(' '):[n.name]
  const shape=(d,bg,line,w)=>person?`<circle r="${r+d}" fill="${bg}" stroke="${line}" stroke-width="${w}"/>`:`<rect x="${-r-d}" y="${-r-d}" width="${(r+d)*2}" height="${(r+d)*2}" rx="${r*.27+d*.74}" fill="${bg}" stroke="${line}" stroke-width="${w}"/>`
  const gap=active?(small?10:14):6
  const title=lines.map((l,i)=>`<text y="${r+fs+gap+i*(fs+1)}" font-size="${fs}" class="nname" fill="${active?col:'#1d2c46'}">${l}</text>`).join('')
  const iconSvg=icon(person?'person':'company',sz).replace('<svg ',`<svg x="${-sz/2}" y="${-sz/2}" `)
  vertices.push(`<g class="vertex ${active?'selected':''} ${faded?'faded':''}" transform="translate(${x} ${y})" data-node="${n.id}" tabindex="0" role="button" aria-label="${n.name}, ${n.kind}" aria-pressed="${active}">
    ${active?shape(small?5:8,person?'#e8d9ff':'#d7e6ff',person?'#bfa4f9':'#a2c2ff',1.4):''}
    <g class="symbol" color="${active?'white':col}">${shape(0,active?col:fill,col,active?2.5:2)}${iconSvg}</g>${title}
    </g>`)
  blocks.push([x,y,r+4,r+3],[x,y+r+gap+fs*lines.length/2,Math.max(...lines.map(l=>l.length))*fs*.27+3,fs*lines.length/2+2])
 }
 for(const e of edges){
  const u=pts[e.a],v=pts[e.b],t=types[e.k]
  const dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy)||1, bend=e.curve*(narrow?.57:1)
  const cx=(u.x+v.x)/2-2*bend*dy/d,cy=(u.y+v.y)/2+2*bend*dx/d
  const p=trim(u,cx,cy,selected(e.a)?8:2), q=trim(v,cx,cy,selected(e.b)?10:4)
  // Stop an upward arrow just below the label if its tip would be obscured.
  const slope=(cx-v.x)/(cy-v.y||1)
  const labelH=fs*(narrow?2:1), off=selected(e.b)?(small?10:14):6
  const limit=v.r+off+labelH+4
  const longest=Math.max(...(narrow?c.nodes[e.b].name.split(' '):[c.nodes[e.b].name]).map(l=>l.length))
  const nearLabel=Math.abs(slope*(limit-labelH))<longest*fs*.27+4
  if(cy>v.y && nearLabel && q.y-v.y<limit && q.y-v.y+9>=v.r+off && p.y>v.y+limit+14){
    const stop=Math.min(limit,(longest*fs*.27+5)/(Math.abs(slope)||.001))
    q.x=v.x+slope*stop;q.y=v.y+stop
  }
  blocks.push([q.x,q.y,7,7])
  const line=`M${p.x} ${p.y} Q${cx} ${cy} ${q.x} ${q.y}`
  const active=sel?.edge===e.id, path=onPath&&onPath.links.includes(e.id)
  const fade=((onPath&&!path)||(edge&&!active))
  const desc=c.nodes[e.a].name+' '+role(e)+' '+c.nodes[e.b].name
  const cls='edge '+(active?'active ':'')+(path?'onpath ':'')+(fade?'faded':'')
  links.push(`<g class="${cls}" data-edge="${e.id}" data-from="${e.a}" data-to="${e.b}" role="button" aria-label="${desc}" tabindex="0" style="color:${t.color}"><title>${desc}</title>
  <path d="${line}" fill="none" stroke="transparent" stroke-width="20" class="hit"/>
  <path d="${line}" class="glow" fill="none" stroke="currentColor" stroke-width="10"/>
  <path d="${line}" class="line" stroke="currentColor" fill="none" stroke-width="${active||path?3:small?1.6:2}" stroke-dasharray="${t.dash||'none'}" marker-end="url(#tip-${e.k})"/></g>`)
  if(e.k==='dir'||!s.labels)continue
  const value=edgeValue(e),font=small?10.5:narrow?12:13.5, w=value.length*font*.59+(small?8:16),h=small?18:24
  const options=[e.t,.50,.42,.58,.36,.64,.31,.69,.26,.74].map(a=>{
    const b=1-a, x=u.x*b*b+2*cx*a*b+v.x*a*a,y=u.y*b*b+2*cy*a*b+v.y*a*a
    const overlap=blocks.reduce((sum,[bx,by,bw,bh])=>sum+Math.max(0,Math.min(bw+w/2-Math.abs(x-bx),bh+h/2-Math.abs(y-by))),0)
    return {x,y,cost:overlap*3+Math.abs(e.t-a)*8}
  }).sort((a,b)=>a.cost-b.cost)
  let {x,y,cost}=options[0]
  if(cost>18&&narrow&&!active&&!path)continue
  blocks.push([x,y,w/2+3,h/2+2])
  labels.push(`<g class="edgeTag ${cls}" transform="translate(${x} ${y})" data-edge="${e.id}" data-from="${e.a}" data-to="${e.b}"><title>${desc}</title><rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="${small?5:7}" fill="${active?t.color:'white'}" stroke="${active?t.color:t.border}"/><text fill="${active?'white':t.ink}" font-size="${font}" y="${font*.345}">${value}</text></g>`)
 }
 svg.innerHTML=`<defs>${Object.keys(types).map(mark).join('')}</defs><g id="camera" transform="${transform(s)}">${links.join('')}${labels.join('')}${vertices.join('')}</g>`
}
