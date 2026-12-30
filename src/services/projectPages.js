import { documentId, getDocs, limit, orderBy, query, startAfter } from "firebase/firestore";

export const ADMIN_PROJECTS_PAGE_SIZE = 12;

export async function readProjectPage(projectsRef, after, read = getDocs) {
  const constraints = [orderBy(documentId()), limit(ADMIN_PROJECTS_PAGE_SIZE + 1)];
  if (after !== null) constraints.push(startAfter(after));
  const { docs } = await read(query(projectsRef, ...constraints));
  const page = docs.slice(0, ADMIN_PROJECTS_PAGE_SIZE);
  return {
    docs: page,
    nextCursor: docs.length > page.length ? page.at(-1).id : null,
  };
}
