/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AuthProvider, useAuth } from "@/src/hooks/useAuth";
import { LoginScreen } from "@/src/screens/auth/LoginScreen";
import { RegisterScreen } from "@/src/screens/auth/RegisterScreen";
import { DashboardScreen } from "@/src/screens/dashboard/DashboardScreen";
import { ActivitiesScreen } from "@/src/screens/activities/ActivitiesScreen";
import { RoadmapsScreen } from "@/src/screens/roadmaps/RoadmapsScreen";
import { RemindersScreen } from "@/src/screens/reminders/RemindersScreen";
import { FarmsScreen } from "@/src/screens/farms/FarmsScreen";
import { ProfileScreen } from "@/src/screens/profile/ProfileScreen";
import { AdminGuides } from "@/src/screens/admin/AdminGuides";
import { AdminFarmers } from "@/src/screens/admin/AdminFarmers";
import { AdminFarms } from "@/src/screens/admin/AdminFarms";
import { useState } from "react";
import { 
  LayoutDashboard, 
  ClipboardList, 
  Map as MapIcon, 
  Bell, 
  Home,
  LogOut,
  ChevronRight,
  Menu,
  X,
  Sprout,
  User,
  FileText,
  Users,
  Combine,
  Search
} from "lucide-react";
import { Button } from "@/src/components/shared/Button";
import { auth } from "@/src/lib/firebase";
import { motion, AnimatePresence } from "motion/react";

