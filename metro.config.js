// Metro bundler settings. The two resolver lines are what the Expo docs
// recommend for the Firebase JS SDK, so Firebase Auth loads its React Native build.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.sourceExts.push('cjs');
config.resolver.unstable_enablePackageExports = false;

module.exports = config;
