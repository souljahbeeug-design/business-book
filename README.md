# Business Book

A mobile app (Android and iPhone, from one codebase) where readers follow world news from the media houses they choose, read articles inside the app, and discuss them.

**To get it running and published, follow [DEPLOY.md](DEPLOY.md).**

## What's in this first release

| Feature | Where in the app |
|---|---|
| Sign up with name, country, phone (optional), birthdate (13+), email and password; sign in; password reset | First screen |
| Search the media house database by country or name, e.g. "Belgium" | Search tab |
| Read list (favourite media houses) | Search › Add; Read list tab |
| Headlines of the day from your read list, newest first | Today tab |
| A media house's own headlines, or its front page when it has no feed | Tap a media house |
| **Articles open inside the app** with the Business Book header and feature bar | Tap any headline |
| Feature bar: reader count, comments, share, save | Under every article |
| Comments: post, delete your own, report, block a person | Comments button |
| Saved articles | Saved tab |
| Terms, privacy, sign out, delete account | Profile tab |

Subscription sites show their own paywall and login inside the app, so readers use their existing subscriptions.

## Planned for the next phase

These parts of the design need more decisions or services before they can be built:

- **Reactions "to whom it may concern"** (President, Ministers, MPs, investor relations): needs a verified contact database and a decision on how reactions are delivered.
- **Reader network / community list**, invites, and sharing into another reader's inbox.
- **Inbox folders** for sent reactions, responses and shared articles (Saved is already built).
- **Video and audio comments** (needs file storage and moderation).
- **Opening a shared article directly** from a link (needs app links on your own domain).
- Advertising and payments.

## How it's built

- **App:** React Native with Expo (TypeScript). Articles display in a native in-app browser view (`react-native-webview`).
- **Backend:** Firebase Authentication and Cloud Firestore; Firebase Hosting for the privacy, terms, account-deletion and invite pages.
- **News:** each media house's public RSS/Atom feed, parsed in the app (`src/lib/rss.ts`). No article text is copied or stored; only the title, link and source of articles people open, save or comment on.

```
App.tsx                 Navigation: sign-in, tabs, media house and article screens
src/screens/            One file per screen
src/components/         Shared pieces: comments sheet, headline row, buttons, fields
src/services/           Talking to Firebase and news feeds
src/lib/                Pure logic: feed parser, article IDs, search, validation (unit-tested)
data/media-houses.json  The media house database (loaded into Firebase by scripts/)
firestore.rules         Database security rules
hosting/                Web pages (privacy, terms, delete account, invite)
store-assets/           Play Store icon and feature graphic
tests/                  Unit tests (npm test)
```

### Database layout

- `media_houses/{id}`: name, country, website, feedUrl, paywall
- `users/{uid}`: profile; `readList/{mediaId}`; `saved/{articleId}`
- `articles/{articleId}`: url, title, source, readerCount, commentCount; `readers/{uid}`; `comments/{id}`
- `reports/{articleId_commentId_uid}`: comment reports for moderation

An article's ID is a hash of its cleaned-up web address, so the same story opened from any feed shares one set of comments and one reader count.

## Checks done so far

- Unit tests for the feed parser (RSS 2.0, RSS 1.0, Atom), article IDs, search, dates and form validation: `npm test`.
- TypeScript type-check of every screen against React and React Native's own type definitions.
- 13 of the 26 starter media houses have news feeds; 8 of those were confirmed live on 21 October 2026 (marked `feedChecked`). The rest are long-running public feeds that couldn't be checked from the build environment; if one stops working, the app shows the front-page link instead.

Not yet done: running the app on a device and testing the security rules against a live Firebase project. Step 5 of DEPLOY.md is where that happens.


## Tech stack

| Area | Tools |
| --- | --- |
| App | React Native, Expo (Android and iPhone from one codebase) |
| Backend | Firebase (Authentication, Hosting) |
| Builds and releases | EAS Build, EAS Update, Google Play Console |
| CI/CD | GitHub Actions |
| Tests | Node.js built-in test runner (`node --test`) |

## CI/CD pipeline

[![EAS Build and Release](https://github.com/souljahbeeug-design/business-book/actions/workflows/eas-release.yml/badge.svg)](https://github.com/souljahbeeug-design/business-book/actions/workflows/eas-release.yml)

Every change goes through an automated pipeline defined in [`.github/workflows/eas-release.yml`](.github/workflows/eas-release.yml):

```
Pull request    ──► Install dependencies ──► Run tests
Push to main    ──► Run tests ──► EAS Build (signed Android Play Store build)
Push to preview ──► Run tests ──► EAS Update (over-the-air update to the preview channel)
```

- **Tests gate every release.** Builds and updates only run after the test job passes.
- **CI signs in with a scoped robot user.** An Expo robot account with the Developer role provides the `EXPO_TOKEN` GitHub secret, so no personal credentials are stored in CI.
- **Configuration stays out of the repository.** Firebase settings live in EAS environment variables, kept separately for `preview` and `production`. The local `.env` file is git-ignored, and `.env.example` lists the variables needed.
- **Versions are managed remotely.** `appVersionSource: remote` with `autoIncrement` gives every production build a new version code automatically.
- **Release channels are separate.** Production builds use the `production` channel and preview builds use `preview`, so over-the-air updates only reach the intended builds.

Run the tests locally with `npm test` (Node.js 22 or later).
