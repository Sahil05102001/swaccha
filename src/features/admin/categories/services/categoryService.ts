
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";

import { db } from "@/firebase/firestore";

import type {
  Category,
  CategoryFormData,
} from "../types/category";

const categoriesCollection = collection(
  db,
  "categories"
);

// One batch can hold 500 writes. Stay safely under it.
const MAX_BATCH_WRITES = 450;

const categoryLink = (name: string) =>
  `/products?category=${encodeURIComponent(name)}`;

export async function getCategories(
  activeOnly = false
): Promise<Category[]> {
  const categoriesQuery = activeOnly
    ? query(
        categoriesCollection,
        where("isActive", "==", true)
      )
    : categoriesCollection;

  const snapshot = await getDocs(categoriesQuery);

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...(document.data() as Omit<Category, "id">),
  }));
}

export async function createCategory(
  category: CategoryFormData
) {
  const categoryName = category.name.trim();
  const normalizedName = categoryName.toLowerCase();

  if (!categoryName) {
    throw new Error("Category name is required.");
  }

  // Check existing categories to prevent duplicate names.
  const snapshot = await getDocs(categoriesCollection);

  const duplicateExists = snapshot.docs.some((document) => {
    const existingName = String(
      document.data().name ?? ""
    )
      .trim()
      .toLowerCase();

    return existingName === normalizedName;
  });

  if (duplicateExists) {
    throw new Error(
      `The category "${categoryName}" already exists.`
    );
  }

  await addDoc(categoriesCollection, {
    name: categoryName,
    imageUrl: "",
    isActive: category.isActive,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateCategory(
  id: string,
  category: CategoryFormData
) {
  const categoryRef = doc(db, "categories", id);
  const existing = await getDoc(categoryRef);

  if (!existing.exists()) {
    throw new Error("This category no longer exists.");
  }

  const oldName = String(existing.data().name ?? "").trim();
  const newName = category.name.trim();

  if (!newName) {
    throw new Error("Category name is required.");
  }

  // Name unchanged: a plain update (for example the Active switch).
  if (newName === oldName) {
    await updateDoc(categoryRef, {
      name: newName,
      imageUrl: "",
      isActive: category.isActive,
      updatedAt: serverTimestamp(),
    });
    return;
  }

  // Renaming: products and category circles use the name, so they move with it.
  const allCategories = await getDocs(categoriesCollection);

  const duplicateExists = allCategories.docs.some(
    (document) =>
      document.id !== id &&
      String(document.data().name ?? "").trim().toLowerCase() ===
        newName.toLowerCase()
  );

  if (duplicateExists) {
    throw new Error(`The category "${newName}" already exists.`);
  }

  const [productsSnapshot, circlesSnapshot] = await Promise.all([
    getDocs(collection(db, "products")),
    getDocs(collection(db, "categoryCircles")),
  ]);

  const products = productsSnapshot.docs.filter(
    (document) =>
      String(document.data().category ?? "").trim() === oldName
  );

  const oldLink = categoryLink(oldName);

  const circles = circlesSnapshot.docs.filter((document) => {
    const data = document.data();

    return (
      data.href === oldLink ||
      String(data.label ?? "").trim() === oldName
    );
  });

  if (1 + products.length + circles.length > MAX_BATCH_WRITES) {
    throw new Error(
      "This category has too many products to rename safely in one step."
    );
  }

  // One batch: either everything is renamed, or nothing is.
  const batch = writeBatch(db);

  batch.update(categoryRef, {
    name: newName,
    imageUrl: "",
    isActive: category.isActive,
    updatedAt: serverTimestamp(),
  });

  for (const product of products) {
    batch.update(product.ref, {
      category: newName,
      updatedAt: serverTimestamp(),
    });
  }

  for (const circle of circles) {
    const data = circle.data();

    batch.update(circle.ref, {
      ...(data.href === oldLink ? { href: categoryLink(newName) } : {}),
      ...(String(data.label ?? "").trim() === oldName
        ? { label: newName }
        : {}),
    });
  }

  await batch.commit();
}

export async function deleteCategory(id: string) {
  await deleteDoc(doc(db, "categories", id));
}