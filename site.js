(async function () {
  const A=window.AsecorMedia;
  const article=document.querySelector('article[data-page]');
  const cards=article?.querySelector('.cards');
  A.pages().then(items=>A.navigation(items,null,cards)).catch(e=>console.warn('Páginas adicionales no disponibles',e));
  if(!article)return;
  const page=article.dataset.page;
  if(!/^[a-z0-9-]+$/.test(page))return;
  try {
    const data=await A.json('content/originales/'+page+'.json');
    if(typeof data.texto!=='string')return;
    const root=A.render(data.texto);
    if(page!=='historia')A.featured(root,data);
    if(typeof data.titulo==='string'&&data.titulo.trim()){
      const h=document.querySelector('.hero h1');
      if(h)h.textContent=data.titulo;
    }
    article.replaceChildren(root);
    if(cards)article.append(cards);
  }catch(e){console.warn('Contenido CMS no disponible; se conserva el HTML original',e);}
})();
