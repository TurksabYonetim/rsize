// Parti (batch) durum geçişleri — saf fonksiyonlar.
// Durdurma "nesil" sayacıyla çalışır: Başlat, görevleri o anki nesille kuyruğa atar;
// Durdur nesli artırır; sırası gelen görev nesli eskimişse çalışmadan vazgeçer.

export function baslatGecisi(items, damga = {}, idler = null) {
  const secili = idler === null ? null : new Set(idler)
  return items.map((it) =>
    it.status === 'bekliyor' && (secili === null || secili.has(it.id))
      ? { ...it, ...damga, status: 'kuyrukta' }
      : it,
  )
}

export function durdurGecisi(items) {
  return items.map((it) => (it.status === 'kuyrukta' ? { ...it, status: 'bekliyor' } : it))
}

export function gorevCalistirilmali(gorevNesli, guncelNesil) {
  return gorevNesli === guncelNesil
}

export function bekleyenSayisi(items) {
  return items.filter((it) => it.status === 'bekliyor').length
}
