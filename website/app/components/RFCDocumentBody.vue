<template>
  <div
    :class="[
      'pt-0 sm:pt-2',
      'sm:-mt-9',
      'pb-0',
      'pl-4',
      'pr-14 lg:pr-0', // spacing for mobile 'Info' button
      'text-base lg:text-sm text-left sm:text-right text-gray-800 dark:text-gray-200'
    ]">
    View as: <DocumentPojo :value="formatsPojo" />
  </div>

  <div class="px-2 w-full">
    <div class="flex flex-col">
      <RFCDocumentMobileInfoButton @click="isModalOpen = true"> Info </RFCDocumentMobileInfoButton>
    </div>

    <Heading
      level="1"
      class="mt-4 mb-2 ml-2 px-0 print:text-lg print:border-b-2 print:border-black print:text-center font-feature-settings-calt-off wrap-anywhere">
      <RFCTitle :rfc="props.rfcBucketHtmlDocument.rfc" hide-title has-trailing-colon />
      {{ SPACE }}
      <RFCTitleSubseries :rfc="props.rfcBucketHtmlDocument.rfc" has-trailing-colon has-underline />
      {{ SPACE }}
      <span class="font-normal"><component :is="titleVNode" /></span>
    </Heading>

    <RFCDocumentReefSubjectTags
      v-if="props.rfcBucketHtmlDocument.rfc.reefSubjectTags"
      :reef-subject-tags="props.rfcBucketHtmlDocument.rfc.reefSubjectTags" />

    <p v-if="isAprilFool" class="px-3 print:text-center">
      <span class="inline pr-2">
        <AprilFools />
      </span>
    </p>

    <ul class="block print:text-center font-feature-settings-calt-off ml-2.5">
      <li class="inline-block" v-if="props.rfcBucketHtmlDocument.rfc.published">
        <time :datetime="props.rfcBucketHtmlDocument.rfc.published">
          {{ formattedPublished }}
        </time>
      </li>
      <li
        v-for="(author, authorIndex) in props.rfcBucketHtmlDocument.rfc.authors"
        :key="authorIndex"
        class="inline-block">
        <RFCDocumentAuthor :author="author" />
        <template v-if="authorIndex < props.rfcBucketHtmlDocument.rfc.authors.length - 1">
          {{ COMMA }} {{ NONBREAKING_SPACE }}
        </template>
      </li>
    </ul>

    <RFCDocumentBodyPill :rfc="props.rfcBucketHtmlDocument.rfc" />

    <RFCDocumentStream :rfc="props.rfcBucketHtmlDocument.rfc" />

    <RFCDocumentButtons
      :rfc-number="rfcBucketHtmlDocument.rfc.number"
      :reef-stats="rfcBucketHtmlDocument.rfc.reefStats"
      :show-read-aloud="rfcBucketHtmlDocument.documentHtmlType !== 'pdf-or-ps'" />

    <RFCDocumentSuperseded
      :data="obsoleted_by"
      variant="warning"
      heading-text="This RFC is now obsolete"
      ui-settings-key="obsoletedByMode" />

    <RFCDocumentSuperseded
      :data="updated_by"
      variant="info"
      heading-text="This RFC was updated"
      ui-settings-key="updatedByMode" />

    <div
      :id="RFC_CONTENT_DOM_ID"
      :class="[
        `rfc-content rfc-content-type-${props.rfcBucketHtmlDocument.documentHtmlType} relative mt-5 font-feature-settings-calt-off`,
        props.rfcBucketHtmlDocument.documentHtmlType === 'xml2rfc'
          ? 'max-w-[var(--max-text-block-width)] ml-2 text-pretty'
          : undefined,
        props.rfcBucketHtmlDocument.documentHtmlType === 'xml2rfc' && featureFlags.hasWordBreakMode
          ? wordBreakModeClass(uiSettingsStore.wordBreakMode)
          : undefined,
        // The prose column's width limit is this variable, which the wide-block margins also read, so they
        // follow it. A length rather than `none` or `auto`, because those would invalidate that calc().
        props.rfcBucketHtmlDocument.documentHtmlType === 'xml2rfc' &&
        featureFlags.hasDisableMaxLineLength &&
        uiSettingsStore.disableMaxLineLength
          ? '[--max-text-block-width:100000px]'
          : undefined,
        textScaleClassList
      ]"
      v-bind="textSpacingAttrs"
      @click="handleContentClick">
      <component :is="enrichedDocument" />
    </div>
  </div>
