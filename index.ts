// Must come first: sets the app font before any screen's styles are created.
import { fontFiles } from './src/lib/fontPatch';

import React from 'react';
import { View } from 'react-native';
import { registerRootComponent } from 'expo';
import { useFonts } from 'expo-font';
import App from './App';

function Root() {
  const [loaded, error] = useFonts(fontFiles);
  // Wait for the fonts (a split second). If they fail to load, show the app anyway.
  if (!loaded && !error) return React.createElement(View, { style: { flex: 1, backgroundColor: '#12233D' } });
  return React.createElement(App);
}

registerRootComponent(Root);
