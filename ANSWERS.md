# Week 12 – CI answers

My "main" branch for this homework is `week12/ci-homework`. The code comes from my week 10 homework. All results come from real runs on 31 December 2026, and you can see them in the **Actions** tab.

---

## Exercise 1: Your first workflow

**Question: What do `on`, `runs-on`, `strategy.matrix` and `steps` do?**

- **`on`** says when the workflow starts. Mine starts on a push to `week12/ci-homework`, and on a pull request into it.
- **`runs-on`** says which computer does the work. `ubuntu-latest` is a new, empty Linux computer from GitHub.
- **`strategy.matrix`** makes one job for each value in the list. With two Node versions I get two jobs, and they run at the same time.
- **`steps`** are the things that one job does, from top to bottom. If a step fails, the job stops and is red.

**Question: Why did nothing happen after your first push, when the file still said `main`?**

Because the template only listens to `main`. I first pushed the template with `[ "main" ]`, and there was no run at all. Then I changed it to my own branch name and pushed again, and the run started immediately. There was no error message the first time, so a wrong branch name is easy to miss.

**My first run was red.** The template tests on Node 18, 20 and 22, and Node 18 failed:

```
SyntaxError: The requested module 'node:util' does not provide an export named 'styleText'
```

My version of Vitest needs something that Node 18 does not have. The job for Node 20 was **cancelled**: when one job in a matrix fails, GitHub stops the others. I removed Node 18, and then the run was green.

---

## Exercise 2: Read the report

Screenshot: [ex2-green-checks.png](screenshots/ex2-green-checks.png)

**Two jobs** ran, `build (20.x)` and `build (22.x)`, because there were two versions in the matrix. Each job ran all 57 tests.

In the `npm test` step I found the test **files**, for example `pizzashop.test.ts` with 10 tests and `library.test.ts` with 21 tests. Vitest does not print the name of every test when they are all green. For that you need `vitest run --reporter=verbose`.

**Question: Why can a test pass on your laptop but fail in CI?**

Because CI starts with an empty computer. It only has what is in Git. My first run is an example: my laptop has Node 24, so I never saw the problem with Node 18.

Other reasons:

- a file that I forgot to commit, for example `package-lock.json`
- a package that is on my laptop but not in `package.json`
- a `.env` file or a database that CI does not have
- Linux sees `Library.ts` and `library.ts` as two different files, and my Mac normally does not

---

## Exercise 3: Red on purpose

Screenshot: [ex3-expected-received.png](screenshots/ex3-expected-received.png)

I wrote a test that says that -1 + -2 is 3. The log shows:

```
FAIL  math.test.ts > add > sums negative numbers
AssertionError: expected -3 to be 3
- Expected  3
+ Received  -3
```

Here the test was wrong, not the code. I fixed it, and the pull request became green.

The runs on the pull request started with the event **`pull_request`**. After the merge, a new run started on `week12/ci-homework` with the event **`push`**, because a merge puts new commits on the branch.

**Question: Why is a red cross on the pull request better than one after merging?**

On the pull request, the mistake is only on my own branch, and nobody else has it. I can fix it calmly. After merging, it is in the branch that everybody uses. Others get my mistake when they pull, and they don't know if the red cross comes from their code or from mine.

---

## Exercise 4: Check types in CI

Screenshot: [ex4-type-check-red.png](screenshots/ex4-type-check-red.png)

`npm run typecheck` did not work at first. My week 10 project had no `tsconfig.json`, and then `tsc --noEmit` only shows its help text and fails. I added a `tsconfig.json` with `strict: true`. After that it found no errors in my code.

Then I added `const copies: number = "three";`. All 58 tests were still **green**, but CI was red at the type check: "Type 'string' is not assignable to type 'number'".

**Question: Would this step have caught the _possibly null_ bug from Week 11, Exercise 9?**

Yes, but only in TypeScript and only with `strict`. I tested it with a small copy of that route. With `strict`, I got `'item' is possibly 'null'`. Without `strict`, there was no error at all.

In my own Week 11 API it would not have helped, because that project is written in JavaScript, so there are no types to check.

---

## Exercise 5: Pick your Node versions

On 31 December 2026 these LTS versions are supported:

| Version | Supported until |
| --- | --- |
| 22 | April 2027 |
| 24 | April 2028 |
| 26 | April 2029 |

Node 18 and 20 are too old and don't get security updates any more. I changed the matrix to `[22.x, 24.x, 26.x]` and added `"engines": { "node": ">=22" }`. I also changed `checkout` and `setup-node` from v4 to v7, because GitHub showed a warning that v4 uses an old Node version.

**Question: What's the difference between `npm ci` and `npm install`, and why does CI use `npm ci`?**

`npm install` reads `package.json`, and it may change `package-lock.json`. `npm ci` deletes `node_modules` and installs exactly the versions in `package-lock.json`. It never changes that file. If the two files don't match, it stops. I tested that:

```
`npm ci` can only install packages when your package.json and package-lock.json are in sync.
Missing: express@5.3.0 from lock file
```

