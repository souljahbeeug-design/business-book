# Deploying Business Book: step-by-step

This guide takes you from the project folder to the app being live on Google Play and the Apple App Store. Follow the steps in order. You don't need a Mac: Expo's cloud service builds the iPhone version for you.

Plan for a few days in total: setup takes an afternoon, but store reviews take days, and Google requires a 14-day test period for new personal developer accounts (step 9).

Whenever this guide says **run**, type the command into a terminal (on Windows: *PowerShell*; on Mac: *Terminal*) and press Enter.

---

## What you'll need

| Item | Cost (check current prices) | Used for |
|---|---|---|
| A computer (Windows, Mac or Linux) | – | Running the setup commands |
| A Google account | Free | Firebase (accounts, database, web pages) |
| An Expo account, at expo.dev | Free plan is enough to start | Building the app in the cloud |
| A Google Play developer account | US$25, one time | Publishing on Android |
| An Apple Developer Program membership | US$99 per year | Publishing on iPhone |
| An Android phone or iPhone | – | Testing |

---

## Step 1: Install the tools (one time)

1. Install **Node.js** (the "LTS" version) from nodejs.org.
2. Install **Git** from git-scm.com (accept the default options).
3. Unzip `business-book.zip` somewhere easy to find, such as your Documents folder.
4. Open a terminal **inside the `business-book` folder**.
   - Windows: open the folder, click the address bar, type `powershell`, press Enter.
   - Mac: right-click the folder › *New Terminal at Folder*.
5. Run these one at a time:

```
npm install
npx expo install --fix
```

The second command makes sure every package matches the Expo version. If it reports changes, that's expected.

---

## Step 2: Create your Firebase project

Firebase stores accounts, read lists, saved articles, comments and reader counts.

1. Go to **console.firebase.google.com** and click **Create a project**. Name it `business-book` (or similar). Google Analytics is optional.
2. **Turn on sign-in:** left menu › *Build* › **Authentication** › *Get started* › **Email/Password** › turn on the first switch › *Save*.
3. **Create the database:** *Build* › **Firestore Database** › *Create database*.
   - Pick a **location** close to your readers (for East Africa and Europe, a Europe location such as `europe-west1` works well). **This can't be changed later.**
   - Choose **Start in production mode**. (Step 3 installs the proper security rules.)
4. **Connect the app:** click the gear icon › **Project settings** › scroll to *Your apps* › click the **`</>` (Web)** icon › nickname `Business Book` › *Register app*. Don't tick Firebase Hosting here.
5. Firebase shows a block of code containing `apiKey`, `authDomain`, `projectId` and so on. Keep that page open.
6. In the `business-book` folder, make a copy of **`.env.example`** and name the copy **`.env`**. Open `.env` in a text editor (Notepad is fine) and paste each value after the matching `=` sign, with no quotes. For example:

```
EXPO_PUBLIC_FIREBASE_PROJECT_ID=business-book-1a2b3
```

7. In the same file, replace `YOUR-PROJECT-ID` in the last three lines with your project ID. Save the file.

> The Firebase values in `.env` are not passwords; every app that uses Firebase carries them. Your data is protected by the security rules in the next step.

---

## Step 3: Install the security rules and the web pages

1. Run:

```
npm install -g firebase-tools
firebase login
firebase use --add
```

   `firebase login` opens your browser to sign in. `firebase use --add` asks you to pick your project; type `default` when it asks for an alias.

2. **Before publishing, edit the web pages** in the `hosting` folder:
   - `privacy.html`, `terms.html` and `delete-account.html` are **templates**. Replace everything in `[SQUARE BRACKETS]` (your name or company, contact email, address, country, database location, dates). Have someone with legal knowledge check them.
3. Run:

```
firebase deploy --only firestore,hosting
```

When it finishes, it prints your site's address, such as `https://business-book-1a2b3.web.app`. Open `https://…web.app/privacy.html` in your browser to check it worked. These pages are what the stores and the app link to.

---

## Step 4: Load the media house database

The app ships with a starter list of 26 media houses (in `data/media-houses.json`). Loading it into Firebase means you can change the list later without releasing a new app.

