/**
 * Initialize Firestore collections
 * Run this once to set up the initial structure
 */

import { getFirestore, collection, doc, setDoc } from "firebase/firestore";
import { initializeApp } from "firebase/app";

// Replace with your Firebase config
const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function initializeCollections() {
  try {
    console.log("🌱 Initializing Firestore collections...");

    // Create courseGuides collection with sample document
    await setDoc(doc(db, "courseGuides", "sample-guide"), {
      uploadedBy: "system-init",
      title: "Sample Guide",
      content: "This is a sample guide to initialize the collection.",
      isActive: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    console.log("✅ courseGuides collection initialized");

    // Create farms collection placeholder
    await setDoc(doc(db, "farms", ".init"), {
      name: "init",
      location: "init",
      size: 0,
      ownerId: null,
      isActive: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    await doc(db, "farms", ".init").delete();
    console.log("✅ farms collection initialized");

    // Create users collection placeholder
    await setDoc(doc(db, "users", ".init"), {
      name: "init",
      email: "init@example.com",
      role: "farmer",
      isActive: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    await doc(db, "users", ".init").delete();
    console.log("✅ users collection initialized");

    console.log("✅ All collections initialized successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error initializing collections:", error);
    process.exit(1);
  }
}

initializeCollections();
