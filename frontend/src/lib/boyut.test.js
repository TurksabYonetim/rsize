import { describe, expect, it } from 'vitest'
import { boyutKisitla } from './boyut'

describe('boyutKisitla', () => {
  it('geçerli değeri aynen kabul eder', () => {
    expect(boyutKisitla('646', 1080)).toBe(646)
  })
  it('sınırların dışını kısıtlar', () => {
    expect(boyutKisitla('20', 1080)).toBe(64)
    expect(boyutKisitla('99999', 1080)).toBe(8192)
  })
  it('boş veya geçersiz girişte önceki değere döner', () => {
    expect(boyutKisitla('', 1080)).toBe(1080)
    expect(boyutKisitla('  ', 1500)).toBe(1500)
    expect(boyutKisitla('abc', 1500)).toBe(1500)
  })
  it('ondalıklı girişi yuvarlar', () => {
    expect(boyutKisitla('100.6', 1080)).toBe(101)
  })
})
