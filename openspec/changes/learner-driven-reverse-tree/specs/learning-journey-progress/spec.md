# Learning journey progress

## Purpose

Learners can see the routes they explored and the understanding they demonstrated, then decide when their goals are complete.

## ADDED Requirements

### Requirement: Persistent trail and checkpoint evidence

The workspace SHALL show visited concepts, the routes taken to reach them, and completed checkpoints as distinct progress. The learner’s trail and checkpoint evidence SHALL survive reload. Checkpoint evidence SHALL belong to the concept independently of the route.

#### Scenario: Visit a concept without attempting its exercise

- **WHEN** the learner opens a concept and leaves before completing a checkpoint
- **THEN** the concept appears in the trail and no checkpoint is recorded for that visit

#### Scenario: Revisit after completing a checkpoint

- **WHEN** the learner completes a checkpoint, reloads, and reaches the same concept through another route
- **THEN** both routes are visible and the original checkpoint evidence remains available

### Requirement: Weighted Read Recall and Reuse evidence

The workspace SHALL award up to 30 points for passed Read checks, 30 for distinct flashcards recalled correctly before reveal, and 40 for Reuse rubric results. It SHALL retain the best demonstrated result for each activity and report the stage contributions and total against a fixed set of activities for the scored walkthrough.

#### Scenario: Combine the three stages

- **WHEN** Read is 80%, Recall is 60%, and Reuse is 85% on the scored walkthrough
- **THEN** their contributions are 24, 18, and 34 points, and the total is 76 out of 100

#### Scenario: Reveal a flashcard or repeat a completed activity

- **WHEN** a learner reveals a flashcard without a correct recall or repeats an already credited activity at the same result
- **THEN** the action earns no additional points

#### Scenario: Explore an optional deep dive

- **WHEN** the learner opens a personal extension to the scored walkthrough
- **THEN** the extension appears in the trail and does not change the published walkthrough’s scoring denominator

### Requirement: Brain progress and milestones

The workspace SHALL show a compact brain view with the front, center, and top cortex regions representing Read, Recall, and Reuse respectively. Each region SHALL light to its stage percentage. The view SHALL show numeric contributions and mark reached milestones at 25, 50, 75, and 100 points.

#### Scenario: Read the score without using color

- **WHEN** the learner reads progress on a phone, with reduced motion, or using assistive technology
- **THEN** the stage names, percentages, weighted points, milestones, and completion status remain available as text

#### Scenario: Reach full learning evidence

- **WHEN** all three stages have reached 100%
- **THEN** all three regions light fully and the walkthrough shows the 100-point milestone and **Fully learned**

#### Scenario: Approach the final milestone

- **WHEN** Read is 99% and Recall and Reuse are both 100%
- **THEN** the score is 99.7 and the walkthrough remains in progress

### Requirement: Optional persona and learner-controlled completion

The workspace SHALL use a persona only when the learner sets one in Profile. It SHALL show the trail and checkpoints for every learner and surface relevant checkpoint evidence when a persona is present. The learner SHALL decide when to mark a persona goal complete.

#### Scenario: Explore with an empty Profile

- **WHEN** the learner explores and completes a checkpoint without setting a persona
- **THEN** progress shows the trail and completed checkpoints without assigning a role

#### Scenario: Review evidence for a persona goal

- **WHEN** a learner who set a persona reviews their progress after completing a relevant checkpoint
- **THEN** the workspace surfaces that evidence and gives the learner the choice to mark the goal complete or keep exploring
