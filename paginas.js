(async function () {
  const A=window.AsecorMedia;
  const id=A.slug(new URLSearchParams(location.search).get('id'));
  const root=document.getElementById('contenido');
  const heading=document.getElementById('titulo');
  try {
    const pages=await A.pages();
    A.navigation(pages,id);
    const p=pages.find(item=>item.id===id);
    if(!p){heading.textContent='Página no disponible';root.textContent='La página no existe o todavía no está publicada.';return;}
    document.title=p.titulo+' | ASECOR';
    heading.textContent=p.titulo;
    const content=A.render(p.texto);
    A.featured(content,p);
    root.replaceChildren();
    if(p.resumen){const lead=document.createElement('p');lead.textContent=p.resumen;root.append(lead);}
    root.append(content);
  }catch(e){heading.textContent='Contenido no disponible';root.textContent='No se ha podido cargar esta página.';console.warn(e);}
})();
