# Business Book version 6 (1.0.1)

What changes:
- **Cut-off text fixed.** The app now uses its own font (Inter, in `assets/fonts`) on every phone, instead of the phone maker's font that cut off the last letter of bold words.
- **Rotates on tablets and foldables.** The portrait lock is removed (Play warning about Android 16).
- **Smaller, optimised release build.** Code shrinking is switched on (Play "DEX code optimisation" warning).

Files: `index.ts` (replaced), `src/lib/fontPatch.ts` (new), `assets/fonts/*` (new), `scripts/v6-setup.mjs` (changes app.json; backup saved as `app.json.before-v6`).

Steps (PowerShell, in the business-book folder):

```
Expand-Archive -Path "$HOME\Downloads\business-book-v6-update.zip" -DestinationPath . -Force
node scripts/v6-setup.mjs
npx expo install expo-build-properties expo-font
npx expo config --type prebuild > $null
npx expo-doctor
npx expo start
```

Check in Expo Go that words are no longer cut off, then:

```
git add .
git commit -m "Version 6: app font, rotation, code shrinking"
eas build --profile production --platform android
```

Upload the .aab to **Internal testing** first and test on your phone (open articles, comments, share, save, sign in and out). Code shrinking very occasionally breaks a feature, so check before promoting the release to **Closed testing**.

To undo the app.json change: `Copy-Item app.json.before-v6 app.json -Force`.
