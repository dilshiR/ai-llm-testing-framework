# AI evaluation reporter

The configured reporters produce `playwright-report/index.html` and
`reports/evaluation-summary.json`. Run the real evaluations with:

```sh
npx playwright test tests/realPolicyEvaluation.spec.ts --fully-parallel --workers=3
```

The reporter reads `evaluation-result` JSON attachments in the coordinator process
and writes once in `onEnd`; test workers never share an output file. Attachments
can contain a buffer or a file path. Existing assertions and run status are untouched.

Each scenario includes the EvaluationResult fields (`prompt` is the customer
question; `reason` is the AI explanation), evaluation status, Playwright status,
and all retry attempts. Summary counts and accuracy use the last attempt of each
test/project. Earlier failed evaluations remain in `attempts`.

`totalEvaluatedScenarios` counts valid final evaluations only. Accuracy is the
percentage whose expected and actual decisions match, rounded to two decimals;
it is null when there are no valid evaluations. Missing, malformed, duplicate,
or inconsistent attachments are `unavailable`, counted separately, and never
counted as passed. A correct decision can coexist with a failed Playwright test;
these statuses are independent.

`evaluationTestFiles` identifies files that must provide attachments, including
when tests fail before attaching, are skipped, or never run. Update the list in
`playwright.config.ts` when adding evaluation suites. Other tests are included
only if they emit an evaluation attachment. Missing attachments cannot supply
scenario details; those entries retain the test title and ID. In particular,
JSON parsing or response validation assertions in the current real policy tests
can fail before an EvaluationResult exists.

The report covers one Playwright invocation. Separate shards/processes need
separate output paths and later aggregation; abrupt process termination may
prevent `onEnd` from writing a report. Each normal run overwrites the prior JSON.

Reporter regression checks (without calling Ollama or replacing the real summary):

```sh
npx playwright test tests/aiEvaluationReporter.spec.ts --reporter=line
```

## Repetitions and accuracy

`decisionAccuracyPercentage` remains a compatibility alias for
`finalAttemptDecisionAccuracyPercentage`. Both exclude unavailable final results.
`firstAttemptDecisionAccuracyPercentage` uses valid retry-0 evaluations only.
`evaluationCoveragePercentage` is valid final evaluations / scheduled evaluations;
null percentages mean an empty denominator. Missing attachments, invalid
attachments, and tests with no completion event have separate counts. These are
evidence states: a missing attachment does not prove an infrastructure failure.

Each execution includes `repeatEachIndex`, project, scenario ID when available,
and retry history. `decisionConsistency` groups repetitions by project, file,
and test title path. It uses first attempts only: the largest decision count /
valid first attempts, or null with fewer than two valid observations. Missing
observations are reported alongside it. It measures agreement on decisions,
not explanation similarity or correctness. Repeated executions count as separate
observations; retries do not. Keep prompts and expectations stable across repeats.

The reporter currently validates the `allowed | not_allowed | unclear` decision
domain used by the real policy suite. Other decision domains need an explicit
schema before being included. Groundedness is not a decision value.
