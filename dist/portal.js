'use strict';
let chartFilter=null;
const clients=window.DEMO_CLIENTS, tickets=window.DEMO_TICKETS, $=id=>document.getElementById(id);
const statuses={2:'Open',3:'Pending',4:'Resolved',5:'Closed'}, priorities={1:'Low',2:'Normal',3:'High',4:'Urgent'};
const el=(tag,value,cls)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;if(cls)e.className=cls;return e;};
const date=v=>new Date(v).toLocaleString('en-GB',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
const scoped=()=>tickets.filter(t=>$('period').value==='all'||t.created_at.slice(0,10)>=dayOffset(window.DATA_META.end,-6));
const config={overview:['Overview','Dashboard for Customer Service',''],tickets:['Tickets','Tickets','Search and filter service tickets.'],fields:['Data dictionary','Data dictionary','Standard and custom fields for future integration.']};
function navigate(page){if(!config[page])page='overview';document.querySelectorAll('.page-view').forEach(s=>s.hidden=s.id!==page);document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===page));$('breadcrumb').textContent=config[page][0];$('heading').textContent=page==='overview'?'Dashboard for Customer Service':config[page][0];history.replaceState(null,'','#'+page);}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>navigate(b.dataset.page));document.querySelector('.brand').onclick=e=>{e.preventDefault();navigate('overview')};$('all-tickets').onclick=()=>navigate('tickets');
function renderRows(root,rows){root.replaceChildren();if(!rows.length){const tr=el('tr');const td=el('td','No tickets match these filters.','empty');td.colSpan=5;tr.append(td);root.append(tr);return}rows.forEach(t=>{const tr=el('tr'),main=el('td');main.append(el('div','#'+t.id,'ticket-id'),el('div',t.subject,'ticket-title'),el('div',(clients.find(c=>c.id===t.company_id)?.name||'Unlinked client')+' · '+t.type,'ticket-meta'));tr.append(main);const st=el('td');st.append(el('span',t.custom_fields.cf_customer_action?'Awaiting customer':statuses[t.status],'pill s'+t.status));const pr=el('td');pr.append(el('span',priorities[t.priority],'priority'+(t.priority>=3?' high':'')));const action=el('td'),btn=el('button','View details','detail-link');btn.setAttribute('aria-label','View ticket '+t.id+' details');btn.onclick=()=>showDetail(t);action.append(btn);tr.append(st,pr,el('td',date(t.created_at)),action);root.append(tr)});}
function update(){const rows=scoped();renderBusiness(rows);renderDashboardExtras(rows);$('total').textContent=rows.length;$('open').textContent=rows.filter(t=>[2,3].includes(t.status)).length;$('resolved').textContent=rows.filter(t=>[4,5].includes(t.status)).length;$('waiting').textContent=(rows.reduce((n,t)=>n+t.logged_minutes,0)/60).toFixed(1)+' h';const focus=rows.filter(t=>t.custom_fields.cf_customer_action||t.priority>=3&&t.status<4).sort((a,b)=>(b.updated_at||b.created_at).localeCompare(a.updated_at||a.created_at)).slice(0,5);renderRows($('attention'),focus);const cats=$('categories');cats.replaceChildren();[...new Set(tickets.map(t=>t.type))].forEach(kind=>{const count=rows.filter(t=>t.type===kind).length;const row=el('div',undefined,'category-row'),title=el('div',undefined,'category-title'),track=el('div',undefined,'category-track'),fill=el('div',undefined,'category-fill');title.append(el('span',kind),el('small',`${count} tickets · ${rows.length?Math.round(count/rows.length*100):0}%`));fill.style.width=(rows.length?count/rows.length*100:0)+'%';track.append(fill);row.append(title,track);bindDrill(row,kind,t=>t.type===kind);cats.append(row)});drawTrend(rows);renderInsights(rows);filterTickets();}
function filterTickets(){const q=$('search').value.trim().toLowerCase();const rows=scoped().filter(t=>!chartFilter||chartFilter.matches(t)).filter(t=>($('status').value==='all'||String(t.status)===$('status').value)&&($('category').value==='all'||t.type===$('category').value)&&[t.id,t.subject,clients.find(c=>c.id===t.company_id)?.name].join(' ').toLowerCase().includes(q)).sort((a,b)=>(b.updated_at||b.created_at).localeCompare(a.updated_at||a.created_at));$('result-count').textContent=`Showing ${rows.length} tickets${chartFilter ? " · "+chartFilter.label : ""}` ;renderRows($('ticket-list'),rows);}
$('close-detail').onclick=()=>$('detail').close();$('detail').onclick=e=>{if(e.target===$('detail')){const r=$('detail').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('detail').close()}};
[...new Set(tickets.map(t=>t.type))].forEach(c=>{const o=el('option',c);o.value=c;$('category').append(o)});['search','status','category'].forEach(id=>$(id).addEventListener(id==='search'?'input':'change',filterTickets));$('period').onchange=update;$('reset').onclick=()=>{chartFilter=null;$('search').value='';$('status').value='all';$('category').value='all';update()};$('download').onclick=()=>{const blob=new Blob([JSON.stringify(scoped(),null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='freshdesk-tickets.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
document.querySelector('.nav-count').textContent=tickets.length;

$('period').options[0].textContent=DATA_META.start+' – '+DATA_META.end;
navigate('overview');update();


function sparkline(target,values,{area=false,bars=false}={}){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 300 65');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
 const max=Math.max(1,...values),min=Math.min(0,...values),points=values.map((v,i)=>[i*300/Math.max(1,values.length-1),58-(v-min)/(max-min)*47]);
 function add(tag,attrs){const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));svg.append(n);}
 if(bars){const step=300/values.length;values.forEach((v,i)=>add('rect',{x:i*step+step*.2,y:58-v/max*47,width:step*.55,height:Math.max(1,v/max*47),fill:'#0085ce'}));}
 else{const d='M'+points.map(p=>p.join(',')).join(' L');if(area)add('path',{d:d+' L300,65 L0,65 Z',fill:'#def0fc'});add('path',{d,fill:'none',stroke:'#0085ce','stroke-width':2.3,'stroke-linejoin':'round','stroke-linecap':'round'});}
 $(target).replaceChildren(svg);
}


function dayOffset(day,n){return new Date(new Date(day+'T00:00:00Z').getTime()+n*86400000).toISOString().slice(0,10)}
function dataDays(){const start=$('period').value==='all'?DATA_META.start:dayOffset(DATA_META.end,-6);return Array.from({length:Math.round((new Date(DATA_META.end)-new Date(start))/86400000)+1},(_,i)=>dayOffset(start,i))}
function mean(values){return values.length?(values.reduce((a,b)=>a+b,0)/values.length).toFixed(1)+' h':'—'}
function renderBusiness(rows){
 $('client-total').textContent=clients.length;$('client-change').textContent='Distinct named clients in this snapshot';
 const times=rows.filter(t=>t.first_close_hours!==null).map(t=>t.first_close_hours);$('avg-resolution').textContent=mean(times);$('resolution-note').textContent=`First closure activity · ${times.length} closed tickets · rounded to 0.1 h`;
 const regions=[...new Set(rows.map(t=>t.location.region))].map(region=>({region,items:rows.filter(t=>t.location.region===region)})).sort((a,b)=>b.items.length-a.items.length);$('locations').replaceChildren();regions.forEach(({region,items})=>{const tr=el('tr');[region,items.length,rows.length?(items.length/rows.length*100).toFixed(1)+'%':'—',new Set(items.map(t=>t.company_id).filter(Boolean)).size].forEach(v=>tr.append(el('td',v)));$('locations').append(tr)});
 $('issue-summary').replaceChildren();[...new Set(tickets.map(t=>t.type))].forEach(type=>{const subset=rows.filter(t=>t.type===type),tr=el('tr');[type,subset.length,rows.length?(subset.length/rows.length*100).toFixed(1)+'%':'—',subset.filter(t=>t.status===5).length,mean(subset.filter(t=>t.first_close_hours!==null).map(t=>t.first_close_hours))].forEach(v=>tr.append(el('td',v)));$('issue-summary').append(tr)});
 const days=dataDays(),checkpoints=days.filter((d,i)=>i===0||i%7===0||i===days.length-1);$('client-trend').replaceChildren();checkpoints.forEach(day=>{const count=new Set(rows.filter(t=>t.created_at.slice(0,10)<=day).map(t=>t.company_id).filter(Boolean)).size,w=el('div',undefined,'client-week'),bar=el('div',undefined,'client-bar');bar.style.height=(count/Math.max(1,clients.length)*110)+'px';w.append(el('b',count+' clients'),bar,el('span',day.slice(5)));$('client-trend').append(w)});
 $('field-list').replaceChildren();[['Source',tickets.length+' extracted Freshdesk tickets','Snapshot: '+DATA_META.start+' to '+DATA_META.end],['Client count','Distinct normalized customer names','Excludes unknown; not the full company directory'],['Locations','Ticket properties.country / state / district','No location inferred from names'],['First close time','First status-as-Closed activity minus creation','Rounded to 0.1 h in source analysis; not SLA or final resolution'],['Logged service time','Activity billable logs, adjusted by supplied analysis','May contain entry anomalies'],['Issue types','Supplied categoryKey classification','Heuristic categories; official type retained in details']].forEach(row=>{const tr=el('tr');[row[0],row[1],row[2],'Imported snapshot'].forEach(v=>tr.append(el('td',v)));$('field-list').append(tr)});
}
function renderDashboardExtras(rows){
 const completed=rows.filter(t=>t.status===5),pct=rows.length?Math.round(completed.length/rows.length*100):0;$('resolved-percent').textContent=pct+'%';$('resolution-ring').style.strokeDashoffset=371*(1-pct/100);$('open-progress').style.width=(rows.length?(rows.length-completed.length)/rows.length*100:0)+'%';$('new-client-count').textContent=new Set(rows.map(t=>t.company_id).filter(Boolean)).size;$('new-client-note').textContent='Distinct named clients with tickets in this period';
 const hours=rows.reduce((s,t)=>s+(t.logged_minutes||0),0)/60;$('waiting').textContent=hours.toFixed(1)+' h';
 const days=dataDays();sparkline('total-spark',days.map(day=>new Set(tickets.filter(t=>t.created_at.slice(0,10)<=day).map(t=>t.company_id).filter(Boolean)).size),{area:true});sparkline('resolution-spark',rows.filter(t=>t.first_close_hours!==null).map(t=>t.first_close_hours),{area:true});sparkline('new-client-spark',days.map(day=>new Set(rows.filter(t=>t.created_at.startsWith(day)).map(t=>t.company_id).filter(Boolean)).size),{bars:true});sparkline('waiting-spark',days.map(day=>rows.filter(t=>t.created_at.startsWith(day)).reduce((s,t)=>s+t.logged_minutes,0)/60),{bars:true});
 document.querySelectorAll('.map-country.has-clients').forEach(path=>{const count=clients.filter(c=>c.country===path.dataset.country).length;path.style.fill=count?'#0076bf':'#eef0f2';path.querySelector('title').textContent=`${path.dataset.country}: ${count} clients`;path.onclick=()=>{$('map-selection').textContent=`${path.dataset.country}: ${count} named clients`;};});$('reset-map').onclick=()=>{$('map-selection').textContent='All recorded ticket locations: '+[...new Set(rows.map(t=>t.location.country))].join(', ')+' · '+rows.length+' tickets';};$('reset-map').click();
}
function showDetail(t){$('detail-id').textContent='FRESHDESK / #'+t.id;$('detail-title').textContent=t.subject;const root=$('detail-content');root.replaceChildren();const grid=el('dl',undefined,'detail-grid');[['Client',clients.find(c=>c.id===t.company_id)?.name||'Unknown'],['Location',[t.location.country,t.location.region,t.location.district].join(' / ')],['Status',statuses[t.status]],['Priority',priorities[t.priority]],['Agent',t.responder_id],['Category',t.type],['Original Freshdesk type',t.original_type],['Created',date(t.created_at)],['First close time',t.first_close_hours===null?null:t.first_close_hours+' h'],['Logged service time',t.logged_minutes+' min']].filter(([,v])=>v!=null && v!=='').forEach(([k,v])=>{const cell=el('div');cell.append(el('dt',k),el('dd',v));grid.append(cell)});const link=el('a','Open original Freshdesk ticket');link.href=t.url;link.target='_blank';link.rel='noopener noreferrer';root.append(grid,el('p',t.description_text),link);$('detail').showModal()}
function drawTrend(rows){const days=dataDays(),ns='http://www.w3.org/2000/svg',series=[{id:1,label:'Email',color:'#0085ce'},{id:2,label:'Portal',color:'#59b5e3'},{id:3,label:'Phone',color:'#62c68d'},{id:0,label:'Other',color:'#a0a8b8'}];const max=Math.max(5,...days.map(d=>rows.filter(t=>t.created_at.startsWith(d)).length)),ceiling=Math.ceil(max/5)*5,svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 640 260');svg.setAttribute('aria-label',rows.length+' imported tickets by creation date');const step=600/days.length;function add(tag,attrs,label){const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(label!==undefined)n.textContent=label;svg.append(n);return n}for(let i=0;i<=ceiling;i+=5){const y=222-i/ceiling*202;add('line',{x1:30,y1:y,x2:635,y2:y,stroke:'#e6e9ed','stroke-dasharray':'3 5'});add('text',{x:4,y:y+4,fill:'#9299a1','font-size':12},i)}days.forEach((d,i)=>{let base=222;series.forEach(s=>{const count=rows.filter(t=>t.created_at.startsWith(d)&&t.source===s.id).length,h=count/ceiling*202;const rect=add('rect',{x:30+i*step+step*.2,y:base-h,width:step*.6,height:h,fill:s.color}),title=document.createElementNS(ns,'title');title.textContent=d+' · '+s.label+': '+count;rect.append(title);if(count) bindDrill(rect,d+" · "+s.label,t=>t.created_at.startsWith(d)&&t.source===s.id);base-=h});if(i%7===0||i===days.length-1)add('text',{x:30+i*step+step/2,y:247,fill:'#9299a1','font-size':12,'text-anchor':'middle'},d.slice(5))});$('trend').replaceChildren(svg);const legend=el('div',undefined,'source-summary');series.filter(s=>rows.some(t=>t.source===s.id)).forEach(s=>{const item=el('div'),dot=el('i');dot.style.background=s.color;item.append(dot,el('span',s.label),el('strong',rows.filter(t=>t.source===s.id).length));legend.append(item)});$('trend').append(legend)}

function bindDrill(node,label,matches) {
  node.setAttribute('role','button');
  node.setAttribute('tabindex','0');
  node.setAttribute('aria-label','View tickets: '+label);
  node.style.cursor='pointer';
  node.onclick=()=>{
    chartFilter={label,matches};
    $('category').value=$('status').value='all';
    $('search').value='';
    navigate('tickets');
    filterTickets();
    window.scrollTo(0,0);
  };
  node.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();node.onclick();}
  };
}

function groups(rows,field) {
  const map=new Map();
  for(const row of rows) {
    const value=row[field];
    if(!value) continue;
    if(!map.has(value)) map.set(value,[]);
    map.get(value).push(row);
  }
  return [...map].sort((a,b)=>b[1].length-a[1].length);
}

function renderInsights(rows) {
  for(const tr of $('locations').rows){
    const region=tr.cells[0].textContent;
    bindDrill(tr,region,t=>t.location.region===region);
  }
  for(const path of document.querySelectorAll('.map-country[data-country]')){
    const country=path.dataset.country;
    if(rows.some(t=>t.location.country===country)) bindDrill(path,country,t=>t.location.country===country);
  }
  const mix=$('client-mix');
  mix.replaceChildren();
  const palette=['#0077b6','#f4a261','#629d78','#9369ad','#4676bd','#ae715d','#338d95','#bb718f','#74839a','#998c4e'];
  const types=[...new Set(tickets.map(t=>t.type))].sort();
  const top=groups(rows,'company_id').slice(0,8);
  const used=new Set();
  for(const [id,items] of top){
    const name=clients.find(c=>c.id===id).name;
    const title=el('div',name+' · '+items.length,'mix-label');
    bindDrill(title,name,t=>t.company_id===id);
    const bar=el('div',undefined,'mix-bar');
    bar.style.width=(100*items.length/top[0][1].length)+'%';
    for(const type of types){
      const count=items.filter(t=>t.type===type).length;
      if(!count) continue;
      used.add(type);
      const part=el('span');
      part.style.flex=String(count);
      part.style.background=palette[types.indexOf(type)%palette.length];
      part.title=name+' · '+type+' · '+count;
      bindDrill(part,part.title,t=>t.company_id===id && t.type===type);
      bar.append(part);
    }
    mix.append(title,bar);
  }
  const legend=el('div',undefined,'mix-legend');
  for(const type of types.filter(t=>used.has(t))){
    const label=el('span',type);
    label.style.borderLeft='8px solid '+palette[types.indexOf(type)%palette.length];
    legend.append(label);
  }
  mix.append(legend);
  const team=$('team-load');
  team.replaceChildren();
  const agents=groups(rows,'responder_id').map(([name,items])=>({name,count:items.length,hours:items.reduce((n,t)=>n+t.logged_minutes,0)/60}));
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 430 205');
  svg.setAttribute('aria-label','Assigned tickets versus logged hours');
  function mark(tag,attrs,text){
    const n=document.createElementNS(ns,tag);
    Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));
    if(text!==undefined)n.textContent=text;
    svg.append(n);return n;
  }
  const maxH=Math.max(1,...agents.map(a=>Math.ceil(a.hours/10)*10));
  const maxN=Math.max(1,...agents.map(a=>Math.ceil(a.count/10)*10));
  for(const fraction of [0,.5,1]){
    const y=165-fraction*140;
    mark('line',{x1:40,x2:398,y1:y,y2:y,stroke:'#dce5eb'});
    mark('text',{x:2,y:y+3},Math.round(fraction*maxH));
    mark('text',{x:40+fraction*350,y:182},Math.round(fraction*maxN));
  }
  mark('text',{x:2,y:13},'Logged hours');
  mark('text',{x:180,y:202},'Assigned tickets');
  for(const a of agents){
    const dot=mark('circle',{cx:40+350*a.count/maxN,cy:165-140*a.hours/maxH,r:6,fill:'#0077b6',opacity:.8});
    const tip=document.createElementNS(ns,'title');
    tip.textContent=a.name+' · '+a.count+' tickets · '+a.hours.toFixed(1)+' h';
    dot.append(tip);bindDrill(dot,tip.textContent,t=>t.responder_id===a.name);
  }
  team.append(svg);
  for(const a of agents){
    const line=el('div',a.name+' · '+a.count+' tickets · '+a.hours.toFixed(1)+' h','agent-line');
    bindDrill(line,a.name,t=>t.responder_id===a.name);team.append(line);
  }
}
