# Learner-driven Reverse Tree

Approved design for the learner-driven workspace. Liquid Clustering in Delta Lake is the first walkthrough.

## Understanding

- Learners start with broad questions and choose how far to drill into mechanisms, protocols, and implementation details.
- A question is a signal of intent. The app answers briefly, identifies relevant concepts, and offers deep dives the learner can choose to follow.
- Choosing a deep dive opens the existing concept or adds a new branch to the learner’s personal tree. Learners who ask for direction get suggestions from their current position.
- Progress shows the route the learner took, the depth they reached, and the checkpoints they completed.
- A persona comes from Profile. It helps the app surface relevant evidence. The learner decides when their goal is complete.
- The first version uses the choose-a-branch mode. A later mode selector can add **Follow my question** and **Answer in place**.

## Learner workspace

The tree is the main workspace. Learners can open any branch or ask a question from the overview. Prerequisites point to helpful background. Checkpoints record evidence independently of navigation.

The question panel stays tied to the concept the learner is viewing. It gives a short answer and a few relevant deep dives with a reason to follow each one. A question about partitioning can surface both the Hive directory layout and Delta file-based pruning. An explicit request such as “What should I learn next?” gets recommendations based on the learner’s current concept and explored path.

On desktop, the tree sits beside the question panel. On mobile, a breadcrumb and the current branch keep the route visible, with the full tree available on demand. A learner can return to an earlier answer and choose a different route.

## First walkthrough

**Why do we need Liquid Clustering in Delta Lake?**

The learner starts with a customer lookup on an `events` table. They can explore file min/max statistics, random and time-ordered UUIDs, Hive partitions and buckets, or the physical file rewrite behind `OPTIMIZE`. The [Liquid Clustering learning kit](liquid-clustering-learning-kit.md) contains the five topics, Read checks, Recall flashcards, and Reuse exercises. The file-selection lab lets the learner toggle filters or layouts, predict the candidate files, and see which statistics explain the result.

## Cassandra reference walkthrough

Cassandra gives the same workspace a broader curriculum covering data placement, reads and writes, failure and recovery, storage, and table design.

**How does Cassandra decide which nodes get my data?**

The answer introduces the partition key, its token on the ring, and the replication strategy that chooses physical replicas. The learner gets three directions to choose from.

| Deep dive | What the learner can try |
| --- | --- |
| **Consistent hashing** | Predict which token range changes ownership when a node joins. |
| **Ring architecture** | Assign several tokens to one physical machine and inspect how virtual nodes distribute ownership. |
| **Replica placement** | Assign nodes to racks and trace how `NetworkTopologyStrategy` places replicas across failure domains. |

