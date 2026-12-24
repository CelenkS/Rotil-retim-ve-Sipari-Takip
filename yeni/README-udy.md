# window.UDY — yeni ekranlar için salt-okunur veri köprüsü

`index.html` ana betiğinin kapanışının sonunda tanımlanır (`/* UDY: ... */` bloğu). Yalnızca **okur**:
getter'lar uygulamanın canlı değişkenlerini kopyalamadan döndürür. Setter yoktur; dönen nesneleri
**değiştirmeyin**. Veri kaydı/hesabı değişmez; eylemler uygulamanın mevcut fonksiyonlarını çağırır.

## Durum
| getter | içerik |
|---|---|
| `user` | `{email,name,finOwner}` |
| `div` | `{id,info,all}` (Rotil/Cıvata/Rozet) |
| `sec`, `homeView`, `page` | açık bölüm nesnesi · `"main"/"prod"` · görünen ekran (`"home"`, `"ords"`, `"sec:cncg"` …) |
| `today`, `now` | `YYYY-AA-GG`, Date |
| `sections`, `stages`, `dashSecs` | SECTIONS, STAGES, ana sayfa büyük bölümleri |
| `orders`, `products`, `catalog`, `customers` | siparişler, ürün kartları, açık bölüm kataloğu/müşterileri |
| `materials`, `allMaterials` | stok (ortak havuz / tüm bölümler) |
| `plans`, `pmPlans` | açık bölüm planı `{day,week,month}` · `"sid|AY"` → plan |
| `progress`, `monthTotals`, `dayTotals`, `targets` | `"sid|AY"` anahtarlı: sipariş bazlı üretim (pm) · ay toplamı · gün gün `{iso:{a,r}}` · hedefler `{da,dr,wa,wr,ma,mr}` |
| `loadState` | `{full,homeOk,fail[],busy}` |
| `secDays`, `secRev`, `secLines`, `secTargets`, `secCols` | açık bölümün ay verisi (günlük adet, ciro, satırlar, hedef) · `secCols` = bölümün kategori sütunları (COLS; `secDays[iso][i]` / `secRev[iso][i]` bu sıradadır) |
| `orderCats`, `prCats` | bölümün (Rotil/Rozet/Cıvata) sipariş kategorileri (`o.cat` sırası) · ürün kartı kategorileri (`p.cat` sırası, Ürünlerim ile aynı) |
| `machines`, `employees`, `notes` | makineler (`st==="ariza"` arıza), elemanlar (operatörler, `machines` atamaları), notlar |
| `mesai` | `{tot (dakika), who, ym}` |
| `dash` | ana sayfa paneli durumu `{tg,day,mon,data}` (`data` = son hesaplanan özet) |

## `UDY.fn` (mevcut yardımcılar)
`doneOf, need, muOf, stageIdx, isComplete, completionDateOf, orderTotal, effQty, daysTo, shLots, oTi, esc,
money, fmt, dashMoney, fmtHM, isoAdd, isoWeekMonday, isoWeekRange, isoDayLabel, isoWeekLabel, wdCount,
monthKeyNow, AY, dayRow, weekRow, pickDay, planSum(scope), secMetric(id,per,iso), secById, macFault, greet, icon(k)`

## `UDY.act` (mevcut eylemler)
`navGo(k)` · `go(k, alt)` (ana sayfa kartlarıyla aynı: `orders|open|late|ship|done`, `plans|day|week|month`, `staff|mesai`)
· `openOrder(id)` · `newOrder()` · `enterSection(id)` · `openMachine(id)` · `openEmployee(id,opts)` · `newProduct()`
· `openProduct(id)` · `loadDash([AY…])` (eksik ayları mevcut yükleyiciyle okur) · `loadHome()` · `lookPick()`

## Olay
`UDY.on("render", cb)` → `document` üzerindeki `udy:render` CustomEvent'i; `detail.src` = `["dash","nav","sec","home","init"]`
içinden tetikleyenler (paintDash / navGo / enterSection / goHome / setHomeView sonrası, aynı tikte birleştirilir).
Dönen fonksiyon dinleyiciyi kaldırır.

## Yükleme
`yeni/ana.js` yalnızca `<html data-yeni="b">` (görünüm "kb") iken `</body>` öncesindeki yükleyiciyle eklenir.
