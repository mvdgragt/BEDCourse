# Week 11 – SonarQube answers

I scanned my library API from the Sentry week. It is written in JavaScript, not TypeScript, and it has no `src` folder, so some file names are different from the assignment. I used SonarQube Community Build 26.12.

All numbers come from real scans on 31 December 2026. Where something did not work like the assignment says, I write that down.

---

## Exercise 1: SonarQube in Docker

**Question: What does `docker ps` show you? Which columns tell you that SonarQube is running, and on which port?**

It shows a list of all containers that are running now. For SonarQube I saw:

| NAMES | IMAGE | STATUS | PORTS |
| --- | --- | --- | --- |
| my-sonarqube | sonarqube | Up 44 seconds | 0.0.0.0:9000->9000/tcp |

**STATUS** tells me that it is running: "Up". **PORTS** tells me where: port 9000 on my computer goes to port 9000 in the container. "Up" only means that the container has started. SonarQube itself needed about 45 seconds before I could use it.

**Question: Why run SonarQube in Docker instead of installing it directly on your computer?**

SonarQube needs Java, a database and a search engine. With Docker I get all of that in one image, and nothing is installed on my computer. Everybody in a team can start the same version with the same `compose.yml`. When I am done, I can remove the container, and my own computer is still clean.

---

## Exercise 2: Your first scan

Screenshot: [ex2-first-scan-overview.png](screenshots/ex2-first-scan-overview.png). I took it later, from a second project where I scanned the same first commit again.

**Question: Did your project pass or fail the quality gate? How many issues did SonarQube find with the default profile, and how many with Sonar way comprehensive?**

It **passed** both times. The default profile found **0 issues**, and Sonar way comprehensive found **2**.

I did not trust the 0 issues in 323 lines of code. So I scanned a small file with mistakes that I made on purpose, and SonarQube missed most of them too.

The reason was the **quality profile**, the list of rules that are switched on. The default profile in this version is "Sonar way core", with 200 JavaScript rules. Rules like "Prefer top-level await" and "unused variable" are not in it. I changed my project to **"Sonar way comprehensive"**, with 425 rules, and scanned the same code again. Then it found the 2 issues.

The gate passed because it only looks at new code, and a first scan has no new code yet. All the numbers below use the comprehensive profile.

---

## Exercise 3: Read before you fix

The first scan had only two issues. The third one appeared after I fixed the second.

### Issue 1: String literals with escaped backslashes should use `String.raw`

