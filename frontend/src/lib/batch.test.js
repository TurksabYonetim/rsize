import { describe, expect, it } from 'vitest'
import { baslatGecisi, bekleyenSayisi, durdurGecisi, gorevCalistirilmali } from './batch'

const ornek = () => [
  { id: 'a', status: 'bekliyor' },
  { id: 'b', status: 'kuyrukta' },
  { id: 'c', status: 'yükleniyor' },
  { id: 'd', status: 'işleniyor' },
  { id: 'e', status: 'hazır' },
  { id: 'f', status: 'hata' },
]

describe('baslatGecisi', () => {
  it('yalnız bekleyenleri kuyruğa alır ve damgayı uygular', () => {
    const out = baslatGecisi(ornek(), { removeBg: true, seffaf: false })
    expect(out.find((i) => i.id === 'a')).toMatchObject({ status: 'kuyrukta', removeBg: true, seffaf: false })
    expect(out.filter((i) => i.id !== 'a')).toEqual(ornek().filter((i) => i.id !== 'a'))
  })

  it('idler verilirse yalnız o bekleyenleri kuyruğa alır', () => {
    const iki = [
      { id: 'a', status: 'bekliyor' },
      { id: 'x', status: 'bekliyor' },
    ]
    const out = baslatGecisi(iki, { removeBg: false }, ['a'])
    expect(out.find((i) => i.id === 'a').status).toBe('kuyrukta')
    expect(out.find((i) => i.id === 'x').status).toBe('bekliyor')
  })
})

describe('durdurGecisi', () => {
  it('yalnız kuyruktakileri beklemeye döndürür', () => {
    const out = durdurGecisi(ornek())
    expect(out.find((i) => i.id === 'b').status).toBe('bekliyor')
    expect(out.filter((i) => i.id !== 'b')).toEqual(ornek().filter((i) => i.id !== 'b'))
  })
})

describe('gorevCalistirilmali / bekleyenSayisi', () => {
  it('nesil eşleşmesini ve bekleyen sayımını doğru yapar', () => {
    expect(gorevCalistirilmali(3, 3)).toBe(true)
    expect(gorevCalistirilmali(2, 3)).toBe(false)
    expect(bekleyenSayisi(ornek())).toBe(1)
  })
})
