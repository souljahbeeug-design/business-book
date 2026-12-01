// Version 6 settings for app.json. Run once from the business-book folder:
//   node scripts/v6-setup.mjs
// - version 1.0.1
// - screen can rotate (no portrait lock), as Android 16 requires for tablets and foldables
// - code shrinking for release builds (Play "DEX code optimisation" warning)
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';

const file = 'app.json';
copyFileSync(file, 'app.json.before-v6');
const json = JSON.parse(readFileSync(file, 'utf8'));
const expo = json.expo;

expo.version = '1.0.1';
expo.orientation = 'default';

const props = {
  android: {
    enableMinifyInReleaseBuilds: true,
    enableShrinkResourcesInReleaseBuilds: true,
  },
};
expo.plugins = (expo.plugins || []).filter(
  (p) => (Array.isArray(p) ? p[0] : p) !== 'expo-build-properties'
);
expo.plugins.push(['expo-build-properties', props]);

writeFileSync(file, JSON.stringify(json, null, 2) + '\n');
console.log('app.json updated for version 6 (backup saved as app.json.before-v6):');
console.log('  version     ', expo.version);
console.log('  orientation ', expo.orientation);
console.log('  plugins     ', JSON.stringify(expo.plugins));
