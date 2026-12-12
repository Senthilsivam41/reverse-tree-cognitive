# Tasks

## 1. Curated Liquid Clustering walkthrough

- [x] 1.1 Register the five Liquid Clustering topics, their seeded answers, and their Read, Recall, and Reuse activities. Load the curated example with AI generation disabled and verify that its content and the existing curated topics are available.
- [x] 1.2 Implement the file-selection lab. Test the Hive counts of 12 and three with a customer filter and four and one with a date added. Test that the Delta UUID example changes from three candidates to one after the sample rewrite.

## 2. Weighted activity evidence and brain view

- [x] 2.1 Record passed Read checks, correct pre-reveal Recall, and best Reuse rubric results by activity. Verify that visits, answer reveals, and repeated scores earn no duplicate credit, and that evidence survives reload.
- [x] 2.2 Calculate points from the fixed set of walkthrough activities with Read 30%, Recall 30%, and Reuse 40%. Test the 76-point example, the 99.7-point boundary, full completion, and the score after opening an optional branch.
- [x] 2.3 Integrate the approved compact brain artwork and milestones using real evidence. Verify independent lighting, text equivalents, visible keyboard focus, reduced motion, and the 100-point **Fully learned** state at desktop and phone widths.

## 3. Learner-controlled browsing and local journey

- [x] 3.1 Add the question panel, concept links, and return-to-answer behavior. Verify the seeded Liquid Clustering question, Hive and Delta directions for a partitioning question, prerequisites as suggested reading, and selection before navigation.
- [x] 3.2 Persist the path taken to each concept and keep the current route visible on desktop and mobile. Verify that two routes to the same concept survive reload and share one set of checkpoint evidence.
- [x] 3.3 Exercise the first slice in the browser with no provider configured. Open the walkthrough, pick a direction, complete a Read question, recall a flashcard, submit a file prediction, and verify the score changes and survives reload. Check existing Cassandra routes.

## 4. Contextual generation and personal extensions

- [x] 4.1 Add contextual answers and requests for direction through the existing server-side provider boundary. Verify that only the relevant question and topic context is sent and that the curated walkthrough remains usable without the provider.
- [x] 4.2 Resolve selected directions to existing concepts or validate and save a generated personal concept. Verify deduplication, valid links, and that a late response respects the current route.
- [x] 4.3 Provide a retry from the original answer on timeout or invalid content. Verify that a failed attempt preserves the current concept, saved tree, and trail.

## 5. Persona evidence and final verification

- [x] 5.1 Present optional Profile persona evidence and learner-controlled goal completion. Verify the unconfigured Profile view, Developer and Architect examples, and explicit completion.
- [x] 5.2 Verify the full walkthrough on desktop and phone, including keyboard navigation, local persistence, an alternate route, generation failure, and a new personal branch. Run `npm test` and `npm run build` and record their results separately from browser and live provider checks.

### Verification

- `npm test` passed all 45 tests, including scoped provider inputs, invalid checkpoint rejection, and shared evidence across routes.
- `npm run build` passed for the client and server type checks and the production bundle.
- Chrome at 1440px ran with generation disabled. The curated walkthrough recorded Read, Recall, and Reuse evidence, reopened alternate routes after reload, showed Developer and Architect evidence, and persisted explicit goal completion. The Cassandra tree also opened.
- Chrome at 375px used a mocked provider. Keyboard selection showed visible focus. The browser verified scoped contextual questions and direction requests, a simulated timeout and retry, saved branches after reload, and a late response that left the current route in place. Personal checkpoint evidence left the walkthrough score unchanged.
- Live OpenRouter inference was outside this verification.
