import type { ComponentType } from 'react'
import { GossipDiagram, HashDiagram, LsmDiagram, QuorumDiagram } from '../components/Diagrams'
import { LeaderBottleneckFigure } from '../components/Figures'
import { GossipLab } from '../components/GossipLab'
import { HashRing } from '../components/HashRing'
import { LsmLab } from '../components/LsmLab'
import { QuorumLab } from '../components/QuorumLab'
import { SchemaLab } from './SchemaLab'
import type { ReuseLabProps } from './types'

export const SANDBOXES: Readonly<Record<string, ComponentType>> = {
  'consistent-hashing': HashRing,
  'gossip-protocol': GossipLab,
  'lsm-tree': LsmLab,
}

export const DIAGRAMS: Readonly<Record<string, ComponentType>> = {
  'consistent-hashing': HashDiagram,
  'gossip-protocol': GossipDiagram,
  'lsm-tree': LsmDiagram,
  'write-ahead-log': LsmDiagram,
  'quorum-consistency': QuorumDiagram,
  'cassandra/ring-replication': QuorumDiagram,
  'cassandra/cluster-membership': GossipDiagram,
  'cassandra/lsm-engine': LsmDiagram,
}

function QuorumReuse({ prompt, best, onScore }: ReuseLabProps) {
  return (
    <QuorumLab
      prompt={prompt}
      explain="R + W is greater than N, so the read set and the write set share at least one replica."
      miss="R + W is not greater than N. A read can land on replicas that did not take the write."
      mastered={best >= 1}
      onMaster={() => onScore(1)}
    />
  )
}

export const REUSE_LABS: Readonly<Record<string, ComponentType<ReuseLabProps>>> = {
  quorum: QuorumReuse,
  'cassandra-schema': SchemaLab,
}

export const FRAMING_FIGURES: Readonly<Record<string, ComponentType>> = {
  'leader-bottleneck': LeaderBottleneckFigure,
}
