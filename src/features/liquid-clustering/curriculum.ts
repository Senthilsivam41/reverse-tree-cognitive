import type { Check } from '../../../shared/topicSchema'

export const LIQUID_PATH = '/walkthrough/liquid-clustering'
export const LIQUID_TITLE = 'Liquid Clustering in Delta Lake'

export function question(prompt: string, choices: string[], answer: number, explain: string): Extract<Check, { kind: 'single' }> {
  return { kind: 'single', prompt, choices: choices.map((label, id) => ({ id: String(id), label })), answer: String(answer), explain }
}

export const LIQUID_TOPICS = [
  {
    id: 'why', title: 'Why use liquid clustering?', label: 'File layout',
    reading: 'A customer lookup can return a few rows and still open most of a table’s files. When nearby customer IDs land in the same files, Delta can use file statistics to skip files that cannot contain the customer. The qualifying rows stay the same. The layout changes how much data the query has to read.',
    source: 'https://docs.delta.io/delta-clustering/',
    read: question('A lookup returns the same rows after clustering. What can make it faster?',
      ['Delta returns fewer qualifying rows.', 'File statistics rule out more files.', 'Delta changes the customer IDs.'], 1,
      'Clustering can reduce the number of files the reader has to open.'),
    recall: [
      question('What does liquid clustering change?', ['The grouping of rows in files', 'The logical rows in the table', 'The meaning of the filter'], 0,
        'Clustering changes physical file layout. The query returns the same rows.'),
      question('Which workload can benefit most from file skipping?', ['A full export', 'A selective lookup', 'Reading the table schema'], 1,
        'A selective lookup can often eliminate whole files before reading rows.'),
    ],
    challenge: 'A customer lookup falls from 20 candidate files to 3. A full export considers 24 files in both layouts. Assess the change before choosing a layout.',
    reuse: [
      question('Which workload benefits from skipping more files?', ['The full export', 'Both equally', 'The customer lookup'], 2, 'The lookup considers 17 fewer files.'),
      question('How many candidate files does the export still consider?', ['3', '24', '20'], 1, 'The export still considers all 24 files.'),
      question('What would you measure before changing the layout?', ['Files and bytes read for representative queries, plus rewrite work', 'Only the number of rows returned', 'Only the number of table columns'], 0, 'Measure the query benefit and the cost of maintaining the layout.'),
    ],
  },
  {
    id: 'statistics', title: 'Where do min and max come from?', label: 'Per-file statistics',
    reading: 'For a column with statistics, the writer can record the lower and upper values for each file in the file’s add.stats action in the Delta log. A filter can eliminate a file when its bounds rule out the requested value. A value within the bounds identifies a candidate file. The reader still checks the individual rows for a match.',
    source: 'https://github.com/delta-io/delta/blob/master/PROTOCOL.md#per-file-statistics',
    read: question('For customer_id = 42, what does a file range of 7–91 tell you?', ['Skip the file.', 'It definitely contains 42.', 'Keep it as a candidate.'], 2,
      '42 is inside the range, so the bounds cannot rule out the file.'),
    recall: [
      question('Where do the file bounds come from?', ['The clustering column names', 'The column values written to that file', 'The last query’s results'], 1,
        'Delta tracks lower and upper bounds for a file’s column values.'),
      question('Where can Delta record the file’s minValues and maxValues?', ['The table name', 'The query history', 'The file’s add.stats in the Delta log'], 2,
        'The Delta log can carry per-file statistics in its add actions.'),
    ],
    challenge: 'Each file shows its smallest and largest customer ID. Pick every file whose range includes 42, then check your prediction.',
    reuse: [question('File B contains 7 and 91. Why did its bounds keep it as a candidate?', ['It contains a matching row.', '42 falls between its bounds.', 'It is partitioned by 42.'], 1,
      'Min and max summarize the range. A value inside the range may still be absent.')],
  },
  {
    id: 'uuids', title: 'Do random UUIDs make min/max useless?', label: 'UUID ordering',
    reading: 'Random UUIDs can give files wide, overlapping ranges if writes scatter IDs across files. Clustering by UUID can group nearby values so fewer file ranges overlap a lookup. UUIDv7 stores a timestamp first. UUIDv1 written as text starts with the low timestamp bits, so its string order can wrap. A filter on event_time can use statistics for event_time directly.',
    source: 'https://www.rfc-editor.org/rfc/rfc9562.html#section-5',
    read: question('Why might a random mix of UUIDs in every file lead to weak skipping?', ['Many file ranges overlap.', 'Each UUID points straight to a file.', 'Min/max requires primary keys.'], 0,
      'Random distribution can produce broad, overlapping ranges before clustering.'),
    recall: [
      question('How can a UUIDv4 layout improve skipping?', ['Make every UUID a partition.', 'Group nearby UUID values in files.', 'Replace UUIDs with timestamps.'], 1,
        'Grouping the existing values can narrow the file ranges.'),
      question('Which UUID format starts with a Unix timestamp?', ['UUIDv1', 'UUIDv4', 'UUIDv7'], 2,
        'UUIDv7 puts the timestamp in the leading bits.'),
    ],
    challenge: 'Support looks up one random customer ID. Analytics filters on event time. Choose what to test for each workload.',
    reuse: [
      question('Which key would you test for support lookups?', ['customer_id', 'event_time', 'country'], 0, 'The support workload filters directly on customer_id.'),
      question('Which key would you test for time-range analytics?', ['customer_id', 'country', 'event_time'], 2, 'The analytics predicate uses event_time.'),
      question('How would you compare the layouts?', ['Count distinct UUIDs.', 'Run representative filters on the same rows and compare files or bytes read.', 'Use different datasets for each layout.'], 1,
        'Keeping rows and filters comparable isolates what the layout changes.'),
    ],
  },
  {
    id: 'hive', title: 'How is this different from Hive?', label: 'Hive partitions and buckets',
    reading: 'Hive-style date partitions put each date in a separate directory. A date filter can eliminate whole directories. Bucketing can put each customer in a fixed hash bucket within a date. If the engine uses bucket pruning, a customer lookup can eliminate other buckets. A dynamically inserted partition uses the date from each input row. A static insert supplies the date.',
    source: 'https://hive.apache.org/docs/latest/language/languagemanual-ddl/#partitioned-tables',
    read: question('Hive is partitioned by date. The query supplies only a customer ID. Which dates can partition pruning eliminate?', ['Every day except today', 'Every directory without the ID in its name', 'No date based on that filter alone'], 2,
      'Date partition pruning needs information that rules out a date.'),
    recall: [
      question('How does Hive choose a customer bucket?', ['Hash the bucket key into a fixed number of groups.', 'Compare the customer to a file’s min and max.', 'Create a directory for each UUID.'], 0,
        'Hive hashes the bucket key. Many values can map to one bucket.'),
      question('Where does a dynamic partition insert get its partition value?', ['From the previous query', 'From each input row', 'From a fixed literal in the insert'], 1,
        'Dynamic partition values come from input rows. A static insert supplies the value explicitly.'),
    ],
    challenge: 'Three days have four files each. In the bucketed fixture, the lookup maps to bucket 3, each day has one file per bucket, and bucket pruning is enabled. Predict candidates with and without the date filter for both layouts.',
    reuse: [question('When can a date filter rule out the only remaining customer-clustered Delta candidate?', ['Whenever a date filter is present', 'When its date statistics rule out the selected date', 'When its bucket number differs from the date'], 1,
      'A Delta file can be skipped when the date bounds exclude the requested day.')],
  },
  {
    id: 'optimize', title: 'What does OPTIMIZE change?', label: 'File rewrites',
    reading: 'OPTIMIZE can rewrite selected files according to the clustering keys. A rewrite records remove actions for the old files and add actions with replacement file statistics, and the logical rows stay the same. Changing the clustering key updates the configuration. In supported Delta Lake versions, OPTIMIZE FULL can recluster existing files using the new keys.',
    source: 'https://docs.delta.io/delta-clustering/#how-to-trigger-clustering',
    read: question('What changes after a clustering rewrite?', ['The physical files and their statistics', 'Every rewritten customer ID', 'The meaning of the query'], 0,
      'The replacement files can narrow the ranges without changing the logical rows.'),
    recall: [
      question('What does dataChange: false mean in a rewrite commit?', ['The operation created a new customer.', 'The same rows were rearranged, or statistics changed.', 'The operation failed to commit.'], 1,
        'A file action marked dataChange: false preserves the logical data.'),
      question('Which command can recluster existing data using new keys in Delta Lake 3.3 and above?', ['VACUUM', 'DESCRIBE DETAIL', 'OPTIMIZE FULL'], 2,
        'OPTIMIZE FULL can recluster older data as needed.'),
    ],
    challenge: 'Predict which files a lookup for UUID 7a… considers in three layouts. The example uses two-character UUID prefixes as its comparison values.',
    reuse: [question('Why can the customer lookup consider fewer files after a customer-key rewrite?', ['The customer ID changes.', 'The file ranges overlap the lookup less.', 'The query unloads rows from the table.'], 1,
      'Clustering by customer can tighten the ranges used by its filter.')],
  },
] as const

