<template>
  <div>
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
import { DateTime } from 'luxon'
import { useRfcEditorHead } from '~/utilities/head'
import { parseSeriesId } from '~/utilities/rfc'
import { SubseriesIndexSchema } from '~/utilities/rfc-validators'
import { ANCHOR_COLOR_TAILWIND_STYLE } from '~/utilities/theme'
import { API_BCP_INDEX_PATH, API_STD_INDEX_PATH, infoSeriesPathBuilder, useApiV1UrlOrigin } from '~/utilities/url'

type Props = {
  type: 'bcp' | 'std'
  canonicalPath: string
}

const { type, canonicalPath } = defineProps<Props>()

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

const modifiedDateTime = data.value ? DateTime.fromISO(data.value.createdOn) : undefined

useRfcEditorHead({
  title,
  canonicalPath,
  description,
  modifiedDateTime,
  contentType: 'article'
})
</script>
