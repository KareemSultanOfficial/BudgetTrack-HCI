import { InjectionToken } from '@angular/core';
import { FirebaseOptions, initializeApp } from 'firebase/app';
import { Auth, connectAuthEmulator, getAuth } from 'firebase/auth';
import { Firestore, initializeFirestore } from 'firebase/firestore';
import { environment } from '../../environments/environment';

export const FIREBASE_AUTH = new InjectionToken<Auth>('Firebase Authentication');
export const FIRESTORE = new InjectionToken<Firestore>('Cloud Firestore');

// Initializes Firebase Auth and Firestore for either local emulators or production hosting.
export async function firebaseProviders() {
  const useEmulators = environment.useEmulators;

  let options: FirebaseOptions;
  if (useEmulators) {
    options = {
      apiKey: 'emulator-key',
      projectId: environment.emulatorProjectId
    };
  } else {
    options = await readFirebaseOptions();
  }

  const app = initializeApp(options);
  const auth = getAuth(app);

  let firestore: Firestore;
  if (useEmulators) {
    firestore = initializeFirestore(app, {
      host: location.host,
      ssl: location.protocol === 'https:',
      experimentalForceLongPolling: true
    });
    connectAuthEmulator(auth, location.origin, { disableWarnings: true });
  } else {
    firestore = initializeFirestore(app, {});
  }

  return [
    { provide: FIREBASE_AUTH, useValue: auth },
    { provide: FIRESTORE, useValue: firestore }
  ];
}

// Loads Firebase web config from local config or Firebase Hosting auto-init JSON.
async function readFirebaseOptions(): Promise<FirebaseOptions> {
  const configPaths = ['/firebase-config.json', '/__/firebase/init.json'];

  for (const path of configPaths) {
    try {
      const response = await fetch(path);
      const contentType = response.headers.get('content-type');

      if (!response.ok || !contentType || !contentType.includes('json')) {
        continue;
      }

      const options: FirebaseOptions = await response.json();
      const hasRequiredKeys = Boolean(options.apiKey && options.projectId && options.appId);
      const isPlaceholder =
        options.apiKey?.startsWith('YOUR_') || options.projectId?.startsWith('YOUR_');

      if (hasRequiredKeys && !isPlaceholder) {
        return options;
      }
    } catch {
      // Try the next configuration path if this one is missing.
    }
  }

  throw new Error('Firebase setup is required. Follow the production configuration steps in README.md.');
}
