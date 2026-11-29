import { describe, expect, it } from 'vitest'
import { assessSchema } from './schemaCheck'

describe('assessSchema', () => {
  it('flags a channel-only partition as unbounded', () => {
    const verdict = assessSchema(`CREATE TABLE messages (
      channel_id bigint, message_id bigint, content text,
      PRIMARY KEY (channel_id, message_id)
    );`)
    expect(verdict.ok).toBe(false)
    if (!verdict.ok) {
      expect(verdict.code).toBe('unbounded')
      expect(verdict.reviewNodeId).toBe('consistent-hashing')
    }
  })

  it('accepts a time bucket in the partition key', () => {
    const verdict = assessSchema(`CREATE TABLE messages (
      channel_id bigint, bucket int, message_id bigint, content text,
      PRIMARY KEY ((channel_id, bucket), message_id)
    ) WITH CLUSTERING ORDER BY (message_id DESC);`)
    expect(verdict.ok).toBe(true)
    if (verdict.ok) expect(verdict.descending).toBe(true)
  })

  it('rejects a bucket that is only a clustering column', () => {
    const verdict = assessSchema('PRIMARY KEY (channel_id, bucket, message_id)')
    expect(verdict.ok).toBe(false)
    if (!verdict.ok) expect(verdict.code).toBe('unbounded')
  })

  it('rejects message_id inside the partition key', () => {
    const verdict = assessSchema('PRIMARY KEY ((channel_id, message_id))')
    expect(verdict.ok).toBe(false)
    if (!verdict.ok) expect(verdict.code).toBe('scatter')
  })
})
