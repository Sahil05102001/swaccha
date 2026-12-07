import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";

import { db } from "@/firebase/firestore";

/**
 * Cost (purchase) prices live in their own collection, NOT on the product.
 * Products are readable by every visitor, so a cost saved on the product
 * would be visible to customers. `productCosts` is admin-only in
 * firestore.rules. The document id is the product id.
 */
const COLLECTION = "productCosts";

export async function getProductCost(
  productId: string,
): Promise<number | null> {
  const snap = await getDoc(doc(db, COLLECTION, productId));
  if (!snap.exists()) return null;

  const value = snap.data().purchasePrice;
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export async function getAllProductCosts(): Promise<Map<string, number>> {
  const snap = await getDocs(collection(db, COLLECTION));
  const costs = new Map<string, number>();

  snap.forEach((document) => {
    const value = document.data().purchasePrice;
    if (typeof value === "number" && Number.isFinite(value)) {
      costs.set(document.id, value);
    }
  });

  return costs;
}

/**
 * undefined = leave the saved cost alone (the form has not loaded it).
 * ""        = the admin cleared the field, so remove the saved cost.
 */
export async function saveProductCost(
  productId: string,
  value: number | "" | undefined,
) {
  if (value === undefined) return;

  if (value === "") {
    await deleteDoc(doc(db, COLLECTION, productId));
    return;
  }

  if (!Number.isFinite(value) || value < 0) {
    throw new Error("Cost price must be zero or more.");
  }

  await setDoc(
    doc(db, COLLECTION, productId),
    {
      purchasePrice: Math.round(value * 100) / 100,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function deleteProductCost(productId: string) {
  await deleteDoc(doc(db, COLLECTION, productId));
}
