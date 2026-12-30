# Answers

I built this on my library API from `week10/sequelize`, so I use `books` where the assignment says `items`, and Sequelize instead of Prisma. I used `@sentry/node` version 11.

## Exercise 1: Install the alarm system

**Why must `instrument.js` be imported before everything else?**
Sentry has to be awake before the other packages load. It connects itself to Express and Node's HTTP code while they are loading, so it can follow each request. If Express is loaded first, Sentry misses that moment. Errors that happen while the app starts are also missed if Sentry isn't running yet.

**Why do we keep the DSN in `.env` instead of in the code?**
The DSN is the address where my errors go. It isn't a password, because nobody can read my errors with it, but anyone who has it can send fake errors to my project. With `.env` it stays out of GitHub. It also lets each developer or server use a different Sentry project without changing the code.

## Exercise 2: Your first error report

**What did Sentry record without extra information from me?**

- The type and message of the error, and the time
- The stack trace, with the file, the line number and the code around it
- The request: method, URL and headers, for example which browser or tool was used
- The Node.js version, the operating system and information about the computer
- The environment
- The name of my computer and the IP address of the user
- Breadcrumbs from `console.log`
- The list of installed packages

An IP address is personal data, so in a real app I should think about whether I want to store it.

## Exercise 3: Order matters

**What happened when the handler was above the routes, and why?**
Express runs middleware from top to bottom. When a route throws an error, Express only looks for error handlers **below** that route. A handler above the routes has already been passed, so it never sees the error.

In Sentry version 10 that is exactly what happens: with the handler above the routes, no event arrives. In version 11 the event **still arrived**, even without any handler. Version 11 catches Express errors by itself, and `setupExpressErrorHandler` is marked as deprecated. I kept it in the right place because the assignment asks for it.

The rule is still important for my own error handler at the bottom of `index.js`.

## Exercise 4: Catch the errors you already catch

**Why didn't the errors inside `try/catch` reach `setupExpressErrorHandler` by themselves?**
Because `catch` stops the error. My route sends a 500 response itself, so for Express everything went fine and there is no error to pass on. That's why I have to call `captureException` myself.

**Did Sentry show the failed requests as separate issues, or group them?**
It grouped them. I called five different routes in development and one in production, and Sentry made **one issue with 6 events**. The errors all start in the same place, inside Sequelize, where it connects to the database. Sentry looks at that place in the code, not at the URL.

That is useful because one broken database is one problem. I'd rather see "1 issue, 500 events" than 500 separate issues, and the counter shows me how serious it is. With the `feature` tag I can still see which parts of the app had the problem: 3 events for books, and 1 each for authors, members and loans.

**Something I found:** at first only one of my routes showed up. Sentry has a filter called `Dedupe` that skips an error if it looks the same as the one before it. When the database is down, Sequelize gives the same error in every route. I turned the filter off in `instrument.js`.

## Exercise 5: Breadcrumbs and tags

**What is the difference between a breadcrumb and a tag?**
A breadcrumb tells what happened **before** the error, step by step. A tag is a label **on** the error that I can search for.

- A breadcrumb helps when I open one error and want to know the story. `Fetch book 999999` tells me which book the user asked for.
- A tag helps when I have many errors. With `feature:loans`, the team that works on loans sees only their own errors.

## Exercise 6: One helper instead of copy-paste

**What does each tool give you that the other doesn't?**
My helper uses `console.error` and Sentry.

`console.error` is direct. I see the error in my terminal while I'm coding, without internet or an account. But nobody is watching the terminal of a server at night, and the text can be gone after a restart.

Sentry saves the errors, groups them, adds information about the request and can send me an alert. But it needs an account and an internet connection.

In my code every `catch` block calls `handleError`. It decides which status code to send, and calls `reportError` only for real problems.

## Exercise 7: Not every error belongs in Sentry

**Why is it a problem if Sentry fills up with errors that aren't bugs?**
With 200 emails a day, I stop reading them. Then the one email about a real bug gets lost between the others. An alarm only works if people still react to it.

**One other error that shouldn't go to Sentry, and one that always should**

- Shouldn't: a member tries to borrow a book that is already borrowed (409). The app works exactly as planned.
- Should: the database can't be reached. No user can fix that, and it affects everyone.

## Exercise 8: Development or production?

**Why would a team want to see development and production errors separately?**
In development I break things on purpose all the time. An error in production means that a real user has a problem now, so it needs attention first. If they are mixed, I can't see which is which.

**What could go wrong if `/debug-sentry` were left open in production?**
Anyone could call it again and again. Sentry would fill up with fake errors, the real ones would be hard to find, and we could use up the number of events in our plan. After that, Sentry may not accept real errors any more.

## Exercise 9: Be the detective

### Incident report: a missing book gave a 500

**What happened**
A user opened `/books/999999`, a book that doesn't exist. They got a 500 with "Something went wrong on the server". It looked as if our app was broken, but the book just wasn't there.

**How Sentry helped**

- The error message: `Cannot read properties of null (reading 'title')`. Something was `null`, and we tried to read its title.
- The stack trace: it pointed to the line in `index.js` with `book.title.toUpperCase()`. So `book` was `null`.
- The breadcrumb: `Fetch book 999999`. That was the id that caused it.

**The fix**
`findByPk` returns `null` when it finds nothing. I now check for that first and return a 404 with "Book not found". It doesn't go to Sentry, because a missing book isn't a bug. I also check every `:id` with Zod now, so `/books/abc` gives a 400 with a clear message.

**Prevention**

- An integration test for a book that doesn't exist would have found this in a second. I only tried a book that exists.
- With TypeScript, my editor would have warned me that `book` is possibly `null`. This project is in JavaScript, so I didn't get that warning.
