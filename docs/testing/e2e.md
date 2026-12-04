# Browser checks on Vercel previews (COM-58)

Unit and component tests run in jsdom: no real layout and no real sign-in. This Playwright suite signs in to a **branch preview** as a Clerk test user and checks the real app in Chromium.

## What it covers

| Spec | Checks |
|---|---|
| `auth.spec.js` | Signs in; the collection shows the 40 sample comics in 14 titles |
| `collection-layout.spec.js` | COM-53: the title and creator lists scroll inside their pane; the page and the issues panel don't move |
| `creators.spec.js` | COM-59/56: creators by issue count, Writers/Artists filters, series groups, title search by creator, creator links in a comic's details |
| `add-comic.spec.js` | COM-55: Find → one match → review filled in (publisher, year, month, writers, artists, other credits) → Add; the comic is saved with its credits |
| `price-check.spec.js` | COM-61, at phone size: owned and not-owned issues, the eBay sold link, no sideways scrolling, 44px buttons, Add hands off to Add Comic |

## Safety rails

- **Preview only.** `playwright.config.js` refuses any URL that isn't a branch alias (`comic-collection-tracker-git-<branch>-davds-projects-f6b20bc7.vercel.app`, not `main`). Branch previews use the preview database; production and `main` builds don't.
- **Test user only.** `e2e+clerk_test@example.com` on the Clerk development instance. `+clerk_test` addresses are never emailed. Setup creates the user if needed.
- **Fixed sample collection.** Before each run, setup resets the test user's collection to `e2e/fixtures/comics.js`: it adds what's missing and deletes anything else (for example, a comic left by a failed run).
- **No ComicVine or S3.** ComicVine searches, credits, cover downloads and cover uploads are stand-in responses (`mockComicVine` in `e2e/helpers.js`), so runs are repeatable, don't use the ComicVine request allowance, and leave no files in the bucket. Saving comics is real.

## One-time setup

`.env.e2e.local` (gitignored) holds:

| Key | Where it comes from |
|---|---|
| `CLERK_PUBLISHABLE_KEY` | Development instance `pk_test_…` (public) |
| `CLERK_SECRET_KEY` | Clerk dashboard → development instance → API Keys (`sk_test_…`). Add it yourself; never paste it in chat |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | Vercel → Project Settings → Deployment Protection → Protection Bypass for Automation, note "Playwright e2e (COM-58)". Revoke or regenerate it there |
| `E2E_CLERK_USER_EMAIL` | `e2e+clerk_test@example.com` |
| `PREVIEW_URL` | Optional default; usually passed per run |

Chromium comes with the `playwright` package (`npx playwright install chromium` if it's missing).

## Running

Find the PR's preview alias in the Vercel bot comment or the deployment's Domains list. Long branch names are shortened, e.g. `comic-collection-tracker-git-fea-d05990-davds-projects-f6b20bc7.vercel.app`.

```sh
PREVIEW_URL=https://comic-collection-tracker-git-<branch>-davds-projects-f6b20bc7.vercel.app npm run test:e2e
npm run test:e2e:headed      # watch it run
npx playwright test e2e/creators.spec.js --project=desktop   # one spec
```

On failure, a trace and screenshot land in `test-results/` (`npx playwright show-trace <trace.zip>`).

## Writing a spec

Import `test`, `expect` and helpers from `e2e/helpers.js`, not from `@playwright/test`: its `page` is already past Vercel's protection. Call `signIn(page)` first. Tag phone-size tests `@mobile` in the title. Stub ComicVine with `mockComicVine(page, { results, credits })` before `signIn`. Clean up anything a test adds, in a `finally`.

## Not yet

Running automatically on every preview deploy (a GitHub Action on `deployment_status`) is a follow-up once the suite has proven stable.
