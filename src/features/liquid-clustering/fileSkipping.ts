export type FileFixture = {
  id: string
  date?: string
  bucket?: number
  bounds?: readonly [string, string]
  values?: readonly number[]
}

export type ScanCase = {
  id: string
  label: string
  customer: string
  files: readonly FileFixture[]
  date?: string
  bucket?: number
  max: number
}

const dates = ['2026-12-03', '2026-12-04', '2026-12-05']
const hiveFiles = dates.flatMap((date) =>
  [0, 1, 2, 3].map((bucket) => ({ id: `${date.slice(-2)}-${bucket}`, date, bucket })),
)

function hiveCase(id: string, label: string, date?: string, bucket?: number): ScanCase {
  return { id, label, date, bucket, files: hiveFiles, customer: '7a', max: 1 }
}

function ranges(id: string, label: string, bounds: (readonly [string, string])[]): ScanCase {
  return { id, label, customer: '7a', max: 1, files: bounds.map((range, index) => ({ id: 'ABC'[index], bounds: range })) }
}

export const FILE_LABS: Readonly<Partial<Record<string, readonly ScanCase[]>>> = {
  statistics: [{
    id: 'bounds', label: 'Customer 42', customer: '42', max: 3,
    files: [
      { id: 'A', bounds: ['03', '20'], values: [3, 11, 20] },
      { id: 'B', bounds: ['07', '91'], values: [7, 91] },
      { id: 'C', bounds: ['40', '45'], values: [40, 42, 45] },
    ],
  }],
  hive: [
    hiveCase('date-all', 'Date partitions · all days'),
    hiveCase('bucket-all', 'Date and bucket · all days', undefined, 3),
    hiveCase('date-one', 'Date partitions · Dec 5', dates[2]),
    hiveCase('bucket-one', 'Date and bucket · Dec 5', dates[2], 3),
  ],
  optimize: [
    ranges('before', 'Before the rewrite', [['03', 'f9'], ['11', 'd5'], ['08', '97']]),
    ranges('customer', 'Clustered by customer', [['03', '24'], ['39', '61'], ['7a', 'f9']]),
    ranges('time', 'Clustered by event time', [['03', 'e0'], ['14', 'fe'], ['08', 'a0']]),
  ],
}

export function fileDecision(file: FileFixture, scenario: ScanCase): { candidate: boolean; reason: string } {
  if (scenario.date && file.date !== scenario.date) return { candidate: false, reason: 'Outside the selected date.' }
  if (scenario.bucket !== undefined && file.bucket !== scenario.bucket) {
    return { candidate: false, reason: 'The UUID hashes to bucket 3.' }
  }
  if (file.bounds) {
    const [min, max] = file.bounds
    if (scenario.customer < min || scenario.customer > max) return { candidate: false, reason: 'Outside the file bounds.' }
    return { candidate: true, reason: 'The bounds include the lookup value.' }
  }
  return { candidate: true, reason: scenario.bucket === undefined ? 'In a selected date partition.' : 'In customer bucket 3.' }
}

export function assessPrediction(scenario: ScanCase, selected: readonly string[]) {
  const considered = scenario.files.map((file) => ({ file, ...fileDecision(file, scenario) }))
  const candidates = considered.filter(({ candidate }) => candidate).length
  const correctFiles = considered.filter(({ file, candidate }) => selected.includes(file.id) === candidate).length
  const score = scenario.max === 1 ? Number(correctFiles === considered.length) : correctFiles
  return { considered, candidates, correctFiles, score }
}
