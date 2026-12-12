# Liquid Clustering learning kit

The learner starts with an `events` table and one slow customer query. Each question opens a direction in the tree. The learner can follow another direction whenever they want and see the concepts they explored and the checks they completed. This kit accompanies the [learner-driven workspace design](learner-driven-reverse-tree-design.md).

## Topic map

| Learner question | Concept | Optional deep dive |
| --- | --- | --- |
| Why use liquid clustering? | Physical file layout and scan cost | Selectivity and file rewrite cost |
| Where do min and max come from? | Per-file statistics and query pruning | Delta log `add.stats` |
| Do random UUIDs make min/max useless? | Key ordering, file overlap, and workload | UUIDv4, UUIDv1, and UUIDv7 |
| How is this different from Hive? | Date partitions and hash buckets | Static and dynamic partition inserts |
| What does `OPTIMIZE` change? | File rewrites and transaction-log actions | Incremental optimization and `OPTIMIZE FULL` |

The learner can start with any of the five questions. For example, “How does Hive pick a bucket?” can lead directly to Hive. A follow-up about a UUID can link back to key ordering and reuse the same checkpoint history.

## 1. Why liquid clustering exists

**Read check.** A selective customer query returns the same rows before and after clustering. What can make the query faster?

- A. The table returns fewer qualifying rows.
- B. The matching rows are concentrated in fewer files, and file statistics rule out more of the rest.
- C. Delta changes the customer IDs to make them easier to compare.

