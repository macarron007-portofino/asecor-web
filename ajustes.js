(async function(){
 await window.AsecorI18n.ready;
 const A=window.AsecorMedia;
 try{
  const data=window.AsecorI18n.local(await A.json('content/ajustes.json'));
  if(typeof data.nombre==='string'&&data.nombre.trim())document.querySelectorAll('.identity strong,footer strong').forEach(el=>{
   if(el.querySelector('.asecor-wordmark')&&data.nombre.trim()==='ASECOR')return;
   el.textContent=data.nombre;
  });
  if(typeof data.descripcion==='string'&&data.descripcion.trim()){const el=document.querySelector('.identity small');if(el)el.textContent=data.descripcion;const foot=document.querySelector('footer .container>p:not(.fine)');if(foot)foot.textContent=data.descripcion+' · Madrid';}
 }catch(e){console.warn('Configuración general no disponible',e);}
 const root=document.getElementById('descargas');
 if(!root)return;
 try{
  const items=await A.json('content/descargas.json'),list=document.createElement('ul');
  if(Array.isArray(items))for(const item of items){
   if(item?.publicada!==true||typeof item.titulo!=='string')continue;
   const href=A.asset(item.archivo,'pdf');if(!href)continue;
   const li=document.createElement('li'),a=document.createElement('a');a.href=href;a.textContent=window.AsecorI18n.local(item).titulo+' (PDF)';li.append(a);list.append(li);
  }
  if(list.children.length){const h=document.createElement('h2');h.textContent=window.AsecorI18n.t("Documentos descargables");root.append(h,list);}
 }catch(e){console.warn('Documentos no disponibles',e);}
})();
