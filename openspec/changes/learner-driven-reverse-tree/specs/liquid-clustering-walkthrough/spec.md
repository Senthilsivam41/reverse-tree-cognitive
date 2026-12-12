# Liquid Clustering walkthrough

## Purpose

Learners can follow an events-table lookup through data skipping, clustering keys, and physical file layout and test their understanding with a small exercise.

## ADDED Requirements

### Requirement: Question-led Liquid Clustering curriculum

The curated walkthrough SHALL offer entry points for why liquid clustering exists, per-file statistics, UUID ordering, Hive partitioning and bucketing, and `OPTIMIZE`. Each topic SHALL include a Read check, two Recall flashcards, and a Reuse exercise with expected evidence.

#### Scenario: Choose a direction from the overview

- **WHEN** a learner asks why liquid clustering helps on the `events` table
- **THEN** the walkthrough explains the file layout and offers relevant deep dives the learner can choose to follow

#### Scenario: Work through the curated example without a provider

- **WHEN** a learner starts the curated walkthrough with AI generation unavailable
- **THEN** the five topics, seeded questions, flashcards, and applied exercises remain usable

### Requirement: Interactive file-selection exercises

The walkthrough SHALL let learners change filters or file layouts, predict candidate files, submit a prediction, and see why the actual candidates were kept. Valid predictions SHALL generate Reuse evidence based on the exercise rubric.

#### Scenario: Compare partition and bucket pruning

- **WHEN** the learner tries a customer-only filter on the fixture with three days and four files per day
- **THEN** the walkthrough reveals 12 Hive partitioned candidates and three candidates for the variant with one file per bucket per day and bucket pruning enabled
- **AND** adding one date narrows those counts to four and one respectively

#### Scenario: Compare one lookup before and after a rewrite

- **WHEN** the learner applies the `7a` lookup to the supplied UUID ranges before and after regrouping by customer
- **THEN** the walkthrough reveals three candidate files before the rewrite and one afterward
- **AND** it explains that fewer overlapping ranges produced the change in candidate count
