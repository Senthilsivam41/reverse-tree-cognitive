export type SchemaIssueCode =
  | 'unbounded'
  | 'scatter'
  | 'wrong-split'
  | 'no-order'
  | 'missing'
  | 'unreadable'

export type SchemaVerdict =
  | { ok: true; detail: string; descending: boolean }
  | {
      ok: false
      code: SchemaIssueCode
      title: string
      body: string
      reviewNodeId: string | null
    }

export const STARTER_SCHEMA = `CREATE TABLE messages (
  channel_id bigint,
  message_id bigint,
  content text,
  PRIMARY KEY (channel_id, message_id)
);`

const BUCKET_NAMES = new Set(['day', 'month', 'hour', 'week', 'window', 'date'])

function stripComments(sql: string): string {
  return sql.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ')
}

function extractPrimaryKey(sql: string): string | null {
  const lower = sql.toLowerCase()
  const at = lower.indexOf('primary key')
  if (at < 0) return null
  const start = sql.indexOf('(', at)
  if (start < 0) return null
  let depth = 0
  for (let index = start; index < sql.length; index += 1) {
    const char = sql[index]
    if (char === '(') depth += 1
    else if (char === ')') {
      depth -= 1
      if (depth === 0) return sql.slice(start + 1, index)
    }
  }
  return null
}

function idents(value: string): string[] {
  return value
    .toLowerCase()
    .split(',')
    .map((part) => part.trim().replace(/[^a-z0-9_]/g, ''))
    .filter((part) => part.length > 0)
}

function splitKey(inner: string): { partition: string[]; clustering: string[] } {
  const trimmed = inner.trim()
  if (trimmed.startsWith('(')) {
    let depth = 0
    for (let index = 0; index < trimmed.length; index += 1) {
      const char = trimmed[index]
      if (char === '(') depth += 1
      else if (char === ')') {
        depth -= 1
        if (depth === 0) {
          const partition = trimmed.slice(1, index)
          const rest = trimmed.slice(index + 1).replace(/^[\s,]+/, '')
          return { partition: idents(partition), clustering: idents(rest) }
        }
      }
    }
  }
  const parts = idents(trimmed)
  return { partition: parts.slice(0, 1), clustering: parts.slice(1) }
}

function isBucket(name: string): boolean {
  return name.includes('bucket') || BUCKET_NAMES.has(name)
}

function fail(
  code: SchemaIssueCode,
  title: string,
  body: string,
  reviewNodeId: string | null,
): SchemaVerdict {
  return { ok: false, code, title, body, reviewNodeId }
}

export function assessSchema(cql: string): SchemaVerdict {
  const cleaned = stripComments(cql)
  const inner = extractPrimaryKey(cleaned)
  if (!inner) {
    return fail(
      'missing',
      'No primary key',
      'Add a PRIMARY KEY. The partition key is what the ring hashes, and the clustering columns are the order inside that partition.',
      null,
    )
  }

  const { partition, clustering } = splitKey(inner)
  if (partition.length === 0) {
    return fail(
      'unreadable',
      'Primary key could not be read',
      'Use PRIMARY KEY ((channel_id, bucket), message_id), with the partition columns grouped in the inner parentheses.',
      null,
    )
  }

  const channelInPartition = partition.includes('channel_id')
  const messageInPartition = partition.includes('message_id')
  const messageInClustering = clustering.includes('message_id')
  const buckets = partition.filter((column) => column !== 'channel_id' && isBucket(column))
  const other = partition.filter(
    (column) => column !== 'channel_id' && column !== 'message_id' && !isBucket(column),
  )
  const descending = /clustering\s+order\s+by\s*\(\s*message_id\s+desc\b/.test(cleaned.toLowerCase())

  if (messageInPartition) {
    return fail(
      'scatter',
      'One partition per message',
      'message_id is inside the partition key, so each message lands on its own token. A channel read would then touch many nodes. Keep message_id as a clustering column and bound the partition with a time bucket.',
      'consistent-hashing',
    )
  }

  if (channelInPartition && partition.length === 1) {
    const bucketClustered = clustering.some((column) => isBucket(column))
    const body = bucketClustered
      ? 'The bucket column is only clustering, so it does not split the partition. An active channel still grows on a single ring token. Group the bucket into the partition key: PRIMARY KEY ((channel_id, bucket), message_id).'
      : 'channel_id alone is the partition key. An active channel grows without a bound, and that whole history sits on one token range.'
    return fail('unbounded', 'Unbounded partition risk', body, 'consistent-hashing')
  }

  if (channelInPartition && buckets.length > 0 && messageInClustering) {
    const orderNote = descending
      ? ' message_id descending puts the latest rows first in the bucket.'
      : ' Add CLUSTERING ORDER BY (message_id DESC) so the latest 50 are the first rows in the bucket.'
    return {
      ok: true,
      descending,
      detail: `The partition key is channel_id plus a time bucket, and message_id clusters inside it. One read stays on one token range, and no ring node holds the channel's entire history.${orderNote}`,
    }
  }

  if (channelInPartition && buckets.length > 0 && !messageInClustering) {
    return fail(
      'no-order',
      'No message order inside the bucket',
      'The partition is bounded. message_id still needs to be a clustering column so the latest messages have an order inside that bucket.',
      null,
    )
  }

  if (channelInPartition && other.length > 0) {
    return fail(
      'wrong-split',
      'The split does not match the read',
      `The extra partition column is ${other.join(', ')}. Readers ask for the latest messages in a channel, so the extra key should be a time bucket shared by that read, not a different entity.`,
      'consistent-hashing',
    )
  }

  return fail(
    'unreadable',
    'channel_id is missing from the partition key',
    'The read is always the latest messages for a channel. channel_id has to be part of the partition key, next to a time bucket.',
    'consistent-hashing',
  )
}
