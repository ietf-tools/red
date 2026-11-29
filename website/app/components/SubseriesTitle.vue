<template>
  <component :is="formattedTitle" />
</template>

<script setup lang="ts">
import type { SeriesId } from '~/utilities/rfc'
import { formatTitleAsVNode } from '~/utilities/rfc-title'

type Props = {
  series?: SeriesId
  hasTrailingColon?: boolean
}

const props = withDefaults(defineProps<Props>(), { hasTrailingColon: false })

const formattedTitle = computed(() => {
  if (!props.series) {
    return undefined
  }
  return formatTitleAsVNode(`${props.series.type}${props.series.number}`, props.hasTrailingColon)
})
</script>
