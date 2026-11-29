/**
 * Static URL origins and paths.
 *
 * Dependency-free on purpose: a module that needs only a path constant (`url-searchv2.ts` for one)
 * can import this without `url.ts`'s builders and predicates, which is what keeps those two out of
 * a cycle. `url.ts` re-exports all of it.
 */

import type { ValidHrefs } from './url'

export const RFC_EDITOR_PRODUCTION_ORIGIN = 'https://www.rfc-editor.org'
export const IETF_URL_ORIGIN = 'https://www.ietf.org'
export const IRTF_URL_ORIGIN = 'https://www.irtf.org'
export const IAB_URL_ORIGIN = 'https://www.iab.org'
export const INTERNET_SOCIETY_URL_ORIGIN = 'https://www.internetsociety.org'
export const INTERNET_DRAFT_AUTHOR_RESOURCES_URL_ORIGIN = 'https://authors.ietf.org'
export const IETF_ACCOUNT_URL_ORIGIN = 'https://account.ietf.org'
export const IETF_PRIVACY_STATEMENT_URL = 'https://www.ietf.org/privacy-statement/'
export const GITHUB_RFC_EDITOR_RFC_SUBJECT_TAGS_ISSUES_NEW_URL =
  'https://github.com/rfc-editor/rfc-subject-tags/issues/new/choose'
export const DATATRACKER_IESG_STATEMENT_NON_WORKING_GROUP_URL =
  'https://datatracker.ietf.org/doc/statement-iesg-guidance-on-area-director-sponsoring-of-documents/'

export const RFC_EDITOR_EMAIL = 'rfc-editor@rfc-editor.org'
export const RFC_EDITOR_MAILTO = `mailto:${RFC_EDITOR_EMAIL}` as const

export const INTERNET_DRAFT_AUTHOR_RESOURCES_RFC_PUBLICATION_PROCESS_URL = `${INTERNET_DRAFT_AUTHOR_RESOURCES_URL_ORIGIN}/rfc-publication-process`

export const HOME_PATH = '/'
export const CONTACT_PATH = '/about/contact/'
export const SEARCH_PATH = '/search/'
export const SUBJECTS_PATH = '/subjects/'
export const AFTER_LOGIN_PATH = '/after-login/'
export const LOGIN_PATH = '/login/'
export const SURVEY_PATH = '/survey/'

/**
 * Names the filter on /subjects/, which is applied in the browser and nowhere else: the worker
 * strips the query string from anything it fetches from Nuxt, so this reaches a server render only
 * in development. It is in the URL so that a filtered view can be linked and stepped back out of.
 */
export const SUBJECTS_QUERY_PARAM = 'q'

export const RFC_INDEX_PATH = '/rfc-index/'
export const BCP_INDEX_PATH = '/bcp-index/'
export const STD_INDEX_PATH = '/std-index/'
export const MY_ACCOUNT_HOME_PATH = '/my/'

export const API_HOMEPAGE_LATEST_PATH = `/api/v1/homepage-latest.json`
export const API_RFC_MINI_INDEX_PATH = `/api/v1/rfc-mini-index.json`
export const API_BCP_INDEX_PATH = `/api/v1/bcp-index.json`
export const API_STD_INDEX_PATH = `/api/v1/std-index.json`

/** Reef's published subject vocabulary — see ~/utilities/reef-precomputed. */
export const API_REEF_SUBJECTS_INDEX_PATH = `/api/v1/subjects.json`

/** Every published survey, of either visibility — see ~/utilities/reef-precomputed. */
export const API_REEF_SURVEYS_PUBLISHED_PATH = `/api/v1/surveys/published.json`

export const API_NO_JS_SERVER_SEARCH_PATH = `/api/v1/search/`

export const RFC_INDEX_XML_PATH = '/rfc-index.xml'
export const REPORTS_CURRENT_QUEUE_STATS_TXT_PATH = '/reports/CurrQstats.txt'

export const RSS_PATH = '/rfcrss.xml'
export const ATOM_PATH = '/rfcatom.xml'

export const IN_NOTES_BCP_REF_TXT = '/in-notes/bcp-ref.txt'
export const IN_NOTES_RFC_REF_TXT = '/in-notes/rfc-ref.txt'
export const IN_NOTES_STD_REF_TXT = '/in-notes/std-ref.txt'

export const NEVER_ISSUED_PATH = '/never-issued/'
export const ALL_CLUSTERS_PATH = '/all_clusters/'
export const STATUS_CHANGES_PATH = '/status-changes/'

export const INDEPENDENT_SUBMISSIONS_URL = '/authors/rfc-independent-submissions/' satisfies ValidHrefs

/** Prefix for blobstore-served RFC documents, which are outside Nuxt's routing. */
export const RFC_BLOBSTORE_PREFIX = '/rfc/'

export const FIXME_IEN_INDEX_PATH = '/ien/ien-index/'
export const FIXME_REPORTS_SUBPUB_STATS_PATH = '/reports/subpub_stats/'
export const FIXME_RFCS_PER_YEAR_PATH = '/rfcs-per-year/'
export const FIXME_ERRATA_DEFINITIONS_PATH = '/errata-definitions/'
export const FIXME_INNOTES_PRERELEASE_PATH = '/in-notes/prerelease/'

export const SET_PATH = '/set/'

/**
 * URLs to decide upon.
 * Eventually these might be wrong but we'll temporarily add them to VALID_HREFS
 */
export const FIXME_URLS = [
  FIXME_IEN_INDEX_PATH,
  FIXME_REPORTS_SUBPUB_STATS_PATH,
  FIXME_RFCS_PER_YEAR_PATH,
  FIXME_ERRATA_DEFINITIONS_PATH,
  FIXME_INNOTES_PRERELEASE_PATH
] as const
