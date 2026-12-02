import { test, expect } from 'vitest'
import { applySubseriesIndexTxt, parseSubseriesIndexTxt } from './subseries-index-txt.ts'
import { testMockAllSubseries } from './rfcs-test-data.ts'

const header = `
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

                             BCP INDEX

   [BCP3]     Best Current Practice 3,
              this is the example entry in the header

~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
`

const bcpTxt = `${header}
   [BCP1]     Best Current Practice 1 currently contains no RFCs

   [BCP2]     Best Current Practice 2,
              <https://www.rfc-editor.org/info/bcp2>.
              At the time of writing, this BCP comprises the following:



   [BCP3]     Best Current Practice 3,
              <https://www.rfc-editor.org/info/bcp3>.
              At the time of writing, this BCP comprises the following:

              F. Kastenholz, "Variance for The PPP Compression Control
              Protocol and The PPP Encryption Control Protocol", BCP 3, RFC 1915,
              DOI 10.17487/RFC1915, February 1996,
              <https://www.rfc-editor.org/info/rfc1915>.

`

const stdTxt = `${header}
   [STD1]     Internet Standard 1 currently contains no RFCs
`

test('parseSubseriesIndexTxt ignores the header and reads members', () => {
  expect(parseSubseriesIndexTxt('bcp', bcpTxt)).toEqual([
    { number: 1, rfcNumbers: [], isEmpty: true },
    { number: 2, rfcNumbers: [], isEmpty: false },
    { number: 3, rfcNumbers: [1915], isEmpty: false }
  ])
})

test('applySubseriesIndexTxt makes bcp and std match the txt and leaves fyi alone', () => {
  const result = applySubseriesIndexTxt(testMockAllSubseries, { bcp: bcpTxt, std: stdTxt })

  expect(result.filter(({ type }) => type === 'bcp').map(({ number, contents }) => [number, contents.length])).toEqual([
    [1, 0],
    [2, 0],
    [3, 1]
  ])
  expect(result.filter(({ type }) => type === 'bcp').map(({ isEmpty }) => isEmpty)).toEqual([true, false, false])
  expect(result.filter(({ type }) => type === 'std').map(({ number }) => number)).toEqual([1])
  expect(result.filter(({ type }) => type === 'fyi')).toEqual(testMockAllSubseries.filter(({ type }) => type === 'fyi'))
})

test('applySubseriesIndexTxt throws when the txt lists an RFC the data lacks', () => {
  const txt = bcpTxt.replace('RFC 1915', 'RFC 99999')
  expect(() => applySubseriesIndexTxt(testMockAllSubseries, { bcp: txt, std: stdTxt })).toThrow(/99999/)
})
