import test, { after, before, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, deleteDoc, getDoc } from 'firebase/firestore';

const rules = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8');

let testEnv;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-tecnofusion',
    firestore: { rules, host: '127.0.0.1', port: 8080 },
  });
});

after(async () => {
  await testEnv?.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

const project = {
  title: 'Proyecto de prueba',
  category: 'Web',
  status: 'published',
};

const dbAs = (token) => testEnv.authenticatedContext(token.sub || 'uid', token).firestore();

test('lectura pública permitida sin autenticación', async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'projects/p1'), project);
  });
  await assertSucceeds(getDoc(doc(testEnv.unauthenticatedContext().firestore(), 'projects/p1')));
});

test('usuario verificado no admin no puede crear, actualizar ni borrar', async () => {
  const db = dbAs({ sub: 'otro', email: 'otro@ejemplo.com', email_verified: true });
  await assertFails(setDoc(doc(db, 'projects/p1'), project));
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'projects/p1'), project);
  });
  await assertFails(updateDoc(doc(db, 'projects/p1'), { title: 'Nuevo' }));
  await assertFails(deleteDoc(doc(db, 'projects/p1')));
});

test('correo admin sin email_verified no puede escribir', async () => {
  const db = dbAs({ sub: 'admin-unverified', email: 'tecnofusion.it@gmail.com', email_verified: false });
  await assertFails(setDoc(doc(db, 'projects/p1'), project));
});

test('admin con correo verificado puede crear, actualizar y borrar', async () => {
  const db = dbAs({ sub: 'admin', email: 'tecnofusion.it@gmail.com', email_verified: true });
  await assertSucceeds(setDoc(doc(db, 'projects/p1'), project));
  await assertSucceeds(updateDoc(doc(db, 'projects/p1'), { title: 'Actualizado' }));
  await assertSucceeds(deleteDoc(doc(db, 'projects/p1')));
});

test('claim admin=true con correo verificado puede escribir', async () => {
  const db = dbAs({ sub: 'token-admin', email: 'futuro@ejemplo.com', email_verified: true, admin: true });
  await assertSucceeds(setDoc(doc(db, 'projects/p1'), project));
  await assertSucceeds(deleteDoc(doc(db, 'projects/p1')));
});

test('claim admin=true sin email_verified no puede escribir', async () => {
  const db = dbAs({ sub: 'token-admin-unverified', email: 'futuro@ejemplo.com', email_verified: false, admin: true });
  await assertFails(setDoc(doc(db, 'projects/p1'), project));
});

test('admin sigue sujeto a validación de estructura del proyecto', async () => {
  const db = dbAs({ sub: 'admin', email: 'tecnofusion.it@gmail.com', email_verified: true });
  await assertFails(setDoc(doc(db, 'projects/p1'), { title: '', category: 'Web', status: 'published' }));
  await assertFails(setDoc(doc(db, 'projects/p1'), { title: 'Sin campos' }));
});
