import { useAuth } from "@/src/hooks/useAuth";
import { auth, db } from "@/src/lib/firebase";
import { 
  User, 
  Settings, 
  Shield, 
  HelpCircle, 
  ChevronRight, 
  LogOut,
  ChevronLeft,
  Save,
  Mail,
  Lock,
  Globe
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useState, useEffect } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { Button } from "@/src/components/shared/Button";
import { Input } from "@/src/components/shared/Input";

function FAQItem({ faq }: { faq: { q: string; a: string } }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-6 text-left font-bold text-slate-700 flex justify-between items-center group"
      >
        {faq.q}
        <ChevronRight className={`w-5 h-5 text-slate-200 transition-transform ${isOpen ? 'rotate-90' : 'group-hover:translate-x-1'}`} />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-6 pb-6 text-slate-500 text-sm leading-relaxed"
          >
            {faq.a}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ProfileScreen() {
  const { user, profile } = useAuth();
  const [activeSubScreen, setActiveSubScreen] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [editName, setEditName] = useState("");
  const [editFarmName, setEditFarmName] = useState("");
  const [editFarmSize, setEditFarmSize] = useState("");
  const [securityStates, setSecurityStates] = useState<Record<string, boolean>>({
    encryption: true,
    sovereignty: true,
    access: false
  });

  useEffect(() => {
    if (profile) {
      setEditName(profile.name || "");
      setEditFarmName(profile.farmName || "");
      setEditFarmSize(profile.farmSize?.toString() || "");
      if (profile.securitySettings) {
        setSecurityStates(profile.securitySettings);
      }
    }
  }, [profile]);

  const [resetStatus, setResetStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  useEffect(() => {
    if (resetStatus) {
      const timer = setTimeout(() => setResetStatus(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [resetStatus]);

  const toggleSecurity = async (id: string) => {
    if (!user) return;
    const newState = { ...securityStates, [id]: !securityStates[id] };
    setSecurityStates(newState);
    try {
      await updateDoc(doc(db, "users", user.uid), {
        securitySettings: newState
      });
    } catch (error) {
      console.error("Security update error:", error);
    }
  };

  const menuItems = [
    { id: "settings", icon: Settings, label: "Farm Settings" },
    { id: "privacy", icon: Shield, label: "Privacy & Security" },
    { id: "support", icon: HelpCircle, label: "Support Center" },
  ];

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSaving(true);
    try {
      await updateDoc(doc(db, "users", user.uid), {
        name: editName,
        farmName: editFarmName,
        farmSize: Number(editFarmSize),
        updatedAt: new Date().toISOString()
      });
      setActiveSubScreen(null);
    } catch (error) {
      console.error("Update profile error:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const renderSubScreen = () => {
    switch (activeSubScreen) {
      case "settings":
        return (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="p-8 space-y-8"
          >
            <div className="flex items-center gap-4 mb-8">
              <button 
                onClick={() => setActiveSubScreen(null)}
                className="p-3 bg-white rounded-xl shadow-sm border border-slate-100"
              >
                <ChevronLeft className="w-6 h-6 text-slate-600" />
              </button>
              <h2 className="text-2xl font-bold text-slate-900">Farm Settings</h2>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-6">
              <Input 
                label="Farmer Name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Enter your name"
              />
              <div className="grid grid-cols-2 gap-4">
                <Input 
                  label="Farm Name"
                  value={editFarmName}
                  onChange={(e) => setEditFarmName(e.target.value)}
                  placeholder="Farm name"
                />
                <Input 
                  label="Farm Size (ha)"
                  type="number"
                  value={editFarmSize}
                  onChange={(e) => setEditFarmSize(e.target.value)}
                  placeholder="Size"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Account Email</label>
                <div className="w-full h-14 rounded-2xl bg-slate-50 border border-slate-100 px-6 flex items-center text-slate-400 font-medium">
                  <Mail className="w-4 h-4 mr-3" />
                  {user?.email}
                </div>
              </div>
              <Button type="submit" className="w-full h-16 rounded-2xl" disabled={isSaving}>
                <Save className="w-5 h-5 mr-2" />
                {isSaving ? "Saving..." : "Update Farm Profile"}
              </Button>
            </form>
          </motion.div>
        );
      case "privacy":
        return (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="p-8 space-y-8"
          >
            <div className="flex items-center gap-4 mb-8">
              <button 
                onClick={() => setActiveSubScreen(null)}
                className="p-3 bg-white rounded-xl shadow-sm border border-slate-100"
              >
                <ChevronLeft className="w-6 h-6 text-slate-600" />
              </button>
              <h2 className="text-2xl font-bold text-slate-900">Privacy & Security</h2>
            </div>

            <div className="space-y-4">
              {[
                { id: 'encryption', icon: Lock, title: "Data Encryption", desc: "All your farm data is encrypted at rest and in transit." },
                { id: 'sovereignty', icon: Globe, title: "Data Sovereignty", desc: "You maintain full ownership of your agricultural insights." },
                { id: 'access', icon: Shield, title: "Access Control", desc: "Manage who can view your roadmap and activity logs." }
              ].map((item, i) => (
                <button 
                  key={i} 
                  onClick={() => toggleSecurity(item.id)}
                  className={`w-full text-left p-6 bg-white rounded-[1.5rem] border transition-all active:scale-[0.98] flex gap-4 shadow-sm ${
                    securityStates[item.id] ? 'border-[#1B4332]/30 bg-[#F0FFF4]/30' : 'border-slate-100'
                  }`}
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                    securityStates[item.id] ? 'bg-[#1B4332] text-white' : 'bg-slate-50 text-slate-400'
                  }`}>
                    <item.icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-900">{item.title}</h4>
                      <div className={`w-10 h-6 rounded-full transition-colors relative ${securityStates[item.id] ? 'bg-[#1B4332]' : 'bg-slate-200'}`}>
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${securityStates[item.id] ? 'left-5' : 'left-1'}`} />
                      </div>
                    </div>
                    <p className="text-sm text-slate-400 mt-1">{item.desc}</p>
                  </div>
                </button>
              ))}

              <div className="pt-4 mt-4 border-t border-slate-100 space-y-4">
                {resetStatus && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`p-4 rounded-xl text-sm font-medium ${
                      resetStatus.type === 'success' 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                        : 'bg-red-50 text-red-700 border border-red-100'
                    }`}
                  >
                    {resetStatus.message}
                  </motion.div>
                )}
                <Button 
                  variant="outline"
                  className="w-full h-16 rounded-2xl border-slate-200 text-slate-600 font-bold"
                  onClick={async () => {
                    if (user?.email) {
                      try {
                        const { sendPasswordResetEmail } = await import("firebase/auth");
                        await sendPasswordResetEmail(auth, user.email);
                        setResetStatus({ type: 'success', message: "Reset email sent to " + user.email });
                      } catch (err: any) {
                        setResetStatus({ type: 'error', message: err.message });
                      }
                    }
                  }}
                >
                  <Lock className="w-5 h-5 mr-2" />
                  Send Password Reset Email
                </Button>
              </div>
            </div>
          </motion.div>
        );
      case "support":
        return (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="p-8 space-y-8"
          >
            <div className="flex items-center gap-4 mb-8">
              <button 
                onClick={() => setActiveSubScreen(null)}
                className="p-3 bg-white rounded-xl shadow-sm border border-slate-100"
              >
                <ChevronLeft className="w-6 h-6 text-slate-600" />
              </button>
              <h2 className="text-2xl font-bold text-slate-900">Support Center</h2>
            </div>

            <div className="bg-[#1B4332] p-8 rounded-[2rem] text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl" />
              <h3 className="text-xl font-bold mb-2">Need help with your crops?</h3>
              <p className="text-emerald-100/60 mb-6 font-medium">Our agricultural specialists are ready to assist you with AI suggestions and app features.</p>
              <Button 
                onClick={() => window.location.href = `mailto:support@farmroadmap.ai?subject=Support Request from ${profile?.name}`}
                className="bg-white text-[#1B4332] hover:bg-emerald-50 rounded-xl w-full h-14"
              >
                Message Support
              </Button>
            </div>

            <div className="space-y-4">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Frequent Questions</h4>
              {[
                { 
                  q: "How to sync across devices?", 
                  a: "Your data is automatically synced to the cloud via your verified account. Simply sign in with the same email on any device to access your roadmaps and logs." 
                },
                { 
                  q: "Deleting old roadmaps", 
                  a: "To delete a roadmap, go to the Roadmap screen, select the plan you want to remove, and look for the archive or delete button in the settings menu." 
                },
                { 
                  q: "AI recommendation accuracy", 
                  a: "Our AI uses seasonal data and your farm's history to provide suggestions. For best results, ensure your activity logs are up to date and include environment details." 
                }
              ].map((faq, i) => (
                <FAQItem key={i} faq={faq} />
              ))}
            </div>
          </motion.div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col font-sans relative overflow-hidden">
      <AnimatePresence mode="wait">
        {!activeSubScreen ? (
          <motion.div 
            key="main-profile"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col"
          >
            {/* Top Section */}
            <div className="pt-20 pb-12 flex flex-col items-center">
              <div className="w-40 h-40 bg-white rounded-full flex items-center justify-center shadow-sm mb-8 relative border-4 border-white">
                <div className="w-full h-full bg-[#EAEEF2] rounded-full flex items-center justify-center">
                  <User className="w-20 h-20 text-[#BCC6D0]" />
                </div>
              </div>
              
              <h1 className="text-[2.5rem] font-black text-[#001D3D] mb-1">
                {profile?.name?.toLowerCase() || "nothando"}
              </h1>
              <p className="text-[#64748B] text-lg mb-8">
                {user?.email || "nothandosphe04@gmail.com"}
              </p>

              <div className={profile?.role === 'admin' ? "bg-amber-50 px-6 py-2 rounded-xl border border-amber-100" : "bg-[#EBFAF2] px-6 py-2 rounded-xl border border-[#C6F6D5]"}>
                <span className={profile?.role === 'admin' ? "text-amber-600 text-xs font-bold tracking-widest uppercase" : "text-[#10B981] text-xs font-bold tracking-widest uppercase"}>
                  {profile?.role === 'admin' ? "ADMINISTRATOR" : "VERIFIED FARMER"}
                </span>
              </div>
            </div>

            {/* Menu Section */}
            <div className="bg-white flex-1 flex flex-col">
              <div className="flex-1">
                {menuItems.map((item, index) => (
                  <button
                    key={index}
                    onClick={() => setActiveSubScreen(item.id)}
                    className="w-full flex items-center justify-between px-10 py-8 border-b border-slate-50 active:bg-slate-50 transition-colors group"
                  >
                    <div className="flex items-center gap-6">
                      <item.icon className="w-7 h-7 text-[#334155] stroke-[1.5]" />
                      <span className="text-xl font-medium text-[#334155]">
                        {item.label}
                      </span>
                    </div>
                    <ChevronRight className="w-7 h-7 text-[#CBD5E1] transition-transform group-hover:translate-x-1" />
                  </button>
                ))}
              </div>

              {/* Bottom Section */}
              <div className="py-12 flex justify-center bg-[#F8F9FA]">
                <button 
                  onClick={() => auth.signOut()}
                  className="flex items-center gap-4 text-[#FF0000] font-bold text-xl hover:opacity-80 transition-opacity"
                >
                  <LogOut className="w-6 h-6" />
                  Sign Out
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          renderSubScreen()
        )}
      </AnimatePresence>
    </div>
  );
}
