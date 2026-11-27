// Version web (sur le Mac, dans un navigateur) : l'app actuelle dans un cadre plein écran.
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { WEB_APP_URL } from '@/data/config';

export function WebApp() {
  useEffect(() => { SplashScreen.hideAsync(); }, []);
  return (
    <iframe
      src={WEB_APP_URL}
      title="Muscu & Nutrition"
      allow="camera; microphone; clipboard-read; clipboard-write; fullscreen"
      style={{ border: 0, width: '100%', height: '100%', display: 'block' }}
    />
  );
}
