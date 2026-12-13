// All names, identifiers and records in these constructed cases are fictitious.
// Structural records describe an unchanged register throughout the study year.
export const types = {
  own: {title:'Ownership', single:'Ownership', color:'#3973e9', ink:'#235bc3', light:'#edf4ff', border:'#c1d6fb', dash:''},
  pay: {title:'Transactions', single:'Payment', color:'#059e86', ink:'#007865', light:'#e6f8f2', border:'#a6e5d6', dash:'8 5'},
  dir: {title:'Directorships', single:'Directorship', color:'#9265de', ink:'#7541be', light:'#f3edff', border:'#ddcafa', dash:'2 5.5'}
}
const firm=(name,x,y,industry,date,country='Australia')=>({name,x,y,industry,date,country,kind:'Company'})
const person=(name,x,y,country='Australia')=>({name,x,y,country,kind:'Individual'})
const own=(a,b,share,date,curve=0,t=.49)=>({a,b,k:'own',share,date,curve,t})
const dir=(a,b,date,curve=0)=>({a,b,k:'dir',date,curve,t:.5})
// Amounts in the vignettes are entered in thousands of AUD, then stored in dollars.
const pay=(a,b,purpose,amounts,curve=0,t=.5)=>({a,b,k:'pay',curve,t,purpose,records:amounts.map(([d,v])=>({date:'2025-'+d,amount:v*1000}))})
export const cases=[
{
 name:'Shared directors',
 task:'Do the two shareholders of Meridian Holdings have a director in common? Compare the registers, then check payments between companies in the group.',
 start:0,
 nodes:[
  firm('Meridian Holdings',40,45,'Investment holding','2016-03-14'),
  firm('Northstar Capital',8,13,'Private investment','2010-08-21'),
  person('Elena Chen',38,0),
  firm('Cedar Group',65,21,'Diversified services','2012-06-04','Singapore'),
  person('Daniel Hart',85,4,'Singapore'),
  firm('Apex Trading',100,45,'Wholesale trade','2017-06-23'),
  person('Sofia Patel',92,93),
  firm('Vertex Partners',69,69,'Consulting','2019-05-02'),
  firm('Pacific Supply',43,100,'Distribution','2018-11-20'),
  firm('Atlas Logistics',14,87,'Transport','2013-12-18'),
  person('Marcus Lee',0,52)
 ],
 edges:[
  own(1,0,60,'2016-03-14',0,.54),own(3,0,40,'2018-08-02',0,.44),
  own(0,8,70,'2018-11-20',7,.54),dir(2,0,'2019-03-15'),
  pay(5,0,'Wholesale settlements',[['01-14',120],['03-05',185],['04-23',95],['06-12',220],['07-17',140],['09-08',165],['10-24',105],['12-11',210]],-5,.45),
  pay(0,9,'Freight and warehousing',[['01-28',65],['02-18',85],['04-09',130],['05-21',70],['07-29',95],['08-19',160],['10-20',85],['11-19',120],['12-19',50]],-6,.54),
  pay(7,0,'Quarterly service rebates',[['02-06',60],['05-13',85],['08-10',105],['11-07',70]],3,.48),
  dir(2,1,'2017-09-12',5),dir(2,3,'2022-01-28',-6),own(4,3,80,'2014-03-12'),
  dir(4,5,'2019-01-17',-14),own(3,5,55,'2017-06-23',0,.49),
  dir(6,5,'2020-11-25',12), dir(6,7,'2021-02-12'),
  pay(7,5,'Procurement fees',[['02-18',60],['04-20',95],['08-14',125],['12-02',160]],0,.56),
  pay(8,7,'Consulting fees',[['04-25',50],['07-22',45],['10-21',80]],2),
  pay(9,8,'Inventory purchases',[['03-02',25],['06-14',40],['09-16',30]],2),
  own(1,9,75,'2013-12-18',-34,.53),dir(10,1,'2015-06-22',-12),dir(10,9,'2016-05-27',9)
 ]
},{
 name:'Layered ownership',
 task:'Trace ownership from Nadia Lim to Cove Retail. Which intermediate firms hold the shares, and what fraction passes through this chain?',
 start:0,
 nodes:[
  firm('Cove Retail',74,67,'Retail','2020-01-13'),
  person('Nadia Lim',2,9,'Singapore'),
  firm('Elmbridge Capital',30,12,'Private investment','2010-04-06','Singapore'),
  firm('Driftwood Group',48,42,'Holding company','2012-08-20'),
  firm('Kestrel Markets',82,14,'Retail','2017-05-18'),
  person('Felix Rhodes',56,0),
  firm('Vale Imports',20,74,'Import services','2015-10-22'),
  person('Mae Bennett',0,45),
  firm('Wattle Finance',50,100,'Lending','2013-02-19'),
  person('Isabel Cole',100,50),
  firm('Birch Estates',94,95,'Real estate','2017-07-04')
 ],
 edges:[
  own(1,2,80,'2010-04-06'),own(2,3,75,'2012-08-20'), own(3,0,60,'2020-01-13'),
  own(5,3,25,'2015-01-16'), own(3,4,90,'2017-05-18'), own(4,0,40,'2021-11-02',-5,.53),
  own(3,6,65,'2017-03-28'), dir(5,4,'2019-04-23'), dir(7,2,'2014-07-21'),dir(7,6,'2016-07-22'),
  dir(9,0,'2020-01-13'),dir(9,10,'2022-02-15'),dir(1,6,'2019-07-01',-22),
  pay(0,6,'Imported goods',[['01-05',145],['03-15',170],['05-29',200],['07-09',95],['08-02',55],['09-20',135],['12-04',210]],8,.36),
  pay(8,0,'Credit facility advances',[['02-09',400],['04-01',120],['06-08',100],['10-10',200],['11-20',125]],0,.46),
  pay(6,8,'Debt service',[['02-11',70],['10-12',120]]),
  pay(0,10,'Store rental',[['01-03',60],['04-03',60],['07-03',60],['10-03',60]],-4),
  own(3,8,55,'2014-01-10',6,.67)
 ]
},{
 name:'Circular payments',
 task:'Isolate transfers of at least $200,000 in June 2025. Follow the payment dates from Bayline Services to see whether funds could have returned through other firms.',
 start:0,
 nodes:[
  firm('Bayline Services',28,33,'Business services','2016-02-20'),
  firm('Tidal Systems',68,30,'IT services','2019-05-18'),
  firm('Reef Consulting',48,80,'Consulting','2017-04-11'),
  person('Liam Woods',0,54),
  firm('Canopy Holdings',46,0,'Investment holding','2011-06-17'),
  person('Zoe Davies',98,35),
  firm('Coral Media',92,86,'Advertising','2013-10-29'),
  person('Tessa Song',18,97),
  firm('Oceanic Leasing',4,8,'Equipment leasing','2011-12-13'),
  firm('Ridgeline Supply',80,3,'Distribution','2015-03-16')
 ],
 edges:[
  pay(0,1,'Systems integration',[['02-14',95],['06-03',480],['11-26',60]]),
  pay(1,2,'Implementation services',[['03-13',46],['06-05',465],['09-09',50]]),
  pay(2,0,'Contractor fees',[['01-17',40],['04-23',105],['06-07',450],['08-07',60],['10-11',122]]),
  pay(6,2,'Agency retainer',[['03-15',65],['06-06',125],['07-18',30]]),
  pay(0,8,'Equipment hire',[['01-05',110],['04-05',110],['07-05',110],['10-05',110]]),
  pay(1,6,'Advertising fees',[['03-07',125],['06-11',95],['09-22',170]]),
  pay(9,1,'Licence payments',[['02-03',220],['07-12',125]]),
  own(4,0,90,'2016-02-20'),own(4,1,51,'2021-02-03'),own(4,8,75,'2013-08-27'),
  own(5,9,60,'2015-03-16'),own(3,2,35,'2018-08-30',0,.64),dir(3,0,'2020-02-05'),
  dir(5,1,'2019-05-18'),dir(5,6,'2022-11-09'), dir(7,2,'2020-05-21'),dir(7,0,'2023-03-12',-10),
  dir(3,8,'2013-06-21')
 ]
}]
for (const [idx,c] of cases.entries()){
  c.nodes.forEach((n,i)=>{n.id=i; n.code=(n.kind==='Company'?'C-':'P-')+((idx+1)*1000+41+i)})
  c.edges.forEach((e,i)=>{
    e.id=i;const serial=(idx+1)*1000+101+i
    e.ref=({own:'SHR',dir:'DIR',pay:'LED'})[e.k]+'-'+serial
    if (e.records) e.records.forEach((r,j)=>r.ref='TX-'+serial+'-'+String(j+1).padStart(2,'0'))
  })
}
export const defaults=()=>({layers:{own:true,pay:true,dir:true},min:'',max:'',from:'',to:'',focus:null})
export function visible(c,f){
  return c.edges.flatMap(e=>{
    if(!f.layers[e.k] || (f.focus!=null && e.a!==f.focus && e.b!==f.focus))return []
    if(e.k!=='pay')return [e]
    const records=e.records.filter(r=>(!f.from||r.date>=f.from)&&(!f.to||r.date<=f.to)&&(!f.min||r.amount>=Number(f.min))&&(!f.max||r.amount<=Number(f.max)))
    return records.length?[{...e,records,total:records.reduce((sum,r)=>sum+r.amount,0),date:records.at(-1).date}]:[]
  })
}
export function trace(edges,a,b,directed=false){
  const seen=new Set([a]),queue=[{vertices:[a],links:[]}]
  for(const p of queue){
    const n=p.vertices.at(-1)
    if(n===b)return p
    for(const e of edges){
      if(n!==e.a&&(directed||n!==e.b))continue
      const v=e.a===n?e.b:e.a
      if(seen.has(v))continue
      seen.add(v)
      queue.push({vertices:[...p.vertices,v],links:[...p.links,e.id]})
    }
  }
  return null
}