**Answer.** B. Physical layout changes the work the reader needs to do. [Delta Lake clustering](https://docs.delta.io/delta-clustering/)

| Recall card front | Answer to reveal |
| --- | --- |
| What does liquid clustering change? | Where rows are grouped in physical files. The query result stays the same. |
| Which workload is likely to benefit more, selective lookups or full-table scans? | Selective lookups when file statistics can rule out many files. |

**Reuse challenge.** A table has 24 equally sized files. A customer lookup has to consider 20 files under the current layout and three under a candidate layout. A full-table export considers 24 files in both. Which workload benefits, and what would you measure before choosing the new layout?

**Expected evidence.** The customer lookup drops from 20 candidate files to three. The export still considers 24. Compare representative queries with files and bytes read and account for the work of rewriting files. Award one rubric point for each of those three observations.

## 2. How min/max rules out a file

**Read check.** For `customer_id = 42`, a file has min `7` and max `91`. What does that tell you?

- A. The file can be skipped.
- B. The file definitely contains `42`.
- C. The file is a candidate because `42` falls inside its bounds.

**Answer.** C. The bounds can eliminate candidates. The row filter determines which rows match. [Delta protocol per-file statistics](https://github.com/delta-io/delta/blob/master/PROTOCOL.md#per-file-statistics)

| Recall card front | Answer to reveal |
| --- | --- |
| Where do the bounds come from? | The values present in the individual file for a column with statistics. |
| Where can Delta record those bounds? | In `minValues` and `maxValues` within the file’s `add.stats` entry in the Delta log. |

**Reuse challenge.** Predict which files to read for `customer_id = 42`, then reveal the rows.

| File | Min–max | Rows revealed after prediction | Outcome |
| --- | --- | --- | --- |
| A | `3–20` | `3, 11, 20` | Skip |
| B | `7–91` | `7, 91` | Read, no match |
| C | `40–45` | `40, 42, 45` | Read, one match |

**Expected evidence.** Classify each file and explain why B is still a candidate. Award one rubric point per correct file classification and one for the explanation.

## 3. Random UUIDs and time-based IDs

**Read check.** Every file contains a random mix of UUIDv4 customer IDs. Why might min/max skip few files for an ID lookup?

- A. The UUID range of each file is wide and overlaps many other files.
- B. UUID uniqueness creates a direct pointer from the ID to its file.
- C. File bounds only work on primary keys.

**Answer.** A. Clustering by UUID can make file ranges narrower by grouping nearby values. [Delta Lake clustering keys](https://docs.delta.io/delta-clustering/#choose-clustering-columns)

| Recall card front | Answer to reveal |
| --- | --- |
| How can UUIDv4 support skipping if the IDs are random? | Lay out files by UUID value so fewer file ranges overlap a given lookup. |
| Which time-based UUID puts a Unix timestamp at the front, and what does a filter on `event_time` use? | UUIDv7 puts the timestamp first. A direct filter on `event_time` uses the bounds for that column when available. UUIDv1 text starts with the low timestamp bits and can wrap in string order. |

**Reuse challenge.** Compare two query patterns. A support team frequently looks up one random `customer_id`. An analytics team almost always filters on `event_time`. Choose the first clustering key to test for each pattern and explain how you would compare them on the same table.

**Expected evidence.** Test `customer_id` for customer lookups and `event_time` for time-range queries. Compare file or byte counts using the same rows and representative filters. Award one rubric point per supported key choice and one for the comparison. [UUID formats in RFC 9562](https://www.rfc-editor.org/rfc/rfc9562.html#section-5)

## 4. Hive partitioning and bucketing

**Read check.** A Hive table is partitioned by day. A query filters only on `customer_id`. What can the date partition layout eliminate?

- A. Every day except the day the customer first appeared.
- B. Every directory whose name does not contain the customer ID.
- C. No day based on that filter alone.

**Answer.** C. Date partition pruning needs information that rules out a partition’s date. [Hive partitioned tables](https://hive.apache.org/docs/latest/language/languagemanual-ddl/#partitioned-tables)

| Recall card front | Answer to reveal |
| --- | --- |
| How does a Hive bucket differ from a date partition? | The partition groups rows by an explicit date value. A bucket groups rows by a hash of the bucket key into a fixed number of groups. |
| How do static and dynamic partition inserts differ? | A static insert supplies the partition value. A dynamic insert derives it from input rows. Both use the same partition layout. |

**Reuse challenge.** Three dates each have four files. In the bucketed variant, assume one file per bucket per date and that the engine can prune to the customer’s bucket. In the customer-clustered Delta variant, assume one of 12 file ranges contains the lookup UUID. Toggle the date filter and predict the candidate counts.

| Filters | Date-partitioned Hive | Date-partitioned, customer-bucketed Hive | Customer-clustered Delta |
| --- | ---: | ---: | ---: |
| Customer only | 12 | 3 | 1 |
| Customer and one date | 4 | 1 | At most 1. It depends on the remaining file’s date statistics. |

**Expected evidence.** Give the four Hive counts and explain why a date filter can further eliminate the Delta candidate only if its file statistics rule out the date. Award one rubric point per Hive count and one for the Delta explanation. The counts describe candidate files in this toy layout. [Hive bucketed tables](https://hive.apache.org/docs/latest/language/languagemanual-ddl-bucketedtables/) · [Hive dynamic partition inserts](https://hive.apache.org/docs/latest/language/languagemanual-dml/#dynamic-partition-inserts)

## 5. What `OPTIMIZE` changes

**Read check.** Which change should a learner expect from a successful clustering rewrite?

- A. New physical files and their statistics, with the same logical rows.
- B. A different `customer_id` for each rewritten row.
- C. One folder per clustering-key value.

**Answer.** A. Delta retires the replaced files from the new snapshot and adds their replacements. [Delta file actions](https://github.com/delta-io/delta/blob/master/PROTOCOL.md#add-file-and-remove-file)

| Recall card front | Answer to reveal |
| --- | --- |
| What does `dataChange: false` mean in a rewrite commit? | The file actions rearrange existing rows or update statistics without changing the logical data. |
| What follows changing `CLUSTER BY` if existing files need to use the new keys? | Changing keys changes the configuration. On open-source Delta 3.3+, `OPTIMIZE FULL` can recluster existing data as needed. |

**Reuse challenge.** Look up UUID prefix `7a` before and after the same rows are regrouped. Then switch the simulated clustering key to `event_time` and assume each resulting UUID range still contains `7a`.

| File | Before | Clustered by customer |
| --- | --- | --- |
| A | `03`–`f9` | `03`–`24` |
| B | `11`–`d5` | `39`–`61` |
| C | `08`–`97` | `7a`–`f9` |

**Expected evidence.** Three candidates before and one after clustering by customer. With the stated `event_time` layout, UUID bounds skip zero files. The lookup is unchanged, and the useful difference is the overlap of the column being filtered. Award one point per count and one for that explanation. These ranges are illustrative. [Incremental clustering and full reclustering](https://docs.delta.io/delta-clustering/#how-to-trigger-clustering)

## Progress and gamification

Use an illuminated side view of a brain as the progress display on a concept or named walkthrough. The front region represents **Read**, the center represents **Revise / Recall**, and the top cortex represents **Reuse / Apply**. Each region lights up to its own stage percentage. The overall percentage uses the three stage weights. For example, at 80% Read, 60% Recall, and 85% Reuse, the regions show those three levels and the overall score reads **76/100**.

Label each region with its stage, percentage, and point contribution, such as **Read 80% · 24/30**. Show **Fully learned** for this concept or walkthrough when all three stages reach 100%. Keep exact numbers and completion status available as text, and use a steady glow when reduced motion is enabled. Show the exploration trail separately. On a correct prediction, show the demonstrated outcome in plain language, such as **“You ruled out two files by range.”**

The compact prototype pairs a realistic brain with a milestone track at 25, 50, 75, and 100 points. A check marks each milestone reached. The 100-point milestone and **Fully learned** state appear together when all three stages are complete.

| Stage | Max points | Proposed scoring for this kit |
| --- | ---: | --- |
| Read | 30 | Fraction of the five Read checks passed. Reading a topic opens the check. |
| Revise / Recall | 30 | Fraction of the ten distinct flashcards recalled correctly before revealing the answer. Show due reviews separately and let the learner try again. |
| Reuse / Apply | 40 | Average of the five exercise scores, each calculated as rubric points earned divided by rubric points available. Unattempted exercises contribute zero. |

For stage results normalized to 0–1, the score is `30 × Read + 30 × Recall + 40 × Reuse`. For example, 80% Read, 60% Recall, and 85% Reuse contribute 24, 18, and 34 points, for **76/100**. Score the best demonstrated result for each item. Repeat visits, flips, and retries are useful practice and contribute evidence only when the learner demonstrates it. Keep the walkthrough’s scoring denominator fixed at the published activities. Give optional deep dives their own evidence so exploring further preserves the previous walkthrough score.

The proposed score reflects completed evidence. Spaced review still tells the learner when to recall an idea again. An optional persona from Profile can highlight relevant evidence, and the learner can decide when they have reached their goal. Points and activities remain available as the learner follows their own route.

## App integration notes

The existing app gives the three stages equal weight at the [concept level](../src/domain/mastery.ts) and [topic level](../src/domain/progress.ts), and the [understanding bar](../src/components/UnderstandingBar.tsx) also allocates one third to each. A future implementation needs one shared weight calculation for the displayed score and stage contributions. It also needs to distinguish demonstrated Read and per-card recall evidence from older diagnostics and recall-strength records. Preserve the existing records and show the review schedule separately from scored evidence.
