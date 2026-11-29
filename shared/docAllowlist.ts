const OFFICIAL_HOSTS = [
  'cassandra.apache.org',
  'kafka.apache.org',
  'spark.apache.org',
  'zookeeper.apache.org',
  'hadoop.apache.org',
  'developer.mozilla.org',
  'docs.python.org',
  'nodejs.org',
  'react.dev',
  'go.dev',
  'doc.rust-lang.org',
  'kubernetes.io',
  'docs.docker.com',
  'git-scm.com',
  'postgresql.org',
  'dev.mysql.com',
  'redis.io',
  'mongodb.com',
  'raft.github.io',
  'docs.aws.amazon.com',
  'learn.microsoft.com',
  'cloud.google.com',
  'datatracker.ietf.org',
  'rfc-editor.org',
  'w3.org',
  'tc39.es',
  'typescriptlang.org',
  'docs.oracle.com',
  'elastic.co',
  'prometheus.io',
  'nginx.org',
  'sqlite.org',
]

export function isOfficialDoc(href: string): boolean {
  let host: string
  try {
    const url = new URL(href)
    if (url.protocol !== 'https:') return false
    host = url.hostname.toLowerCase()
  } catch {
    return false
  }
  return OFFICIAL_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`))
}
