import { describe, expect, it } from 'vitest'
import { toCsv } from './csv'

describe('CSV', () => {
  it('quotes commas and quotes, and keeps formulas as text', () => {
    expect(toCsv(['a', 'b'], [['Tan, Ji Wei', 'said "hi"'], ['=1+1', 2]])).toBe(
      'a,b\r\n"Tan, Ji Wei","said ""hi"""\r\n\'=1+1,2',
    )
  })
})