In the simplified clockwise placement exercise, node tokens are `A:10`, `B:40`, `C:70`, and `D:90`. A partition at token `52` with a replication factor of three goes to `C`, `D`, and `A`. Learners predict the replicas, reveal the result, and see why the walk wraps around. Choosing **Consistent hashing** records the route **Cassandra → Data placement → Consistent hashing**. A separate rack-aware example demonstrates the effect of the replication strategy. [Apache Cassandra architecture](https://cassandra.apache.org/doc/latest/cassandra/architecture/dynamo.html)

## Question and branch behavior

1. **Interpret the question in context.** Use the active concept to identify relevant topics, including concepts whose exact names the learner did not use. Show distinct plausible directions when the question can reasonably mean more than one thing.
2. **Find existing concepts first.** A deep dive should reuse an existing concept when it covers the same idea. Reaching that concept from a second branch records the route the learner used and preserves its checkpoint evidence.
3. **Open or create on selection.** A suggested branch appears in the answer. When the learner selects a new one, keep the current concept usable while it loads. Save the new branch to the personal tree once it is ready, then open it and record the visit. Selecting the same suggestion again opens the saved branch.
4. **Keep the learner’s place on failure.** Show a retry alongside the selected deep dive. Curated and saved branches remain usable, and the visit is recorded when the new branch opens successfully.

## Progress and persona

The trail records visits and routes. Checkpoints record demonstrated understanding. A learner who opens **Per-file statistics** has explored it. A learner who correctly predicts which files a lookup can skip has also completed a checkpoint. Both are visible in progress.

The compact brain display lights the front for Read, the center for Recall, and the top cortex for Reuse. The stages contribute 30, 30, and 40 points respectively. The milestone track marks 25, 50, 75, and 100 points. All three stages at 100% light the whole learning display and show **Fully learned** for that walkthrough.

Without a persona, progress shows the trail and completed checkpoints. With a persona set in Profile, the app can highlight evidence that is relevant to the learner’s role. A Developer might trace which files a lookup can skip. An Architect might explain how the same workload behaves under different layouts and what to measure before a rewrite. The learner can mark a goal complete or keep exploring. Detailed PM and QA evidence criteria are an open content decision.

## Operating assumptions

| Area | Confirmed assumption |
| --- | --- |
| Performance and scale | Start with individual learners on desktop and mobile. Saved concepts open promptly. Generation can show a loading state while the tree stays usable. |
| Privacy | Personal trees, trails, and persona settings stay in the browser. For AI assistance, the configured provider receives the question and relevant concept context. |
| Reliability | Curated and saved concepts stay available after reload and during provider outages. A failed generation can be retried from the same answer. |
| Maintenance | Liquid Clustering is the first walkthrough for the new workspace. Cassandra remains a maintained curated topic. Learner-added content belongs to individual personal trees. |

## Decision log

| Decision | Alternatives considered | Reason |
| --- | --- | --- |
| Offer a branch and open it when selected. | Follow the question automatically or answer in place. | The learner sees the possible direction and picks it. The other interaction modes can become later preferences. |
| Take persona from Profile. | Infer a role from a question or ask for a role before exploring. | Learners can begin immediately and choose when a role applies. |
| Show the trail and completed checkpoints without a persona. | Show visits alone or require a goal before tracking progress. | A trail and checkpoints tell learners where they went and what they can now do. |
| Surface relevant deep dives in answers. | Wait for a separate request before suggesting anything. | An answer is a natural place to expose the next concepts. Learners can also ask explicitly for direction. |
| Save a new deep dive when the learner chooses it. | Open a temporary exploration and add a separate save step. | Selecting a direction is enough to make that step part of the learner’s journey. |
| Give learners the final say on persona goal completion. | Mark completion automatically when role criteria are met. | The app can surface evidence while the learner decides when it satisfies their goal. |
| Use the tree with a question panel. | A conversation with a secondary tree or one concept page at a time. | The route stays visible while the learner asks questions and branches. A compact current-branch view supports phones. |
| Use Liquid Clustering for the first walkthrough and retain Cassandra as a reference. | Start with the earlier Cassandra data placement scenario. | One events table and one lookup demonstrate branching, prediction, and evidence with a smaller curriculum. |
| Use a compact brain display with 30/30/40 weights. | The app’s current equal-weight segmented bar. | The brain makes the three stages visible, with the most points assigned to applying the concept. |

## Risks and open implementation choices

- **The tree can become hard to scan as it grows.** Keep the overview at the level of broad questions and prioritize the current branch and breadcrumb during exploration. The current shared schema caps a topic at 20 nodes. The representation and limits for a larger curated tree and for personal extensions need an implementation decision. [Current topic schema](../shared/topicSchema.ts)
- **Ambiguous or generated suggestions can point to the wrong concept.** Show plausible directions explicitly, match existing concepts first, and validate a new branch before saving it. The first walkthrough should exercise both a clear question and an ambiguous one.
- **Visited concepts can be mistaken for learned concepts.** Show visits and completed checkpoints distinctly. Keep persona evidence tied to actual checkpoints and goal completion under the learner’s control.

## Acceptance checks

- A learner can ask why liquid clustering helps, select a suggested deep dive, return to the answer, and choose a different route.
- An ambiguous partitioning question can offer Hive directory layout and Delta file-based skipping. The current concept stays open until the learner selects a direction.
- A new deep dive is saved after selection and successful generation. Choosing it again reopens the same concept and preserves its checkpoints.
- Trails and checkpoints survive reload. Opening a concept from a different route preserves the checkpoint and records the new route.
- The brain shows the three stage percentages and weighted points. Read 80%, Recall 60%, and Reuse 85% give 76 points. All three stages at 100% show **Fully learned**.
- An empty Profile shows the trail and checkpoints. A Profile with a persona also shows relevant evidence and lets the learner mark the goal complete.
- The walkthrough works on a phone and with a keyboard, including returning to the current branch and the full tree.
- With generation unavailable, a learner can still open curated and saved concepts and retry a failed deep dive from the same answer.
