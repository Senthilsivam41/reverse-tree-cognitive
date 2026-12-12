# Proposal

## Why

Reverse Tree currently organizes progress around a fixed path through a topic. Learners need to follow their own questions from a broad problem down to the mechanisms they care about, see what they explored, and get help choosing a direction when they ask for it.

## What Changes

- Make the tree the learning workspace, with a contextual question panel, optional deep dives, and access to any branch. Prerequisites guide exploration and checkpoints record understanding.
- Open existing concepts when selected and save successfully generated concepts in the learner’s personal tree. Preserve distinct routes to a shared concept and its checkpoint evidence.
- Show the learner’s trail and completed checkpoints. A persona set in Profile can surface relevant evidence, and the learner decides when their goal is complete.
- Make Liquid Clustering in Delta Lake the first curated walkthrough. Learners can follow a customer lookup into file statistics, UUIDs, Hive partitioning and bucketing, and `OPTIMIZE`. Give each topic a Read check, Recall flashcards, and a Reuse exercise.
- Weight progress by Read 30%, Recall 30%, and Reuse 40%. Use the approved compact brain display with independently lit regions and milestones at 25, 50, 75, and 100 points.
- Keep the current branch and route accessible on desktop and mobile. Keep curated and saved concepts available when generation fails.

## Capabilities

### New Capabilities

- `learner-driven-topic-exploration` — Learner-controlled tree navigation, contextual questions, and personal deep dives.
- `learning-journey-progress` — Saved exploration trails, weighted evidence, milestone display, and learner-controlled persona goal completion.
- `liquid-clustering-walkthrough` — A curated Delta Lake walkthrough with Read checks, Recall flashcards, and interactive file-selection exercises.

### Modified Capabilities

## Impact

The change affects the topic tree, lesson navigation, Profile, browser persistence, the progress display, and the server boundary for AI-assisted questions. The [learner-driven design](../../../docs/learner-driven-reverse-tree-design.md) and [Liquid Clustering learning kit](../../../docs/liquid-clustering-learning-kit.md) describe the UX and curriculum.
