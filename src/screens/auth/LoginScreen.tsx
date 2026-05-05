import { useState } from "react";
import { signInWithEmailAndPassword, sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/src/lib/firebase";
import { Button } from "@/src/components/shared/Button";
import { Input } from "@/src/components/shared/Input";
import { Card } from "@/src/components/shared/Card";
import { Map as MapIcon, ChevronLeft } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export function LoginScreen({ onSwitch }: { onSwitch: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err: any) {
      setError(err.message || "Failed to login");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError("Please enter your email address first.");
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setSuccess("Reset link sent! Please check your email inbox (including spam).");
    } catch (err: any) {
      console.error("Reset error:", err);
      if (err.code === 'auth/user-not-found') {
        setError("No account found with this email address.");
      } else if (err.code === 'auth/invalid-email') {
        setError("Please enter a valid email address.");
      } else {
        setError(err.message || "Failed to send reset email. Please try again later.");
      }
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
          <h1 className="text-3xl font-bold text-slate-900">
            {isForgotPassword ? "Reset Password" : "Welcome Back"}
          </h1>
          <p className="text-slate-500 mt-2">
            {isForgotPassword 
              ? "We'll send you a link to get back into your account" 
              : "Sign in to manage your farm activities"}
          </p>
        </div>

        <Card className="p-8">
          <AnimatePresence mode="wait">
            {!isForgotPassword ? (
              <motion.form
                key="login"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                onSubmit={handleLogin}
                className="space-y-6"
              >
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="farmer@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <div className="space-y-1">
                  <Input
                    label="Password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setIsForgotPassword(true);
                        setError("");
                        setSuccess("");
                      }}
                      className="text-xs font-semibold text-brand-primary hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-brand-danger/10 border border-brand-danger/20 text-brand-danger text-sm font-medium">
                    {error}
                  </div>
                )}

                <Button type="submit" className="w-full h-11" loading={loading}>
                  Sign In
                </Button>
              </motion.form>
            ) : (
              <motion.form
                key="forgot"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handleResetPassword}
                className="space-y-6"
              >
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="farmer@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />

                {error && (
                  <div className="p-3 rounded-lg bg-brand-danger/10 border border-brand-danger/20 text-brand-danger text-sm font-medium">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="p-3 rounded-lg bg-brand-primary/10 border border-brand-primary/20 text-brand-primary text-sm font-medium leading-relaxed">
                    {success}
                  </div >
                )}

                <Button type="submit" className="w-full h-11" loading={loading}>
                  Send Reset Link
                </Button>

                <button
                  type="button"
                  onClick={() => {
                    setIsForgotPassword(false);
                    setError("");
                    setSuccess("");
                  }}
                  className="w-full flex items-center justify-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-700 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back to login
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-600">
              Don't have an account?{" "}
              <button
                onClick={onSwitch}
                className="text-brand-primary font-semibold hover:underline"
              >
                Create one now
              </button>
            </p>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
