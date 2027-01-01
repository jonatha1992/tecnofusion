import test from "node:test";
import assert from "node:assert/strict";
import { initializeApp } from "firebase/app";
import { collection, documentId, getFirestore, limit, orderBy, query, queryEqual, startAfter } from "firebase/firestore";
import { readProjectPage } from "../src/services/projectPages.js";

const projects = collection(getFirestore(initializeApp({ projectId: "demo-project-pages" })), "projects");

test("pages use bounded Firestore queries and the last visible ID as cursor", async () => {
  const docs = Array.from({ length: 14 }, (_, i) => ({ id: `project-${String(i).padStart(2, "0")}` }));
  const first = await readProjectPage(projects, null, async (actual) => {
    assert.ok(queryEqual(actual, query(projects, orderBy(documentId()), limit(13))));
    return { docs: docs.slice(0, 13) };
  });
  assert.deepEqual(first, { docs: docs.slice(0, 12), nextCursor: "project-11" });

  const second = await readProjectPage(projects, first.nextCursor, async (actual) => {
    assert.ok(queryEqual(actual, query(projects, orderBy(documentId()), limit(13), startAfter("project-11"))));
    return { docs: docs.slice(12) };
  });
  assert.deepEqual(second, { docs: docs.slice(12), nextCursor: null });
});

test("empty and exactly full pages do not offer a next cursor", async () => {
  for (const size of [0, 12]) {
    const docs = Array.from({ length: size }, (_, i) => ({ id: String(i) }));
    assert.deepEqual(await readProjectPage(projects, null, async () => ({ docs })), { docs, nextCursor: null });
  }
});