</template>

<script setup lang="ts">
import RFCTitleSubseries from './RFCTitleSubseries.vue'
import { isAprilFoolsRfc } from '~/utilities/rfc'
import { parseMaybeRfcLink, rfcFormatPathBuilder } from '~/utilities/url'
import { COMMA, FULLSTOP, NONBREAKING_SPACE, SPACE } from '~/utilities/strings'
import type { BreadcrumbItem } from '~/components/BreadcrumbsTypes'
import type { RfcBucketHtmlDocument } from '~/utilities/rfc'
import { ANCHOR_COLOR_TAILWIND_STYLE } from '~/utilities/theme'
import {
  renderDocumentPojo,
  renderNodePojo,
  defaultRenderer,
  type ElementRenderers,
  nodePojoToInnerText,
  renderNodePojoToHtmlString
} from '~/utilities/renderDocumentPojo'
import { AMaybeRFCLink, HorizontalScrollable, PdfPages } from '#components'
import { nodePojoWalker } from '~/utilities/dom'
import { useFeatureFlags } from '~/utilities/feature-flags'
import { wordBreakModeClass } from '~/utilities/word-break-mode'
import { textSizeClasses, textSpacingAttributes, textSpacingClasses } from '~/utilities/text-spacing'
import { RFC_CONTENT_DOM_ID } from '~/utilities/reading-mode/content'
import { getTocLinkBackTargetId } from '~/utilities/toc-link-back'
import { titleWithWordBreaks } from '~/utilities/word-break-title'
import AbnfViewerAsync from './abnf-viewer/AbnfViewerAsync.vue'
import type { DocumentPojo, RfcCommon, RfcCommonFormatName } from '~/utilities/rfc-validators.js'
import { DateTime } from 'luxon'
import { formatDatePublished } from '~/utilities/rfc-converters-utils.ts'

type Props = {
  rfcBucketHtmlDocument: RfcBucketHtmlDocument
  gotoErrata: () => void
  breadcrumbItems: BreadcrumbItem[]
  changeTab: (index: number) => void
  revealTocLink: (tocId: string) => void
}

const props = defineProps<Props>()

const handleContentClick = (event: MouseEvent) => {
  const tocId = getTocLinkBackTargetId(event)
  if (!tocId) {
    return
  }
  event.preventDefault()
  props.revealTocLink(tocId)
}

const isModalOpen = defineModel<boolean>('isModalOpen')

const uiSettingsStore = useUiSettingsStore()

const featureFlags = useFeatureFlags()

const isTextScaleActive = computed(() => props.rfcBucketHtmlDocument.documentHtmlType === 'xml2rfc')

const textSpacingSteps = computed(() => ({
  lineSpacing: uiSettingsStore.lineSpacingStep,
  letterSpacing: uiSettingsStore.letterSpacingStep,
  wordSpacing: uiSettingsStore.wordSpacingStep,
  paragraphSpacing: uiSettingsStore.paragraphSpacingStep
}))

const textSpacingAttrs = computed(() =>
  isTextScaleActive.value ? textSpacingAttributes(textSpacingSteps.value) : undefined
)

// Documents that are not xml2rfc keeps the line spacing WCAG requires as a minimum.
const textScaleClassList = computed(() =>
  isTextScaleActive.value
    ? [textSizeClasses(uiSettingsStore.textScale), textSpacingClasses(textSpacingSteps.value)]
    : 'sm:text-base leading-normal'
)

const RFC_LINK_FORCE_NOWRAP_MAXIMUM_CHARACTER_COUNT = 10

