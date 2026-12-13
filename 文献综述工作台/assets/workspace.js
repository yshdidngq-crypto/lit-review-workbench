/* V5 local research workspace */
const reviewPool = [...P,...EXT];
const hasProgress = p => S.star[p.id] || S.notes[p.id]?.trim() || statusOf(p.id)!=='未阅读';
const viewsAvailable = id=>CFG.views.some(v=>v.id===id);
const decisionOf = id=>S.decisions[id]?.state || '待筛';
const reviewStates = ['待筛','纳入','待定','排除'];
function workspaceNav(nav){
  if(!nav || !nav.querySelector) return;
  const paths={
    dash:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    db:'M4 4v16M8 4v16M12 4v16M16 4l5 16', screen:'M3 5h18l-7 8v6l-4 2v-8z',
    cmp:'M3 4h7v16H3z M14 4h7v16h-7z',prog:'M12 3a9 9 0 1 0 9 9h-9z M16 3v5h5',
    landscape:'M3 20h18M5 16v-4M11 16V4M17 16V8', map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
    novelty:'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0M7 10h6M10 7v6',
    explore:'M12 2a10 10 0 1 0 .1 0M16 8l-3 5-5 3 3-5z',
    external:'M10 4H4v16h16v-6M13 3h8v8M21 3L10 14',decide:'M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3zM12 7v14',
    session:'M3 4v6h6M4 9a9 9 0 1 1 1 9M12 7v6l4 2'
  }
  const groups=[['工作空间',['dash','db','screen','cmp','prog']],['研究分析',['landscape','map','explore','novelty','decide']],['检索与补充',['external','session']]];
  for(const [title,ids] of groups){
    const buttons=ids.map(id=>nav.querySelector('[data-view="'+id+'"]')).filter(Boolean);
    if(!buttons.length)continue;
    const label=document.createElement('div');label.className='section-name';label.textContent=title;nav.appendChild(label);
    for(const b of buttons){
      b.querySelector('.ic').innerHTML=`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[b.dataset.view]}"/></svg>`;
      nav.appendChild(b);
    }
  }
}
function contourPlot(){
  let lines='';
  for(let i=0;i<31;i++){
    let points=[];
    for(let j=0;j<=100;j++){
      const x=j*5, y=96+i*3.2-79*Math.exp(-(((x-290-i*2)/83)**2))-35*Math.exp(-(((x-100+i*3)/60)**2))+10*Math.sin(x/39+i*.13);
      points.push(x+','+y.toFixed(1));
    }
    lines+=`<polyline points="${points.join(' ')}" stroke="${i%6?'#66d4ce':'#c9fff6'}" opacity="${.24+i*.015}"/>`;
  }
  return `<svg class="terrain" aria-hidden="true" viewBox="0 0 500 175" preserveAspectRatio="none" fill="none">${lines}<path stroke="#b9ebe1" stroke-dasharray="3 4" d="M302 31V151"/><circle cx="302" cy="31" r="10" stroke="#80dfcb"/><circle cx="302" cy="31" r="4" fill="#fff"/></svg>`;
}
const contourArt=contourPlot();
function workspaceHome(rows,reviewRow,left){
  const n=rows.length, bands=[...BANDS].sort((a,b)=>b.min-a.min);
  const core=rows.filter(p=>p.relevance>=bands[0].min);
  const read=rows.filter(p=>['已精读','已初读'].includes(statusOf(p.id))).length;
  const queue=sortPapers(core.filter(p=>decisionOf(p.id)!=='排除' && statusOf(p.id)!=='已精读'),'relevance');
  const gaps=(CFG.stages||[]).map(s=>({...s,count:rows.filter(p=>p.stages?.includes(s.id)).length})).filter(s=>s.count<=2);
  const remain=reviewPool.filter(p=>decisionOf(p.id)==='待筛').length;
  const years={};for(const p of rows)if(p.year)years[p.year]=(years[p.year]||0)+1;
  const max=Math.max(1,...Object.values(years));
  const topics=(CFG.topics||[]).map(t=>({...t,n:rows.filter(p=>p.topic===t.id).length})).filter(t=>t.n).sort((a,b)=>b.n-a.n);
  const openBook=p=>`<button class="paper-link" data-act="open" data-val="${esc(p.id)}">${esc(p.title)}</button>`;
  const stats=[['本地文献',n,'篇'],['核心相关',core.length,'篇 · ≥ '+bands[0].min],['已读文献',read,'篇 · '+pct(read,n)+'%'],['平均难度',(sum(rows.map(p=>Number(p.difficulty)||0))/n).toFixed(1),'/ 5']];
  return `<section class="intro">${contourArt}<div class="intro-copy">${activeFilterCount()?`<div class="eyebrow">已筛选 ${n} 篇</div>`:''}
    <h1>${esc(CFG.project.name || CFG.project)}</h1>
    <div class="actions">${viewsAvailable("screen")?`<button class="btn start" data-view="screen" title="本地 ${P.length} 篇 · 外部 ${EXT.length} 篇">${remain?(remain===reviewPool.length?'开始初筛':'继续初筛')+' · '+remain:'初筛记录'}</button>`:''}
    ${viewsAvailable("db")?`<button class="btn glass" data-view="db">浏览文献库</button>`:""}</div></div></section>
    <div class="numbers">${stats.map(([k,v,u])=>`<div><small>${k}</small><strong>${v}</strong> ${u}</div>`).join('')}</div>
    <div class="analytics">
    <section class="card block"><h3>主题分布</h3>
      ${topics.map(t=>`<button class="topic-row" data-facet="topic" data-id="${esc(t.id)}"><span>${esc(t.name)}</span><i><b style="width:${t.n*100/topics[0].n}%;background:${t.color}"></b></i><strong>${t.n}</strong></button>`).join('')}</section>
    <section class="card block"><h3>发表年份</h3>
      <div class="years">${Object.keys(years).sort().map(y=>`<button data-facet="year" data-id="${esc(y)}"><b>${years[y]}</b><i style="height:${years[y]*118/max}px"></i>${esc(y)}</button>`).join('')||'暂无年份数据'}</div></section>
    </div>
    <section class="card block reading"><h3>优先精读${viewsAvailable('decide')?'<button data-view="decide" class="plain">阅读路径 →</button>':''}</h3>
    ${queue.slice(0,3).map((p,i)=>`<div class="pick"><span>0${i+1}</span>${openBook(p)}<small>${esc(p.year||'—')} · ${esc(TOPICS[p.topic])}</small><b>${p.relevance} 分</b></div>`).join('')||'暂无待精读文献'}</section>
    <div class="spread">${bands.map((b,i)=>`<button data-facet="bands" data-id="${esc(b.name)}">${esc(b.name)} <b>${rows.filter(p=>bandOf(p.relevance).name===b.name).length}</b><small>${b.min}–${i?bands[i-1].min-1:100} 分</small></button>`).join('')}</div>
    ${gaps.length?`<section class="card block"><h3>低覆盖环节</h3><div class="actions">${gaps.map(g=>`<button class="chip" data-facet="stage" data-id="${esc(g.id)}">${esc(g.name)} · ${g.count} 篇</button>`).join('')}</div></section>`:''}
    <details class="audit"><summary>数据核对 · ${left}</summary>${reviewRow}</details>`;
}
function savedGroups(){
  return `<div class="groups actions"><button class="btn" id="groupSave">＋ 保存筛选</button>
    <button class="chip ${S.filters.onlyStar?'on':''}" id="favorites">★ 收藏</button>
    ${reviewStates.map(x=>`<button class="chip ${S.filters.decision===x?'on':''}" data-decision="${x}">${x}</button>`).join('')}
    ${S.collections.map((g,i)=>`<span class="collection"><button class="plain" data-group="${i}">${esc(g.name)}</button><button class="plain" aria-label="删除筛选组" data-remove-group="${i}">×</button></span>`).join('')}</div>`;
}

