import { describe, expect, it } from 'vitest'
import { INDEPENDENT_STREAM_NAME, isIndependentStreamName } from '~/utilities/rfc-stream-message'

describe('isIndependentStreamName', () => {
  it.each(['ISE', 'ise', 'Independent', 'INDEPENDENT', 'Independent Submission'])('matches %s', (name) => {
    expect(isIndependentStreamName(name)).toBe(true)
  })
  it.each(['IETF', 'IAB', 'IRTF', 'Editorial', 'Legacy'])('does not match %s', (name) => {
    expect(isIndependentStreamName(name)).toBe(false)
  })
  it('names the stream', () => {
    expect(INDEPENDENT_STREAM_NAME).toBe('Independent Stream')
  })
})