1. In Firebase: gear icon › **Project settings** › **Service accounts** › **Generate new private key**. A `.json` file downloads.
   **This file is a master key to your database.** Keep it private, never email it, and never put it inside the `business-book` folder.
2. Run (replace the path with where your key file downloaded):

```
cd scripts
npm install
node seed-media-houses.mjs C:\Users\you\Downloads\business-book-key.json
cd ..
```

   On a Mac the path looks like `~/Downloads/business-book-key.json`.

It prints `Saved 26 media houses.`

**Adding or editing media houses later:** open `data/media-houses.json`, copy an existing entry, and change it. `id` must be lowercase with dashes (e.g. `daily-nation`). `feedUrl` is the media house's RSS feed address, or `null` if it has none (the app then offers its front page instead). Run the same `node seed-media-houses.mjs …` command again. Add `--prune` at the end to also remove entries you deleted from the file.

---

## Step 5: Try the app on your phone

1. Install **Expo Go** on your phone from the Play Store or App Store.
2. In the `business-book` folder, run:

```
npx expo start
```

3. A QR code appears. **Android:** open Expo Go and scan it. **iPhone:** scan it with the Camera app. Phone and computer must be on the same Wi-Fi. (If that doesn't work, press `Ctrl+C`, run `npx expo start --tunnel`, and scan again.)
4. Create an account, add a few media houses to your read list from **Search**, and open articles. Check that comments, Save and Share work, and that the reader count goes up when a second account opens the same article.

If you see an error message, copy it and send it to me (or your developer) along with what you tapped.

---

## Step 6: Connect the project to Expo (one time)

1. Create a free account at **expo.dev**.
2. Run:

```
npm install -g eas-cli
eas login
eas init
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
git init
git add .
git commit -m "First version"
```

`eas init` links the project to your Expo account and writes a project ID into `app.json`.

> **Change the app ID first if you want to.** In `app.json`, `com.businessbook.app` appears twice (`bundleIdentifier` and `package`). This permanent ID must be unique on each store. If you own a website, use it reversed, e.g. `com.yourcompany.businessbook`. Once the app is published it can't be changed.

---

## Step 7: Make an Android test version to share

Run:

```
eas build --profile preview --platform android
```

Wait for the cloud build to finish (often 10–20 minutes). It gives you a link and QR code to download an `.apk` file. Anyone you send it to can install it on an Android phone (they'll need to allow "install unknown apps"). This is a good way to get early feedback before the stores.

---

## Step 8: Prepare your store information

You'll need these for both stores:

- **App name:** Business Book
- **Short description** (80 characters max), e.g.: *World news from the media houses you choose. Read, discuss, save and share.*
- **Full description:** what the app does, in a few paragraphs.
- **Screenshots:** take them on your phone while using the app (Today, Search, an article with the feature bar, comments). Android needs at least 2; iPhone needs them at 6.9-inch size (use the largest iPhone you can, or the iOS simulator in step 10's build).
- **Icon and feature graphic:** ready in the `store-assets` folder.
- **Privacy policy URL:** `https://YOUR-PROJECT-ID.web.app/privacy.html`
- **Account deletion URL** (Google asks for this): `https://YOUR-PROJECT-ID.web.app/delete-account.html`
- **A test account for reviewers:** create one in the app (e.g. `review@yourdomain.com`) and give them the email and password. Reviewers can't approve an app they can't sign into.
- **Content rating / age:** 13+ (the app has user comments).

**Data safety (Google) / App privacy (Apple)** questionnaire answers for this app:
- Collected: name, email address, phone number (optional), date of birth, country; user-generated content (comments); app interactions (articles opened, saved, read list).
- Used for: app functionality and account management. Not used for advertising. Not sold.
- Linked to the user's identity: yes. Encrypted in transit: yes. Users can request deletion: yes (in app).

---

## Step 9: Publish on Google Play

1. Sign up at **play.google.com/console** (pay the one-time fee, verify your identity).
2. **Create app** › name *Business Book*, type *App*, *Free*. Accept the declarations.
3. Work through the **Dashboard** checklist: privacy policy, app access (enter the reviewer test account), ads (*No*), content rating questionnaire, target audience (13+), data safety (answers in step 8), and the store listing (texts, icon, feature graphic, screenshots).
4. Build the store version:

```
eas build --profile production --platform android
```

   This produces an `.aab` file. Download it from the link.
5. In Play Console › **Testing › Closed testing** › create a track › **Create new release** › upload the `.aab` › add testers by email.
   **New personal developer accounts must run a closed test with at least 12 testers for 14 continuous days** before they can apply for production access ([Google's help page](https://support.google.com/googleplay/android-developer/answer/14151465)). Invite friends, family or early readers. Organisation accounts are exempt.
6. After the 14 days, apply for production access in the Dashboard, then promote the release to **Production** and send for review.
7. Later updates can be uploaded straight from your computer with `eas submit --platform android` (follow its prompts to add a Google service account key).

---

## Step 10: Publish on the Apple App Store

1. Enroll at **developer.apple.com/programs** (individual or organisation; organisations need a D-U-N-S number). Approval can take a day or two.
2. Build the iPhone version:

```
eas build --profile production --platform ios
```

   Log in with your Apple ID when asked and let EAS create the certificates for you (answer **Yes** to its questions).
3. Upload it to Apple:

```
eas submit --platform ios
```

   This creates the app in **App Store Connect** if needed and uploads the build.
4. In **appstoreconnect.apple.com** › your app: fill in the description, keywords, support URL (your web.app address), privacy policy URL, screenshots, age rating (answer *Yes* to user-generated content), and **App Privacy** (answers in step 8).
5. Under **App Review Information**, enter the test account. In the notes, mention: *"Users can report comments and block users from the ⋯ menu on each comment. Reported comments are hidden after 3 reports and reviewed by us within 24 hours. Accounts can be deleted in Profile › Delete account."* Apple checks for these on apps with user comments.
6. Select the uploaded build and click **Submit for Review**. Reviews usually take a day or two.

---

## Step 11: Keeping comments safe (weekly or daily routine)

Your Terms promise that reports are reviewed within 24 hours. To do that:

1. Firebase console › **Firestore Database** › open the **`reports`** collection. Each report shows the `articleId` and `commentId`.
2. Open `articles` › that article ID › `comments` › that comment. If it breaks the rules, click the ⋮ menu › **Delete document**. (A comment with 3 or more reports is already hidden from everyone except its author.)
3. To stop a person posting: the comment shows their `uid`. Go to **Authentication** › search for that user ID › ⋮ › **Disable account**.

---

## Step 12: Releasing updates

- **Media house list changes:** edit `data/media-houses.json` and rerun step 4. No app update needed.
- **App changes:** in `app.json` increase `"version"` (e.g. `1.0.0` → `1.0.1`), run `git add . && git commit -m "Describe the change"`, then repeat the `eas build --profile production` and `eas submit` commands for each platform.

---

## Costs as you grow

Firebase's free **Spark** plan covers a small launch: a generous daily allowance of database reads and writes and of sign-ins. If the app takes off, switch to the pay-as-you-go **Blaze** plan in the Firebase console and set a **budget alert** (*Usage and billing*). Expo's free plan includes a monthly number of cloud builds; paid plans build faster.

---

## If something goes wrong

| Problem | Fix |
|---|---|
| App shows "Almost there" | `.env` is missing or incomplete. Check step 2, then stop `npx expo start` (`Ctrl+C`) and start it again. |
| "Missing or insufficient permissions" | The rules weren't deployed. Rerun `firebase deploy --only firestore,hosting`. |
| A media house shows no headlines | Its feed address changed or the site blocks it. Find its current RSS link (often `/feed` or `/rss` on its website), update `data/media-houses.json`, rerun step 4. |
| Account deletion asks for the password again | That's deliberate: Firebase requires a recent sign-in before deleting an account. |
| `eas build` complains about Git | Install Git (step 1), then run the `git init`, `git add .` and `git commit` commands from step 6. |
| `npm install` errors about versions | Run `npx expo install --fix`, then try again. |
