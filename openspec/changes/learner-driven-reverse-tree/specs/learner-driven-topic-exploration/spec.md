# Learner-driven topic exploration

## Purpose

Learners can ask questions and follow concepts of their choice while keeping their place in an evolving personal tree.

## ADDED Requirements

### Requirement: Learner-controlled navigation

The workspace SHALL let the learner open available concepts from the overview or current branch and see their route. Prerequisites SHALL serve as guidance, and opening a concept SHALL be independent of completing its checkpoints.

#### Scenario: Open a branch before its prerequisite

- **WHEN** the learner selects an available concept with an unfinished prerequisite
- **THEN** the workspace opens the concept and can surface the prerequisite as suggested background

#### Scenario: Use the tree on a phone with a keyboard

- **WHEN** the learner explores at a phone-width viewport using a keyboard
- **THEN** they can reach the current branch, breadcrumb, full tree, question panel, and deep-dive choices with visible focus

### Requirement: Contextual questions and deep dives

The workspace SHALL accept a question from the overview or an active concept. It SHALL offer a brief answer and relevant deep dives with a reason to follow each, when relevant directions can be identified. The workspace SHALL keep the learner at their current concept until they select a direction.

#### Scenario: Identify concepts from intent

- **WHEN** a learner asks why a lookup for a randomly generated UUID still reads many files
- **THEN** the answer offers relevant deep dives into per-file statistics and UUID distribution even if the question uses neither term

#### Scenario: Offer different meanings of partitioning

- **WHEN** a question about partitioning an events table could concern either Hive directory layout or Delta file-based skipping
- **THEN** the answer presents both directions and lets the learner choose

#### Scenario: Ask for a direction

- **WHEN** the learner asks what to explore next
- **THEN** the workspace offers recommendations based on the active concept and the learner’s explored path

### Requirement: Selecting a deep dive

The workspace SHALL reuse an existing concept when it covers a selected deep dive. For a new concept, the workspace SHALL save the validated result to the personal tree following selection and open it when ready. The learner SHALL be able to return to the answer and select a different direction.

#### Scenario: Reuse an existing concept from a different route

- **WHEN** the learner selects a deep dive that matches a concept reached earlier from another branch
- **THEN** the workspace opens the same concept along the selected route

#### Scenario: Generate a new deep dive on selection

- **WHEN** an answer offers a new concept and the learner selects it
- **THEN** the workspace keeps the current concept usable while the deep dive loads
- **AND** after successful validation it saves the new branch and opens it if that selection is still active
- **AND** selecting the same suggestion again opens the saved concept

#### Scenario: Take another direction from the original answer

- **WHEN** the learner returns to an earlier answer after following one of its deep dives
- **THEN** they can select another deep dive from that answer

### Requirement: Deep-dive failure and recovery

The workspace SHALL preserve the learner’s place and offer a scoped retry when a selected deep dive fails. Curated and saved concepts SHALL remain usable when generation is unavailable.

#### Scenario: Generation times out or returns an invalid branch

- **WHEN** the selected deep dive fails to produce a valid concept
- **THEN** the workspace keeps the current concept open and offers a retry from the same answer
- **AND** the personal tree and visit history show no successful addition or visit for that failed attempt

### Requirement: Local personal data and scoped AI context

The workspace SHALL store personal trees, trails, and persona settings in the browser. When AI assistance is used, it SHALL send the learner’s question and only the topic context relevant to that request to the configured provider.

#### Scenario: Ask a question with a populated profile and trail

- **WHEN** a learner with a persona and prior visits requests an AI-assisted answer
- **THEN** the provider receives the question and relevant concept context without the learner’s profile or full trail