const rfcHtmlPojoRenderers: ElementRenderers = {
  ...defaultRenderer,
  a: (node, childrenForVue) => {
    const isRfcLink = parseMaybeRfcLink(node.attributes.href ?? '')

    if (!isRfcLink) {
      return h(
        AMaybeRFCLink,
        {
          href: '',
          ...node.attributes
        },
        () => childrenForVue
      )
    }

    const rfcLinkText = node.children.map(renderNodePojoToHtmlString).join('')
    const canPreventWrappingWithoutCausingLayoutProblems =
      rfcLinkText.length <= RFC_LINK_FORCE_NOWRAP_MAXIMUM_CHARACTER_COUNT

    return h(
      AMaybeRFCLink,
      {
        href: '',
        ...node.attributes,
        class: [node.attributes.class, canPreventWrappingWithoutCausingLayoutProblems ? 'whitespace-nowrap' : undefined]
          .filter(Boolean)
          .join(' ')
      },
      () => childrenForVue
    )
  },
  svg: (node, childrenForVue) =>
    h(
      node.nodeName,
      {
        ...node.attributes,
        class: `dark:contrast-125 dark:brightness-85 dark:invert ${node.attributes.class ?? ''}`
      },
      childrenForVue
    ),
  div: (node, childrenForVue) => {
    // The lang-* class sits on the wrapping div, not on the pre inside it.
    if (featureFlags.value.isAbnfDiagramsActive && node.attributes.class?.split(' ').includes('lang-abnf')) {
      const children = nodePojoWalker(node.children, (child) =>
        child.type === 'Element' && child.nodeName === 'pre'
          ? { ...child, attributes: { ...child.attributes, class: `${child.attributes.class ?? ''} lang-abnf` } }
          : child
      ).map((child) => renderNodePojo(child, rfcHtmlPojoRenderers))
      return h(node.nodeName, node.attributes, children)
    }
    return h(node.nodeName, node.attributes, childrenForVue)
  },
  pre: (node, childrenForVue) => {
    if (props.rfcBucketHtmlDocument.documentHtmlType === 'xml2rfc') {
      if (featureFlags.value.isAbnfDiagramsActive && node.attributes.class?.includes('lang-abnf')) {
        const abnfText = nodePojoToInnerText(node.children)
        return h(AbnfViewerAsync, { abnfText })
      }
    }
    return h(
      node.nodeName,
      {
        ...node.attributes,
        class: ` ${node.attributes?.class ?? ''}`
      },
      childrenForVue
    )
  },
  HorizontalScrollable: (node, childrenForVue) => {
    const {
      'data-component': _dataComponent,
      'data-copy-mode': dataCopyModeBoolString,
      class: classAttr,
      ...attributes
    } = node.attributes
    return h(
      HorizontalScrollable,
      {
        ...attributes,
        class: classAttr,
        copyMode: dataCopyModeBoolString === true.toString()
      },
      () => childrenForVue
    )
  },
  Placeholder: (node, childrenForVue) => {
    // FIXME: delete this case once the component is removed from the bucket
    console.warn('[rfc-info]', 'Found deprecated `Placeholder` component.')
    return h('div', node.attributes, () => childrenForVue)
  },
  PdfPages: (node) => {
    const children = nodePojoWalker(node.children, (n) => {
      if (n.type === 'Element' && n.nodeName.toLowerCase() === 'img') {
        n.attributes['class'] = 'w-full min-w-[425px] max-w-[1000px] dark:contrast-125 dark:brightness-85 dark:invert'
      }
      return n
    }).map((node) => renderNodePojo(node, rfcHtmlPojoRenderers))
    return h(PdfPages, node.attributes, () => children)
  }
}

const formattedPublished = computed(() => {
  if (!props.rfcBucketHtmlDocument.rfc.published) return
  const dt = DateTime.fromISO(props.rfcBucketHtmlDocument.rfc.published)
  return `${formatDatePublished(dt, true)}${FULLSTOP}${NONBREAKING_SPACE}${NONBREAKING_SPACE}`
})

const titleVNode = computed<VNode>(() => titleWithWordBreaks(props.rfcBucketHtmlDocument.rfc.title))

const enrichedDocument = computed<VNode>(() =>
  renderDocumentPojo(props.rfcBucketHtmlDocument.documentHtmlObj, rfcHtmlPojoRenderers)
)

const maxPreformattedLineLength = computed(() => props.rfcBucketHtmlDocument.maxPreformattedLineLength.max)

const isAprilFool = computed(() => isAprilFoolsRfc(props.rfcBucketHtmlDocument.rfc))

const obsoleted_by = computed(() => {
  return props.rfcBucketHtmlDocument.rfc.obsoleted_by?.toSorted((a, b) => a.number - b.number)
})

const updated_by = computed(() => {
  return props.rfcBucketHtmlDocument.rfc.updated_by?.toSorted((a, b) => a.number - b.number)
})

