import type { Analogy, TopicTree } from '../../shared/topicSchema'

const DYNAMO = 'https://cassandra.apache.org/doc/latest/cassandra/architecture/dynamo.html'
const STORAGE = 'https://cassandra.apache.org/doc/latest/cassandra/architecture/storage-engine.html'
const MODELING =
  'https://cassandra.apache.org/doc/latest/cassandra/developing/data-modeling/data-modeling_refining.html'

export const CASSANDRA: TopicTree = {
  id: 'apache-cassandra',
  source: 'curated',
  figureKey: 'leader-bottleneck',
  title: 'Apache Cassandra',
  hook: 'How do you handle petabyte-scale writes with no single point of failure?',
  problem:
    "A leader that accepts every write becomes the stall point. Followers wait on promotion, and that wait is downtime. Cassandra takes Dynamo's masterless ring and Bigtable's LSM storage so a write does not depend on one process.",
  objectives: [
    'Analyze how a peer-to-peer ring distributes data.',
    'Tune availability against consistency.',
    'Design a query-driven schema for a high-throughput app.',
  ],
  nodes: [
    {
      id: 'cassandra',
      primitiveKey: 'apache-cassandra',
      layer: 'root',
      title: 'Apache Cassandra',
      subtitle: 'Query-driven data modeling',
      minutes: 40,
      lesson: {
        bloom: 'Create',
        why: 'Cassandra tables are designed from the reads, not from the entities. The partition key is hashed onto the ring, so it decides which replicas hold the rows. Everything in one partition lives on one replica set, which makes a single-partition read fast and an unbounded partition a hot spot. Query-driven modeling means: name the read, pick a partition key that keeps that read on one partition, keep that partition bounded, and use clustering columns for order inside it.',
        steps: [
          'Write the read the app performs most.',
          'Choose a partition key that keeps that read on one partition.',
          'Bound the partition and order rows with clustering columns.',
        ],
        hints: [
          'If a partition can grow forever, add a column to the partition key that splits it by time.',
          'Clustering order decides which rows come first inside a partition.',
        ],
        docs: [{ href: MODELING, label: 'Apache Cassandra: partition sizing and bucketing', verified: true }],
        check: {
          kind: 'single',
          prompt: 'Where does Cassandra data modeling start?',
          choices: [
            { id: 'entities', label: 'From the entities and their relationships, normalized first.' },
            { id: 'queries', label: 'From the queries the application will run.' },
            { id: 'indexes', label: 'From the secondary indexes you plan to add.' },
          ],
          answer: 'queries',
          explain: 'Tables are shaped around each read. Joins are not available, so data is denormalized per query.',
        },
        recall: [
          {
            kind: 'single',
            prompt: 'What does the partition key decide?',
            choices: [
              { id: 'order', label: 'The sort order of rows inside a partition.' },
              { id: 'placement', label: 'Which token range, and so which replicas, hold the rows.' },
              { id: 'ttl', label: 'How long rows live before expiry.' },
            ],
            answer: 'placement',
            explain: 'The partition key is hashed to a token. The token decides the replica set. Clustering columns decide the order.',
          },
          {
            kind: 'single',
            prompt: 'Why should a partition stay bounded?',
            choices: [
              { id: 'one-replica-set', label: 'A partition lives on one replica set, so unbounded growth creates a hot, oversized partition.' },
              { id: 'schema', label: 'Cassandra rejects schema changes on large partitions.' },
              { id: 'gossip', label: 'Large partitions stop gossip from running.' },
            ],
            answer: 'one-replica-set',
            explain: 'All rows of a partition are stored together on the same replicas. Unbounded partitions concentrate load and slow reads and compaction.',
          },
        ],
        reuse: {
          kind: 'lab',
          labKey: 'cassandra-schema',
          prompt:
            'You are designing a Cassandra table for a chat app with billions of messages. Readers always fetch the latest 50 messages for a channel.',
        },
      },
    },
    {
      id: 'ring',
      primitiveKey: 'cassandra/ring-replication',
      layer: 'branch',
      title: 'Ring and replication',
      subtitle: 'Tunable consistency',
      minutes: 30,
      lesson: {
        bloom: 'Analyze',
        why: 'Every replica can take a write, so the client chooses how many must answer. N is the replication factor. W is how many replicas acknowledge a write. R is how many answer a read. If R + W > N, the read set and the write set overlap, so the read cannot miss the write. With N = 3, R = 2 and W = 2 is the usual quorum. R = 1 and W = 1 do not overlap. The ring can place those replicas only if membership gossip still knows who is alive, which is why this branch waits on both leaves.',
        steps: ['Fix N at 3.', 'Pick R and W.', 'Check whether the two sets must overlap.'],
        hints: [
          'Overlap is the inequality R + W > N.',
          'R = 2 and W = 2 overlaps. R = 1 and W = 3 also overlaps, at the cost of waiting for every replica on the write.',
        ],
        docs: [{ href: DYNAMO, label: 'Apache Cassandra: tunable consistency', verified: true }],
        check: {
          kind: 'single',
          prompt: 'What does R + W > N guarantee?',
          choices: [
            { id: 'overlap', label: 'Every read set shares at least one replica with the last acknowledged write set.' },
            { id: 'latency', label: 'Reads finish faster than writes.' },
            { id: 'no-failures', label: 'No replica can fail during the request.' },
          ],
          answer: 'overlap',
          explain: 'If the sizes add up to more than N, the two sets cannot be disjoint, so a read sees at least one replica that took the write.',
        },
        recall: [
          {
            kind: 'single',
            prompt: 'N = 3, R = 1, W = 1. Must a read see the latest acknowledged write?',
            choices: [
              { id: 'yes', label: 'Yes.' },
              { id: 'no', label: 'No. 1 + 1 is not greater than 3, so the sets can miss each other.' },
            ],
            answer: 'no',
            explain: 'With R + W = 2 and N = 3, the read can land on a replica that never took the write.',
          },
          {
            kind: 'single',
            prompt: 'Why does Ring and replication depend on gossip?',
            choices: [
              { id: 'live-view', label: 'Replica placement and routing need a current view of which nodes are alive.' },
              { id: 'hashing', label: 'Gossip computes the partition token.' },
              { id: 'storage', label: 'Gossip flushes memtables.' },
            ],
            answer: 'live-view',
            explain: 'Coordinators route to live replicas, and that liveness view is spread by gossip.',
          },
        ],
        reuse: {
          kind: 'lab',
          labKey: 'quorum',
          prompt: 'N = 3. Choose R and W so a read must overlap the replicas that acknowledged the write.',
        },
      },
    },
    {
      id: 'membership',
      primitiveKey: 'cassandra/cluster-membership',
      layer: 'branch',
      title: 'Cluster membership',
      subtitle: 'Failure detection',
      minutes: 25,
      lesson: {
        bloom: 'Analyze',
        why: 'A ring replica set is only as honest as the membership view. Gossip spreads a versioned heartbeat. Phi-style suspicion waits through jitter instead of convicting a node on the first missed round. Streaming its ranges away on one miss would flap tokens every time a pause, a GC stall, or a blip looked like death.',
        steps: [
          'Name what one missed heartbeat means.',
          'Separate suspicion from a down declaration.',
          'Leave token ranges in place until the failure view is stable.',
        ],
        hints: ['The expensive mistake is moving ranges, not raising suspicion.'],
        docs: [{ href: DYNAMO, label: 'Apache Cassandra: gossip and failure detection', verified: true }],
        check: {
          kind: 'single',
          prompt: 'A peer misses one gossip round. What should happen to its token ranges?',
          choices: [
            { id: 'stream', label: 'Stream them away immediately so the cluster stays even.' },
            { id: 'wait', label: 'Keep them in place and raise suspicion until later heartbeats agree the node is down.' },
            { id: 'leader', label: 'Elect a leader and give that leader the ranges.' },
          ],
          answer: 'wait',
          explain: 'One miss is suspicion. Moving ranges on that signal flaps data around a live node.',
        },
        recall: [
          {
            kind: 'single',
            prompt: 'Why not stream ranges away on the first missed heartbeat?',
            choices: [
              { id: 'flapping', label: 'A GC pause or network blip would cause expensive, repeated data movement.' },
              { id: 'forbidden', label: 'Cassandra cannot stream data while gossip runs.' },
            ],
            answer: 'flapping',
            explain: 'Short pauses are common. Treating each as death would move data back and forth.',
          },
          {
            kind: 'single',
            prompt: 'How does heartbeat state reach every node?',
            choices: [
              { id: 'peers', label: 'Each node gossips with a few peers, and state spreads epidemically.' },
              { id: 'central', label: 'A central monitor pushes it to all nodes.' },
            ],
            answer: 'peers',
            explain: 'Gossip rounds with a few peers spread state to the whole cluster in a few rounds.',
          },
        ],
        reuse: {
          kind: 'freeform',
          mode: 'scenario',
          prompt:
            'A node pauses for 8 seconds during garbage collection and then resumes. Describe what the rest of the cluster should and should not do during and after that pause.',
          rubric: [
            'Peers raise suspicion from missed heartbeats instead of instantly declaring the node dead',
            'Token ranges are not streamed away during a short pause',
            'Once heartbeats resume, gossip clears the suspicion and the node serves again',
          ],
          relatedPrimitiveKeys: ['gossip-protocol'],
        },
      },
    },
    {
      id: 'lsm-engine',
      primitiveKey: 'cassandra/lsm-engine',
      layer: 'branch',
      title: 'LSM storage engine',
      subtitle: 'Write and read path',
      minutes: 25,
      lesson: {
        bloom: 'Analyze',
        why: 'The storage engine splits the acknowledgement from the sorted on-disk file. The commit log makes the ack durable. The memtable makes the next read on that node cheap. The SSTable is the later, immutable form. Waiting for the flush before acking would turn every write into a read-modify of a sorted file and recreate the bottleneck the LSM path removed.',
        steps: [
          'Put the ack on the durable side of the flush.',
          'Name what a crash before flush still has.',
          'Leave compaction as a background merge, not as the ack.',
        ],
        hints: ['If the ack waited for an SSTable, the write path would stall on a flush.'],
        docs: [{ href: STORAGE, label: 'Apache Cassandra: storage engine', verified: true }],
        check: {
          kind: 'single',
          prompt: 'When may the coordinator acknowledge a write?',
          choices: [
            { id: 'both', label: 'After the commit log append and the memtable insert.' },
            { id: 'mem', label: 'After the memtable insert, skipping the commit log.' },
            { id: 'flush', label: 'Only after the memtable flushes to an SSTable.' },
          ],
          answer: 'both',
          explain: 'Commit log plus memtable is the acknowledgement boundary.',
        },
        recall: [
          {
            kind: 'single',
            prompt: 'What makes an acknowledged, unflushed write survive a crash?',
            choices: [
              { id: 'log', label: 'Replaying the commit log.' },
              { id: 'compaction', label: 'The next compaction.' },
              { id: 'bloom', label: 'The Bloom filter.' },
            ],
            answer: 'log',
            explain: 'The commit log is the durable record until the memtable is flushed.',
          },
          {
            kind: 'single',
            prompt: 'Are SSTables updated in place?',
            choices: [
              { id: 'no', label: 'No. They are immutable. Newer versions live in newer SSTables until compaction merges them.' },
              { id: 'yes', label: 'Yes. Each update rewrites the row inside its SSTable.' },
            ],
            answer: 'no',
            explain: 'Immutability keeps writes append-only. Compaction reconciles versions later.',
          },
        ],
        reuse: {
          kind: 'choice',
          check: {
            kind: 'single',
            prompt:
              'A teammate proposes acknowledging writes only after the memtable flushes, "for safety". What is the cost, and is it needed?',
            choices: [
              {
                id: 'cost',
                label: 'Every write would wait on a flush, giving up the append-only fast path. The commit log already makes the ack durable.',
              },
              { id: 'free', label: 'There is no cost. Flushes are instant.' },
              { id: 'needed', label: 'It is required, because the commit log is not durable.' },
            ],
            answer: 'cost',
            explain: 'Durability comes from the commit log. Waiting for flushes trades away write throughput for no added safety.',
          },
        },
      },
    },
    {
      id: 'consistent-hashing',
      primitiveKey: 'consistent-hashing',
      layer: 'leaf',
      title: 'Consistent hashing',
      subtitle: 'Token ring and partition placement',
      minutes: 45,
      lesson: {
        bloom: 'Apply',
        why: 'Modulo hashing, hash(key) % N, remaps nearly every key when a server joins or leaves. Consistent hashing places nodes and keys on one ring. The owner is the first live node clockwise from the key. A new node takes only the arc behind it, so only that slice of keys moves.',
        steps: [
          'Hash a key onto the ring.',
          'Walk clockwise across RF nodes.',
          'Add Node E and compare the share of keys that moved with modulo hashing.',
        ],
        hints: [
          'A key is owned by the first live node at or clockwise from its token. Replicas are the next live nodes in that same direction.',
          'key_42 sits at token 60, just before Node B at 90. With RF = 3 the walk is B, then C, then D.',
        ],
        docs: [{ href: DYNAMO, label: 'Apache Cassandra: Dynamo and consistent hashing', verified: true }],
        check: {
          kind: 'single',
          prompt: 'Node E joins the ring between Node A (token 0) and Node B (token 90). Which keys move?',
          choices: [
            { id: 'all', label: 'Almost all keys, as with modulo hashing.' },
            { id: 'arc', label: 'Only keys on the arc between A and E, which move from B to E.' },
            { id: 'none', label: 'None. Only new writes go to E.' },
          ],
          answer: 'arc',
          explain: 'E takes over the arc it now sits in front of. Everything else keeps its owner.',
        },
        recall: [
          {
            kind: 'single',
            prompt: 'With hash(key) % N, what happens when N changes from 10 to 11?',
            choices: [
              { id: 'most', label: 'Most keys map to a different server.' },
              { id: 'tenth', label: 'About a tenth of the keys move.' },
            ],
            answer: 'most',
            explain: 'Changing the modulus changes the result for most keys.',
          },
          {
            kind: 'single',
            prompt: 'With RF = 3, how are the replicas for a key chosen?',
            choices: [
              { id: 'clockwise', label: 'The next 3 distinct live nodes clockwise from the key token.' },
              { id: 'random', label: 'Any 3 random nodes.' },
              { id: 'leader', label: 'The leader picks them per write.' },
            ],
            answer: 'clockwise',
            explain: 'Placement is deterministic from the ring, so any coordinator can find the replicas.',
          },
        ],
        reuse: {
          kind: 'choice',
          check: {
            kind: 'multi',
            prompt:
              'On the starting ring, RF = 3 places key_42 (token 60) on a walk that begins at Node B. If Node B crashes and no repair has run, which nodes still hold a copy?',
            choices: [
              { id: 'a', label: 'Node A' },
              { id: 'b', label: 'Node B' },
              { id: 'c', label: 'Node C' },
              { id: 'd', label: 'Node D' },
            ],
            answer: ['c', 'd'],
            explain:
              'Clockwise from token 60 the replicas are B, C, and D. After B crashes, C and D still hold the key. A is behind the key on the ring, so A has no copy until a later stream or repair.',
          },
        },
      },
    },
    {
      id: 'gossip',
      primitiveKey: 'gossip-protocol',
      layer: 'leaf',
      title: 'Gossip and vector clocks',
      subtitle: 'Membership rumors, not row conflicts',
      minutes: 40,
      lesson: {
        bloom: 'Apply',
        why: 'Cassandra does not elect a leader to decide who is alive. Each node gossips endpoint state with a few peers. That state carries a vector clock of (generation, version): generation starts over when the node boots, and version ticks about once a second. Peers keep the higher clock and ignore stale rumors. A missed heartbeat raises suspicion. Several misses mark the node down locally. Row conflicts are a different mechanism: Cassandra uses last-write-wins timestamps, not Dynamo-style vector clocks, to pick a winning cell.',
        steps: [
          'Watch a heartbeat raise the (generation, version) clock.',
          'Drop heartbeats and let suspicion accumulate.',
          'Notice that one miss does not move token ranges.',
        ],
        hints: [
          'The gossip clock answers "which rumor is newer?", not "which user write wins?".',
          'Generation changes when a node restarts. Version increments while it stays up.',
        ],
        docs: [{ href: DYNAMO, label: 'Apache Cassandra: gossip and failure detection', verified: true }],
        check: {
          kind: 'single',
          prompt: 'Cassandra gossip carries a vector clock of (generation, version). What is that clock for?',
          choices: [
            { id: 'rows', label: 'Merging two concurrent writes to the same user row.' },
            { id: 'rumors', label: 'Deciding which rumor about cluster membership is newer.' },
            { id: 'hash', label: 'Hashing the partition key onto the ring.' },
          ],
          answer: 'rumors',
          explain: 'The clock versions gossip state. User row conflicts are last-write-wins by timestamp.',
        },
        recall: [
          {
            kind: 'single',
            prompt: 'When does the generation part of the gossip clock change?',
            choices: [
              { id: 'restart', label: 'When the node restarts.' },
              { id: 'second', label: 'About once per second.' },
              { id: 'write', label: 'On every client write.' },
            ],
            answer: 'restart',
            explain: 'Generation is set at boot. Version is what ticks while the node runs.',
          },
          {
            kind: 'single',
            prompt: 'A node misses one heartbeat. What do its peers conclude?',
            choices: [
              { id: 'suspect', label: 'Suspicion rises. It is not yet down.' },
              { id: 'dead', label: 'It is down and its ranges move.' },
            ],
            answer: 'suspect',
            explain: 'Several misses are needed before a node is marked down locally.',
          },
        ],
        reuse: {
          kind: 'freeform',
          mode: 'explain',
          prompt:
            'A teammate says Cassandra uses vector clocks to merge conflicting writes, like Dynamo. Explain what the gossip vector clock actually versions, and how Cassandra resolves conflicting writes to the same cell.',
          rubric: [
            'States that the (generation, version) clock versions gossip or membership state',
            'States that conflicting cell writes are resolved by last-write-wins timestamps',
            'Separates membership rumors from user row data',
          ],
          relatedPrimitiveKeys: ['gossip-protocol'],
        },
      },
    },
    {
      id: 'lsm-storage',
      primitiveKey: 'lsm-tree',
      layer: 'leaf',
      title: 'Commit log, memtable, and SSTables',
      subtitle: 'Durable acknowledgement',
      minutes: 35,
      lesson: {
        bloom: 'Apply',
        why: 'The write path is append-only. Cassandra records the mutation in the commit log, puts it in an in-memory memtable, and then acknowledges. A crash before the next flush replays the commit log. Later, the memtable flushes to an immutable SSTable. Compaction merges those files and drops overwritten cells. Acknowledgement does not wait for that flush.',
        steps: [
          'Append the mutation to the commit log.',
          'Place it in the memtable and acknowledge.',
          'Flush the memtable to an SSTable on a later cycle.',
        ],
        hints: [
          'The acknowledgement boundary is commit log plus memtable, not the SSTable flush.',
          'If the process dies after the ack and before the flush, replay starts from the commit log.',
        ],
        docs: [{ href: STORAGE, label: 'Apache Cassandra: storage engine', verified: true }],
        check: {
          kind: 'single',
          prompt: 'A node crashes after acknowledging a write, before the memtable flushes. Where is that write recovered from?',
          choices: [
            { id: 'gone', label: 'It is gone. Acknowledgement waited for an SSTable.' },
            { id: 'log', label: 'The commit log.' },
            { id: 'compaction', label: 'The next compaction.' },
          ],
          answer: 'log',
          explain: 'The commit log is the durability record for acknowledged writes that have not flushed yet.',
        },
        recall: [
          {
            kind: 'single',
            prompt: 'What is the order of the write path?',
            choices: [
              { id: 'log-mem', label: 'Commit log, then memtable, then acknowledge. Flush comes later.' },
              { id: 'sstable', label: 'SSTable, then commit log, then acknowledge.' },
            ],
            answer: 'log-mem',
            explain: 'Durable log first, in-memory table second, ack, then a later flush.',
          },
          {
            kind: 'single',
            prompt: 'What does compaction do?',
            choices: [
              { id: 'merge', label: 'Merges SSTables and drops overwritten or expired cells.' },
              { id: 'ack', label: 'Acknowledges pending writes.' },
            ],
            answer: 'merge',
            explain: 'Compaction is the merge phase of the LSM tree, running in the background.',
          },
        ],
        reuse: {
          kind: 'choice',
          check: {
            kind: 'single',
            prompt: 'A write-heavy table now touches about 30 SSTables per read. Which mechanism brings that number down?',
            choices: [
              { id: 'compaction', label: 'Compaction, which merges SSTables so a read touches fewer files.' },
              { id: 'commit-log', label: 'A larger commit log.' },
              { id: 'acks', label: 'Acknowledging after the flush.' },
            ],
            answer: 'compaction',
            explain: 'Read amplification falls as compaction merges many small SSTables into fewer larger ones.',
          },
        },
      },
    },
  ],
  edges: [
    { from: 'cassandra', to: 'ring', kind: 'HAS_COMPONENT' },
    { from: 'cassandra', to: 'membership', kind: 'HAS_COMPONENT' },
    { from: 'cassandra', to: 'lsm-engine', kind: 'HAS_COMPONENT' },
    { from: 'ring', to: 'consistent-hashing', kind: 'HAS_COMPONENT' },
    { from: 'membership', to: 'gossip', kind: 'HAS_COMPONENT' },
    { from: 'lsm-engine', to: 'lsm-storage', kind: 'HAS_COMPONENT' },
    { from: 'ring', to: 'consistent-hashing', kind: 'REQUIRES_PRIMITIVE' },
    { from: 'ring', to: 'gossip', kind: 'REQUIRES_PRIMITIVE' },
    { from: 'membership', to: 'gossip', kind: 'REQUIRES_PRIMITIVE' },
    { from: 'lsm-engine', to: 'lsm-storage', kind: 'REQUIRES_PRIMITIVE' },
    { from: 'cassandra', to: 'ring', kind: 'REQUIRES_PRIMITIVE' },
    { from: 'cassandra', to: 'membership', kind: 'REQUIRES_PRIMITIVE' },
    { from: 'cassandra', to: 'lsm-engine', kind: 'REQUIRES_PRIMITIVE' },
  ],
  diagnostic: [
    {
      id: 'failover',
      kicker: 'Failure and the leader',
      mapsTo: null,
      prompt:
        'In a leader/follower database, the leader stops accepting writes. What has to happen before followers can safely take new writes?',
      choices: [
        { id: 'cache', label: 'Followers already accept writes. The leader is only a read cache.' },
        { id: 'failover', label: 'A follower has to be promoted, and in-flight writes can stall during that failover.', correct: true },
        { id: 'same-leader', label: 'The same leader process has to be restored. Followers never accept writes.' },
      ],
    },
    {
      id: 'partitioning',
      kicker: 'Data partitioning',
      mapsTo: 'consistent-hashing',
      prompt: 'In a naive hash(key) % N sharding scheme, what happens when you add 1 new server to a 10-server cluster?',
      choices: [
        { id: 'ten', label: 'Only ~10% of keys need to move to the new server.' },
        { id: 'remap', label: 'Almost all keys remap to different servers, causing a massive data move.', correct: true },
        { id: 'stay', label: 'Keys stay on the same servers. Only new writes go to the new server.' },
      ],
    },
    {
      id: 'failure-detection',
      kicker: 'Failure detection',
      mapsTo: 'gossip',
      prompt: 'Cassandra has no central heartbeat service. How does a node learn that another node may be down?',
      choices: [
        { id: 'leader-list', label: 'The leader broadcasts a down-list every second.' },
        {
          id: 'gossip',
          label: 'Nodes gossip heartbeat state with a few peers. Suspicion builds across missed heartbeats rather than one missed ping.',
          correct: true,
        },
        { id: 'operator', label: 'A node is down only after an operator runs nodetool.' },
      ],
    },
    {
      id: 'write-path',
      kicker: 'Write path',
      mapsTo: 'lsm-storage',
      prompt: 'A client write is acknowledged. Which statement matches Cassandra’s write path?',
      choices: [
        { id: 'mem-only', label: 'The write is durable once it is only in the memtable. The commit log is optional.' },
        {
          id: 'commit-and-mem',
          label: 'The write is appended to the commit log and placed in the memtable before acknowledgement. SSTables are created later, when the memtable flushes.',
          correct: true,
        },
        { id: 'sstable-first', label: 'The write is sorted into an SSTable on disk before the coordinator acknowledges it.' },
      ],
    },
  ],
}

