import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Admin Routes
  const adminRouter = express.Router();
  const { requireAuth, requireRole } = await import("./src/middleware/auth.js");
  const { getFirestore, getAuth } = await import("./src/lib/firebase-admin.js");

  adminRouter.use(requireAuth);
  adminRouter.use(requireRole("admin"));

  // FR-ADM-01: Upload/Create CourseGuide
  adminRouter.post("/course-guides", async (req, res) => {
    const { title, content } = req.body;
    if (!title || !content) {
      return res.status(400).json({ error: "Title and content are required" });
    }

    try {
      const db = getFirestore();
      console.log(`📝 Creating course guide: "${title}"`);
      const docRef = await db.collection("courseGuides").add({
        title,
        content,
        uploadedBy: (req as any).user.uid,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      console.log(`✅ Course guide created with ID: ${docRef.id}`);
      res.status(201).json({ id: docRef.id });
    } catch (error) {
      console.error("❌ Error creating course guide:", error);
      res.status(500).json({ error: `Internal server error: ${error instanceof Error ? error.message : String(error)}` });
    }
  });

  // FR-ADM-02: List all CourseGuides with pagination
  adminRouter.get("/course-guides", async (req, res) => {
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = parseInt(req.query.offset as string) || 0;

    try {
      const db = getFirestore();
      const snapshot = await db.collection("courseGuides")
        .orderBy("createdAt", "desc")
        .limit(limit)
        .offset(offset)
        .get();
      
      const totalSnapshot = await db.collection("courseGuides").count().get();
      const total = totalSnapshot.data().count;

      const guides = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json({ guides, total, limit, offset });
    } catch (error) {
      console.error("❌ Error fetching course guides:", error);
      res.status(500).json({ error: `Internal server error: ${error instanceof Error ? error.message : String(error)}` });
    }
  });

  // Admin User Management
  adminRouter.get("/users", async (req, res) => {
    try {
      const db = getFirestore();
      const snapshot = await db.collection("users").where("role", "==", "farmer").get();
      const users = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(users);
    } catch (error) {
      console.error("❌ Error fetching users:", error);
      res.status(500).json({ error: `Internal server error: ${error instanceof Error ? error.message : String(error)}` });
    }
  });

  adminRouter.post("/users", async (req, res) => {
    const { email, password, name, farmName, farmSize } = req.body;
    try {
      const auth = getAuth();
      const db = getFirestore();

      const userRecord = await auth.createUser({
        email,
        password,
        displayName: name,
      });

      await db.collection("users").doc(userRecord.uid).set({
        name,
        email,
        farmName,
        farmSize: Number(farmSize),
        role: "farmer",
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      res.status(201).json({ id: userRecord.uid });
    } catch (error) {
      console.error("❌ Error creating user:", error);
      res.status(500).json({ error: `Internal server error: ${error instanceof Error ? error.message : String(error)}` });
    }
  });

  adminRouter.delete("/users/:id", async (req, res) => {
    const { id } = req.params;
    try {
      const auth = getAuth();
      const db = getFirestore();

      await auth.deleteUser(id!);
      await db.collection("users").doc(id!).delete();

      res.json({ status: "success" });
    } catch (error) {
      console.error("❌ Error deleting user:", error);
      res.status(500).json({ error: `Internal server error: ${error instanceof Error ? error.message : String(error)}` });
    }
  });

  // Edit farmer information
  adminRouter.put("/users/:id", async (req, res) => {
    const { id } = req.params;
    const { name, farmName, farmSize, isActive } = req.body;
    try {
      const db = getFirestore();
      await db.collection("users").doc(id!).update({
        ...(name && { name }),
        ...(farmName && { farmName }),
        ...(farmSize !== undefined && { farmSize: Number(farmSize) }),
        ...(isActive !== undefined && { isActive }),
        updatedAt: new Date().toISOString(),
      });
      res.json({ status: "success" });
    } catch (error) {
      console.error("❌ Error updating farmer:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Farm Management APIs
  // Get all farms
  adminRouter.get("/farms", async (req, res) => {
    try {
      const db = getFirestore();
      const snapshot = await db.collection("farms").get();
      const farms = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(farms);
    } catch (error) {
      console.error("Error fetching farms:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create a new farm
  adminRouter.post("/farms", async (req, res) => {
    const { name, location, size, ownerId } = req.body;
    if (!name || !location || !size) {
      return res.status(400).json({ error: "Name, location, and size are required" });
    }

    try {
      const db = getFirestore();
      const docRef = await db.collection("farms").add({
        name,
        location,
        size: Number(size),
        ownerId: ownerId || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isActive: true,
      });
      res.status(201).json({ id: docRef.id });
    } catch (error) {
      console.error("Error creating farm:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update a farm
  adminRouter.put("/farms/:id", async (req, res) => {
    const { id } = req.params;
    const { name, location, size, ownerId, isActive } = req.body;

    try {
      const db = getFirestore();
      await db.collection("farms").doc(id!).update({
        ...(name && { name }),
        ...(location && { location }),
        ...(size !== undefined && { size: Number(size) }),
        ...(ownerId !== undefined && { ownerId }),
        ...(isActive !== undefined && { isActive }),
        updatedAt: new Date().toISOString(),
      });
      res.json({ status: "success" });
    } catch (error) {
      console.error("Error updating farm:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete a farm
  adminRouter.delete("/farms/:id", async (req, res) => {
    const { id } = req.params;
    try {
      const db = getFirestore();
      await db.collection("farms").doc(id!).delete();
      res.json({ status: "success" });
    } catch (error) {
      console.error("Error deleting farm:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete a course guide
  adminRouter.delete("/course-guides/:id", async (req, res) => {
    const { id } = req.params;
    try {
      const db = getFirestore();
      await db.collection("courseGuides").doc(id!).delete();
      res.json({ status: "success" });
    } catch (error) {
      console.error("Error deleting course guide:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // FR-ADM-03: Edit CourseGuide
  adminRouter.put("/course-guides/:id", async (req, res) => {
    const { id } = req.params;
    const { title, content } = req.body;
    
    try {
      const db = getFirestore();
      await db.collection("courseGuides").doc(id!).update({
        ...(title && { title }),
        ...(content && { content }),
        updatedAt: new Date().toISOString(),
      });
      res.json({ status: "success" });
    } catch (error) {
      console.error("Error updating course guide:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // FR-ADM-04: deactive CourseGuide
  adminRouter.patch("/course-guides/:id/deactivate", async (req, res) => {
    const { id } = req.params;
    try {
      const db = getFirestore();
      await db.collection("courseGuides").doc(id!).update({
        isActive: false,
        updatedAt: new Date().toISOString(),
      });
      res.json({ status: "success" });
    } catch (error) {
      console.error("Error deactivating course guide:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.use("/api/admin", adminRouter);

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
