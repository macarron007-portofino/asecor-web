/* Utilidades compartidas por las páginas originales y adicionales. */
(function () {
  'use strict';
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
      }).map(p => ({...p, id:slug(p.slug || p.titulo)})).sort((a,b)=>(Number.isFinite(a.orden)?a.orden:999)-(Number.isFinite(b.orden)?b.orden:999));
    });
  }
  function navigation(items, current, cards) {
    const nav = document.getElementById('nav');
    for (const p of items) {
      const href = 'pagina.html?id=' + encodeURIComponent(p.id);
      const link = document.createElement('a');
      link.href = href; link.textContent = p.titulo;
      if (p.id === current) link.setAttribute('aria-current','page');
      if(nav){const contact=nav.querySelector('a[href="contacto.html"]');nav.insertBefore(link,contact||null);}
      if (cards) { const card = link.cloneNode(true); card.removeAttribute('aria-current'); cards.append(card); }
    }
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
        if (href) { node = document.createElement('a'); node.href = href; node.textContent = m[2]; }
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
  window.AsecorMedia={slug,asset,json,pages,navigation,render,featured};
})();
