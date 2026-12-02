<template>
  <div>
    <div
      v-if="tableOfContents && tableOfContents.length > 1"
      class="mt-4 mb-8 pt-2 pb-3 px-4 sm:rounded-lg bg-gray-200 dark:bg-gray-800 text-sm max-w-md">
      <Heading level="2" style-level="5" class="text-left mt-1 pl-1"> Table of contents </Heading>
      <div class="text-balance">
        <ul class="inline leading-6 mt-1 list-disc text-black dark:text-white">
          <li v-for="(item, index) in tableOfContents" :key="item.href" class="inline">
            <span class="text-nowrap">
              <a :href="item.href" :class="[ANCHOR_COLOR_TAILWIND_STYLE, 'inline-block px-1']">
                <component :is="item.labelComponent" />
              </a>
              <template v-if="index === tableOfContents.length - 1">
                {{ FULLSTOP }}
              </template>
              <template v-else>
                {{ COMMA }}
              </template>
            </span>
            {{ SPACE }}
          </li>
        </ul>
      </div>
    </div>

    <table
      class="w-full divide-y divide-gray-700 dark:divide-neutral-600 shadow border-1 border-separate border-gray-400 dark:border-gray-500">
      <thead>
        <tr>
          <TableCellHeader background="solid" class="w-[8em] text-nowrap"> {{ type.toUpperCase() }}# </TableCellHeader>
          <TableCellHeader background="solid"> RFCs </TableCellHeader>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="subseries in data?.index"
          :key="subseries.number"
          :id="`${type}${subseries.number}`"
          class="scroll-mt-16">
          <TableCell class="border-b border-gray-300 dark:border-neutral-600 text-nowrap align-top">
            <Anchor :href="infoSeriesPathBuilder(`${type}${subseries.number}`)" :class="ANCHOR_COLOR_TAILWIND_STYLE">
              <SubseriesTitle :series="parseSeriesId(`${type}${subseries.number}`)" />
            </Anchor>
          </TableCell>
          <TableCell class="border-b border-gray-400 dark:border-neutral-600">
            <ul v-if="subseries.contents.length > 0" class="space-y-2">
              <li v-for="rfc in subseries.contents" :key="rfc.number" class="leading-[1.5]">
                <Anchor :href="infoSeriesPathBuilder(`rfc${rfc.number}`)" :class="ANCHOR_COLOR_TAILWIND_STYLE">
                  <SubseriesTitle :series="parseSeriesId(`rfc${rfc.number}`)" has-trailing-colon />
                </Anchor>
                {{ rfc.title }}
              </li>
            </ul>
            <i v-else-if="subseries.isEmpty ?? true">(no RFCs)</i>
          </TableCell>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { groupBy, uniqBy } from 'es-toolkit'
import { DateTime } from 'luxon'
import { useRfcEditorHead } from '~/utilities/head'
import { parseSeriesId } from '~/utilities/rfc'
import { formatTitleAsVNode } from '~/utilities/rfc-title'
import { SubseriesIndexSchema } from '~/utilities/rfc-validators'
import { COLON, COMMA, FULLSTOP, SPACE } from '~/utilities/strings'
import { ANCHOR_COLOR_TAILWIND_STYLE } from '~/utilities/theme'
import { API_BCP_INDEX_PATH, API_STD_INDEX_PATH, infoSeriesPathBuilder, useApiV1UrlOrigin } from '~/utilities/url'

type Props = {
  type: 'bcp' | 'std'
  canonicalPath: string
}

const { type, canonicalPath } = defineProps<Props>()

const TABLE_OF_CONTENTS_CHUNK_SIZE = 100

const NAMES = {
  bcp: { title: 'BCP Index', description: 'Every Best Current Practice (BCP) listed on a single page.' },
  std: { title: 'STD Index', description: 'Every Internet Standard (STD) listed on a single page.' }
} as const

const apiPath = type === 'bcp' ? API_BCP_INDEX_PATH : API_STD_INDEX_PATH
const { title, description } = NAMES[type]

const apiV1UrlOrigin = useApiV1UrlOrigin()

const { data, error } = useAsyncData(
  `${type}-index-html`,
  async () => {
    const json = await $fetch(apiPath, {
      method: 'GET',
      baseURL: import.meta.server ? apiV1UrlOrigin : undefined
    })
    const { data: validatedIndex, error: validationError } = SubseriesIndexSchema.safeParse(json)
    if (validationError) {
      const errorTitle = `Unable to parse ${type}-index`
      console.error(errorTitle, apiPath, { json, validationError })
      throw Error(`${errorTitle}. See console for more. ${JSON.stringify(validationError)} `)
    }
    return validatedIndex
  },
  {
    server: true, // rendered on the server for non-JavaScript browsers
    lazy: false
  }
)

if (error.value) {
  console.error(error.value)
  throw createError({
    status: 500,
    statusText: `The ${title} is temporarily unavailable. Please try again later. ${error.value}`,
    fatal: true
  })
}

const tableOfContents = computed(() => {
  if (error.value || !data.value) {
    return undefined
  }
  const { index } = data.value
  const largestNumber = Math.max(...index.map((item) => item.number))
  const groups = Object.values(groupBy(index, (item) => Math.floor(item.number / TABLE_OF_CONTENTS_CHUNK_SIZE)))
  const menuItems = [
    ...groups.map((chunk, chunkIndex) => {
      const lowestNumber = Math.min(...chunk.map((item) => item.number))
      if (chunkIndex === 0) {
        // the first chunk is at the top of the table
        return undefined
      }
      return {
        href: `#${type}${lowestNumber}`,
        labelComponent: formatTitleAsVNode(`${type}${lowestNumber}`)
      }
    }),
    {
      href: `#${type}${largestNumber}`,
      labelComponent: formatTitleAsVNode(`${type}${largestNumber}`)
    }
  ].filter((item) => typeof item !== 'undefined')

  return uniqBy(menuItems, (item) => item.href)
})

const modifiedDateTime = data.value ? DateTime.fromISO(data.value.createdOn) : undefined

useRfcEditorHead({
  title,
  canonicalPath,
  description,
  modifiedDateTime,
  contentType: 'article'
})
</script>
