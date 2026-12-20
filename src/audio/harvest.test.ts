import { describe, expect, it } from 'vitest'
import { crc32, makeZip, toInt16, wavBytes } from './harvest'

describe('récolte des sons : fichiers', () => {
  it('crc32 connu', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
  })
  it('wav 16 kHz mono 16 bits', () => {
    const w = wavBytes(toInt16(new Float32Array([0, 0.5, -1, 1])))
    const v = new DataView(w.buffer)
    expect(w.length).toBe(44 + 8)
    expect(v.getUint32(24, true)).toBe(16000)
    expect(v.getInt16(46, true)).toBe(16384)
    expect(v.getInt16(48, true)).toBe(-32767)
  })
  it('zip : entrées et répertoire central', () => {
    const data = wavBytes(new Int16Array(100))
    const zip = makeZip([
      { name: 'sons.json', data: new TextEncoder().encode('{"a":1}') },
      { name: 'sons/é.wav', data },
    ])
    const v = new DataView(zip.buffer)
    const end = zip.length - 22
    expect(v.getUint32(end, true)).toBe(0x06054b50)
    expect(v.getUint16(end + 10, true)).toBe(2)
    const cen = v.getUint32(end + 16, true)
    expect(v.getUint32(cen, true)).toBe(0x02014b50)
    expect(v.getUint32(0, true)).toBe(0x04034b50)
    expect(v.getUint32(14, true)).toBe(crc32(new TextEncoder().encode('{"a":1}')))
  })
})
