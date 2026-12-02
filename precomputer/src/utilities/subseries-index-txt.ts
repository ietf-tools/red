import type { SubseriesCommon } from '../../../website/app/utilities/rfc-validators.ts'
import { sortSubseriesCommon } from './api.ts'
import { getFromS3, subseriesIndexTxtPathBuilder } from './s3.ts'

const INDEX_TXT_TYPES = ['bcp', 'std'] as const satisfies SubseriesCommon['type'][]

type IndexTxtType = (typeof INDEX_TXT_TYPES)[number]

type IndexTxtEntry = {
  number: number
  rfcNumbers: number[]
  isEmpty: boolean
}

export const parseSubseriesIndexTxt = (type: IndexTxtType, txt: string): IndexTxtEntry[] => {
  // The header holds example entries such as [BCP3], so only the text after its closing rule is read.
  const lastRule = [...txt.matchAll(/^~{10,}$/gm)].at(-1)
  if (!lastRule) {
    throw new Error(`The ${type} index txt has no header rule, so its entries can't be located`)
  }
  const body = txt.slice(lastRule.index + lastRule[0].length)

  const starts = [...body.matchAll(/^ {3}\[(BCP|STD)(\d+)\]/gm)]
  if (starts.length === 0) {
    throw new Error(`The ${type} index txt has no entries`)
  }

  return starts.map((start, i) => {
    const [, entryType, entryNumber] = start
    if (entryType.toLowerCase() !== type) {
      throw new Error(`The ${type} index txt contains a ${entryType} entry`)
    }
    const number = Number(entryNumber)
    const entryText = body.slice(start.index, starts[i + 1]?.index)
    const memberPattern = new RegExp(`${entryType}\\s+${number},\\s+RFC\\s+(\\d+),`, 'g')
    const rfcNumbers = [...entryText.matchAll(memberPattern)].map(([, rfcNumber]) => Number(rfcNumber))
    const isEmpty = /currently contains no RFCs/.test(entryText)
    return { number, rfcNumbers, isEmpty }
  })
}

export const applySubseriesIndexTxt = (
  allSubseries: Readonly<SubseriesCommon[]>,
  txtByType: Record<IndexTxtType, string>
): SubseriesCommon[] => {
  const fixed = INDEX_TXT_TYPES.flatMap((type) => {
    const existingByNumber = new Map(
      allSubseries.filter((subseriesItem) => subseriesItem.type === type).map((item) => [item.number, item])
    )
    return parseSubseriesIndexTxt(type, txtByType[type]).map(({ number, rfcNumbers, isEmpty }): SubseriesCommon => {
      const rfcsByNumber = new Map((existingByNumber.get(number)?.contents ?? []).map((rfc) => [rfc.number, rfc]))
      const contents = rfcNumbers.map((rfcNumber) => {
        const rfc = rfcsByNumber.get(rfcNumber)
        if (!rfc) {
          throw new Error(
            `The ${type} index txt lists RFC ${rfcNumber} in ${type} ${number}, which the subseries data lacks`
          )
        }
        return rfc
      })
      return { type, number, contents, isEmpty }
    })
  })

  const typesFromTxt = new Set<string>(INDEX_TXT_TYPES)
  const untouched = allSubseries.filter(({ type }) => !typesFromTxt.has(type))

  return [...fixed, ...untouched].sort(sortSubseriesCommon)
}

export const fixSubseriesFromIndexTxt = async (
  allSubseries: Readonly<SubseriesCommon[]>
): Promise<SubseriesCommon[]> => {
  const download = async (type: IndexTxtType): Promise<string> => {
    const path = subseriesIndexTxtPathBuilder(type)
    const txt = await getFromS3('S3_RED_BUCKET', path, 'default', `[${path}]`)
    if (typeof txt !== 'string') {
      throw new Error(`${path} is not in the bucket`)
    }
    return txt
  }
  const [bcp, std] = await Promise.all([download('bcp'), download('std')])
  return applySubseriesIndexTxt(allSubseries, { bcp, std })
}
