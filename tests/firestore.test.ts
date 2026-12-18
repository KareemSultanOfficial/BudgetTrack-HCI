import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { deleteApp, initializeApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDocFromServer,
  getDocsFromServer, getFirestore, query, setDoc, updateDoc, where } from 'firebase/firestore';

const projectId = 'demo-budget-track';
function client() {
  const app = initializeApp({ projectId, apiKey: 'emulator-key' }, randomUUID());
  const auth = getAuth(app);
  const db = getFirestore(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8086);
  return { app, auth, db };
}

test('Firestore enforces ownership for profile and all financial collections', async () => {
  const owner = client();
  const outsider = client();
  const guest = client();
  try {
    const email = `owner-${randomUUID()}@example.test`;
    const otherEmail = `other-${randomUUID()}@example.test`;
    const uid = (await createUserWithEmailAndPassword(owner.auth, email, randomUUID())).user.uid;
    const outsiderId = (await createUserWithEmailAndPassword(outsider.auth, otherEmail, randomUUID())).user.uid;
    await setDoc(doc(owner.db, 'users', uid), { name: 'Owner', email });
    assert.equal((await getDocFromServer(doc(owner.db, 'users', uid))).data()?.['email'], email);
    const denied = { code: 'permission-denied' };
    await assert.rejects(getDocFromServer(doc(guest.db, 'users', uid)), denied);
    await assert.rejects(getDocFromServer(doc(outsider.db, 'users', uid)), denied);
    await assert.rejects(setDoc(doc(outsider.db, 'users', uid), { name: 'Outsider', email: otherEmail }), denied);

    const records = [
      { collectionName: 'expenses', id: randomUUID(), data: { name: 'Lunch', category: 'Food', amount: 1200, date: '2025-01-01', recurring: false } },
      { collectionName: 'income', id: randomUUID(), data: { source: 'Salary', amount: 120000, date: '2025-01-01' } },
      { collectionName: 'budgets', id: `${uid}_2025-01_Food`, data: { category: 'Food', limit: 50000, month: '2025-01' } },
      { collectionName: 'goals', id: randomUUID(), data: { name: 'Trip', target: 50000, saved: 1000, deadline: '2025-03-01', history: { '2025-01': { target: 50000, saved: 1000 } } } }
    ];
    for (const { collectionName, id, data } of records) {
      const record = doc(owner.db, collectionName, id);
      const other = doc(outsider.db, collectionName, id);
      const guestRecord = doc(guest.db, collectionName, id);
      await setDoc(record, { ...data, userId: uid });
      assert.equal((await getDocFromServer(record)).data()?.['userId'], uid);
      const ownRecords = await getDocsFromServer(query(collection(owner.db, collectionName), where('userId', '==', uid)));
      assert.equal(ownRecords.size, 1);
      await assert.rejects(getDocsFromServer(collection(outsider.db, collectionName)), denied);
      await assert.rejects(getDocsFromServer(query(collection(outsider.db, collectionName), where('userId', '==', uid))), denied);
      await assert.rejects(getDocFromServer(guestRecord), denied);
      await assert.rejects(getDocFromServer(other), denied);
      await assert.rejects(updateDoc(other, { ...data }), denied);
      await assert.rejects(deleteDoc(other), denied);
      await assert.rejects(updateDoc(record, { userId: outsiderId }), denied);
      const fakeId = collectionName === 'budgets' ? `${uid}_2025-02_Food` : randomUUID();
      await assert.rejects(setDoc(doc(outsider.db, collectionName, fakeId), { ...data, userId: uid }), denied);
      await deleteDoc(record);
    }
  } finally {
    await Promise.all([deleteApp(owner.app), deleteApp(outsider.app), deleteApp(guest.app)]);
  }
});
