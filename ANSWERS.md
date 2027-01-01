# Answers

## Exercise 1: A new pizza on the menu

**Which schema stopped it, and why?**
`PizzaSchema` stopped it. `PizzaTypeSchema` now accepted `"vegetarian"`, but the menu had no price for it, so `menu[pizzaType]` was `undefined`. The error said `expected number, received undefined`, with the path `price`.

**What does that tell you about TypeScript types versus Zod checks?**
TypeScript checks my code while I write it, but Vitest removes the types and runs the code anyway. So a red line in the editor is only a warning. Zod is real code that runs, so it stops a bad value even when nobody looked at the editor. I need both: TypeScript finds mistakes early, and Zod checks the values that really arrive.

**Which file does the `orderPizza("vegetarian")` test belong in, and why?**
In `pizzashop.integration.test.ts`, because `orderPizza` calls `createPizza`, `sendOrder` and `chargeCustomer`. The test checks that they work together.

## Exercise 2: Testing `chargeCustomer`

**What was the bug, and what does it tell you about testing error messages?**
The error message had a typo: "cutomer" instead of "customer". The function did throw, so `toThrow()` without a message would have been green. Only a test with the exact message could find it. Error messages are read by real people, so when I write my own message, I should test the text too.

## Exercise 3: Testing the schemas themselves

**Why use `toEqual` and not `toBe` when you compare objects?**
`toBe` asks "is this the very same object in memory?". `toEqual` asks "do they have the same content?". `PizzaSchema.parse()` returns a new object, so `toBe` would fail even though every value is the same. For numbers, strings and booleans, `toBe` is fine.

## Exercise 5: `checkOutBook`

**Could the "between 1000 and 9999" test pass by luck?**
Yes. If the code returned a number from 1000 to 10500, most runs would still be green, and only sometimes one would fail. A test that is sometimes red is hard to trust.

I could run it 1000 times in a loop, which makes luck less likely. I chose something better: I decide what `Math.random` returns, with `vi.spyOn(Math, "random").mockReturnValue(...)`. With `0` the result must be exactly 1000, and with `0.999999` it must be exactly 9999. Now the boundaries are tested every time, with no luck involved.

## Exercise 6: `registerLoan` and `borrowBook`

**How do errors travel through a chain of functions?**
An error goes up to the function that called it, and then to the next one, until something catches it. `borrowBook` has no `try`/`catch`, so the error from `checkOutBook` goes straight through it to my test. Everything after the error is skipped: `registerLoan` never runs, so there is no loan for a book we don't have.

## Exercise 7: Borrowing limits

**Which function decides which error the member sees first? Would you want it the other way round?**
`borrowWithLimit` decides, because it calls `canBorrow` before `borrowBook`. If a member has reached the limit **and** the book has no copies, they only see "Borrowing limit reached".

I would keep it this way. If the member can't borrow anything, it doesn't matter whether this book is available. The other way round, they might pick another book first, and only then hear that they have reached their limit.

## Exercise 8: Find the integration bug

**The bug:** `findLoan` returned `id`, but `markReturned` expects `loanId`. The Zod error pointed at it: the path was `loanId`, `expected number, received undefined`.

**What does the editor say if you put the bug back? Which tool would have caught it first?**
With the return type `Loan`, TypeScript says: `Object literal may only specify known properties, and 'id' does not exist in type '{ loanId: number; title: string; memberId: number; }'`.

So TypeScript would have caught it first, while typing and before running anything. Without the return type it couldn't help, because `markReturned` accepts `unknown`. Then Zod finds it, but only when the code runs, and the integration test is what makes it run.

**Why didn't the unit tests catch it?**
Each unit test used its own input. The `markReturned` test got a perfect loan that I typed by hand, with `loanId`. It never got the object that `findLoan` really returns. The `findLoan` test only checked `title` and `memberId`, not the id. Both parts were tested, but not the connection between them.

## Exercise 9: Borrowing several books at once

**How did you know you hadn't broken anything when you refactored `canBorrow`?**
The tests from Exercise 7 were green before the refactor and still green after it, and I didn't change them. They test what `canBorrow` returns, not how it works inside, so I could safely move the limit to `borrowLimit`.

## Bonus: How much of your code is tested?

I had no untested line left to find. After Exercise 9, `library.ts` was already at 100%, because I wrote a test for every `throw` before I wrote the code.

So I tried it the other way round. I commented out the 3 tests that expect `"No copies available"` and ran coverage again. `library.ts` went down to 97%, and the table pointed at line 47: `throw new Error("No copies available")`. Then I put the tests back.

**Does 100% coverage mean your code has no bugs?**
No. Coverage shows which lines ran, not whether the result was right.

In Exercise 8, coverage would have given a hint, but not the answer. With only the unit tests, `returns.ts` had about 86% coverage, and the two missing lines were inside `returnBook`. So it showed that nobody had tested `returnBook`. But the line with the bug, in `findLoan`, counted as covered.

My own code has an example too. The library has one copy of Neuromancer, but `borrowBooks(["neuromancer", "neuromancer"], member)` gives two loans, because `checkOutBook` never lowers `copiesAvailable`. The exercise doesn't ask for that, and coverage still says 100%.

## How I tested my work

`npm test` after the last change:

```
 Test Files  8 passed (8)
      Tests  59 passed (59)
```

![The output of npm test: 8 test files and 59 tests passed](npm-test.png)

The picture shows the real output of `npm test`, saved as an image with a small script. The 59 tests include 1 test for `math.ts` from the lesson. The tests pass with Vitest 4 (the version in this project) and with Vitest 5 (the version you get if you install today).

I also ran the tests again on every commit. All the `red:` commits fail, and all the other commits are green.

**Can my tests fail?** I broke the code on purpose in a copy, in 14 different ways, for example `<=` instead of `<` in `canBorrow`. My tests caught 12 of them. These two were still green:

| What I broke | Why no test saw it |
|---|---|
| `borrowBooks` gave every loan to member 1 | I only checked the titles and the number of loans |
| `findLoan` always returned loan ID 1 | I only checked `title` and `returned` |

I added one test for each, and now both mistakes give a red test. My coverage was already 100% before I added them, so this is another example for the bonus question.

**A surprise: some tests were green before I wrote the function.** In the red commit for `registerLoan`, only 1 of the 3 new tests failed. The other two only say `toThrow()`. Calling a function that doesn't exist also throws an error, so those tests passed for the wrong reason. They only became useful after I wrote the function. That is why I check the exact message when the error is my own.
