import {types,cases,defaults,visible,trace} from './data.mjs'
import {icon} from './icons.mjs'
import {geometry,drawGraph,transform,shortMoney,amount,role,edgeValue} from './graph.mjs'
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const money=amount, date=d=>new Date(d+'T12:00:00').toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'})
const avatar=(n,size=18)=>`<span class="avatar ${n.kind==='Company'?'company':'person'}">${icon(n.kind==='Company'?'company':'person',size)}</span>`
const icoBtn=(act,i,title,extra='')=>`<button class="iconbtn" data-act="${act}" title="${title}" aria-label="${title}" ${extra}>${icon(i,19)}</button>`
const ctx=$('#workspace'), aside=$('#inspector'), svg=$('#graph'), stage=$('#stage'), dialog=$('#modal'), form=$('#filterForm'), search=$('#search')
const mobile=()=>matchMedia('(max-width: 760px)').matches
const smallDesktop=()=>matchMedia('(max-width: 1010px)').matches
const fields=['min','max','from','to']
let current=0,c=cases[current],s,edges,nodes,geo,trail=[],back=[],expanded=false,tooltipTimer
let pinnedOnly=false,stored=true
const fresh=i=>({idx:i,f:defaults(),pick:{node:cases[i].start},panel:'node',route:null,view:'graph',z:1,pan:{x:0,y:0},positions:{},labels:true,sortBy:'default',asc:true})
const key='kintrace-v1'
try{
 const restored=JSON.parse(localStorage.getItem(key))
 if(restored){trail=restored.trail;s=restored.s;current=s.idx;c=cases[current]}
}catch{stored=false}
if(!s)s=fresh(0)
function save(){
 try{localStorage.setItem(key,JSON.stringify({s,trail}))}catch{stored=false}
}
function toast(msg){
 const el=$('#toast');el.textContent=msg;el.hidden=false
 clearTimeout(tooltipTimer);tooltipTimer=setTimeout(()=>el.hidden=true,3000)
}
function showDialog(title,body,cls=''){
 dismiss();dialog.className=cls
 dialog.innerHTML=`<div class="sectionTitle"><h2 id="dialogTitle">${title}</h2>${icoBtn('closeDialog','close','Close')}</div>${body}`
 dialog.showModal()
}
function dismiss(){
 $$('.popover').forEach(el=>el.hidden=true)
 $('#layers').classList.remove('open')
 $$('#cases,#filters,#mobileLayers').forEach(el=>el.setAttribute('aria-expanded','false'))
 $('#legend').classList.remove('open')
 document.body.classList.remove('searching')
 search.value=''
}
function closeDialog(){if(dialog.open)dialog.close()}
function resetZoom(){s.z=1;s.pan={x:0,y:0}}
function changeScenario(i){
 if(i===current){dismiss();guide();return}
 current=i;c=cases[i];s=fresh(i);expanded=false;back=[]
 aside.classList.remove('raised')
 record('folder','Opened scenario',c.name)
 render()
}
function record(icon,title,detail='',pinned=false){
 trail.unshift({icon,title,detail,pinned,at:Date.now(),state:structuredClone(s)})
 const removable=trail.findLastIndex(a=>!a.pinned)
 if(trail.length>120&&removable>=0)trail.splice(removable,1)
 save();countTrail()
}
function countTrail(){
 const count=$('#trailCount')
 count.hidden=!trail.length;count.textContent=trail.length
}
function remember(){
 const snap=structuredClone(s)
 back.push(snap);if(back.length>60)back.shift()
}
function restore(snapshot){
 s=structuredClone(snapshot);current=s.idx;c=cases[current];expanded=false
 render();reveal()
}
function reveal(){if(s.panel)aside.classList.add('raised')}
function selectedName(){
 if(s.pick?.node!=null)return c.nodes[s.pick.node].name
 if(s.pick?.edge!=null){const e=c.edges[s.pick.edge];return c.nodes[e.a].name+' · '+c.nodes[e.b].name}
 if(s.route)return pathName()
 return c.name
}
function pathName(){return c.nodes[s.route.vertices[0]].name+' to '+c.nodes[s.route.vertices.at(-1)].name}
function selectNode(i,source='graph'){
 dismiss();closeDialog();remember()
 if(source==='search'){
   search.blur()
   if(!nodes.some(n=>n.id===i)){
     s.f=defaults();toast('Restored all layers and filters to show this entity.')
   }
   s.view='graph';resetZoom()
 }
 if(s.route&&!s.route.vertices.includes(i))s.route=null
 s.pick={node:i};s.panel='node';expanded=false
 record(c.nodes[i].kind==='Company'?'company':'person',c.nodes[i].name,source==='search'?'Found via search':'Viewed entity')
 render();reveal()
}
function selectEdge(i){
 const e=edges.find(e=>e.id===i)
 if(!e)return
 remember();if(s.route&&!s.route.links.includes(i))s.route=null
 s.pick={edge:i};s.panel='edge';expanded=false
 record('doc',types[e.k].single+' evidence',selectedName())
 render();reveal()
}
function filterChanged(title,detail){
 s.route=null
 const shown=visible(c,s.f)
 if(s.pick?.edge!=null&&!shown.some(e=>e.id===s.pick.edge)||s.panel==='route'){
   s.panel=null;s.pick=null
 }
 resetZoom()
 record('filters',title,detail);render()
}
function resetAll(){
 remember();s.f=defaults();filterChanged('Restored all relationships',c.name)
}
function switchView(v){
 if(v===s.view)return
 s.view=v;record(v,v==='graph'?'Graph view':'Table view',c.name);render()
}
function render(){
 dismiss()
 edges=visible(c,s.f)
 const ids=new Set(edges.flatMap(e=>[e.a,e.b]))
 nodes=c.nodes.filter(n=>ids.has(n.id))
 $('#cases span').textContent=c.name
 $('#layers').innerHTML=Object.entries(types).map(([k,t])=>`<button class="toggle" data-layer="${k}" aria-pressed="${s.f.layers[k]}" style="--t:${t.color};--ink:${t.ink};--lt:${t.light};--border:${t.border}"><span>${icon('check',15)}</span>${t.title}</button>`).join('')
 const fc=fields.filter(k=>s.f[k]!=='').length
 $('#filters b').hidden=!fc;$('#filters b').textContent=fc;$('#filters').classList.toggle('applied',!!fc)
 const graph=s.view==='graph'
 $('#graphBtn').setAttribute('aria-pressed',graph)
 $('#tableBtn').setAttribute('aria-pressed',!graph)
 ctx.classList.toggle('isTable',!graph)
 document.body.classList.toggle('expanded',expanded)
 stage.hidden=!graph;$('#table').hidden=graph
 $('#expand').innerHTML=icon(expanded?'collapse':'expand')
 $('#expand').title=expanded?'Exit expanded view':'Expand graph'
 $('#expand').setAttribute('aria-label',$('#expand').title)
 $('#labels').setAttribute('aria-pressed',s.labels)
 $('#status').innerHTML=`<span><b>${nodes.length}</b> ${nodes.length===1?'entity':'entities'}</span><em></em><span><b>${edges.length}</b> ${edges.length===1?'relationship':'relationships'}</span><span class="bar"></span><span class="synthetic">${icon('database',15)}Synthetic data</span>`
 const tags=[s.f.min&&'Min '+amount(+s.f.min),s.f.max&&'Max '+amount(+s.f.max),s.f.from&&'From '+date(s.f.from),s.f.to&&'To '+date(s.f.to)].filter(Boolean)
 $('#filters').title=tags.length?tags.join(' · '):'Filter payments by amount and date'
 $('#context').innerHTML=(s.f.focus!=null?`<div class="ctxPill"><button data-node="${s.f.focus}">${icon('focus',16)}${c.nodes[s.f.focus].name}</button>${icoBtn('unfocus','close','Clear focus')}</div>`:'')+
 (s.route?`<div class="ctxPill"><button data-act="pathPanel">${icon('path',16)}${s.route.links.length} ${s.route.links.length===1?'step':'steps'}</button>${icoBtn('clearPath','close','Clear path')}</div>`:'')
 if(tags.length&&s.f.layers.pay)$('#context').insertAdjacentHTML('beforeend',`<div class="ctxPill activeFilters"><button data-act="editFilters">${icon('filters',15)}${tags.join(' · ')}</button>${icoBtn('resetFilters','close','Reset transaction filters')}</div>`)
 const empty=$('.empty')
 empty.hidden=edges.length>0
 empty.innerHTML=`${icon('graph',32)}<h3>No matching relationships</h3><p>Change the layers or filters to see more connections.</p><button class="standard" data-act="resetAll">Show all relationships</button>`
 renderPanel()
 if(graph)draw()
 else renderTable()
 countTrail();save()
}
function draw(){
 if(s.view!=='graph')return
 const w=stage.clientWidth,h=stage.clientHeight
 if(!w||!h)return
 geo=geometry(w,h,s,nodes,current)
 drawGraph(svg,c,s,edges,geo);camera()
}
function camera(){
 $('#camera')?.setAttribute('transform',transform(s))
 $('#percent').textContent=Math.round(s.z*100)+'%'
 $('#minus').disabled=s.z<=.45;$('#plus').disabled=s.z>=2.8
}
function zoom(mult,x=stage.clientWidth/2,y=stage.clientHeight/2){
 const next=Math.min(2.8,Math.max(.45,s.z*mult))
 s.pan={x:x-(x-s.pan.x)*next/s.z,y:y-(y-s.pan.y)*next/s.z}
 s.z=next;camera();save()
}
function renderTable(){
 const {sortBy,asc}=s
 const sorted=[...edges]
 const get=(e,k)=>k==='a'||k==='b'?c.nodes[e[k]].name:k==='type'?types[e.k].single:k==='value'?(e.total||e.share||0):e.date
 if(sortBy!=='default')sorted.sort((e,f)=>{
  const a=get(e,sortBy),b=get(f,sortBy);return (a>b?1:a<b?-1:0)*(asc?1:-1)
 })
 const tnode=i=>`<button class="cellName" data-node="${i}">${avatar(c.nodes[i],16)}${c.nodes[i].name}</button>`
 $('#table').innerHTML=edges.length?`<div class="tableScroll"><table><thead><tr>${[['a','From'],['type','Relationship'],['b','To'],['value','Value'],['date','Latest date']].map(([k,v])=>`<th aria-sort="${k===sortBy?(asc?'ascending':'descending'):'none'}"><button data-sort="${k}">${v}${icon(k===sortBy?'down':'sort',14)}</button></th>`).join('')}<th></th></tr></thead><tbody>${sorted.map(e=>`<tr data-edge="${e.id}" class="${s.pick?.edge===e.id?'rowSelected':''} ${s.route?(s.route.links.includes(e.id)?'rowPath':'mutedRow'):''}"><td>${tnode(e.a)}</td><td>${typeLabel(e)}</td><td>${tnode(e.b)}</td><td>${e.total?money(e.total):edgeValue(e)||'—'}</td><td>${date(e.date)}</td><td>${icoBtn('evidence','doc','Inspect '+e.ref)}</td></tr>`).join('')}</tbody></table></div><p class="tableNote">Values show ownership stakes or total payments in AUD. The date is the most recent payment or the start of a registered relationship.</p>`:`<div class="empty">${$('.empty').innerHTML}</div>`
}
function typeLabel(e){return `<span class="edgeType" style="--t:${types[e.k].color}">${types[e.k].single}</span>`}
function top(title){
 return `<div class="asideHead">${back.length?icoBtn('back','left','Previous view'):''}<h2>${title}</h2>${icoBtn('pin','bookmark','Save this view to the trail')}${icoBtn('raise','down','Minimise details')}${icoBtn('closePanel','close','Close details')}</div>`
}
const dl=items=>`<dl>${items.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
function activity(n,related){
 const m=Array.from({length:12},()=>[0,0])
 for(const e of related)if(e.k==='pay')for(const r of e.records)m[+r.date.slice(5,7)-1][e.b===n.id?0:1]+=r.amount
 const totals=m.reduce(([i,o],v)=>[i+v[0],o+v[1]],[0,0]), max=Math.max(...m.flat())
 if(!max)return ''
 return `<section class="block activity"><div class="sectionTitle"><h3>Transaction activity</h3><span>2025 · AUD</span></div>
   <div class="stats">${['Inflow','Outflow'].map((v,i)=>`<div><span><em class="series${i}"></em>${v}</span><strong>${money(totals[i])}</strong></div>`).join('')}</div>
   <div class="chart" aria-label="Monthly payments in AUD">${m.map(([a,b],i)=>{
     const month='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[i], tip=month+' · In '+money(a)+' · Out '+money(b)
     return `<div class="month" tabindex="0" data-tip="${tip}" aria-label="${tip}"><div><i class="series0" style="height:${100*a/max}%"></i><i class="series1" style="height:${100*b/max}%"></i></div><span>${month[0]}</span></div>`}).join('')}</div>
  </section>`
}
function connection(e,id){
 const outgoing=e.a===id,n=c.nodes[outgoing?e.b:e.a]
 const phrase=e.k==='own'?(outgoing?'Owns':'Owned by'):e.k==='dir'?(outgoing?'Director of':'Director'):(outgoing?'Paid':'Received from')
 return `<button class="rel" data-edge="${e.id}">${avatar(n)}<span class="relName"><b>${n.name}</b><span class="edgeType" style="--t:${types[e.k].color}">${phrase}</span></span><strong>${edgeValue(e)}</strong>${icon('right',16)}</button>`
}
function nodePanel(n){
 const related=edges.filter(e=>e.a===n.id||e.b===n.id)
 const company=n.kind==='Company'
 const details=company?[['Jurisdiction',n.country],['Industry',n.industry],['Incorporated',date(n.date)]]:[['Residence',n.country],['Directorships',related.filter(e=>e.k==='dir').length],['Equity interests',related.filter(e=>e.k==='own'&&e.a===n.id).length]]
 return `${top('Entity details')}<div class="scrollPanel">
 <section class="block profile"><div class="identity">${avatar(n,27)}<div><h1>${n.name}</h1><span>${n.kind}<i></i>${n.code}</span></div></div>
 ${dl(details)}</section>
 ${activity(n,related)}
 <section class="block connections"><div class="sectionTitle"><h3>Relationships <b class="qty">${related.length}</b></h3>${related.length?`<button class="textbtn" data-act="focus" title="Show only direct connections">${icon('focus',16)}${s.f.focus===n.id?'Unfocus':'Focus'}</button>`:''}</div>
 ${related.length?related.slice().sort((a,b)=>(['dir','own','pay'].indexOf(a.k)-['dir','own','pay'].indexOf(b.k))).map(e=>connection(e,n.id)).join(''):'<p class="muted">No relationships are visible for this entity under the current filters.</p><button class="standard" data-act="resetAll">Show all relationships</button>'}</section></div>`
}
function endpoint(i,subtitle=''){
 const n=c.nodes[i]
 return `<button class="endpoint" data-node="${i}">${avatar(n,19)}<span><b>${n.name}</b><small>${subtitle||n.kind+' · '+n.code}</small></span>${icon('right',17)}</button>`
}
function evidence(e){
 const t=types[e.k], pay=e.k==='pay',own=e.k==='own'
 const items=pay?[['Total (AUD)',money(e.total)],['Payments',e.records.length+' of '+c.edges[e.id].records.length],['Purpose',e.purpose]]:own?[['Shareholding',e.share+'%'],['Effective from',date(e.date)],['Share class','Ordinary']]:[['Appointed',date(e.date)],['Position','Director']]
 const source=pay?'Payment ledger':own?'Share register':'Directors register'
 return `${top('Relationship evidence')}<div class="scrollPanel">
  <section class="block evidence"><div class="sectionTitle"><h3>${typeLabel(e)}</h3><span>${e.ref}</span></div>
   <div class="ends">${endpoint(e.a,pay?'Payer':own?'Shareholder':'Director')}${endpoint(e.b,pay?'Recipient':'Company')}</div>
   ${dl(items)}
  </section>
  <section class="block docs"><div class="sectionTitle"><h3>${icon('doc',17)} ${source}</h3></div>
   ${pay?e.records.map(r=>`<div class="payment"><span><b>${date(r.date)}</b><small>${r.ref}</small></span><strong>${money(r.amount)}</strong></div>`).join(''):`<p>${c.nodes[e.a].name} ${role(e)} ${c.nodes[e.b].name}. This record applies throughout 2025.</p>${dl([['Extract date','31 Dec 2025'],['Company ID',c.nodes[e.b].code],['Record ID',e.ref]])}`}
   <p class="disclosure">${icon('database',16)}Synthetic record for research use</p>
   ${s.route?'<button class="standard" data-act="pathPanel">View traced path</button>':''}</section></div>`
}
function pathPanel(){
 const {vertices,links,directed}=s.route
 let chain=1,payOnly=true
 const rows=vertices.map((v,i)=>{
  const e=edges.find(e=>e.id===links[i])
  if(!e)return endpoint(v,'End')
  const fwd=v===e.a
  chain*=fwd&&e.k==='own'?e.share/100:0
  payOnly=payOnly&&e.k==='pay'
  return endpoint(v,i?'Intermediate entity':'Start')+`<button class="pathStep" data-edge="${e.id}" style="--t:${types[e.k].color}"><span>${typeLabel(e)} ${edgeValue(e)}</span><small>${fwd?'With':'Against'} arrow direction</small>${icon('doc',17)}</button>`
 }).join('')
 return top('Traced path')+`<div class="scrollPanel"><section class="block"><h3>${links.length} ${links.length===1?'relationship':'relationships'}</h3><p class="muted">One shortest path through visible links, ${directed?'following arrow directions':'allowing either direction'}. Select a step to inspect its evidence.</p>${rows}
 ${chain?`<p class="note">The stake through this chain is <b>${+(chain*100).toFixed(4)}%</b>, calculated by multiplying its shareholdings. Other routes are excluded.</p>`:''}
 ${payOnly?'<p class="note">A payment path does not establish that the same funds moved through the chain. Compare the dates in the ledger.</p>':''}
 <div class="actions"><button class="textbtn" data-act="clearPath">Clear path</button><button class="standard" data-act="trace">New path</button></div></section></div>`
}
function renderPanel(){
 aside.hidden=!s.panel||expanded
 if(aside.hidden){aside.classList.remove('raised');return}
 const body=s.panel==='node'?nodePanel(c.nodes[s.pick.node]):s.panel==='edge'?evidence(edges.find(e=>e.id===s.pick.edge)):pathPanel()
 aside.innerHTML=`<button class="sheetHandle" data-act="raise"><span>${icon(s.panel==='edge'?'doc':s.panel==='route'?'path':'panel')} ${selectedName()}</span>${icon('down',19)}</button>`+body
}
function guide(){
 showDialog('Investigation guide',`
 <section class="task"><h3>${c.name}</h3><p>${c.task}</p><button class="textbtn" data-act="nextCase">Choose another scenario</button></section>
 <div class="tips">
 <div>${icon('layers',20)}<div><h3>Compare layers</h3><p>Arrows lead from a shareholder to a company, a director to a company, or a payer to a recipient. Ownership and directorships are fixed throughout 2025. Payment labels total the matching transfers in AUD.</p></div></div>
 <div>${icon('graph',20)}<div><h3>Explore the network</h3><p>Select an entity for details or a link for evidence. Focus shows one entity’s direct links. Drag entities to rearrange them, drag the canvas to pan, and use the wheel or zoom buttons for scale. Switch to Table to compare records.</p></div></div>
 <div>${icon('path',20)}<div><h3>Follow a connection</h3><p>Trace path finds one shortest route using the visible layers. Use either direction to find a shared director, or follow arrows for an ownership chain. Changing filters clears the path.</p></div></div>
 <div>${icon('history',20)}<div><h3>Retrace your steps</h3><p>The trail records selections and changes in this browser. Use the bookmark in the inspector to keep a view. Restore a step to return to its case, layers, filters and selection.</p></div></div>
 </div><p class="disclosure">${icon('database',17)}All entities and records are fictional. The cases illustrate investigative tasks and do not establish wrongdoing.</p>
 <div class="actions"><button class="standard" data-act="resetCase">${icon('reset',16)} Reset scenario</button><button class="primary" data-act="closeDialog">Done</button></div>`)
}
function chooseCase(){
 const el=$('#caseMenu'),was=el.hidden
 dismiss()
 if(!was)return
 el.innerHTML='<h3>Investigation scenarios</h3>'+cases.map((v,i)=>`<button data-case="${i}" class="${i===current?'current':''}"><b>${v.name}${i===current?icon('check',17):''}</b><span>${v.task}</span></button>`).join('')
 el.hidden=false;$('#cases').setAttribute('aria-expanded','true')
}
function traceForm(){
 const a=s.pick?.node??s.route?.vertices[0]??(s.pick?.edge!=null?c.edges[s.pick.edge].a:null)
 const opts=id=>'<option value="">Select entity</option>'+c.nodes.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(n=>`<option value="${n.id}" ${id===n.id?'selected':''}>${n.name}</option>`).join('')
 showDialog('Trace path',`<form id="pathForm">
 <p class="muted">Find one shortest connection using the visible relationships. Each link counts as one step.</p>
 <label>From<select name="a" required>${opts(a)}</select></label>
 <div class="swap">${icoBtn('swap','swap','Swap entities')}</div>
 <label>To<select name="b" required>${opts(s.route?.vertices.at(-1))}</select></label>
 <label class="checkline"><input type="checkbox" name="direction" ${s.route?.directed?'checked':''}> Follow arrow directions only</label>
 <p class="error" role="alert" id="traceError"></p>
 <div class="actions"><button class="standard" type="button" data-act="closeDialog">Cancel</button><button class="primary">${icon('path')}Trace path</button></div></form>`)
 $('#pathForm').onsubmit=ev=>{
   ev.preventDefault()
   const fd=new FormData(ev.currentTarget),a=+fd.get('a'),b=+fd.get('b'),directed=fd.has('direction')
   const p=trace(edges,a,b,directed)
   if(!p||a===b){$('#traceError').textContent=a===b?'Choose two different entities.':'No path is visible. Check the layers, filters, focus and arrow directions.';return}
   remember();closeDialog();s.route={...p,directed};s.panel='route';s.pick=null;s.view='graph';resetZoom();expanded=false
   record('path','Traced '+p.links.length+'-step path',pathName());render();reveal()
 }
}
function historyPanel(){
 const rows=trail.map((item,i)=>{
   if(pinnedOnly&&!item.pinned)return ''
   const d=new Date(item.at)
   return `<div class="trailRow"><button data-restore="${i}"><span class="trailIcon">${icon(item.icon,17)}</span><span><b>${item.title}</b><span>${item.detail}</span><small>${cases[item.state.idx].name} · ${d.toLocaleString('en-AU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</small></span></button>${icoBtn('bookmark','bookmark',item.pinned?'Remove bookmark':'Bookmark this view',`aria-pressed="${item.pinned}" data-pin="${i}"`)}</div>`
 }).join('')
 const html=`<p class="muted">${stored?'Saved in this browser.':'Available until you close this page.'} Select a step to restore the view.</p>
 <div class="trailTabs"><button data-act="allTrail" aria-pressed="${!pinnedOnly}">All steps (${trail.length})</button><button data-act="pins" aria-pressed="${pinnedOnly}">Bookmarks (${trail.filter(a=>a.pinned).length})</button></div>
 <div class="trailRows">${rows||`<div class="emptyTrail">${icon(pinnedOnly?'bookmark':'history',32)}<h3>${pinnedOnly?'No bookmarks yet':'No steps yet'}</h3><p>${pinnedOnly?'Bookmark a view using the icon in the details panel.':'Explore an entity, inspect a link or change a layer to begin.'}</p></div>`}</div>
 ${trail.length?'<div class="actions"><button class="textbtn" data-act="clearTrail">Clear trail</button><button class="standard" data-act="closeDialog">Close</button></div>':''}`
 if(!dialog.open)showDialog('Investigation trail','<div id="trailBody">'+html+'</div>','historyModal')
 else $('#trailBody').innerHTML=html
}
function searchResults(){
 const str=search.value.trim().toLowerCase()
 const matches=c.nodes.filter(n=>[n.name,n.code,n.country,n.industry].filter(Boolean).join(' ').toLowerCase().includes(str))
 $('#results').innerHTML=`<h3>${c.name} · ${matches.length} ${matches.length===1?'entity':'entities'}</h3>`+matches.map(n=>`<button data-search="${n.id}">${avatar(n,17)}<span>${n.name}<small>${n.kind} · ${n.code}</small></span>${nodes.includes(n)?'':'<small>Reset filters</small>'}</button>`).join('')+(matches.length?'':'<p class="muted">No matches in this scenario.</p>')
 $('#results').hidden=false
}
function openFilters(){
 const was=form.hidden;dismiss()
 if(!was)return
 $('#filters').setAttribute('aria-expanded','true')
 fields.forEach(k=>form.elements[k].value=s.f[k])
 $('#filterError').textContent='';form.hidden=false
}
form.onsubmit=e=>{
 e.preventDefault()
 const f=Object.fromEntries(new FormData(form))
 let msg=''
 if(f.min&&f.max&&Number(f.min)>Number(f.max))msg='Minimum amount cannot exceed maximum.'
 if(f.from&&f.to&&f.from>f.to)msg='The start date must be on or before the end date.'
 if(msg){$('#filterError').textContent=msg;return}
 remember()
 s.f={...s.f,...f,layers:{...s.f.layers,pay:true}}
 const parts=[f.min&&'Min '+amount(+f.min),f.max&&'Max '+amount(+f.max),f.from&&'From '+date(f.from),f.to&&'To '+date(f.to)].filter(Boolean)
 filterChanged('Transaction filters',parts.join(' · ')||'All payments')
}
const actions={
 dismiss,closeDialog,trace:traceForm, resetAll,editFilters:openFilters,
 nextCase(){closeDialog();chooseCase()},
 resetCase(){remember();closeDialog();s=fresh(current);expanded=false;record('reset','Reset scenario',c.name);render();aside.classList.remove('raised')},
 swap(){const {a,b}=$('#pathForm').elements;[a.value,b.value]=[b.value,a.value]},
 pin(){record('bookmark',selectedName(),'Saved view',true);toast('Bookmarked in your investigation trail')},
 back(){const snap=back.pop();if(snap)restore(snap)},
 raise(){aside.classList.toggle('raised')},
 closePanel(){s.panel=null;s.pick=null;render()},
 resetFilters(){remember();for(const k of fields)s.f[k]='';filterChanged('Cleared transaction filters','All dates and amounts')},
 focus(){if(s.f.focus===s.pick.node)return actions.unfocus();remember();s.f.focus=s.pick.node;filterChanged('Focused on direct relationships',selectedName());aside.classList.remove('raised')},
 unfocus(){remember();s.f.focus=null;filterChanged('Cleared focus',c.name)},
 pathPanel(){s.panel='route';s.pick=null;expanded=false;render();reveal()},
 clearPath(){remember();s.route=null;if(s.panel==='route')s.panel=null;record('path','Cleared path',c.name);render()},
 allTrail(){pinnedOnly=false;historyPanel()},pins(){pinnedOnly=true;historyPanel()},
 clearTrail(){$('#trailBody').innerHTML='<p>Clear all steps and bookmarks in this browser? Your current view will stay open.</p><div class="actions"><button class="standard" data-act="allTrail">Cancel</button><button class="primary" data-act="confirmClear">Clear all</button></div>'},
 confirmClear(){trail=[];back=[];save();countTrail();closeDialog();renderPanel();toast('Investigation trail cleared')},
 bookmark(btn){const i=+btn.dataset.pin;trail[i].pinned=!trail[i].pinned;save();historyPanel()}
}
let drag=null
function clicked(e){
 const closest=sel=>e.target.closest(sel)
 const att=k=>closest('[data-'+k+']')?.getAttribute('data-'+k)
 if(closest('[data-node]'))return selectNode(+att('node'))
 if(closest('[data-edge]'))return selectEdge(+att('edge'))
 if(closest('[data-act]')){e.preventDefault();return actions[att('act')]?.(closest('[data-act]'))}
 if(closest('[data-case]'))return changeScenario(+att('case'))
 if(closest('[data-search]'))return selectNode(+att('search'),'search')
 if(closest('[data-layer]')){
   const k=att('layer');remember();s.f.layers[k]=!s.f.layers[k]
   const open=$('#layers').classList.contains('open')
   filterChanged((s.f.layers[k]?'Showed ':'Hid ')+types[k].title.toLowerCase(),c.name)
   if(open){$('#layers').classList.add('open');$('#mobileLayers').setAttribute('aria-expanded','true')}
   return
 }
 if(closest('[data-restore]')){remember();closeDialog();restore(trail[+att('restore')].state);toast('View restored');return}
 if(closest('[data-sort]')){
   const k=att('sort');s.asc=k===s.sortBy?!s.asc:true;s.sortBy=k;renderTable();save();return
 }
 if(closest('#cases'))return chooseCase()
 if(closest('#filters'))return openFilters()
 if(closest('#mobileLayers')){const isOpen=$('#layers').classList.contains('open');dismiss();$('#layers').classList.toggle('open',!isOpen);$('#mobileLayers').setAttribute('aria-expanded',!isOpen);return}
 if(closest('#mobileSearch')){dismiss();document.body.classList.add('searching');search.focus();return}
 if(closest('#miniLegend')){$('#legend').classList.toggle('open');return}
 if(closest('#graphBtn'))return switchView('graph')
 if(closest('#tableBtn'))return switchView('table')
 if(closest('#traceBtn'))return traceForm()
 if(closest('#history')){pinnedOnly=false;return historyPanel()}
 if(closest('#help'))return guide()
 if(closest('#expand')){expanded=!expanded;resetZoom();render();return}
 if(closest('#labels')){s.labels=!s.labels;render();return}
 if(closest('#plus'))return zoom(1.2)
 if(closest('#minus'))return zoom(1/1.2)
 if(closest('#fit')||closest('#percent')){resetZoom();if(closest('#fit'))s.positions={};draw();save();return}
 if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)closeDialog()}
 if(e.target===svg&&smallDesktop())aside.classList.remove('raised')
}
document.addEventListener('click',clicked)
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('.popover,.casebox,.searchbox,#filters,#layers,#mobileLayers,#legend,#miniLegend'))dismiss()
})
search.onfocus=()=>{dismiss();if(mobile())document.body.classList.add('searching');searchResults()}
search.oninput=searchResults
search.onclick=searchResults
document.addEventListener('keydown',e=>{
 if(dialog.open)return
 if(e.key==='Escape'){
  if($('.popover:not([hidden]),#layers.open,#legend.open')){dismiss();search.blur()}
  else if(expanded){expanded=false;render()}
  else if(aside.classList.contains('raised')&&smallDesktop())aside.classList.remove('raised')
  else if(s.panel)actions.closePanel()
  return
 }
 if(e.key==='/'&&!e.target.matches('input,select')&&!e.ctrlKey&&!e.metaKey){
  e.preventDefault();if(mobile())document.body.classList.add('searching');search.focus()
 }
 if(!$('#results').hidden&&e.target.closest('.searchbox')){
   const els=$$('[data-search]'),i=els.indexOf(document.activeElement)
   if(e.key==='Enter'&&i<0){e.preventDefault();els[0]?.click()}
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();(els[i+(e.key==='ArrowDown'?1:-1)]||search).focus()}
 }
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('g[role=button]')){e.preventDefault();clicked(e)}
})
stage.onwheel=e=>{
 if(!edges.length)return
 e.preventDefault();const r=svg.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.0014),e.clientX-r.x,e.clientY-r.y)
}
svg.onpointerdown=e=>{
 if(e.button!==0||!edges.length)return
 const id=e.target.closest('[data-node]')?.dataset.node
 drag={id,pointer:e.pointerId,x:e.clientX,y:e.clientY,base:id!=null?geo.pts[id]:s.pan,moved:false}
}
svg.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.pointer)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(!drag.moved&&Math.hypot(dx,dy)<5)return
 if(!drag.moved){svg.setPointerCapture(e.pointerId);svg.classList.add('dragging');drag.moved=true}
 if(drag.id!=null){
   s.positions[drag.id]=[(drag.base.x+dx/s.z-geo.paddingX)/geo.gw*100,(drag.base.y+dy/s.z-geo.padTop)/geo.gh*100]
   draw()
 }else{s.pan={x:drag.base.x+dx,y:drag.base.y+dy};camera()}
}
function endDrag(e){
 if(!drag||drag.pointer!==e.pointerId)return
 if(drag.moved){save();svg.classList.remove('dragging')}
 drag=null
}
window.addEventListener('pointerup',endDrag);window.addEventListener('pointercancel',endDrag)
svg.onpointerover=e=>{
 if(drag||s.route||s.pick?.edge!=null||e.pointerType==='touch')return
 const n=e.target.closest('[data-node]'),ed=e.target.closest('[data-edge]')
 if(!n&&!ed)return
 for(const el of svg.querySelectorAll('.edge')){
   const match=n?[el.dataset.from,el.dataset.to].includes(n.dataset.node):el.dataset.edge===ed.dataset.edge
   el.classList.toggle('light',!match);el.classList.toggle('hot',match)
 }
}
svg.onpointerout=e=>{for(const el of svg.querySelectorAll('.light,.hot'))el.classList.remove('light','hot')}
$$('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon,Number(el.dataset.size)||18))
$('#legend').innerHTML=`<span><i class="company"></i>Company</span><span><i class="person"></i>Individual</span><span class="bar"></span>`+Object.entries(types).map(([k,t])=>`<span><svg width="25" height="12" viewBox="0 0 25 12"><path d="M1 6h19" stroke="${t.color}" stroke-width="2" stroke-linecap="round" stroke-dasharray="${k==='dir'?'1 4':k==='pay'?'5 4':'none'}"/><path d="m18 2 7 4-7 4Z" fill="${t.color}"/></svg>${k==='dir'?'Director':k==='pay'?'Transaction':'Ownership'}</span>`).join('')
render()
new ResizeObserver(draw).observe(stage)
