# Day 7 – 16 Nov 2026
Async JavaScript + fetch (Chai aur JS #37, #39, #40, #41)

## Learned
1. async/await: an `async` function always returns a Promise; `await` pauses until it settles, so async code reads top to bottom instead of nested `.then()` calls.
2. fetch only rejects when there's no response at all (network down, timeout). A 404 or 500 still "succeeds", so always check `res.ok` / `res.status` before `res.json()`.
3. `Promise.all` runs requests in parallel, and a timeout (`AbortSignal.timeout`) stops a slow API from hanging the app. Wrap it all in try/catch and print a clear error message.

## Build
- `practice/day-07-fetch.js`: calls the GitHub API for a user and their repos, handles timeout / 404 / 500 / rate limit, and prints a clean summary.

## Open question
- How do I retry a failed request automatically (e.g. after a 429 or 503) without hammering the API?
