(function(){
 function ev(url){try{var u=new URL(url,location.href);if(u.origin===location.origin)return;var n=u.hostname.replace(/^www\./,'');var id=u.hostname.indexOf('youtu')>=0?(u.searchParams.get('v')||u.pathname.slice(1)):u.pathname;
  window.goatcounter&&window.goatcounter.count&&window.goatcounter.count({path:'click-'+n+(id?'-'+id.replace(/^\//,''):''),title:'Click: '+u.href,event:true});}catch(e){}}
 document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(a)ev(a.href);},true);
 var o=window.open;window.open=function(u){if(u)ev(String(u));return o.apply(window,arguments);};
 var f=new URLSearchParams(location.search).get('from');
 if(f){f=f.replace(/[^a-z0-9_-]/gi,'').slice(0,40);var t=0,iv=setInterval(function(){if(window.goatcounter&&window.goatcounter.count){clearInterval(iv);window.goatcounter.count({path:'from-'+f,title:'Opened link for: '+f,event:true});}else if(++t>40)clearInterval(iv);},250);}
})();
