import { useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "@/src/lib/firebase";
import { doc, setDoc } from "firebase/firestore";
import { Button } from "@/src/components/shared/Button";
import { Input } from "@/src/components/shared/Input";
import { Card } from "@/src/components/shared/Card";
import { Map as MapIcon } from "lucide-react";
import { motion } from "motion/react";

export function RegisterScreen({ onSwitch }: { onSwitch: () => void }) {
  const [name, setName] = useState("");
  const [farmName, setFarmName] = useState("");
  const [farmSize, setFarmSize] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      
      // Create user profile in Firestore
      await setDoc(doc(db, "users", user.uid), {
        name,
        farmName,
        farmSize: Number(farmSize),
        email,
        role: email === "nothandosphe04@gmail.com" ? "admin" : "farmer",
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    } catch (err: any) {
      setError(err.message || "Failed to register");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-background flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-brand-primary rounded-2xl mb-4 shadow-lg shadow-brand-primary/20">
            <MapIcon className="text-white w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900">Get Started</h1>
          <p className="text-slate-500 mt-2">Create your farm management account</p>
        </div>

        <Card className="p-8">
          <form onSubmit={handleRegister} className="space-y-6">
            <Input
              label="Full Name"
              placeholder="John Doe"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Farm Name"
                placeholder="Green Acres"
                value={farmName}
                onChange={(e) => setFarmName(e.target.value)}
                required
              />
              <Input
                label="Farm size (ha)"
                type="number"
                placeholder="10"
                value={farmSize}
                onChange={(e) => setFarmSize(e.target.value)}
                required
              />
            </div>
            <Input
              label="Email Address"
              type="email"
              placeholder="farmer@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {error && (
              <div className="p-3 rounded-lg bg-brand-danger/10 border border-brand-danger/20 text-brand-danger text-sm font-medium">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full h-11" loading={loading}>
              Create Account
            </Button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-600">
              Already have an account?{" "}
              <button
                onClick={onSwitch}
                className="text-brand-primary font-semibold hover:underline"
              >
                Sign in
              </button>
            </p>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
