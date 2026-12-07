'use strict';
const byId = id => document.getElementById(id);
const set = (id,value) => { byId(id).textContent = value; };
function element(tag, value, cls) {
  const node = document.createElement(tag);
  if (value !== undefined) node.textContent = value;
  if (cls) node.className = cls;
  return node;
}
function shape(tag, attrs, value) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key,val] of Object.entries(attrs)) node.setAttribute(key,val);
  if (value !== undefined) node.textContent = value;
  return node;
}
function table(id, rows) {
  byId(id).replaceChildren(...rows.map(row => {
    const tr = element('tr');
    tr.append(...row.map(v => element('td', v)));
    return tr;
  }));
}
function volumeChart(days) {
  const svg = shape('svg', {viewBox:'0 0 640 225', role:'img','aria-label':'Daily ticket volume by channel'});
  const channels = ['Email','Portal','Phone','Other'];
  const colors = ['#0085ce','#59b5e3','#62c68d','#a0a8b8'];
  const ceiling = Math.max(5,...days.map(d=>Math.ceil(d.channels.reduce((a,b)=>a+b,0)/5)*5));
  const step = 600/days.length;
  for(let n=0;n<=ceiling;n+=5) {
    const y=192-175*n/ceiling;
    svg.append(shape('line',{x1:30,x2:635,y1:y,y2:y,stroke:'#e6e9ed','stroke-dasharray':'3 5'}),shape('text',{x:2,y:y+4,fill:'#75808d','font-size':11},n));
  }
  days.forEach((d,i)=>{
    let bottom=192;
    d.channels.forEach((count,j)=>{
      const height=175*count/ceiling;
      const bar=shape('rect',{x:30+(i+.2)*step,y:bottom-height,width:step*.6,height,fill:colors[j]});
      bar.append(shape('title',{},d.day+' · '+channels[j]+' · '+count));
      svg.append(bar);
      bottom-=height;
    });
    if(i%7===0 || i===days.length-1) svg.append(shape('text',{x:30+(i+.5)*step,y:215,'text-anchor':'middle',fill:'#75808d','font-size':11},d.day.slice(5)));
  });
  const legend=element('div',undefined,'source-summary');
  channels.forEach((channel,i)=>{
    const count=days.reduce((n,d)=>n+d.channels[i],0);
    if(!count) return;
    const item=element('div'), dot=element('i');
    dot.style.background=colors[i];
    item.append(dot,element('span',channel),element('strong',count));
    legend.append(item);
  });
  byId('trend').replaceChildren(svg,legend);
}
function render(summary) {
  const s=summary[byId('period').value], closedPct=Math.round(100*s.closed/s.total);
  set('total',s.total); set('open',s.total-s.closed); set('resolved',s.closed);
  set('resolved-percent',closedPct+'%'); set('waiting',s.hours.toFixed(1)+' h');
  set('client-total',summary.all.clients); set('client-change','Distinct named clients in the full snapshot');
  set('new-client-count',s.clients); set('new-client-note','Named clients served during this period');
  set('avg-resolution',s.firstClose===null?'—':s.firstClose+' h'); set('resolution-note','Mean time to first closure for closed tickets');
  set('response-note','First-response timestamps unavailable');
  byId('open-progress').style.width=(100-closedPct)+'%';
  byId('resolution-ring').style.strokeDashoffset=371*(1-closedPct/100);
  const share = count=>(100*count/s.total).toFixed(1)+'%';
  table('locations',s.regions.map(([region,count,clients])=>[region,count,share(count),clients]));
  table('issue-summary',s.issues.map(([issue,count,closed])=>[issue,count,share(count),closed]));
  const cats=byId('categories');
  cats.replaceChildren();
  for(const [name,count] of s.issues) {
    const row=element('div',undefined,'category-row'), title=element('div',undefined,'category-title');
    const track=element('div',undefined,'category-track'), fill=element('div',undefined,'category-fill');
    title.append(element('span',name),element('small',count+' tickets · '+share(count)));
    fill.style.width=share(count); track.append(fill); row.append(title,track); cats.append(row);
  }
  const reach=byId('client-trend');
  reach.replaceChildren();
  s.days.forEach((d,i)=>{
    if(i%7!==0 && i!==s.days.length-1) return;
    const item=element('div',undefined,'client-week'), bar=element('div',undefined,'client-bar');
    bar.style.height=(110*d.reach/Math.max(1,s.clients))+'px';
    item.append(element('b',d.reach+' clients'),bar,element('span',d.day.slice(5))); reach.append(item);
  });
  const spark=shape('svg',{viewBox:'0 0 300 65',preserveAspectRatio:'none','aria-hidden':true});
  const points=summary.all.days.map((d,i)=>[300*i/Math.max(1,summary.all.days.length-1),60-50*d.reach/Math.max(1,summary.all.clients)]);
  const line='M'+points.map(p=>p.join(',')).join(' L');
  spark.append(shape('path',{d:line+' L300,65 L0,65 Z',fill:'#def0fc'}),shape('path',{d:line,stroke:'#0085ce','stroke-width':2.3,fill:'none'}));
  byId('total-spark').replaceChildren(spark);
  for(const path of document.querySelectorAll('.map-country[data-country]')) {
    const name=path.dataset.country, count=s.countries[name]||0;
    path.style.fill=count?'#0076bf':'#eef0f2';
    const label=name+' · '+count+' named clients';
    path.querySelector('title').textContent=label;
    path.onclick=()=>set('map-selection',label);
    path.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();path.onclick();}};
  }
  byId('reset-map').onclick=()=>set('map-selection',Object.keys(s.countries).join(', ')+' · '+s.total+' tickets');
  byId('reset-map').click();
  volumeChart(s.days);
}
async function start() {
  const response=await fetch('summary.json',{cache:'no-cache'});
  if(!response.ok) throw new Error();
  const summary=await response.json();
  byId('period').onchange=()=>render(summary);
  document.querySelector('nav button').onclick=()=>window.scrollTo(0,0);
  render(summary);
}
start().catch(()=>set('client-change','Unable to load the snapshot. Refresh to try again.'));
