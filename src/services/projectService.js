import {
  collection,
  updateDoc,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { auth, db, storage } from "../firebase";
import { resolveProjectImage } from "../data/projectCovers";
import { createPortfolioImageClient, optimizeProjectImage } from "./portfolioImageClient";
import { assertReadmeFileSize } from "./readmeLimits";
import { readProjectPage } from "./projectPages";

const PROJECTS_COLLECTION = "projects";
const imagesApiUrl = import.meta.env.VITE_IMAGES_API_URL;
const portfolioImages = () => createPortfolioImageClient({ apiUrl: imagesApiUrl, auth });

const isManagedProjectImage = (imageUrl) => {
  if (!imagesApiUrl || !imageUrl) return false;
  try {
    return new URL(imageUrl).origin === new URL(imagesApiUrl).origin;
  } catch {
    return false;
  }
};

/**
 * Sube una imagen optimizada al servicio de imágenes del portfolio
 * @param {File} file - Archivo de imagen
 * @param {string} projectId - ID del proyecto
 * @returns {Promise<string>} URL pública de la imagen
 */
export const uploadProjectImage = async (file, projectId) => {
  if (!file) throw new Error("No se proporcionó ningún archivo");

  const image = await optimizeProjectImage(file);
  image.filename = `${projectId}-${Date.now()}-${image.filename}`;
  return portfolioImages().upload(image);
};

/**
 * Sube un archivo README a Firebase Storage
 * @param {File} file - Archivo README (.md o .txt)
 * @param {string} projectId - ID del proyecto
 * @returns {Promise<string>} URL de descarga del README
 */
export const uploadProjectReadme = async (file, projectId) => {
  if (!file) throw new Error("No se proporcionó ningún archivo README");
  assertReadmeFileSize(file);

  // Usar nombre fijo o timestamp, un nombre fijo 'README.md' es más limpio si solo habrá uno
  // Pero para evitar problemas de caché, usaremos timestamp
  const timestamp = Date.now();
  const fileName = `${timestamp}_README.md`;
  const storageRef = ref(storage, `projects/${projectId}/${fileName}`);

  await uploadBytes(storageRef, file);
  return await getDownloadURL(storageRef);
};

/**
 * Elimina una imagen de Firebase Storage
 * @param {string} imageUrl - URL de la imagen a eliminar
 */
export const deleteProjectImage = async (imageUrl) => {
  if (!isManagedProjectImage(imageUrl)) return;
  try {
    await portfolioImages().delete(imageUrl);
  } catch (error) {
    console.error("Error al eliminar imagen:", error);
  }
};

export async function getProjectsPage(after = null) {
  if (!db) return { projects: [], nextCursor: null };
  const { docs, nextCursor } = await readProjectPage(collection(db, PROJECTS_COLLECTION), after);
  const projects = docs.map((snapshot) => {
    const data = snapshot.data();
    return { ...data, id: snapshot.id, image: resolveProjectImage(data.title, data.image) };
  });
  return { projects, nextCursor };
}

export async function countProjects() {
  if (!db) return 0;
  const snapshot = await getCountFromServer(collection(db, PROJECTS_COLLECTION));
  return snapshot.data().count;
}

/**
 * Obtiene un proyecto por su ID
 * @param {string} projectId - ID del proyecto
 * @returns {Promise<Object>} Datos del proyecto
 */
export const getProjectById = async (projectId) => {
  const projectRef = doc(db, PROJECTS_COLLECTION, projectId);
  const projectSnap = await getDoc(projectRef);

  if (projectSnap.exists()) {
    return {
      id: projectSnap.id,
      ...projectSnap.data(),
    };
  } else {
    throw new Error("Proyecto no encontrado");
  }
};

/**
 * Crea un nuevo proyecto
 * @param {Object} projectData - Datos del proyecto
 * @param {File} imageFile - Archivo de imagen (opcional)
 * @returns {Promise<string>} ID del proyecto creado
 */
/**
 * Crea un nuevo proyecto
 * @param {Object} projectData - Datos del proyecto
 * @param {File} imageFile - Archivo de imagen (opcional)
 * @param {File} readmeFile - Archivo README (opcional)
 * @returns {Promise<string>} ID del proyecto creado
 */
export const createProject = async (projectData, imageFile, readmeFile) => {
  // Reservamos el ID sin escribir nada todavia, para poder subir los archivos primero.
  const docRef = doc(collection(db, PROJECTS_COLLECTION));
  const uploadedUrls = [];

  try {
    let imageUrl = "";
    if (imageFile) {
      imageUrl = await uploadProjectImage(imageFile, docRef.id);
      uploadedUrls.push(imageUrl);
    }

    let readmeUrl = "";
    if (readmeFile) {
      readmeUrl = await uploadProjectReadme(readmeFile, docRef.id);
      uploadedUrls.push(readmeUrl);
    }

    // Una sola escritura, ya con las URLs definitivas: el documento nunca existe a medio armar.
    await setDoc(docRef, {
      ...projectData,
      image: imageUrl,
      ...(readmeUrl ? { readmeUrl } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return docRef.id;
  } catch (error) {
    // Si algo falla no queda documento huerfano; solo limpiamos lo que ya se subio.
    await Promise.all(uploadedUrls.map((url) => deleteProjectImage(url)));
    throw error;
  }
};

/**
 * Actualiza un proyecto existente
 * @param {string} projectId - ID del proyecto
 * @param {Object} projectData - Datos actualizados del proyecto
 * @param {File} imageFile - Nuevo archivo de imagen (opcional)
 * @returns {Promise<void>}
 */
/**
 * Actualiza un proyecto existente
 * @param {string} projectId - ID del proyecto
 * @param {Object} projectData - Datos actualizados del proyecto
 * @param {File} imageFile - Nuevo archivo de imagen (opcional)
 * @param {File} readmeFile - Nuevo archivo README (opcional)
 * @returns {Promise<void>}
 */
export const updateProject = async (projectId, projectData, imageFile, readmeFile) => {
  const projectRef = doc(db, PROJECTS_COLLECTION, projectId);
  const updateData = {
    ...projectData,
    updatedAt: serverTimestamp(),
  };

  let previousImageUrl;
  if (imageFile) {
    const currentProject = await getProjectById(projectId);
    previousImageUrl = currentProject.image;
    updateData.image = await uploadProjectImage(imageFile, projectId);
  }

  // Si hay nuevo README, subirlo y actualizar URL
  if (readmeFile) {
    try {
      const readmeUrl = await uploadProjectReadme(readmeFile, projectId);
      updateData.readmeUrl = readmeUrl;
    } catch (e) {
      console.error("Error al subir README:", e);
    }
  }

  await updateDoc(projectRef, updateData);
  if (previousImageUrl) await deleteProjectImage(previousImageUrl);
};

/**
 * Elimina un proyecto
 * @param {string} projectId - ID del proyecto a eliminar
 * @returns {Promise<void>}
 */
export const deleteProject = async (projectId) => {
  // Obtener datos del proyecto para eliminar imagen
  const project = await getProjectById(projectId);

  if (project.image) await deleteProjectImage(project.image);

  // Eliminar documento
  await deleteDoc(doc(db, PROJECTS_COLLECTION, projectId));
};
