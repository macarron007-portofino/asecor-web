(async function(){
 await window.AsecorI18n.ready;
 const root=document.getElementById('actualidad'),A=window.AsecorMedia;
 const groups=[['noticia',window.AsecorI18n.t("Noticias")],['actividad',window.AsecorI18n.t("Actividades")],['agenda',window.AsecorI18n.t("Agenda")]];
 try{
  const records=await A.json('content/actualidad.json');
  if(!Array.isArray(records))throw Error('Formato incorrecto');
  root.replaceChildren();
  for(const [kind,title] of groups){
   const section=document.createElement('section');const h=document.createElement('h2');h.textContent=title;section.append(h);
   const items=records.filter(x=>x&&x.publicada===true&&x.tipo===kind&&typeof x.titulo==='string').sort((a,b)=>kind==='agenda'?String(a.fecha||'').localeCompare(String(b.fecha||'')):String(b.fecha||'').localeCompare(String(a.fecha||'')));
   if(!items.length){const p=document.createElement('p');p.textContent=window.AsecorI18n.t("No hay publicaciones en esta sección.");section.append(p);}
   for(const original of items){const item=window.AsecorI18n.local(original);
    const article=document.createElement('article');article.className='actualidad-item';const heading=document.createElement('h3');heading.textContent=item.titulo;article.append(heading);
    if(/^\d{4}-\d{2}-\d{2}$/.test(item.fecha||'')){const d=new Date(item.fecha+'T12:00:00Z');if(!isNaN(d)){const time=document.createElement('time');time.dateTime=item.fecha;time.textContent=new Intl.DateTimeFormat(window.AsecorI18n.locale,{dateStyle:'long',timeZone:'UTC'}).format(d);article.append(time);}}
    const content=A.render(item.texto);A.featured(content,item);article.append(content);section.append(article);
   }root.append(section);
  }
 }catch(e){root.textContent=window.AsecorI18n.t("No se ha podido cargar la actualidad.");console.warn(e);}
})();
