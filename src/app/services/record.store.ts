import { DestroyRef, effect, inject, Injectable, signal } from '@angular/core';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  runTransaction,
  Unsubscribe,
  where
} from 'firebase/firestore';
import { ListState, OwnedRecord, RecordInput } from '../models/finance';
import { AuthService } from './auth.service';
import { FIRESTORE } from './firebase';

// Shared Firestore store for user-owned collections (expenses, income, budgets, goals).
@Injectable()
export abstract class RecordStore<T extends OwnedRecord> {
  protected readonly db = inject(FIRESTORE);
  protected readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly state = signal<ListState<T>>({
    items: [],
    loading: true,
    error: ''
  });

  private unsubscribeSnapshot: Unsubscribe | null = null;
  private timeoutId: ReturnType<typeof setTimeout> | null = null;

  constructor(protected readonly collectionName: string) {
    // Automatically start or stop the Firestore listener when the signed-in user changes.
    effect(() => {
      const currentUser = this.auth.user();

      if (currentUser === undefined) {
        return;
      }

      this.stopListening();

      if (currentUser === null) {
        this.state.set({ items: [], loading: false, error: '' });
        return;
      }

      this.startListening(currentUser.uid);
    });

    this.destroyRef.onDestroy(() => {
      this.stopListening();
    });
  }

  refresh() {
    const currentUser = this.auth.user();
    if (!currentUser) {
      return;
    }

    this.stopListening();
    this.startListening(currentUser.uid);
  }

  // Creates a new record or updates an existing one in a transaction so deleted records are not recreated.
  async save(value: RecordInput<T>, existing?: T) {
    const userId = this.auth.uid;

    if (!existing) {
      await addDoc(collection(this.db, this.collectionName), { ...value, userId });
      return;
    }

    this.requireOwner(existing, userId);
    const reference = doc(this.db, this.collectionName, existing.id);

    await runTransaction(this.db, async transaction => {
      const snapshot = await transaction.get(reference);
      if (!snapshot.exists()) {
        throw new Error('This record was deleted. Close the form and try again.');
      }
      transaction.set(reference, { ...value, userId });
    });
  }

  remove(item: T) {
    this.requireOwner(item, this.auth.uid);
    return deleteDoc(doc(this.db, this.collectionName, item.id));
  }

  protected requireOwner(item: T, uid: string) {
    if (item.userId !== uid) {
      throw new Error('This record belongs to a different account.');
    }
  }

  private startListening(uid: string) {
    this.state.set({ items: [], loading: true, error: '' });

    const ownRecordsQuery = query(
      collection(this.db, this.collectionName),
      where('userId', '==', uid)
    );

    let loadedFromServer = false;

    // Show a connection error if Firestore does not respond within 8 seconds.
    this.timeoutId = setTimeout(() => {
      this.state.set({
        items: [],
        loading: false,
        error: `Could not load ${this.collectionName}. Check your connection and try again.`
      });
    }, 8000);

    this.unsubscribeSnapshot = onSnapshot(
      ownRecordsQuery,
      { includeMetadataChanges: true },
      snapshot => {
        // Wait for the server response if the local cache starts empty.
        if (!loadedFromServer && snapshot.empty && snapshot.metadata.fromCache) {
          return;
        }

        this.clearLoadTimeout();
        loadedFromServer = true;

        const items: T[] = [];
        for (const entry of snapshot.docs) {
          items.push({ ...entry.data(), id: entry.id } as T);
        }

        this.state.set({
          items,
          loading: false,
          error: ''
        });
      },
      () => {
        this.clearLoadTimeout();
        this.state.set({
          items: [],
          loading: false,
          error: `Could not load ${this.collectionName}. Check your connection and try again.`
        });
      }
    );
  }

  private stopListening() {
    this.clearLoadTimeout();
    if (this.unsubscribeSnapshot) {
      this.unsubscribeSnapshot();
      this.unsubscribeSnapshot = null;
    }
  }

  private clearLoadTimeout() {
    if (this.timeoutId !== null) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }
}
