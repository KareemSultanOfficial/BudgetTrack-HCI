import { inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Observable, shareReplay } from 'rxjs';
import { FIREBASE_AUTH, FIRESTORE } from './firebase';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly auth = inject(FIREBASE_AUTH);
  private readonly db = inject(FIRESTORE);

  // Emits the signed-in Firebase User, or null when signed out.
  readonly user$ = new Observable<User | null>(subscriber => {
    return onAuthStateChanged(
      this.auth,
      user => subscriber.next(user),
      () => subscriber.next(null)
    );
  }).pipe(shareReplay({ bufferSize: 1, refCount: true }));

  readonly user = toSignal(this.user$);

  get uid(): string {
    if (!this.auth.currentUser) {
      throw new Error('Please sign in to continue.');
    }
    return this.auth.currentUser.uid;
  }

  async login(email: string, password: string) {
    const credentials = await signInWithEmailAndPassword(this.auth, email, password);
    await this.ensureProfile(credentials.user);
  }

  async register(name: string, email: string, password: string) {
    const credentials = await createUserWithEmailAndPassword(this.auth, email, password);
    try {
      await updateProfile(credentials.user, { displayName: name });
      await this.ensureProfile(credentials.user);
    } catch {
      await signOut(this.auth);
      throw new Error('Your account was created, but its profile could not be saved. Sign in to try again.');
    }
  }

  logout() {
    return signOut(this.auth);
  }

  // Creates the user's Firestore profile document if it does not exist yet.
  private async ensureProfile(user: User) {
    try {
      const profileRef = doc(this.db, 'users', user.uid);
      const profileSnap = await getDoc(profileRef);

      if (!profileSnap.exists()) {
        await setDoc(
          profileRef,
          {
            name: user.displayName ?? '',
            email: user.email ?? ''
          },
          { merge: true }
        );
      }
    } catch {
      if (this.auth.currentUser?.uid === user.uid) {
        await signOut(this.auth);
      }
      throw new Error('The account profile could not be loaded. Check your connection and try again.');
    }
  }
}