const vectors=window.LIT_VECTORS||{};
const drafts=new Map();
document.addEventListener('input',e=>{
  if(e.target.id==='rationale' && current)drafts.set(current,e.target.value);
});
let filterState='待筛', scope='全部', current='', undoStack=[];
function rankReview(rows){
  const centers={纳入:new Map(),排除:new Map()};
  for(const p of reviewPool){
    const map=centers[decisionOf(p.id)];
    if(map)for(const [w,v] of Object.entries(vectors[p.id]||{}))map.set(w,(map.get(w)||0)+v);
  }
  for(const map of Object.values(centers)){
    const norm=Math.sqrt([...map.values()].reduce((s,v)=>s+v*v,0))||1;
    map.forEach((v,w)=>map.set(w,v/norm));
  }
  return rows.map(p=>{
    const prior=(p.kind==='external'?extTotal(p):prio(p))/100;
    const weights=Object.entries(vectors[p.id]||{}).map(([w,v])=>[w,v*((centers.纳入.get(w)||0)-(centers.排除.get(w)||0))]);
    const delta=weights.reduce((s,x)=>s+x[1],0);
    return {p,score:prior+.65*delta,delta,words:weights.filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0])};
  }).sort((a,b)=>b.score-a.score||String(a.p.id).localeCompare(String(b.p.id)));
}
function renderScreen(){
  const pool=scope==='本地'?P:scope==='外部'?EXT:reviewPool;
  const counts=reviewStates.map(s=>pool.filter(p=>decisionOf(p.id)===s).length);
  const rows=pool.filter(p=>decisionOf(p.id)===filterState);
  const ranked=filterState==='待筛'?rankReview(rows):rows.map(p=>({p}));
  const idx=Math.max(0,ranked.findIndex(x=>x.p.id===current));
  const {p,words,delta}=ranked[idx]||{};
  current=p?.id||'';
  const info=S.decisions[current]||{};
  const ranking=words?`<button type="button" class="info-btn" aria-label="当前文献排序详情" popovertarget="rankInfo">
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/></svg></button>
    <div id="rankInfo" popover class="rank-info">
      <div class="actions"><strong>当前文献</strong><button class="plain" aria-label="关闭" popovertarget="rankInfo" popovertargetaction="hide">✕</button></div>
      <p>${p.kind==='external'?'外部评分':'阅读优先级'} · ${(p.kind==='external'?extTotal(p):prio(p)).toFixed(1)} 分</p>
      <p>初筛反馈 · ${delta>0?'+':''}${(65*delta).toFixed(1)} 分</p>
      ${words.length?`<p>纳入组相关词 · ${esc(words.join(' / '))}</p>`:''}
      <small>相似度只影响顺序，纳入和排除由你决定。</small>
    </div>`:'';
  const detail=p?`<section class="card block review-detail">
    <div class="actions muted paper-meta">${p.kind==='external'?'外部':'本地'} · ${esc(p.year||'年份未知')}${p.venue?' · '+esc(p.venue):''}<button class="plain" data-act="open" data-val="${esc(p.id)}">详情 ↗</button></div>
    <h2>${esc(p.title)}</h2>
    ${p.authors?.length?`<small class="byline">${esc(Array.isArray(p.authors)?p.authors.join(', '):p.authors)}</small>`:''}
    <div id="reviewText" class="excerpt" role="region" aria-label="${p.kind==='external'?'摘要':'研究概述'}">${esc(p.abstract||p.overview||'暂无摘要，请核对原文。')}</div>
    <button type="button" id="showExcerpt" hidden class="plain" aria-controls="reviewText" aria-expanded="false">展开摘要</button>
    ${p.method?`<details><summary>方法与结论</summary><p>${esc(p.method)}</p><p>${esc(p.conclusion||'未报告')}</p></details>`:''}
    <div class="decision-block">
      <input id="rationale" aria-label="初筛理由，排除时必填" maxlength="500" value="${esc(drafts.get(current)??info.reason??'')}" placeholder="理由（排除时必填）">
      <div class="actions">${['纳入','待定','排除',...(info.state?['待筛']:[])].map(x=>`<button class="btn ${x==='纳入'?'primary':''}" data-mark="${x}">${x==='待筛'?'移回待筛':x}</button>`).join('')}
      ${undoStack.length?'<button class="plain" id="undoReview">撤销</button>':''}</div>
    </div></section>`:
    `<section class="card block"><div class="empty">暂无${filterState}文献${undoStack.length?' <button class="plain" id="undoReview">撤销</button>':''}</div></section>`;
  return `<div class="screen-bar">
    <div class="decisions">${reviewStates.map((x,i)=>`<button aria-pressed="${filterState===x}" data-review="${x}">${x} <span>${counts[i]}</span></button>`).join('')}</div>
    <div class="screen-tools"><select aria-label="文献来源" id="reviewScope">${['全部','本地','外部'].map(x=>`<option value="${x}" ${scope===x?'selected':''}>${x==='全部'?'全部来源':x}</option>`).join('')}</select>
    <button class="btn" id="logCsv" title="导出全部初筛记录 CSV">导出记录</button><button class="btn" id="evidenceMd" title="导出纳入文献 Markdown">导出证据表</button></div>
    </div>
    <div class="screen-grid">${detail}<section class="card block queue"><h3>文献列表 ${ranking}</h3><div class="review-list">${ranked.map(({p:x})=>`<button data-pick="${esc(x.id)}" aria-current="${p===x}" class="${p===x?'active':''}"><small>${esc(x.id)} · ${esc(x.year||'—')}</small>${esc(x.title)}</button>`).join('')}</div></section></div>`;
};
document.addEventListener('change',e=>{
  if(e.target.id!=='reviewScope')return;
  scope=e.target.value; current=''; render();
  document.getElementById('reviewScope')?.focus();
});
function updateExcerpt(){
  const box=document.getElementById('reviewText'),button=document.getElementById('showExcerpt');
  if(!box || !button || box.classList.contains('expanded'))return;
  button.hidden=box.scrollHeight<=box.clientHeight+1;
}
(window.AFTER_RENDER=window.AFTER_RENDER||[]).push(updateExcerpt);
if(typeof window.addEventListener==='function')window.addEventListener('resize',updateExcerpt);
function exportScreen(md){
  const fields=['编号','题名','年份','来源','决定','理由','判断时间','DOI','方法','结论或摘要','笔记'];
  const entries=reviewPool.filter(p=>!md||decisionOf(p.id)==='纳入').map(p=>[p.id,p.title,p.year,p.kind==='external'?'外部题录':'本地',decisionOf(p.id),S.decisions[p.id]?.reason,S.decisions[p.id]?.time,p.doi,p.method,p.conclusion||p.abstract,S.notes[p.id]]);
  if(!entries.length)return toast('请先纳入至少一篇文献');
  const cell=x=>{
    let t=String(x??'');
    if(md)return t.replace(/\|/g,'\\|').replace(/[\r\n]+/g,' ').replace(/</g,'&lt;');
    if(/^\s*[=+@-]/.test(t))t="'"+t;
    return '"'+t.replace(/"/g,'""')+'"';
  };
  const lines=[fields,...entries].map(row=>row.map(cell).join(md?' | ':','));
  if(md)lines.splice(1,0,fields.map(()=>'---').join(' | '));
  const a=document.createElement('a');
  const blob=new Blob(['\ufeff',lines.join('\r\n')],{type:md?'text/markdown':'text/csv'});
  a.href=URL.createObjectURL(blob);
  a.download=md?'纳入证据表.md':'文献初筛记录.csv';offerExport(a,blob);
}
const progressKeys = ['dirFav','dirCmp','extW'];
function additionalProgress(){
  return Object.fromEntries(progressKeys.map(k=>[k,S[k]]));
}
function restoreReview(o){
  if(!o||typeof o!=='object'||!o.notes||!o.status||!Array.isArray(o.cmp)||!o.star)throw Error();
  if(o.project && o.project!==LS_KEY && !CFG.legacyLsKeys?.includes(o.project)){toast('项目不匹配，未导入');return false}
  const dict=x=>x && typeof x==='object'&&!Array.isArray(x);
  if(![o.notes,o.status,o.star,o.decisions||{},o.reviewDone||{}].every(dict)||
    !Object.values(o.notes).every(v=>typeof v==='string')||
    !Object.values(o.decisions||{}).every(v=>v&&reviewStates.includes(v.state))||
    !Array.isArray(o.collections||[])||!(o.collections||[]).every(g=>g&&typeof g.name==='string'&&dict(g.filters)&&
      Object.entries(defaultFilters()).every(([k,v])=>Array.isArray(v)?Array.isArray(g.filters[k]):typeof g.filters[k]===typeof v)))throw Error();
  for(const key of progressKeys){
    if(key in o && !(key==='dirCmp'?Array.isArray(o[key]):dict(o[key])))throw Error();
  }
  if(!confirm('用备份覆盖已有阅读、初筛和方向记录？旧版备份中没有的初筛记录和筛选组将保留。'))return false;
  for(const key of progressKeys)if(key in o)S[key]=o[key];
  S.decisions=o.decisions||S.decisions;S.collections=o.collections||S.collections;S.reviewDone=o.reviewDone||S.reviewDone;
  drafts.clear();undoStack=[];current='';return true;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(b.id==='showExcerpt'){
    const expanded=document.getElementById('reviewText').classList.toggle('expanded');
    b.setAttribute('aria-expanded',String(expanded));
    b.textContent=expanded?'收起':'展开摘要';
    if(!expanded)b.scrollIntoView({block:'nearest'});
    return;
  }
  if(b.id==='menuToggle'||b.id==='menuShade'){
    document.getElementById('menuToggle').setAttribute('aria-expanded',document.body.classList.toggle('menu-open'));return;
  }
  if(b.classList.contains('start')){scope='全部';filterState=reviewPool.some(p=>decisionOf(p.id)==='待筛')?'待筛':'纳入';current='';return}
  if(b.id==='logCsv'||b.id==='evidenceMd')return exportScreen(b.id==='evidenceMd');
  if(d.facet){
    if(d.facet==="bands") S.filters.bands=[];
    S.filters[d.facet]=[d.id];S.page=1;saveState();go(viewsAvailable("db")?"db":"dash");return;
  }
  if(d.review){filterState=d.review;current=''}
  else if(d.pick)current=d.pick;
  else if(d.mark && current){
    const box=document.getElementById('rationale'),reason=box.value.trim();
    if(d.mark==='排除'&&!reason){box.focus();box.setAttribute('aria-invalid','true');box.oninput=()=>box.removeAttribute('aria-invalid');return toast('请填写排除理由')}
    drafts.delete(current);
    undoStack.push([current,S.decisions[current],filterState,scope]);
    if(d.mark==='待筛')delete S.decisions[current];
    else S.decisions[current]={state:d.mark,reason,time:new Date().toISOString()};
    current='';
  }else if(b.id==='undoReview'&&undoStack.length){
    let old;[current,old,filterState,scope]=undoStack.pop();
    drafts.delete(current);
    if(old)S.decisions[current]=old;else delete S.decisions[current];
  }else if(b.id==='groupSave'){
    const name=prompt('为这组筛选条件命名')?.trim();if(!name)return;
    if(S.collections.some(g=>g.name===name))return toast('筛选组已存在，请换一个名称');
    S.collections.push({name,filters:JSON.parse(JSON.stringify(S.filters)),sort:S.sort});
  }else if(d.group!=null){
    const g=S.collections[+d.group];S.filters=JSON.parse(JSON.stringify(g.filters));S.sort=g.sort;
  }else if(d.removeGroup!=null){
    if(!confirm('删除这个筛选组？文献会保留。'))return;
    S.collections.splice(+d.removeGroup,1);
  }else if(b.id==='favorites')S.filters.onlyStar=!S.filters.onlyStar;
  else if(d.decision)S.filters.decision=S.filters.decision===d.decision?'':d.decision;
  else return;
  S.page=1;saveState();render();
  if(S.view==='screen'){
    document.getElementById('view').scrollTop=0;
    const item=document.querySelector('.review-list .active');if(item)item.parentNode.scrollTop=item.offsetTop-item.parentNode.offsetTop;
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && document.body.classList.contains('menu-open'))document.getElementById('menuShade').click();
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&!drawerId){
    e.preventDefault();document.getElementById('globalSearch').focus();
  }
});

