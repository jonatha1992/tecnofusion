import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ADMIN_EMAIL, isAdminByEmail } from '../src/constants/admin.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const allowWriteBlocks = (source) =>
  [...source.matchAll(/allow\s+(create|update|delete|write)\s*:[^;]*;/g)].map((match) => ({
    kind: match[1],
    block: match[0],
  }));

test('firestore.rules define isAdmin con email verificado, correo admin o claim admin', () => {
  const rules = read('firestore.rules');
  const fn = rules.match(/function\s+isAdmin\(\)\s*\{[\s\S]*?\n\s*\}/);
  assert.ok(fn, 'falta function isAdmin() en firestore.rules');
  assert.match(fn[0], /request\.auth\s*!=\s*null/);
  assert.match(fn[0], /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(fn[0], /request\.auth\.token\.get\('email',\s*''\)\s*==\s*'tecnofusion\.it@gmail\.com'/);
  assert.match(fn[0], /request\.auth\.token\.get\('admin',\s*false\)\s*==\s*true/);
});

test('firestore.rules exige isAdmin() en create, update y delete de projects y conserva validaciones', () => {
  const rules = read('firestore.rules');
  const blocks = allowWriteBlocks(rules);
  assert.deepEqual(blocks.map((b) => b.kind).sort(), ['create', 'delete', 'update']);
  for (const { kind, block } of blocks) {
    assert.match(block, /isAdmin\(\)/, `allow ${kind} no llama a isAdmin()`);
    assert.doesNotMatch(block, /request\.auth\s*(!=|==)\s*null/, `allow ${kind} usa request.auth directo`);
    assert.doesNotMatch(block, /email_verified/, `allow ${kind} duplica el chequeo de email_verified`);
  }
  const create = blocks.find((b) => b.kind === 'create').block;
  assert.match(create, /hasAll\(\['title', 'category', 'status'\]\)/);
  assert.match(create, /title is string/);
  const update = blocks.find((b) => b.kind === 'update').block;
  assert.match(update, /'title' in request\.resource\.data/);
  assert.match(rules, /allow read:\s*if true;/);
  assert.match(rules, /match \/\{document=\*\*\}[\s\S]*allow read, write:\s*if false;/);
});

test('storage.rules define isAdmin con email verificado, correo admin o claim admin', () => {
  const rules = read('storage.rules');
  const fn = rules.match(/function\s+isAdmin\(\)\s*\{[\s\S]*?\n\s*\}/);
  assert.ok(fn, 'falta function isAdmin() en storage.rules');
  assert.match(fn[0], /request\.auth\s*!=\s*null/);
  assert.match(fn[0], /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(fn[0], /request\.auth\.token\.get\('email',\s*''\)\s*==\s*'tecnofusion\.it@gmail\.com'/);
  assert.match(fn[0], /request\.auth\.token\.get\('admin',\s*false\)\s*==\s*true/);
});

test('storage.rules exige isAdmin() en write y delete de projects y conserva límites', () => {
  const rules = read('storage.rules');
  const blocks = allowWriteBlocks(rules);
  assert.deepEqual(blocks.map((b) => b.kind).sort(), ['delete', 'write']);
  for (const { kind, block } of blocks) {
    assert.match(block, /isAdmin\(\)/, `allow ${kind} no llama a isAdmin()`);
    assert.doesNotMatch(block, /request\.auth\s*(!=|==)\s*null/, `allow ${kind} usa request.auth directo`);
    assert.doesNotMatch(block, /email_verified/, `allow ${kind} duplica el chequeo de email_verified`);
  }
  const write = blocks.find((b) => b.kind === 'write').block;
  assert.match(write, /request\.resource\.size\s*<\s*10\s*\*\s*1024\s*\*\s*1024/);
  assert.match(write, /contentType\.matches\('image\/\.\*'\)/);
  assert.match(write, /contentType\.matches\('text\/\.\*'\)/);
  assert.match(write, /application\/octet-stream/);
  assert.match(rules, /allow read:\s*if true;/);
  assert.match(rules, /match \/\{allPaths=\*\*\}[\s\S]*allow read, write:\s*if false;/);
});

test('frontend usa una constante única de correo admin y bloquea /admin y Gestión con isAdmin', () => {
  const context = read('src/context/AuthContext.jsx');
  const privateRoute = read('src/components/admin/PrivateRoute.jsx');
  const header = read('src/components/Header.jsx');
  const constants = read('src/constants/admin.js');

  assert.match(constants, /export const ADMIN_EMAIL = "tecnofusion\.it@gmail\.com";/);
  assert.match(context, /import \{ isAdminByEmail \} from "\.\.\/constants\/admin";/);
  assert.match(context, /getIdTokenResult\(\)/);
  assert.match(context, /claims\?\.admin === true/);
  assert.match(context, /isAdmin,/);
  assert.doesNotMatch(context, /tecnofusion\.it@gmail\.com/);
  assert.doesNotMatch(privateRoute, /tecnofusion\.it@gmail\.com/);
  assert.doesNotMatch(header, /tecnofusion\.it@gmail\.com/);

  assert.match(privateRoute, /const \{ isAdmin, loading \} = useAuth\(\);/);
  assert.match(privateRoute, /if \(!isAdmin\)/);
  assert.doesNotMatch(privateRoute, /if \(!user\)/);

  assert.match(header, /const \{ user, isAdmin, logout \} = useAuth\(\);/);
  assert.match(header, /\{isAdmin && <button[^\n]*Gestión<\/button>\}/);
  assert.match(header, /\{isAdmin && <button[^\n]*handleNavClick\(event, "\/admin\/dashboard", true\)[^\n]*Gestión<\/button>\}/);
  assert.doesNotMatch(header, /\{user && <[^\n]*Gestión<\/button>\}/);
});

test('isAdminByEmail acepta solo al correo admin verificado', () => {
  assert.equal(ADMIN_EMAIL, 'tecnofusion.it@gmail.com');
  assert.equal(isAdminByEmail({ email: 'tecnofusion.it@gmail.com', emailVerified: true }), true);
  assert.equal(isAdminByEmail({ email: 'TecnoFusion.IT@gmail.com', emailVerified: true }), true);
  assert.equal(isAdminByEmail({ email: 'tecnofusion.it@gmail.com', emailVerified: false }), false);
  assert.equal(isAdminByEmail({ email: 'otro@ejemplo.com', emailVerified: true }), false);
  assert.equal(isAdminByEmail({ email: null, emailVerified: true }), false);
  assert.equal(isAdminByEmail(null), false);
});
