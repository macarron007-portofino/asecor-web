const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 let p=new URL(req.url,'http://localhost').pathname.replace(/^\/asecor-web\//,'/'); if(p==='/')p='/index.html';
 const f=path.join(root,p);try{const stat=fs.statSync(f);res.setHeader('Last-Modified',stat.mtime.toUTCString());res.setHeader('Content-Type',({'.js':'application/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.png':'image/png'})[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.statusCode=404;res.end('not found');}
});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/asecor-web/';const b=await chromium.launch({args:['--no-sandbox']});try{
 const page=await b.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const name of ['index','asociacion','historia','agentes-de-salud','educacion-sanitaria','apoyo-psicologico','voluntariado','resultados','documentacion','contacto']){
 await page.goto(base+name+'.html');await page.waitForSelector('.cms-content');await page.waitForFunction(()=>document.querySelector('.asecor-wordmark')?.naturalWidth===2048);assert.equal(await page.locator('.asecor-wordmark').getAttribute('alt'),'ASECOR');await page.waitForSelector('#nav a[href*="prueba20261204"]',{state:'attached'});assert.ok(await page.locator('.ultima-modificacion').count());assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
 await page.locator('#menu-button').click();assert.equal(await page.locator('#menu-button').getAttribute('aria-expanded'),'true');
 await page.goto(base+'pagina.html?id=prueba20261204');await page.waitForSelector('.cms-content');assert.equal(await page.locator('#titulo').textContent(),'Esto es una prueba');assert.equal(await page.locator('#contenido img').count(),1);await page.waitForFunction(()=>document.querySelector('#contenido img').naturalWidth>0);assert.equal(await page.locator('#nav [aria-current]').count(),1);
 const check=await page.evaluate(()=>{const node=AsecorMedia.render('**negrita** y *cursiva* [enlace](https://example.com)\n\n1. Uno\n2. Dos\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n[mal](javascript:alert(1))');return {strong:node.querySelectorAll('strong').length,em:node.querySelectorAll('em').length,links:node.querySelectorAll('a').length,rows:node.querySelectorAll('tr').length,items:node.querySelectorAll('ol li').length}});assert.deepEqual(check,{strong:1,em:1,links:1,rows:2,items:2});
 await page.goto(base+'pagina.html?id=no-existe');await page.waitForFunction(()=>document.querySelector('#titulo').textContent==='Página no disponible');assert.deepEqual(errors,[]);
 await page.goto(base+'actualidad.html');await page.waitForSelector('#actualidad h2');assert.equal(await page.locator('#actualidad h2').count(),3);assert.equal(await page.locator('#actualidad').textContent().then(s=>s.includes('No hay publicaciones')),true);
 await page.setViewportSize({width:1280,height:900});await page.goto(base+'index.html');await page.waitForSelector('.cms-content');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 
 for(const width of [850,1024,1920]){
  await page.setViewportSize({width,height:900});await page.goto(base+'index.html');await page.waitForSelector('#nav a[href*="prueba20261204"]',{state:'attached'});
  const layout=await page.evaluate(()=>{const nav=document.querySelector('#nav'),r=nav.getBoundingClientRect(),rows=[];for(const a of nav.querySelectorAll('a')){const box=a.getBoundingClientRect();let row=rows.find(x=>Math.abs(x.top-box.top)<2);if(!row){row={top:box.top,left:box.left,right:box.right};rows.push(row);}else{row.left=Math.min(row.left,box.left);row.right=Math.max(row.right,box.right);}}return {rows,center:(r.left+r.right)/2,width:r.width,bodyWidth:document.documentElement.scrollWidth};});
  assert.equal(layout.width,width);assert.equal(layout.bodyWidth,width);assert.ok(layout.rows.every(row=>Math.abs((row.left+row.right)/2-layout.center)<2),'Filas centradas');
  if(width===1920)assert.equal(layout.rows.length,1);if(width===850)assert.ok(layout.rows.length>1);
 }
 console.log('PASS: 10 páginas originales, navegación dinámica, móvil/escritorio, imagen única y cargada, Markdown, página inexistente, fechas, sin errores JS');
 }finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