function offerExport(a,blob){
  document.body.appendChild(a);
  a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  const previous=document.getElementById('exportFallback');
  if(previous)previous.remove();
  const panel=document.createElement('aside');
  panel.id='exportFallback';
  panel.innerHTML='<span>已请求下载</span><button class="plain">预览与复制</button><button class="plain" aria-label="关闭导出提示">✕</button>';
  const [show,close]=panel.querySelectorAll('button');
  close.onclick=()=>panel.remove();
  const timer=setTimeout(()=>panel.remove(),14000);
  show.onclick=async()=>{
    clearTimeout(timer);
    const dialog=document.createElement('dialog');
    dialog.className='export-preview';
    dialog.innerHTML='<form method="dialog"><button class="btn">关闭</button></form><h3></h3><textarea readonly aria-label="导出文本"></textarea><button class="btn primary">复制全文</button>';
    dialog.querySelector('h3').textContent=a.download;
    const box=dialog.querySelector('textarea');
    box.value=await blob.text();
    dialog.querySelector('.primary').onclick=async e=>{
      const button=e.currentTarget;
      box.select();
      try{await navigator.clipboard.writeText(box.value);button.textContent='已复制'}
      catch{button.textContent='已选中，请手动复制'}
    };
    dialog.onclose=()=>dialog.remove();
    document.body.appendChild(dialog);panel.remove();dialog.showModal();
  };
  document.body.appendChild(panel);
}
