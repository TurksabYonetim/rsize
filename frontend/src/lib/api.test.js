import { describe, expect, it } from 'vitest'
import { bgParam, bgModelParam } from './api'

describe('bgParam', () => {
  it('silme kapalıyken null döner', () => {
    expect(bgParam({ removeBg: false, bgMode: 'color', bgColor: '#ff0000' })).toBeNull()
  })
  it('beyaz ve şeffaf modları adıyla döner', () => {
    expect(bgParam({ removeBg: true, bgMode: 'white' })).toBe('white')
    expect(bgParam({ removeBg: true, bgMode: 'transparent' })).toBe('transparent')
  })
  it('renk modunda seçilen hex döner', () => {
    expect(bgParam({ removeBg: true, bgMode: 'color', bgColor: '#00ff00' })).toBe('#00ff00')
  })
})

describe('bgModelParam', () => {
  it('silme kapalıyken null, açıkken mod döner (varsayılan fast)', () => {
    expect(bgModelParam({ removeBg: false, bgModel: 'quality' })).toBeNull()
    expect(bgModelParam({ removeBg: true, bgModel: 'quality' })).toBe('quality')
    expect(bgModelParam({ removeBg: true })).toBe('fast')
  })
})
