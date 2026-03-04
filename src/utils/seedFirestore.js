import { db } from '../firebase';
import { collection, setDoc, doc, getDocs, deleteDoc } from 'firebase/firestore';
import { categories, vendors, products } from '../data/mockData';

export const seedFirestore = async () => {
    console.log("Starting full Firestore re-seed with NEW data model...");

    try {
        // 1. Clear existing collections to prevent ID conflicts or stale data
        const collections = ['categories', 'vendors', 'products'];
        for (const coll of collections) {
            const snap = await getDocs(collection(db, coll));
            for (const docSnap of snap.docs) {
                await deleteDoc(doc(db, coll, docSnap.id));
            }
        }
        console.log("Cleanup complete.");

        // 2. Seed Categories
        for (const cat of categories) {
            await setDoc(doc(db, 'categories', cat.id.toString()), cat);
        }
        console.log("Categories seeded.");

        // 3. Seed Vendors
        for (const vendor of vendors) {
            await setDoc(doc(db, 'vendors', vendor.id.toString()), vendor);
        }
        console.log("Vendors seeded.");

        // 4. Seed Products
        for (const prod of products) {
            await setDoc(doc(db, 'products', prod.id.toString()), prod);
        }
        console.log("Products seeded.");

        console.log("✅ Firestore Re-Seeding SUCCESSFUL!");
    } catch (error) {
        console.error("❌ Firestore Seeding FAILED:", error);
    }
};
