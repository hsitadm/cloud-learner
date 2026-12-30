/* Kubernetes Visual — js/boot.js (ADR-003)
   Carrega só os textos do idioma em uso e, depois deles, a aplicação, nesta ordem.
   Scripts clássicos inseridos com async=false executam na ordem de inserção, também em file://.
   O outro idioma é baixado só quando o usuário troca (window.K8S_loadLang). */
(function(){
  var v=(/[?&]v=(\w+)/.exec((document.currentScript||{}).src||'')||[])[1];  // versión puesta por scripts/stamp-assets.mjs
  var l,q=/[?&]lang=(es|en)\b/.exec(location.search);
  if(q){l=q[1];try{localStorage.setItem('cl-lang',l)}catch(e){}}  // vindo de uma página estática de lição (ADR-005)
  else try{l=localStorage.getItem('cl-lang')}catch(e){}
  if(l!=='es'&&l!=='en')l='es';  // español por defecto
  window.K8S_LANG=l;
  try{if(localStorage.getItem('cl-side')==='0')document.body.classList.add('sidecol')}catch(e){}  // menu lateral recolhido
  function add(src,cb){var s=document.createElement('script');s.src=v?src+'?v='+v:src;s.async=false;if(cb){s.onload=cb;s.onerror=cb}document.head.appendChild(s)}
  ['i18n/'+l+'.js','js/content.js','js/renderer.js','js/ui.js'].forEach(function(src){add(src)});
  /** Carrega scripts sob demanda, em ordem, e chama cb depois do último (ex.: o simulador). */
  var loaded={};
  window.K8S_load=function(list,cb){
    list=list.filter(function(s){return !loaded[s]});
    if(!list.length){cb();return}
    list.forEach(function(src,i){loaded[src]=1;add(src,i===list.length-1?cb:null)});
  };
  window.K8S_loadLang=function(lang,cb){
    if(window.TXT&&window.TXT[lang]&&window.TXT[lang].les){cb();return}
    add('i18n/'+lang+'.js',cb);
  };
})();
