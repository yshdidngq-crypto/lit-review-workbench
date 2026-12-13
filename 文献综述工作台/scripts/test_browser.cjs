/* Set NODE_PATH to a directory containing playwright-core, optionally set BROWSER_EXE. */
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({downloadsPath:process.env.SHOT_DIR?path.resolve(process.env.SHOT_DIR):undefined,executablePath:process.env.BROWSER_EXE||undefined});
 try{
 const p=await b.newPage({acceptDownloads:true,viewport:{width:1440,height:900}});
 p.setDefaultTimeout(7000);
 let errors=[];p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 p.on('dialog',d=>d.accept(d.type()==='prompt'?'测试组':undefined));
 const nav=id=>p.click('#nav [data-view="'+id+'"]');
 const get=async sel=>{
   console.log("export",sel);
   const [d]=await Promise.all([p.waitForEvent('download'),p.click(sel)]);
   assert.ok(d.suggestedFilename());
   assert.equal(await d.failure(),null);
   return fs.readFileSync(await d.path());
 };
 await p.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()});
 // Seed the previous version before the first page load in this isolated browser context.
 const project=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../demo/config.json'),'utf8')).lsKey;
 await p.addInitScript(key=>{
   if(!sessionStorage.getItem('seed')){sessionStorage.setItem('seed','1');localStorage.setItem(key,JSON.stringify({labNote:{qa:'旧数据'},notes:{E230:'迁移测试'}}));}
 },project);
 await p.goto(pathToFileURL(path.resolve(__dirname,'../demo/dist/RGBFusion_文献工作台.html')).href);
 assert.equal(await p.locator('#nav [data-view]').count(),12);
 assert.ok(await p.evaluate(()=>APP.NOVELTY?.candidates?.length>0));
 await nav('novelty');
 assert.ok(await p.evaluate(()=>document.querySelector('#nav [aria-current="page"]').dataset.view==='novelty'));
 await nav('dash');
 assert.equal(await p.locator('[data-view="lab"]').count(),0);
 assert.ok(await p.evaluate(()=>!('LIT_LAB' in window || 'lab' in VIEWS || 'LAB' in APP)));
 assert.equal(await p.evaluate(()=>APP.S.notes.E230),'迁移测试');
 await p.evaluate(()=>{delete APP.S.notes.E230; APP.saveState()});
 await p.reload();
 assert.ok(await p.evaluate(()=>!APP.S.notes.E230 && !('labNote' in APP.S) &&
   JSON.parse(localStorage.getItem(APP.CFG.lsKey)).labNote.qa==='旧数据'));
 await p.click('[data-facet="year"][data-id="2025"]');
 assert.equal(await p.evaluate(()=>APP.filtered().length),8);
 await p.click('#groupSave');await p.click('#btnReset');await p.click('[data-group="0"]');
 assert.equal(await p.evaluate(()=>APP.filtered().length),8);
 await p.click('#btnReset');await nav('dash');await p.click('.paper-link');
 await p.click('[data-act="star"]');await p.click('[data-dtab="notes"]');
 await p.fill('#noteBox','保留测试');await p.click('#btnSaveNote');
 assert.match((await get('[data-act="export-note"]')).toString(),/保留测试/);
 await p.click('#drawerClose');
 await nav('db');await p.click('#favorites');assert.equal(await p.evaluate(()=>APP.filtered().length),1);
 await p.click('#btnReset');
 await p.click('#moreFilters summary');await p.click('[data-chip="stage"][data-val="S2"]');
 assert.equal(await p.evaluate(()=>APP.filtered().length),11);
 await p.click('#btnReset');await nav('landscape');
 await p.locator('.sources summary').first().click();
 await p.locator('.sources button').first().click();await p.click('#drawerClose');
 await nav('cmp');
 for(let index of [1,2]){await p.selectOption('#cmpSelect',{index});await p.click('#cmpAdd')}
 assert.equal(await p.evaluate(()=>APP.S.cmp.length),2);
 await nav('screen');
 assert.doesNotMatch(await p.innerText('#view'),/排序依据|基础优先级|按中英文词项|与纳入组共享/);
 assert.equal(await p.isVisible('#rankInfo'),false);
 await p.focus('.info-btn');await p.keyboard.press('Enter');
 assert.ok(await p.isVisible('#rankInfo'));
 await p.keyboard.press('Escape');assert.equal(await p.isVisible('#rankInfo'),false);
 await p.selectOption('#reviewScope','本地');assert.equal(await p.locator('[data-pick]').count(),24);
 await p.selectOption('#reviewScope','外部');assert.equal(await p.locator('[data-pick]').count(),29);
 await p.selectOption('#reviewScope','全部');
 const h=await p.locator('#reviewText').evaluate(el=>el.clientHeight);
 await p.click('#showExcerpt');assert.ok(await p.locator('#reviewText').evaluate(el=>el.clientHeight)>h);
 await p.click('#showExcerpt');
 await p.click('[data-mark="排除"]');assert.equal(await p.evaluate(()=>Object.keys(APP.S.decisions).length),0);
 const before=await p.locator('[data-pick]').evaluateAll(ns=>ns.map(n=>n.dataset.pick));
 await p.fill('#rationale','理由一');await p.click('[data-mark="纳入"]');
 const after=await p.locator('[data-pick]').evaluateAll(ns=>ns.map(n=>n.dataset.pick));
 assert.notDeepEqual(before.slice(1),after);
 await p.fill('#rationale','理由二');await p.click('[data-mark="排除"]');await p.click('#undoReview');
 assert.equal(await p.evaluate(()=>Object.keys(APP.S.decisions).length),1);
 assert.match((await get('#evidenceMd')).toString(),/理由一/);
 assert.match((await get('#logCsv')).toString(),/理由一/);
 await p.click('#exportFallback button');assert.match(await p.inputValue('.export-preview textarea'),/理由一/);
 await p.click('.export-preview form button');
 await nav('external');
 await p.locator('.etot summary').first().click();
 assert.ok(await p.locator('.es').first().isVisible());
 await p.click('#weights summary');
 const weight='[data-extw="relevance"]';
 await p.focus(weight);await p.keyboard.press('ArrowLeft');
 await p.waitForFunction(()=>APP.S.extW.relevance===25);
 await p.click('[data-k="extW"][data-clear]');
 assert.equal(await p.evaluate(()=>APP.S.extW.relevance),30);
 assert.match((await get('#btnExtBib')).toString(),/@/);
 assert.match((await get('#btnExtRis')).toString(),/TY  -/);
 assert.match((await get('#btnExtCsv')).toString(),/DOI/i);
 await nav('prog');
 assert.match((await get('#btnExportCsv')).toString(),/保留测试/);
 await p.evaluate(()=>APP.S.dirFav.qa=true);
 const data=await get('#btnExportJson');
 assert.ok(Object.values(JSON.parse(data).notes).includes('保留测试'));
 await p.reload();await nav('screen');await p.click('[data-mark="待定"]');
 await nav('prog');await p.setInputFiles('#fileImport',{name:'backup.json',mimeType:'application/json',buffer:data});
 await p.waitForFunction(()=>Object.keys(APP.S.decisions).length===1);
 assert.equal(await p.evaluate(()=>APP.S.dirFav.qa),true);
 assert.ok(!Object.keys(JSON.parse(data)).some(k=>/^lab[A-Z]/.test(k)));
 const legacy={labNote:{qa:'旧数据'},notes:{E230:'旧版笔记'},status:{},star:{},cmp:[]};
 await p.setInputFiles('#fileImport',{name:'v4.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(legacy))});
 await p.waitForFunction(()=>APP.S.notes.E230==='旧版笔记');
 assert.equal(await p.evaluate(()=>Object.keys(APP.S.decisions).length),1);
 assert.ok(await p.evaluate(()=>!('labNote' in APP.S)));
 await p.click('#themeBtn');await nav('dash');
 if(process.env.SHOT_DIR)await p.screenshot({path:path.join(process.env.SHOT_DIR,'dark.png')});
 await p.setViewportSize({width:375,height:840});await p.click('#menuToggle');await nav('db');await p.fill('#globalSearch','E230');await p.press('#globalSearch','Enter');
 assert.deepEqual(await p.evaluate(()=>APP.filtered().map(x=>x.id)),['E230']);
 await p.click('#view [data-act="open"]');await p.click('[data-dtab="notes"]');
 assert.ok(await p.isVisible('#noteBox'));await p.keyboard.press('Escape');
 for(const width of [375,768,1440]){
   await p.setViewportSize({width,height:900});
   for(const id of await p.evaluate(()=>APP.CFG.views.map(v=>v.id))){
     const size=await p.evaluate(id=>{
       APP.go(id);
       const view=document.querySelector('#view'),top=document.querySelector('.top');
       if(!view.innerText.trim()||/渲染失败|该模块尚未实现/.test(view.innerText))throw Error(id);
       return Math.max(view.scrollWidth-view.clientWidth,top.scrollWidth-top.clientWidth);
     },id);
     assert.ok(size<=1,id+' at '+width+' overflow '+size);
   }
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: offline groups, search, note, star, compare, ranking, screening, undo, export, reload, restore, mobile and dark mode');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
