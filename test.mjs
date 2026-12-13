import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cases,defaults,visible,trace} from './dist/data.mjs'
import {geometry,drawGraph} from './dist/graph.mjs'

const [shared,layered,circular] = cases
const only=k=>({...defaults(),layers:{[k]:true}})
test('all synthetic records have consistent endpoints, dates, amounts and IDs',()=>{
 const ids=new Set()
 function checkID(id){assert.ok(!ids.has(id));ids.add(id)}
 for(const c of cases){
  const shares=c.nodes.map(()=>0)
  for(const n of c.nodes)checkID(n.code)
  for(const e of c.edges){
   checkID(e.ref)
   const a=c.nodes[e.a],b=c.nodes[e.b]
   assert.ok(a&&b&&a!==b)
   assert.equal(b.kind,'Company')
   if(e.k==='dir')assert.equal(a.kind,'Individual')
   if(e.k==='own'){shares[e.b]+=e.share;assert.ok(shares[e.b]<=100&&e.share>0)}
   if(e.k==='pay'){
    assert.ok(e.records.length>0)
    for(const r of e.records){
     checkID(r.ref)
     assert.ok(r.amount>0&&r.date>='2025-01-01'&&r.date<='2025-12-31')
     assert.equal(new Date(r.date).toISOString().slice(0,10),r.date)
    }
    assert.deepEqual(e.records,e.records.toSorted((r,s)=>r.date.localeCompare(s.date)))
   }else{assert.ok(e.date>=(a.date??'')&&e.date>=b.date&&e.date<'2025-01-01')}
  }
 }
})
test('links in both directions expose a shared director, directed search excludes the reverse',()=>{
 const d=visible(shared,only('dir'))
 assert.deepEqual(trace(d,1,3).vertices,[1,2,3])
 assert.equal(trace(d,1,3,true),null)
})
test('directed ownership path and chain-specific stake',()=>{
 const list=visible(layered,only('own'))
 const p=trace(list,1,0,true)
 assert.deepEqual(p.vertices,[1,2,3,0])
 assert.equal(p.links.reduce((v,i)=>v*layered.edges[i].share/100,100),36)
 assert.equal(trace(list,0,1,true),null)
})
test('amount and date boundaries apply to each payment, leaving exactly three June transfers',()=>{
 const f={...only('pay'),from:'2025-06-01',to:'2025-06-30',min:'200000'}
 const list=visible(circular,f)
 assert.deepEqual(list.map(e=>[e.a,e.b,e.total]),[[0,1,480000],[1,2,465000],[2,0,450000]])
 assert.deepEqual(visible(circular,{...f,from:'2025-06-05',to:'2025-06-05',min:'465000',max:'465000'}).map(e=>e.total),[465000])
 assert.equal(visible(circular,{...f,min:'480001'}).length,0)
 assert.equal(visible(shared,{...defaults(),min:'500000'}).length,14)
})
test('Meridian inflows, outflows and focus agree with the ledger',()=>{
 const list=visible(shared,{...defaults(),focus:0})
 assert.equal(list.length,7)
 const money=list.filter(e=>e.k==='pay')
 assert.equal(money.filter(e=>e.b===0).reduce((v,e)=>v+e.total,0),1560000)
 assert.equal(money.filter(e=>e.a===0).reduce((v,e)=>v+e.total,0),860000)
})
test('all layer combinations render with finite coordinates at phone, tablet and desktop sizes',()=>{
 for (const [i,c] of cases.entries())for(const [w,h] of [[360,508],[390,684],[910,594],[1010,800]])for(let bits=0;bits<8;bits++){
   const f={...defaults(),layers:{pay:bits&1,own:bits&2,dir:bits&4}}
   const s={pick:{node:0},positions:{},pan:{x:0,y:0},labels:true,z:1,f}
   const edges=visible(c,f),nodes=c.nodes.filter(n=>edges.some(e=>e.a===n.id||e.b===n.id))
   const svg={}
   drawGraph(svg,c,s,edges,geometry(w,h,s,nodes,i))
   assert.doesNotMatch(svg.innerHTML,/NaN|Infinity|undefined/)
   assert.equal((svg.innerHTML.match(/role="button"/g)||[]).length,edges.length+nodes.length)
 }
})