CI uses `npm ci` because every run must test the same versions. Otherwise CI can be red one day because of a new version of a package, and not because of my code.

---

## Exercise 6: Protect the branch

Screenshot: [ex6-blocked-merge.png](screenshots/ex6-blocked-merge.png)

I protected `week12/ci-homework`: it needs a pull request, and all three jobs must be green. The rule is also for me as the owner. My repository is public, so GitHub enforces the rule.

I opened [pull request 7](https://github.com/mvdgragt/BEDCourse/pull/7) with a failing test and tried two things:

- **Merge it:** "Pull request #7 is not mergeable: the base branch policy prohibits the merge."
- **Push directly to the branch:** "Protected branch update failed", and the push was rejected.

On the page, the **Merge pull request** button is grey, and all three checks have the label **Required**. GitHub does not write "merging is blocked" anywhere. Only Node 26 really failed. The other two jobs were cancelled because of that, but a cancelled check also blocks the merge.

The status badge is at the top of `README.md`.

**Question: What does branch protection do that CI alone can't?**

CI only tells me that something is wrong. It is a red cross, and I can still click on merge. Branch protection **stops** me. It also stops a direct push, so nobody can go around the pull request.

---

## Exercise 7: Fix the broken workflow

| Commit | What I saw | The bug | The fix |
| --- | --- | --- | --- |
| 1 | No run at all | It listens to `master`, and I don't use that branch | My own branch name |
| 2 | `Could not read package.json: ENOENT` | The code was never downloaded | Add `actions/checkout` |
| 3 | `vitest: not found` | The packages were not installed | Add `npm ci` |
| 4 | **Green**, but both jobs used Node 24.24.0 | `matrix.node` does not exist. The name is `matrix.node-version` | Use the right name |

After the last fix, the log showed Node 20.20.2 in one job and Node 22.24.0 in the other.

**Question: Which bug was the most dangerous, and why?**

The wrong matrix name. A name that does not exist is just empty, so GitHub used the Node version that was already on the computer. The jobs were called `test (20.x)` and `test (22.x)`, and both were green, but **nobody tested on 20 or 22**. The other bugs made the run red or stopped it, so you notice them sooner or later. This one gives you a false feeling of safety.

The wrong branch name comes second. It also gives no error, but at least you can see that there are no checks.

---

## Exercise 8: Coverage in CI

Screenshot: [ex8-coverage-red.png](screenshots/ex8-coverage-red.png)

I set the threshold to 80%, and the job for Node 24 uploads the `coverage/` folder. Then I deleted the test "findLoan throws for an unknown loan":

| | Branches, all files | Branches, `returns.ts` | CI |
| --- | --- | --- | --- |
| All tests | 100% | 100% | Green |
| One error test deleted | 92.85% | 50% | **Green** |
| The same, with `perFile: true` | 92.85% | 50% | **Red** |
| Test put back | 100% | 100% | Green |

With `perFile: true`, CI found the missing test:

```
ERROR: Coverage for branches (50%) does not meet global threshold (80%) for returns.ts
```

**Question: Why did CI stay green without `perFile`?**

Without `perFile`, Vitest looks at the total of all files together. The other files have so much coverage that one missing test does not matter: the total was still 92.85%, and that is more than 80%. With `perFile: true`, every file must reach 80% by itself. `returns.ts` had only 50%, so it could not hide any more.

**Question: Would a 100% threshold be a good idea?**

No. In week 10 I wrote that coverage shows which lines ran, not whether the result was right. My library has 100% coverage, and you can still borrow the only copy of Neuromancer twice.

With a 100% threshold, people write tests only to make the number green, for example tests without a good `expect`. It also takes a lot of time for code that is not important. I think 80% for each file is better: it finds files that nobody tested, and I can still decide which tests are useful.

---

## Exercise 9: CI for my Sentry API

This is on the branch [`week12/api-ci`](https://github.com/mvdgragt/BEDCourse/tree/week12/api-ci). I started from my Week 11 SonarQube homework, because that is the newest version of the API and it already has tests.

- `shouldReport(error)` is in its own file. It returns `false` for a `ZodError` and `true` for everything else. It has three tests.
- `reportError` was already tested with `vi.mock("@sentry/node")`, so nothing goes to the real Sentry.
- The workflow runs with `NODE_ENV: test` on Node 22, 24 and 26. All 37 tests are green, without a `.env` file and without a database, because the tests use fake database calls.

**Question: What does Sentry do without a DSN? If CI did need the DSN, where would it go?**

Without a DSN, Sentry is switched off, and it does not crash. I tested it: `captureException` still gives back an id, but `isEnabled()` is `false` and there is no transport, so nothing is sent.

If CI needed the DSN, I would save it in GitHub under **Settings → Secrets and variables → Actions**, and use it in the workflow like this:

```yaml
env:
  SENTRY_DSN: ${{ secrets.SENTRY_DSN }}
```

It should never be in `ci.yml` itself, because everybody can read that file. GitHub also hides secrets in the logs, and does not give them to pull requests from forks.