- **Where:** `index.js`, line 83 (rule S7780)
- **What is wrong:** in a normal string I must write `\\` to get one `\`. That is hard to read, and it is easy to write one too many or too few.
- **Compliant code:** ``String.raw`\$&` `` instead of `"\\$&"`
- **Do I agree?** A little. The code worked, so it is not a bug. But the new version shows exactly the text that I want.

### Issue 2: Deprecated APIs should not be used

- **Where:** `index.js`, line 239 (rule S1874)
- **What is wrong:** `Sentry.setupExpressErrorHandler(app)` is deprecated in version 11. Sentry now catches Express errors by itself, and the function will be removed in the next major version.
- **Compliant code:** remove the line.
- **Do I agree?** Yes. It works today, but one update later my app would not start.

### Issue 3: Web application technologies should not disclose version information

- **Where:** `app.js`, line 9 (rule S5689)
- **What is wrong:** Express adds the header `X-Powered-By: Express` to every answer. An attacker then knows which framework I use, and can search for known problems in it.
- **Compliant code:** `app.disable("x-powered-by");`
- **Do I agree?** Yes. It does not make the app safe by itself, but it is one line, and no user needs that header.

**Question: Explain each of the three groups your SonarQube uses, with an example.**

My version uses the qualities:

- **Security:** can somebody misuse the code? Example: the `X-Powered-By` header.
- **Reliability:** can the code do the wrong thing or crash? My project had no issues here. An example is a condition that is always true.
- **Maintainability:** is the code hard to read or change? Example: the deprecated Sentry function, or an unused variable.

**Question: SonarQube, your tests and Sentry all help you find problems. What does each one find that the others can't?**

- **Tests** find code that does the wrong thing. SonarQube does not know that page 3 must start at book 21. My test does.
- **SonarQube** finds problems in code that works, also in code that nobody has run or tested. All my tests can be green with a deprecated function.
- **Sentry** finds what really happens to real users, for example when the database goes down at night. You can't see that by reading code.

---

## Exercise 4: Get the token out of your code

I searched the whole project for the token. It is only in `.env`, and `.env` is in `.gitignore`.

**Question: What could someone do with your SonarQube token if they found it? What about a database password or a Sentry DSN?**

- **SonarQube token:** send fake scans to my project, so I can't trust the results any more. My server runs on `localhost`, so a stranger can't reach it, but a company server could be reached. My token only works for one project. A user token could do more.
- **Database password:** this is the worst one. If they can reach the database, they can read, change or delete everything, also personal data.
- **Sentry DSN:** they can send fake errors and use up my quota. They can't read my errors.

Deleting the secret in a new commit is not enough, because it is still in the Git history. You must also make a new one.

**Question: Why is it better to put settings like the project key in `sonar-project.properties` than in a long command?**

The file is in Git, so everybody uses the same settings, and I can see who changed what. I can write comments in it. A long command is easy to type wrong, and with a wrong project key the scan doesn't go to the right project.

---

## Exercise 5: Scan only your own code

| | Without exclusions | With exclusions |
| --- | --- | --- |
| Files | 14 | 12 |
| Lines of code | 470 | 326 |
| Issues | 2 | 2 |

**Question: What changed in the numbers, and why? Why is it a problem when a tool reports issues in code you didn't write?**

The lines of code went down by 144: 136 from my test file and 8 from `vitest.config.js`. Before, the test file was judged as app code, and SonarQube even said that it had 0% coverage. The number of issues stayed the same, because both issues were in my own code. `node_modules` was never in the numbers, because the scanner skips it by default.

I can't fix code that I didn't write, and my changes disappear when it is installed or generated again. If there are hundreds of those issues, I stop reading the list, and then I also miss the issues in my own code.

---

## Exercise 6: Fix, test, repeat

My project had no tests before this week, so I had to write them first. I moved the routes to `app.js` and the database connection to `db.js`, because `index.js` started the server as soon as a test imported it. The tests use fake database calls, so they don't touch real data.

My code had no promise chain to fix. The connection already used `async`/`await` with `try/catch`.

| Rule | File | What I changed | Tests still green? |
| --- | --- | --- | --- |
| Use `String.raw` for escaped backslashes | `app.js` | ``String.raw`\$&` `` instead of `"\\$&"` | Yes |
| Deprecated APIs should not be used | `app.js` | Removed `setupExpressErrorHandler` | Yes |
| Do not disclose version information | `app.js` | Added `app.disable("x-powered-by")` and a test | Yes |
| Unused variable, and value never read (2 issues) | `utils/genreStats.js` | Removed the variable | Yes |

I must be honest about the last row: those two issues come from the bad code that I added on purpose in Exercise 8. My own code only had three.

**Question: Why run your tests after every fix, even when the change looks small?**

A small change can still break something. In the `String.raw` fix, one wrong backslash would break the search for books with a `%` in the title. SonarQube would not see that, but my test checks it. And if I run the tests after every fix, I know exactly which change broke the code.

My tests can't see everything. They don't check if errors still arrive in Sentry. So for the Sentry fix I sent errors to a fake Sentry server on my own computer, before and after the change. The errors arrived both times.

**Question: Choose one of your fixes. Is the code easier to read now?**

The Sentry fix: yes. There is one line less, and nobody has to remember that the line must stand after the routes and before the error handler. There is also a small disadvantage: you can't see in `app.js` any more that Sentry catches the errors, so I explained it in a comment.

---

## Exercise 7: Test coverage in SonarQube

Screenshot: [ex7-low-coverage.png](screenshots/ex7-low-coverage.png)

`utils/reportError.js` had 0% coverage. I wrote one test for it, and it went to **100%**. The whole project went from 70.4% to 72.0%. After that I also wrote tests for authors, members, loans and the database check, and the project reached 89.4%.

**Question: Compare the coverage percentage in SonarQube with the table Vitest prints. Are they the same?**

No, but they are close. These are the numbers from the last scan:

| | Vitest | SonarQube |
| --- | --- | --- |
| Statements | 92.40% | not shown |
| Lines | 93.28% | 92.7% |
| Branches | 84.21% | 84.2% |
| Coverage | no single number | **90.3%** |

SonarQube puts lines **and** branches together in one number. Vitest shows them separately. That's why 90.3% is between the lines and the branches. The branches are the same. The lines differ a little, so the tools probably don't count exactly the same lines, but I did not find out which ones.

**Question: Why does the script use `&&` between the two commands? What happens if a test fails?**

`&&` means: only run the second command if the first one worked. If a test fails, the scan does not start. That is good, because SonarQube would otherwise get a report from broken code, or an old report.

---

## Exercise 8: Make the quality gate fail, then pass

Screenshots: [failed](screenshots/ex8-gate-failed.png) and [passed](screenshots/ex8-gate-passed.png)

"Sonar way" has four conditions for new code: no new issues, at least 80% coverage, at most 3% duplicated lines, and all security hotspots reviewed.

I added `utils/genreStats.js` with a fake password, an unused variable and functions without tests. The gate **failed on one condition**: 2 new issues, and both were about the unused variable.

Two things surprised me:

1. **The password was not found.** I used `const dbPassword = "secret123"`, and SonarQube did not report it.
2. **The coverage condition did not fail.** My new file had 0%, but the coverage of all new code together was still 83.1%.

I fixed everything in three commits: I removed the unused variable, removed the password, and wrote three tests. At the end the gate passed, and the coverage on new code was 94.9%.

**Question: Change the password to `"secret123"` and scan again before you fix it. Does SonarQube still find it? What does that tell you about a green quality gate?**

No. My project had `"secret123"` from the start, and SonarQube never reported it. In a separate test project I compared it with a password that looks real, `"Xk9vQ2mLw7Rt"`. SonarQube did report that one, also inside a database URL. It seems that the rule skips simple values that look like an example.

After I removed only the unused variable, the gate was **green, with the password still in the code and no tests for the file**. So a green gate does not mean that the code is safe. It means that the tool did not find anything. But `secret123` can be a real password too, so a human must still read the code.

**Question: Why does the quality gate focus on new code, and not on all the code in the project?**

In an old project with thousands of issues, the gate would always be red. Nobody can fix everything at once, so people would stop looking at it. With a gate on new code, the team can start today: everything new must be good. The old code gets better step by step, because you also fix it when you change it.

**Question: In a team, what could you use a failing quality gate for?**

To stop a merge. The scan runs automatically on every pull request, and if the gate is red, the code can't be merged into `main`. Then the reviewer doesn't have to look for unused variables, and can think about the bigger questions. And the rule is the same for everybody.

---

## Exercise 9: Security review and final report

**Security hotspots:** there were **0** in every scan, so I had nothing to review. This version of SonarQube also shows hotspots as "Deprecated". The `X-Powered-By` problem came as a normal security issue.

**Accept:** in my project I fixed every issue, so there was nothing left to accept. I could have accepted the `String.raw` issue, because it was not a bug. To practise, I used the second project with my first commit. There I marked the `String.raw` issue as **Accept**, with this comment:

> Accepted: this string has only one escaped backslash and a comment above it explains what it does. The code works and is tested, so this is a matter of taste.

### Quality report

| | First scan | Final scan |
| --- | --- | --- |
| Quality gate | Passed (no new code yet) | Passed |
| Lines of code | 323 | 346 |
| Issues | 2 | 0 |
| Security hotspots to review | 0 | 0 |
| Coverage | 0.0% | 90.3% |

**What changed the most, and what caused it?**
The coverage, from 0% to 90.3%. I had no tests at all, and now I have 34. The number of issues did not change much, because there were only two.

**Which fix are you proudest of, and why?**
The Sentry fix. I did not only remove a line because a tool told me to. I checked that the errors still arrive. And after that fix, SonarQube showed the `X-Powered-By` issue, which it had not reported before.

**What's left, and would you fix it next, or leave it?**

- `index.js` and `instrument.js` have 0% coverage. I would leave them. They only start the app, and I notice immediately if they don't work.
- My tests use a fake database, so they don't check the real SQL or the rules in Postgres. I would fix that next, with a few tests on a separate test database. SonarQube does not tell me about this: the coverage looks good.

**Question: What could go wrong if a team marks issues as Accept or False positive too often?**

It becomes the easy way to get a green gate. The issues disappear from the list, but the problems are still in the code. New people think that everything is fine. One day somebody also accepts a real security problem, because clicking "Accept" has become a habit. That's why you should always write a reason, and let a colleague look at it.

**Question: If you could only keep two of tests, Zod, Sentry and SonarQube on a real project, which would you choose, and why?**

**Tests and Zod.** Tests tell me that the app does what it should, and they let me change code without fear. Zod stops bad data before it reaches my database, for every request, also the ones I never thought of.

I would miss Sentry the most, because without it I only hear about errors when users complain. SonarQube is useful, but this week showed me that it can miss a password, and that my tests had to check its advice.
