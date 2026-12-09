<template>
  <div class="min-h-screen">
    <NuxtLayout name="default">
      <div class="container mx-auto">
        <Heading level="1" style-level="2" class="text-left mt-10 mb-4 pl-5"
          >Best Current Practice (BCP) Index
        </Heading>
        <SubseriesIndexTable type="bcp" :canonicalPath="canonicalPath" />
      </div>
    </NuxtLayout>
  </div>
</template>

<script setup lang="ts">
import { BCP_INDEX_PATH } from '~/utilities/url'

const route = useRoute()

const canonicalPath = BCP_INDEX_PATH

if (
  // only compare route.path not route.fullPath as that will clobber ?#id internal links
  route.path !== canonicalPath
) {
  await navigateTo({
    path: canonicalPath
  })
}

definePageMeta({
  layout: false
})
</script>