export const CASSANDRA_ANALOGIES: Record<string, Analogy[]> = {
  'consistent-hashing': [
    {
      fromTopic: 'Hash tables',
      mapping: [
        { familiar: 'Buckets', concept: 'Nodes on the ring' },
        { familiar: 'hash(key) % size picks a bucket', concept: 'hash(key) picks a token, and the next node clockwise owns it' },
        { familiar: 'Resizing rehashes every entry', concept: 'A joining node takes only one arc of keys' },
      ],
      breaksWhere:
        'A hash table resizes inside one process and rehashes everything at once. A ring is shared by many machines, so moving data costs network transfer and must touch as few keys as possible.',
    },
  ],
  gossip: [
    {
      fromTopic: 'Git',
      mapping: [
        { familiar: 'Every clone has its own copy of history', concept: 'Every node keeps its own view of cluster state' },
        { familiar: 'git fetch from a few remotes', concept: 'Gossip rounds with a few peers' },
        { familiar: 'Fast-forward to the newer commit', concept: 'Keep the higher (generation, version)' },
      ],
      breaksWhere:
        'Git merges content and keeps full history. Gossip keeps only the newest state per endpoint and throws older versions away, and it never merges conflicting content.',
    },
  ],
  'lsm-storage': [
    {
      fromTopic: 'SQL',
      mapping: [
        { familiar: 'Write-ahead log (WAL)', concept: 'Commit log' },
        { familiar: 'Buffer pool pages in memory', concept: 'Memtable' },
        { familiar: 'Checkpoint writes dirty pages to disk', concept: 'Memtable flush to an SSTable' },
      ],
      breaksWhere:
        'A typical SQL engine updates B-tree pages in place. SSTables are never modified, so updates create new versions that compaction later merges.',
    },
  ],
}
