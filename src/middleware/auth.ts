import { Request, Response, NextFunction } from "express";
import { getAuth, getFirestore } from "../lib/firebase-admin";

export interface AuthRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    role?: string;
  };
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const token = authHeader.split(" ")[1];
  try {
    const decodedToken = await getAuth().verifyIdToken(token!);
    
    // Fetch user role from Firestore
    const userDoc = await getFirestore().collection("users").doc(decodedToken.uid).get();
    const userData = userDoc.data();

    // Bootstrap specific user as admin
    const isAdminEmail = decodedToken.email === "nothandosphe04@gmail.com";

    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      role: isAdminEmail ? "admin" : (userData?.role || "farmer"),
    };
    next();
  } catch (error) {
    console.error("Auth error:", error);
    res.status(401).json({ error: "Invalid token" });
  }
}

export function requireRole(role: string) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.user?.role !== role) {
      return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
    }
    next();
  };
}