const formatsPojo = computed((): DocumentPojo => {
  const rfcNumber = props.rfcBucketHtmlDocument.rfc.number
  const formats = props.rfcBucketHtmlDocument.rfc.formats
  if (formats.length === 0) return []

  const LINK_CLASS = `${ANCHOR_COLOR_TAILWIND_STYLE} cursor-pointer no-underline hover:underline focus:underline`

  const friendlyFormatName = (format: RfcCommonFormatName): string => {
    switch (format) {
      case 'html':
        return 'Compact HTML'
      case 'txt':
        return 'Plain Text'
    }
    return format.toUpperCase()
  }

  const preferredFormatsOrder: RfcCommonFormatName[] = [
    'txt',
    'html',
    'pdf',
    'ps'
    // 'xml',
    // 'json',
    // 'notprepped'
  ]

  const sortedFormats: RfcCommon['formats'] = preferredFormatsOrder
    .map((preferredFormat): RfcCommon['formats'][number] | undefined =>
      formats.find((format) => format.format === preferredFormat)
    )
    .filter((val) => !!val)

  return [
    {
      type: 'Element',
      nodeName: 'ul',
      attributes: { class: 'inline' },
      children: sortedFormats.map(({ format }, index) => ({
        type: 'Element' as const,
        nodeName: 'li',
        attributes: { class: 'inline' },
        children: [
          {
            type: 'Element' as const,
            // This needs to be <a> not <Anchor> because the path is outside the Nuxt app
            // (served direct from blob storage) but is on the same domain
            nodeName: 'a',
            attributes: {
              href: rfcFormatPathBuilder(`rfc${rfcNumber}`, format),
              class: LINK_CLASS
            },
            children: [{ type: 'Text' as const, textContent: friendlyFormatName(format) }]
          },
          { type: 'Text' as const, textContent: index < sortedFormats.length - 1 ? `${COMMA}${SPACE}` : '' }
        ]
      }))
    }
  ]
})
</script>

<style lang="postcss">
/** Note that this is postcss so we can use @nested-import */

.rfc-content {
  --layout-bleed-left: 0px;
  --layout-bleed-right: 0px;

  ol {
    /** don't use `all: revert` on ordered list `<ol>` because Firefox will reset CSS counter-reset, discarding start=offset attribute, causing bugs in lists like https://github.com/ietf-tools/red/issues/554 */
    list-style: revert;
    margin: revert;
    padding: revert;
  }
  ul {
    /*
     revert some tailwind reset styles because the imported CSS expect different defaults */
    all: revert;
  }

  .toc-link-back {
    opacity: 0;
    user-select: none;
    font-size: var(--text-base);

    &:hover,
    &:focus {
      opacity: 1;
    }
  }

  pre .hide-in-preformatted-text {
    /* The touch-based UX for RFCRouterLink inserts buttons after RFC links which
       breaks <pre> layout so we hide the buttons in <pre> sections.
       The pointer-based UX still works, as does the touch-based UX in non-<pre>
       sections. Arguably we could position:absolute them to pull them out of the
       layout flow, and then only reveal them to keyboard users, but that hasn't
       been done yet.
    */
    display: none;
  }
}

/* At the top level because an at-rule can't be nested inside the scope below, where it would be dropped. */
@property --rfc-layout-width {
  syntax: '<length>';
  inherits: true;
  initial-value: 0px;
}

.rfc-content-type-xml2rfc {
  /* Using postcss-nested-import to scope these imported styles,
     so that we can scope/sandbox CSS styles so CSS selectors don't leak out and affect the rest of the page,
     to reduce maintenance burden.
  */
  @nested-import "../assets/css/xml2rfc.css";
  @nested-import "../assets/css/xml2rfc-text-spacing.generated.css";
}

html.dark .rfc-content-type-xml2rfc {
  @nested-import "../assets/css/xml2rfc-darkmode-patches.css";
}

.rfc-content-type-plaintext {
  /** container used to scale `font-size` with units like `cqi`
      https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries
  */
  padding-left: var(--layout-bleed-left);
  padding-right: var(--layout-bleed-right);
  margin-left: calc(var(--spacing) * 2);
  container-type: inline-size;
  --preformatted-max-line-length: v-bind(maxPreformattedLineLength);

  @nested-import "../assets/css/rfc-plaintext.css";
}

html.dark .rfc-content-type-plaintext {
  @nested-import "../assets/css/rfc-plaintext-darkmode-patches.css";
}

.rfc-content-padding-left {
  padding-left: var(--layout-bleed-left, 10px);
}

.rfc-content-padding-right {
  padding-right: var(--layout-bleed-right, 10px);
}
</style>
