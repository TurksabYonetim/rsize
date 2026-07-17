// Özel boyut girişi: yazarken serbest, onaylarken (blur/Enter) kısıtlanır.
// Boş/geçersiz giriş önceki geçerli değere döner — kullanıcının yazısı asla
// tuş vuruşu ortasında değiştirilmez (bkz. spec: 64-8192 aralığı).

export const BOYUT_MIN = 64
export const BOYUT_MAX = 8192

export function boyutKisitla(ham, geriDonus) {
  if (String(ham).trim() === '') return geriDonus
  const n = Math.round(Number(ham))
  if (!Number.isFinite(n)) return geriDonus
  return Math.min(BOYUT_MAX, Math.max(BOYUT_MIN, n))
}