export type LiquidTopic = (typeof LIQUID_TOPICS)[number]
export type LiquidTopicId = LiquidTopic['id']

export function liquidTopic(id: string) {
  return LIQUID_TOPICS.find((topic) => topic.id === id)
}

export const DEFAULT_QUESTIONS = [
  { id: 'intro', prompt: 'Why does liquid clustering help this lookup?', reply: 'The events table can return the same rows while opening fewer files. Clustering changes where the rows live, so file statistics can rule out more candidates.', links: ['why', 'statistics', 'optimize'] },
  { id: 'partitioning', prompt: 'Is this the same as partitioning?', reply: 'Hive eliminates directories by partition value and can use hash buckets within a day. Delta can eliminate individual files by comparing filter values to file bounds.', links: ['hive', 'statistics'] },
  { id: 'random', prompt: 'What if customer IDs are random UUIDs?', reply: 'A random mix can make each file’s bounds wide. Grouping nearby UUID values makes more ranges miss the lookup. The effect depends on which column the query filters.', links: ['uuids', 'statistics', 'optimize'] },
  { id: 'rewrite', prompt: 'What does OPTIMIZE change?', reply: 'Delta adds replacement files with new statistics and removes the old files from the new snapshot. The logical rows stay the same.', links: ['optimize', 'statistics'] },
  { id: 'bounds', prompt: 'How does Delta decide which files to read?', reply: 'Delta compares the filter with file min/max. A value outside the range lets Delta skip the file. Inside the range, the file stays a candidate.', links: ['statistics', 'uuids'] },
  { id: 'next', prompt: 'What could I explore next?', reply: 'Start with one query and predict which files it can skip. From there, follow UUID ordering, Hive’s directory and bucket layout, or the rewrite that changes the ranges.', links: ['statistics', 'hive', 'optimize'] },
] as const

export function seededQuestion(input: string) {
  const question = input.toLowerCase().replace(/[?.!]+$/, '').trim()
  const exact = DEFAULT_QUESTIONS.find(({ prompt }) => prompt.toLowerCase().replace(/\?$/, '') === question)
  if (exact) return exact
  if (/^(is this (the same as )?partitioning|why use liquid clustering)$/.test(question)) {
    return question.startsWith('is') ? DEFAULT_QUESTIONS[1] : DEFAULT_QUESTIONS[0]
  }
  if (/\bpartition\w*\b/.test(question) && /\b(events? table|hive|same as)\b/.test(question)) return DEFAULT_QUESTIONS[1]
  if (/\b(random\w*|v4)\b/.test(question) && /\buuid\w*\b/.test(question) && /\b(files?|lookup|ids?)\b/.test(question)) {
    return DEFAULT_QUESTIONS[2]
  }
  if (/^(what does optimize change|what happens during a rewrite)$/.test(question)) return DEFAULT_QUESTIONS[3]
  if (/^(why does this query read so many files|how does file skipping work)$/.test(question)) return DEFAULT_QUESTIONS[4]
  return undefined
}
