import admin from "firebase-admin";
import { getFirestore as getAdminFirestore } from "firebase-admin/firestore";
import fs from "fs";
import path from "path";

let app: admin.app.App | null = null;
let firestore: FirebaseFirestore.Firestore | null = null;

export function getFirebaseAdmin() {
  if (!app) {
    if (admin.apps.length > 0) {
      app = admin.apps[0]!;
    } else {
      let projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID;
      let databaseId = process.env.FIREBASE_DATABASE_ID || "(default)";
      
      // Attempt to load from config file to ensure match with client
      try {
        const configPath = path.join(process.cwd(), "firebase-applet-config.json");
        if (fs.existsSync(configPath)) {
          const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
          if (config.projectId) {
            projectId = config.projectId;
          }
          if (config.firestoreDatabaseId) {
            databaseId = config.firestoreDatabaseId;
          }
          console.log(`📦 Firebase config loaded from firebase-applet-config.json`);
          console.log(`   Project ID: ${projectId}`);
          console.log(`   Database ID: ${databaseId}`);
        }
      } catch (error) {
        console.error("⚠️  Error reading firebase-applet-config.json:", error);
      }

      try {
        app = admin.initializeApp({
          projectId: projectId,
        });
        console.log(`✅ Firebase Admin SDK initialized`);
      } catch (error) {
        console.error("❌ Error initializing Firebase Admin SDK:", error);
        throw error;
      }

      // Store databaseId for use in getFirestore()
      (app as any)._databaseId = databaseId;
    }
  }
  return app;
}

export function getAuth() {
  return admin.auth(getFirebaseAdmin());
}

export function getFirestore() {
  if (!firestore) {
    const firebaseApp = getFirebaseAdmin();
    const databaseId = (firebaseApp as any)._databaseId || "(default)";
    
    try {
      firestore = getAdminFirestore(firebaseApp).db(databaseId);
      console.log(`✅ Firestore initialized with database: ${databaseId}`);
    } catch (error) {
      console.error(`❌ Error initializing Firestore:`, error);
      throw error;
    }
  }
  return firestore;
}