function AppContent() {
  const { user, loading, profile } = useAuth();
  const [currentScreen, setCurrentScreen] = useState<'dashboard' | 'activities' | 'roadmaps' | 'reminders' | 'farms' | 'profile' | 'admin'>('dashboard');
  const [adminTab, setAdminTab] = useState<'guides' | 'farmers' | 'farms'>('guides');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [adminSearchTerm, setAdminSearchTerm] = useState("");

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-background">
        <motion.div 
          animate={{ scale: [1, 1.2, 1], rotate: [0, 180, 360] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-12 h-12 border-4 border-brand-primary border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return authMode === 'login' ? (
      <LoginScreen onSwitch={() => setAuthMode('register')} />
    ) : (
      <RegisterScreen onSwitch={() => setAuthMode('login')} />
    );
  }

  const navItems = profile?.role === 'admin' 
    ? [{ id: 'admin', label: 'Guides', icon: FileText }] as const
    : [
        { id: 'dashboard', label: 'Dashboard', icon: Home },
        { id: 'farms', label: 'My Farms', icon: LayoutDashboard },
        { id: 'activities', label: 'Activities', icon: ClipboardList },
        { id: 'roadmaps', label: 'Roadmaps', icon: MapIcon },
        { id: 'reminders', label: 'Reminders', icon: Bell },
      ] as const;

  const handleLogout = () => auth.signOut();

  const renderScreen = () => {
    // If admin is on a non-admin/profile screen, redirect to admin
    if (profile?.role === 'admin' && currentScreen !== 'admin' && currentScreen !== 'profile') {
      setCurrentScreen('admin');
      return <AdminGuides />;
    }

    switch (currentScreen) {
      case 'dashboard': return <DashboardScreen onNavigate={setCurrentScreen} />;
      case 'activities': return <ActivitiesScreen />;
      case 'roadmaps': return <RoadmapsScreen />;
      case 'reminders': return <RemindersScreen />;
      case 'farms': return <FarmsScreen />;
      case 'profile': return <ProfileScreen />;
      case 'admin': 
        return (
          <div className="space-y-10 pb-12">
            {/* Admin Tabs */}
            <div className="px-6 lg:px-0">
              <div className="space-y-6">
                <div>
                  <h1 className="text-4xl font-bold text-slate-900 tracking-tight font-display">Admin Dashboard</h1>
                  <p className="text-sm text-slate-400 font-medium mt-2">Manage guidelines, farmers, and farms</p>
                </div>
                
                {/* Tab Navigation */}
                <div className="flex flex-wrap gap-3 border-b border-slate-100 pb-4">
                  {[
                    { id: 'guides' as const, label: 'Guidelines', icon: FileText },
                    { id: 'farmers' as const, label: 'Farmers', icon: Users },
                    { id: 'farms' as const, label: 'Farms', icon: Combine }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setAdminTab(tab.id)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all ${
                        adminTab === tab.id
                          ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <tab.icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Search Bar */}
                <div className="relative group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 transition-colors group-focus-within:text-brand-primary" />
                  <input
                    placeholder={`Search ${adminTab}...`}
                    value={adminSearchTerm}
                    onChange={(e) => setAdminSearchTerm(e.target.value)}
                    className="w-full pl-11 pr-4 h-12 bg-white border border-slate-100 rounded-xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-brand-primary/5 focus:border-brand-primary transition-all shadow-sm"
                  />
                </div>
              </div>
            </div>

            {/* Tab Content */}
            <div className="px-6 lg:px-0">
              {adminTab === 'guides' && <AdminGuides />}
              {adminTab === 'farmers' && <AdminFarmers searchTerm={adminSearchTerm} />}
              {adminTab === 'farms' && <AdminFarms searchTerm={adminSearchTerm} />}
            </div>
          </div>
        );
      default: return <DashboardScreen onNavigate={setCurrentScreen} />;
    }
  };

  return (
    <div className="min-h-screen bg-brand-background flex flex-col lg:flex-row">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex w-72 bg-white border-r border-slate-100 flex-col sticky top-0 h-screen shadow-[10px_0_40px_rgba(0,0,0,0.02)] z-50">
        <div className="p-10 flex flex-col h-full">
          <div className="flex items-center gap-3 mb-16 px-2">
            <div className="w-10 h-10 bg-brand-primary rounded-[1.25rem] flex items-center justify-center shadow-lg shadow-brand-primary/20">
              <Sprout className="text-brand-accent w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 font-display">AgriRecord</h1>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mt-0.5">AI Precision</p>
            </div>
          </div>

          <nav className="space-y-3 flex-1 px-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setCurrentScreen(item.id as any)}
                className={`w-full flex items-center gap-4 px-6 py-4 rounded-[1.5rem] text-sm font-bold tracking-tight transition-all duration-300 group ${
                  currentScreen === item.id 
                    ? "bg-brand-primary text-white shadow-xl shadow-brand-primary/10" 
                    : "text-slate-400 hover:bg-brand-background hover:text-slate-900"
                }`}
              >
                <item.icon className={`w-5 h-5 transition-transform duration-300 group-hover:scale-110 ${currentScreen === item.id ? "text-brand-accent" : ""}`} />
                {item.label}
              </button>
            ))}
          </nav>

          <div className="mt-8 pt-8 border-t border-slate-50 px-2">
            <button 
              onClick={handleLogout}
              className="w-full flex items-center justify-between px-6 py-4 rounded-2xl text-[10px] font-black text-slate-400 hover:text-brand-danger transition-all uppercase tracking-[0.2em]"
            >
              Log Out
              <LogOut className="w-4 h-4 opacity-30" />
            </button>
          </div>
        </div>
      </aside>

      {/* Floating Bottom Nav - Mobile */}
      <div className="lg:hidden fixed bottom-6 left-4 right-4 z-50">
        <nav className="bg-brand-primary/95 backdrop-blur-xl rounded-[2.5rem] p-2 flex items-center justify-around shadow-2xl shadow-brand-primary/30 border border-white/10 overflow-x-auto no-scrollbar">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentScreen(item.id as any)}
              className={`flex flex-col items-center gap-1.5 px-4 py-3 rounded-2xl transition-all duration-300 shrink-0 ${
                currentScreen === item.id 
                  ? "bg-white/15 text-brand-accent-light" 
                  : "text-white/40"
              }`}
            >
              <item.icon className={`w-5 h-5 transition-transform ${currentScreen === item.id ? 'scale-110' : ''}`} />
              <span className="text-[7px] font-black uppercase tracking-[0.1em] leading-none text-center">
                {item.label}
              </span>
            </button>
          ))}
          <button
             onClick={() => setCurrentScreen('profile')}
             className={`flex flex-col items-center gap-1.5 px-4 py-3 rounded-2xl transition-all shrink-0 ${
               currentScreen === 'profile' ? "bg-white/15 text-brand-accent-light" : "text-white/40"
             }`}
          >
            <div className={`w-5 h-5 rounded-full border-2 border-current transition-all flex items-center justify-center`}>
              <User className="w-3 h-3" />
            </div>
            <span className="text-[7px] font-black uppercase tracking-[0.1em] leading-none">Profile</span>
          </button>
        </nav>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-0 min-w-0 overflow-hidden">
        <div className={`flex-1 overflow-y-auto ${currentScreen === 'profile' || currentScreen === 'admin' ? '' : 'lg:px-12 lg:pt-12'}`}>
          <motion.div
            key={currentScreen}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            className={`${(currentScreen === 'profile' || currentScreen === 'admin') ? 'w-full lg:px-12 lg:pt-12' : 'max-w-6xl mx-auto'}`}
          >
            {renderScreen()}
          </motion.div>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

