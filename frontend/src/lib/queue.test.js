import { describe, expect, it } from 'vitest'
import { createQueue } from './queue'

const bekle = (ms) => new Promise((r) => setTimeout(r, ms))

describe('createQueue', () => {
  it('eşzamanlılığı sınırlar ve tüm görevleri bitirir', async () => {
    const kuyruk = createQueue(6)
    let aktif = 0
    let tepe = 0
    const gorevler = Array.from({ length: 50 }, () =>
      kuyruk(async () => {
        aktif++
        tepe = Math.max(tepe, aktif)
        await bekle(5)
        aktif--
        return 'tamam'
      }),
    )
    const sonuclar = await Promise.all(gorevler)
    expect(sonuclar).toHaveLength(50)
    expect(tepe).toBeLessThanOrEqual(6)
  })

  it('hata fırlatan görev kuyruğu durdurmaz', async () => {
    const kuyruk = createQueue(2)
    const hatali = kuyruk(async () => { throw new Error('patladı') })
    const saglam = kuyruk(async () => 'tamam')
    await expect(hatali).rejects.toThrow('patladı')
    await expect(saglam).resolves.toBe('tamam')
  })

  it('senkron throw eden görev kuyruğu kilitlemez', async () => {
    const kuyruk = createQueue(1)
    const oncu = kuyruk(async () => 'öncü')
    const sentetik = kuyruk(() => {
      throw new Error('senkron patlama')
    })
    const sonraki = kuyruk(async () => 'sonraki')
    await expect(oncu).resolves.toBe('öncü')
    await expect(sentetik).rejects.toThrow('senkron patlama')
    await expect(sonraki).resolves.toBe('sonraki')
  })
})
