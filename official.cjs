const base='https://off.energy.mk.ua';
async function read(path){
  const r=await fetch(base+path,{cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error('Official source unavailable');
  const value=await r.json();
  if(!Array.isArray(value))throw Error('Unexpected official response');
  return value;
}
function kyivDate(value){
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{
    timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'
  }).formatToParts(new Date(value)).map(x=>[x.type,x.value]));
  return p.year+'-'+p.month+'-'+p.day;
}
async function schedule(){
  const [schedules,times,queues,alerts]=await Promise.all([
    read('/api/v2/schedule/active'),read('/api/schedule/time-series'),
    read('/api/outage-queue/by-type/3'),
    Promise.all([read('/api/outage-queue/by-type/1'),read('/api/outage-queue/by-type/2')])
      .then(([gav,sgav])=>({gav,sgav})).catch(()=>null)
  ]);
  const slots=new Map(times.map(t=>{
    const [h,m]=t.start.split(':').map(Number);
    return [t.id,h*2+Math.floor(m/30)];
  }));
  const names=new Map(queues.map(q=>[q.id,q.name]));
  const states={OFF:'planned',SURE_OFF:'additional',PROBABLY_OFF:'switching',
    POSSIBLE_OUTAGE:'possible',ENABLE:'on'};
  const days={},entries=new Map();
  for(const s of schedules){
    if(!s.from||Number.isNaN(Date.parse(s.from)))continue;
    const date=kyivDate(s.from);
    if(!days[date]){
      days[date]=Object.fromEntries(queues.map(q=>[q.name,Array(48).fill('on')]));
    }
    for(const item of s.series||[]){
      const q=names.get(item.outage_queue_id),slot=slots.get(item.time_series_id);
      if(!q||!Number.isInteger(slot)||slot<0||slot>=48)continue;
      const key=date+'|'+q+'|'+slot,previous=entries.get(key);
      if(previous==='SURE_OFF'||(previous&&item.type==='POSSIBLE_OUTAGE'))continue;
      entries.set(key,item.type);
      days[date][q][slot]=states[item.type]||'unknown';
    }
  }
  let lastChanged=null;
  for(const s of schedules){
    if(s.updated_at&&(!lastChanged||s.updated_at>lastChanged))lastChanged=s.updated_at;
    if(s.created_at&&(!lastChanged||s.created_at>lastChanged))lastChanged=s.created_at;
    for(const item of s.series||[]){
      const t=item.updated_at||item.created_at;
      if(t&&(!lastChanged||t>lastChanged))lastChanged=t;
    }
  }
  return {days,alerts,activeQueues:queues.filter(q=>Number(q.enabled)===1).map(q=>q.name),updatedAt:new Date().toISOString(),lastChanged};
}
async function address(part,id){
  const routes={
    districts:'/api/addr/filii',
    cities:'/api/addr/filii/'+id+'/ns',
    streets:'/api/addr/ns/'+id+'/street',
    houses:'/api/addr/street/'+id+'/dom',
    queue:'/api/addr/dom/'+id+'/outage-queue'
  };
  if(!Object.hasOwn(routes,part)||(part!=='districts'&&!/^\d+$/.test(id)))throw Error('Invalid request');
  return read(routes[part]);
}
module.exports={schedule,address};
