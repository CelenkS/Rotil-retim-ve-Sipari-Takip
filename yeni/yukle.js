/* Yeni Sakin (deneme): data-yeni="b" iken ekran dosyalarını yükler. Ana sayfa bilerek yok (kullanıcı eski hâlini istedi). */
(function(){var L=["uretim","plan","stok","urunler","kroki","urunsec","satinalma","takim"],done=0;
function go(){if(done||document.documentElement.getAttribute("data-yeni")!=="b")return;done=1;
L.forEach(function(n){var s=document.createElement("script");s.src="yeni/"+n+".js";s.async=true;document.body.appendChild(s)})}
go();try{new MutationObserver(go).observe(document.documentElement,{attributes:true,attributeFilter:["data-yeni"]})}catch(e){}})();
