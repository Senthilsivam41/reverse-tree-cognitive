# Design

## Context

The existing app has a validated topic graph, a curated Cassandra tree, per-concept mastery, and local browser storage. Structural edges organize the tree and requirement edges currently gate lesson access. The shared topic schema limits topic outlines and stored trees to 20 nodes. The [approved product design](../../../docs/learner-driven-reverse-tree-design.md) defines the learner interaction and decision log.

## Goals / Non-Goals

Deliver the choose-a-branch mode, the curated Liquid Clustering walkthrough, and the brain progress view. Start with an end-to-end path using local curriculum and exercises. Use local browser persistence and the existing server-side provider integration for subsequent personal branches. Future work includes the other interaction modes, cross-device accounts, and detailed PM and QA checkpoint criteria.

## Decisions

### Keep the learner’s route in the workspace

Keep the active concept, the route used to reach it, and its question and answer linked in the tree workspace. A selection opens a concept and extends that route. Returning to an earlier answer restores its choices. Desktop shows the tree and question panel together. Mobile shows the current branch and breadcrumb, with a way to open the full tree. Use the existing lab-plate visual system and respect reduced-motion preferences.

Show prerequisites as background links. Keep checkpoint and diagnostic behavior as evidence the learner can use while exploring. The earlier design discussion considered a conversation-first UI and a standalone page per concept. The workspace preserves the learner’s route during questions and follow-ups.

### Keep concept identity separate from routes

Use the curated tree as the shared baseline. Store learner-added concepts and links as a personal extension in the browser. A stable concept identifier lets different paths open one concept and share checkpoint evidence. Record routes as visits with their actual sequence of concepts. Preserve the original structural parent and represent alternate routes as links so the existing hierarchy stays a tree.

The five-topic walkthrough fits the existing curated schema. The separately validated personal extension supports up to 40 saved branches per browser. The workspace retains the 100 most recent AI answers in the browser so learners can return to their choices. Saved branches remain available independently of answer history. Local writes reject invalid references and duplicate branch identities. The workspace shows the active branch and keeps the personal tree available on demand.

### Split answering from committing a personal branch

The question request returns a short answer and candidate directions. Use known concepts and curated answers for the first walkthrough when available. For AI-assisted questions, send the question and relevant concept context through the existing server-only provider boundary. Keep persona, progress, and unrelated history local. Treat provider output as candidate content and validate it before presenting or persisting it.

Resolve selected candidates against existing concepts first. Generate content for an unresolved selection, keep the current workspace available, and save the validated result as one operation. Repeated selections resolve to the saved concept. A late response can finish saving a selected branch but opens it only if the selection is still active. A failed request leaves the current concept and visit history intact and provides a scoped retry. This lets learners make a choice before generation adds anything to their tree.

### Make the first walkthrough deterministic

Use the [learning kit](../../../docs/liquid-clustering-learning-kit.md) as the source for the five topics, Read questions, flashcards, rubrics, and seeded answers. Calculate file candidates from the selected layout and query filters. Compare the learner’s prediction with that result. Keep example counts labeled as fixture results.

### Derive progress from local evidence

Keep visits distinct from checkpoint outcomes. Track passed Read checks, correct pre-reveal recall, and best Reuse rubric results by stable activity ID. Take the three stage fractions over the named walkthrough’s published activities and combine them with weights of 30, 30, and 40. Optional branches track their own evidence. Show spaced review due dates separately.

Use a shared calculation for the region percentages, stage contributions, and milestone state. Base **Fully learned** on the stage values before display rounding. Reuse the approved realistic brain artwork with independent front, center, and top overlays. Keep the overall score, stage labels, percentages, and milestones available as text, and stack the view on a phone. The prototype’s sliders are useful for previewing states. The app’s values come from activity outcomes.

Profile has an optional learner-set persona. Use completed checkpoints to surface locally relevant evidence, starting with Developer and Architect examples. Record goal completion when the learner chooses it.

## Risks / Trade-offs

- **Growing trees are harder to scan.** Keep the five walkthrough topics at the top and expand branch detail on demand.
- **An answer can suggest the wrong direction.** Offer distinct plausible directions for ambiguous questions and require selection before changing the route. Verify explanations and fixture assumptions against the sources linked in the learning kit.
- **Interruptions can create duplicate branches or disorient learners.** Use stable concept identity, validate data before writing, and check that the initiating selection is still active before navigating.
- **The current app already stores progress.** Keep legacy topic routes, stable node IDs, and mastery keys for equivalent concepts. Cover loading prior saved data and keeping personal additions separate from curated updates.

## Migration Plan

Load existing topic, profile, and mastery records alongside the new optional local journey data. Preserve existing lesson links and historical evidence. Keep the new per-activity data readable independently of the prior records so reverting the UI still lets the prior release load its original state.

## Open Questions

- Define detailed PM and QA evidence criteria when the curriculum includes suitable checkpoints.
