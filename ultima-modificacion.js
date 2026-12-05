/* Fecha de modificación HTTP del contenido publicado, sin consultar GitHub. */
(function(){
  const footer=document.querySelector('footer .container')||document.querySelector('footer');
  if(!footer)return;
  let latest=0,label;
  document.addEventListener('asecor:content-date',event=>{
    const timestamp=Date.parse(event.detail);
    if(!Number.isFinite(timestamp)||timestamp<=latest)return;
    latest=timestamp;
    if(!label){label=document.createElement('small');label.className='ultima-modificacion';footer.append(label);}
    label.textContent=window.AsecorI18n.t("Última actualización del contenido: ")+new Intl.DateTimeFormat(window.AsecorI18n.locale,{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Madrid'}).format(latest);
  });
})();
