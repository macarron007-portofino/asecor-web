/* Utilidades compartidas por las páginas originales y adicionales. */
(function () {
  'use strict';
  const I=window.AsecorI18n;
  const slug = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  function asset(value, kind = 'image') {
    if (typeof value !== 'string') return '';
    const path = value.trim().replace(/^\//, '');
    if (!/^assets\/uploads\//.test(path) || /[?#\\%]/.test(path) || path.split('/').some(p => p === '..' || p === '.' || !p)) return '';
    const ext = kind === 'image' ? /\.(png|jpe?g|webp|gif|avif)$/i : /\.pdf$/i;
    return ext.test(path) ? path : '';
  }
  async function json(path) {
    const response = await fetch(path, {cache:'no-cache'});
    if (!response.ok) throw Error('No disponible: ' + path);
    const date=response.headers.get('Last-Modified');
    if(date && !isNaN(Date.parse(date))) document.dispatchEvent(new CustomEvent('asecor:content-date',{detail:date}));
    return response.json();
  }
  let pagesPromise, settingsPromise;
  function pages() {
    return pagesPromise ||= json('content/paginas.json').then(items => {
      if (!Array.isArray(items)) throw Error('Formato de páginas incorrecto');
      const seen = new Set();
      return items.filter(p => {
        if (!p || typeof p.titulo !== 'string' || !p.titulo.trim()) return false;
        const id = slug(p.slug || p.titulo);
        if (p.publicada !== true) return false;
        if (!id || seen.has(id)) { console.warn('Identificador inválido o duplicado:', id); return false; }
        seen.add(id);
        return p.publicada === true;
      }).map(p => ({...I.local(p), id:slug(p.slug || p.titulo)})).sort((a,b)=>(Number.isFinite(a.orden)?a.orden:999)-(Number.isFinite(b.orden)?b.orden:999));
    });
  }
  // Versionar los enlaces evita reutilizar HTML antiguo al navegar tras un despliegue.
  const versionedHref=href=>I.href(href.includes('?')?href:href+'?nav=20261210-1');
  const originalDestinations=new Set(["index.html","asociacion.html","acto-inaugural.html","agentes-de-salud.html","fines.html","medios-personales.html","quienes-somos.html","resultados.html","educacion-sanitaria.html","educacion-actual.html","educacion-anteriores.html","presentaciones.html","control-estres.html","actividad-laboral.html","tratamiento-psicologico.html","justificacion.html","tratamiento.html","tecnicas.html","cifras-sede-central.html","cifras-sede-aranjuez.html","voluntariado.html","voluntariado-perfil.html","voluntariado-objetivos.html","voluntariado-fundamentacion.html","voluntariado-incorporacion.html","voluntariado-cifras.html","contacto.html"]);
  function menuTree(config, items) {
    if(!Array.isArray(config))throw Error('Configuración de menú inválida');
    const byId=new Map(), assigned=new Set();
    for(const [i,p] of config.entries()){
      if(!p||typeof p.titulo!=='string'||!p.titulo.trim())continue;
      const id=slug(p.id), target=String(p.destino||'').trim();
      if(!id||byId.has(id)||id==='contacto'||target==='contacto.html')continue;
      const page=items.find(x=>x.id===target);
      const href=originalDestinations.has(target)?target:page?'pagina.html?id='+encodeURIComponent(page.id):'';
      if(!href)continue;
      assigned.add(target);
      byId.set(id,{id,titulo:I.local(p).titulo,href,padre:slug(p.padre),orden:Number.isFinite(p.orden)?p.orden:(i+1)*10,visible:p.visible!==false,children:[]});
    }
    for(const p of items){
      if(assigned.has(p.id))continue;
      let id='pagina-'+p.id;while(byId.has(id))id+='-pagina';
      byId.set(id,{id,titulo:p.titulo,href:'pagina.html?id='+encodeURIComponent(p.id),padre:'',orden:Number.isFinite(p.orden)?p.orden:900,visible:true,children:[]});
    }
    // Un padre inexistente o un ciclo no puede bloquear ni perder las opciones.
    for(const node of byId.values()){
      const visited=new Set([node.id]);let parent=node.padre;
      while(parent){if(visited.has(parent)||!byId.has(parent)){node.padre='';break;}visited.add(parent);parent=byId.get(parent).padre;}
    }
    const roots=[];
    for(const node of byId.values()){const parent=byId.get(node.padre);if(parent)parent.children.push(node);else roots.push(node);}
    const sort=nodes=>nodes.filter(n=>n.visible).sort((a,b)=>a.orden-b.orden).map(n=>({...n,children:sort(n.children)}));
    return [...sort(roots),{id:'contacto',titulo:I.t('Contacto'),href:'contacto.html',children:[]}];
  }
  async function navigation(items, current, cards) {
    const nav=document.getElementById('nav');
    if(cards)for(const p of items){const a=document.createElement('a');a.href=I.href('pagina.html?id='+encodeURIComponent(p.id));a.textContent=p.titulo;cards.append(a);}
    if(!nav)return;
    let roots;
    try{roots=menuTree(await json('content/menu.json'),items);}
    catch(error){console.warn('Menú personalizado no disponible',error);for(const p of items){const a=document.createElement('a');a.href=I.href('pagina.html?id='+encodeURIComponent(p.id));a.textContent=p.titulo;if(p.id===current)a.setAttribute('aria-current','page');const item=document.createElement('div');item.className='menu-item';const line=document.createElement('div');line.className='menu-line';line.append(a);item.append(line);const contact=Array.from(nav.children).find(el=>el.querySelector('a[href*="contacto.html"]'));nav.insertBefore(item,contact||null);}return;}
    const active=current?'pagina.html?id='+encodeURIComponent(current):location.pathname.split('/').pop()||'index.html';
    const close=(button,panel)=>{button.setAttribute('aria-expanded','false');panel.hidden=true;for(const child of panel.querySelectorAll('button[aria-expanded="true"]')){child.setAttribute('aria-expanded','false');document.getElementById(child.getAttribute('aria-controls')).hidden=true;}};
    const controls=[];
    function build(node,depth){
      const item=document.createElement('div');item.className='menu-item';
      const line=document.createElement('div');line.className='menu-line';
      const link=document.createElement('a');link.href=versionedHref(node.href);link.textContent=node.titulo;if(node.href===active)link.setAttribute('aria-current','page');line.append(link);item.append(line);
      if(node.children.length){
        const button=document.createElement('button');button.type='button';button.className='submenu-toggle';button.setAttribute('aria-label',I.t('Submenú de ')+node.titulo);button.setAttribute('aria-expanded','false');button.textContent='▾';
        const panel=document.createElement('div');panel.className='submenu-panel';panel.id='submenu-'+node.id;panel.hidden=true;button.setAttribute('aria-controls',panel.id);line.append(button);item.append(panel);
        for(const child of node.children)panel.append(build(child,depth+1));
        controls.push({button,panel,item});
        const hoverDesktop=matchMedia('(min-width:761px) and (hover:hover) and (pointer:fine)');
        const open=()=>{
          for(const other of controls)if(other.item.parentElement===item.parentElement&&other.item!==item)close(other.button,other.panel);
          panel.hidden=false;button.setAttribute('aria-expanded','true');
          if(depth===0&&matchMedia('(min-width:761px)').matches){panel.style.left='0px';const rect=panel.getBoundingClientRect();const shift=Math.max(12-rect.left,Math.min(0,innerWidth-12-rect.right));panel.style.left=shift+'px';}
        };
        button.addEventListener('click',()=>{if(panel.hidden)open();else close(button,panel);});
        item.addEventListener('pointerenter',event=>{if(hoverDesktop.matches&&event.pointerType==='mouse'&&panel.hidden)open();});
        item.addEventListener('pointerleave',event=>{if(hoverDesktop.matches&&event.pointerType==='mouse'&&!panel.contains(document.activeElement))close(button,panel);});
        item.addEventListener('focusout',event=>{if(!item.contains(event.relatedTarget)&&!item.matches(':hover'))close(button,panel);});
      }
      return item;
    }
    nav.replaceChildren(...roots.map(n=>build(n,0)));nav.classList.add('hierarchical-nav');nav.dataset.menuReady='true';
    document.addEventListener('click',event=>{if(!nav.contains(event.target))for(const c of controls)close(c.button,c.panel);});
    nav.addEventListener('keydown',event=>{if(event.key!=='Escape')return;const c=controls.filter(c=>!c.panel.hidden&&c.item.contains(event.target)).sort((a,b)=>a.item.contains(b.item)?1:-1)[0];if(c){close(c.button,c.panel);c.button.focus();event.preventDefault();}});
    window.addEventListener('resize',()=>{for(const c of controls)close(c.button,c.panel);});
  }
  document.getElementById('menu-button')?.addEventListener('click', function () {
    const nav = document.getElementById('nav');
    if (nav) this.setAttribute('aria-expanded', String(nav.classList.toggle('open')));
  });
  function safeLink(value) {
    const pdf = asset(value,'pdf');
    if (pdf) return pdf;
    if (/^\/?assets\/uploads\//.test(value)) return asset(value) || '';
    try {
      const url = new URL(value, document.baseURI);
      if (!['https:','http:','mailto:','tel:'].includes(url.protocol)) return '';
      if (/^\s*[\\/]{2}/.test(value)) return '';
      return value;
    } catch { return ''; }
  }
  function inline(el, value) {
    const re = /(!?\[([^\]]*)\]\(([^)]+)\)|\*\*([^*]+)\*\*|__([^_]+)__|\*([^*]+)\*|_([^_]+)_|`([^`]+)`)/g;
    let last = 0;
    for (const m of String(value).matchAll(re)) {
      el.append(document.createTextNode(value.slice(last,m.index)));
      let node;
      if (m[2] !== undefined && !m[0].startsWith('!')) {
        const href = safeLink(m[3]);
        if (href) { node = document.createElement('a'); node.href = I.href(href); node.textContent = m[2]; }
      } else if (m[4] || m[5]) { node = document.createElement('strong'); node.textContent=m[4]||m[5]; }
      else if (m[6] || m[7]) { node = document.createElement('em'); node.textContent=m[6]||m[7]; }
      else if (m[8]) { node = document.createElement('code'); node.textContent=m[8]; }
      el.append(node || document.createTextNode(m[0])); last=m.index+m[0].length;
    }
    el.append(document.createTextNode(value.slice(last)));
  }
  function figure(src, alt, size='medium', align='center') {
    const fig=document.createElement('figure'); fig.className='asecor-figure size-'+size+' align-'+align;
    const img=document.createElement('img'); img.src=src; img.alt=alt; img.loading='lazy'; fig.append(img);
    if(alt){const cap=document.createElement('figcaption');cap.textContent=alt;fig.append(cap);}
    (settingsPromise ||= json('content/imagenes.json').catch(()=>[])).then(items=>{
      if(!Array.isArray(items))return;
      const setting=items.find(x=>x&&asset(x.imagen)===src);
      if(!setting)return;
      const s=['small','medium','large'].includes(setting.tamano)?setting.tamano:size;
      const a=['left','center','right'].includes(setting.alineacion)?setting.alineacion:align;
      fig.className='asecor-figure size-'+s+' align-'+a;
    });
    return fig;
  }
  function render(text) {
    const root=document.createElement('div'); root.className='cms-content';
    let list=null;
    const lines=String(text||'').split('\n');
    const cells=line=>line.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(s=>s.trim());
    for(let i=0;i<lines.length;i++){
      const s=lines[i].trim();
      if(s.includes('|') && i+1<lines.length && cells(lines[i+1]).every(cell=>/^:?-{3,}:?$/.test(cell)) && cells(s).length===cells(lines[i+1]).length){
        list=null;const wrap=document.createElement('div');wrap.className='cms-table-wrap';const table=document.createElement('table');const thead=document.createElement('thead'),tbody=document.createElement('tbody');const header=cells(s);
        const row=(parent,items,tag)=>{const tr=document.createElement('tr');for(const item of items){const td=document.createElement(tag);if(tag==='th')td.scope='col';inline(td,item);tr.append(td);}parent.append(tr);};
        row(thead,header,'th');i++;
        while(i+1<lines.length && lines[i+1].includes('|') && cells(lines[i+1]).length===header.length){row(tbody,cells(lines[++i]),'td');}
        table.append(thead,tbody);wrap.append(table);root.append(wrap);continue;
      } if(!s){list=null;continue;}
      const im=s.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if(im){list=null;const src=asset(im[2]);if(src){const opt=im[1].match(/^\[(small|medium|large)(?: (left|center|right))?\] ?(.*)$/);root.append(figure(src,opt?opt[3]:im[1],opt?opt[1]:'medium',opt?.[2]||'center'));}continue;}
      const h=s.match(/^(#{1,6})\s+(.+)$/);
      if(h){list=null;const el=document.createElement('h'+Math.min(6,h[1].length+1));inline(el,h[2]);root.append(el);continue;}
      const li=s.match(/^([-*+] |\d+\. )(.+)$/);
      if(li){const tag=/^\d/.test(li[1])?'ol':'ul';if(!list||list.localName!==tag){list=document.createElement(tag);root.append(list);}const el=document.createElement('li');inline(el,li[2]);list.append(el);continue;}
      list=null;const el=document.createElement('p');inline(el,s);root.append(el);
    }
    return root;
  }
  function featured(root,data) {
    const src=asset(data.imagen);
    if(!src||Array.from(root.querySelectorAll('img')).some(img=>asset(img.getAttribute('src'))===src))return;
    root.prepend(figure(src,data.titulo||'', 'large'));
  }
  window.AsecorMedia={slug,asset,json,pages,menuTree,navigation,render,featured};
})();
