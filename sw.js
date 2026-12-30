// Basit service worker: uygulama kabuğunu (index.html, ikonlar) önbelleğe alır,
// böylece bağlantı zayıfken de uygulama açılabilir. Veriler (siparişler, üretim
// kayıtları) her zaman Firestore'dan canlı çekilir, burada önbelleklenmez.
//
// index.html için "önce ağ" (network-first) stratejisi kullanılır: internet
// varsa her zaman en güncel sürüm indirilir ve önbelleğe yazılır; internet
// yoksa (veya istek başarısız olursa) önbellekteki en son bilinen sürüm
// gösterilir. Böylece yeni bir yayın yapıldığında kullanıcı bir dahaki
// açılışta otomatik günceli görür, eski sürümde takılı kalmaz.
//
// ÖNEMLİ: fetch(...,{cache:"no-store"}) kullanılıyor — tarayıcının kendi HTTP
// önbelleği (service worker'dan bağımsız, ayrı bir katman) index.html'i "hâlâ
// taze" sayıp ağa hiç gitmeden eski sürümü döndürebiliyordu; bu yüzden yeni bir
// yayın yapıldığında bazen eski ekran görünmeye devam ediyordu. no-store bu
// tarayıcı önbelleğini atlayıp her seferinde gerçekten sunucudan (GitHub
// Pages'ten) taze bir kopya ister.
var CACHE = "montaj-defteri-shell-v133";
var SHELL = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./tema-ka.css", "./tema-kb.css", "./tema-kc.css", "./uretim-rota.js", "./yeni/yukle.js", "./yeni/uretim.js", "./yeni/plan.js", "./yeni/giderplan.js", "./yeni/stok.js", "./yeni/urunler.js", "./yeni/kroki.js", "./yeni/urunsec.js", "./yeni/satinalma.js", "./yeni/takim.js", "./yeni/firmalar.js", "./fonts/plex-sans-latin.woff2", "./fonts/plex-sans-latin-ext.woff2", "./fabrika3d.js", "./vendor/three/three.module.js", "./vendor/three/three.core.js", "./vendor/three/GLTFLoader.js", "./vendor/three/BufferGeometryUtils.js", "./vendor/three/SkeletonUtils.js", "./vendor/pdfjs/pdf.min.js", "./vendor/pdfjs/pdf.worker.min.js"];

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(SHELL.map(function(u){return new Request(u,{cache:"reload"})})); }));
  self.skipWaiting();
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

function isShellPage(req,url){
  // Sayfa + kendi .js/.css dosyalarımız: önce ağ (yeni sürüm ilk açılışta gelsin), ağ yoksa önbellek
  return req.mode === "navigate" || url.pathname.endsWith("/index.html") || url.pathname.endsWith("/") || /\.(js|css)$/.test(url.pathname);
}

self.addEventListener("fetch", function(e){
  if(e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  // sadece kendi kabuk dosyalarımızı önbellekten karşıla; Firebase/Google
  // isteklerine ve diğer her şeye dokunma (ağdan gitsin)
  if(url.origin !== location.origin) return;

  if(isShellPage(e.request,url)){
    // Hızlı açılış: önbellekteki kopya hemen verilir, arkada ağdan yenisi alınıp önbelleğe yazılır.
    // Yeni sürüm yayınlanınca sw.js değişir, kurulumda dosyalar baştan çekilir ve sayfa bir kez kendiliğinden yenilenir.
    var net=fetch(e.request,{cache:"no-store"}).then(function(res){
      if(res&&res.ok){var copy=res.clone(); caches.open(CACHE).then(function(c){ c.put(e.request,copy); });}
      return res;
    });
    e.respondWith(
      caches.match(e.request,{ignoreSearch:true}).then(function(c){
        if(c){ e.waitUntil(net.catch(function(){})); return c; }
        return net.catch(function(){ return caches.match("./index.html"); });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then(function(cached){
      if(cached) return cached;
      return fetch(e.request).catch(function(){ return caches.match("./index.html"); });
    })
  );
});
