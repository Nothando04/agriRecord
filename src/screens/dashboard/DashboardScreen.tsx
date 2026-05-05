import { useEffect, useState } from "react";
import { collection, query, where, getDocs, limit, orderBy } from "firebase/firestore";
import { db, auth, handleFirestoreError, OperationType } from "@/src/lib/firebase";
import { Card } from "@/src/components/shared/Card";
import { Badge } from "@/src/components/shared/Badge";
import { Button } from "@/src/components/shared/Button";
import { ReminderModal } from "@/src/components/shared/ReminderModal";
import { 
  Sprout, 
  TrendingUp, 
  AlertCircle, 
  Plus, 
  ArrowRight,
  ClipboardList,
  Map as MapIcon,
  Bell
} from "lucide-react";
import { motion } from "motion/react";
import { format } from "date-fns";
import { useAuth } from "@/src/hooks/useAuth";

export function DashboardScreen({ onNavigate }: { onNavigate: (screen: any) => void }) {
  const { user, profile, showLoginReminder, dismissLoginReminder } = useAuth();
  const [locationName, setLocationName] = useState("Highland Valley");
  const [stats, setStats] = useState({
    totalFarms: 0,
    totalActivities: 0,
    activeRoadmaps: 0,
    pendingReminders: 0,
  });
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      if (!user) return;
      
      const userId = user.uid;
      
      try {
        const [farmsSnap, activitiesSnap, roadmapsSnap, remindersSnap] = await Promise.all([
          getDocs(query(collection(db, "farms"), where("ownerId", "==", userId))),
          getDocs(query(collection(db, "activityLogs"), where("recordedBy", "==", userId))),
          getDocs(query(collection(db, "roadmaps"), where("createdBy", "==", userId))),
          getDocs(query(collection(db, "reminders"), where("userId", "==", userId)))
        ]);

        const today = format(new Date(), 'yyyy-MM-dd');
        setStats({
          totalFarms: farmsSnap.size,
          totalActivities: activitiesSnap.docs.filter(d => d.data().date === today).length,
          activeRoadmaps: roadmapsSnap.docs.filter(d => d.data().status === 'active').length,
          pendingReminders: remindersSnap.docs.filter(d => !d.data().isRead).length,
        });

        const recentSnap = await getDocs(query(
          collection(db, "activityLogs"), 
          where("recordedBy", "==", userId), 
          where("date", "==", today),
          limit(5)
        ));
        setRecentActivities(recentSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, "dashboard_stats");
      } finally {
        setLoading(false);
      }
    }

    fetchData();

    // Fetch real-time location
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          // Using Nominatim for basic reverse geocoding (limited usage)
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`);
          const data = await res.json();
          const city = data.address.city || data.address.town || data.address.village || data.address.suburb || "Current Site";
          setLocationName(city);
        } catch {
          setLocationName(`${latitude.toFixed(2)}°N, ${longitude.toFixed(2)}°E`);
        }
      });
    }
  }, [user]);

  if (loading) return (
    <div className="space-y-8 animate-pulse p-4 lg:p-0">
      <div className="flex justify-between items-center px-4 pt-4">
        <div className="space-y-2">
          <div className="h-8 w-48 bg-slate-200 rounded-lg" />
          <div className="h-4 w-32 bg-slate-200 rounded-lg" />
        </div>
        <div className="w-12 h-12 bg-slate-200 rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-4 px-4">
        <div className="h-32 bg-white rounded-3xl" />
        <div className="h-32 bg-white rounded-3xl" />
      </div>
      <div className="h-64 bg-white rounded-[2rem] mx-4" />
    </div>
  );

  return (
    <>
      <ReminderModal isOpen={showLoginReminder} onClose={dismissLoginReminder} />
      <div className="space-y-8 pb-32">
        {/* Header with Greeting */}
        <header className="flex justify-between items-center px-6 pt-6">
        <div>
          <h1 className="text-3xl font-bold text-brand-primary tracking-tight font-display">
            HELLO, {profile?.name?.split(' ')[0] || 'Farmer'}
          </h1>
          <p className="text-sm font-medium text-slate-400 mt-1">
            Today is {format(new Date(), 'MMM d')} • {locationName}
          </p>
        </div>
        <div className="w-14 h-14 bg-slate-100 rounded-full border-4 border-white shadow-sm flex items-center justify-center text-slate-300">
           {/* Placeholder Avatar */}
           <div className="w-full h-full bg-slate-200 rounded-full" />
        </div>
      </header>

      {/* Top Stats - Logs Today & Health Score */}
      <section className="grid grid-cols-2 gap-4 px-6">
        <Card className="p-6 h-32 flex flex-col justify-between border-none shadow-soft bg-white rounded-3xl">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Logs Today</p>
          <p className="text-4xl font-bold text-slate-900 leading-none">{stats.totalActivities}</p>
        </Card>
        <Card className="p-6 h-32 flex flex-col justify-between border-none shadow-soft bg-white rounded-3xl">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Health Score</p>
          <p className="text-4xl font-bold text-brand-accent leading-none">94%</p>
        </Card>
      </section>

      {/* AI Insight Card */}
      <section className="px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="bg-brand-secondary text-white p-8 border-none relative overflow-hidden rounded-3xl group">
            {/* Design circle */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110 duration-700" />
            
            <div className="relative z-10">
              <Badge variant="primary" className="bg-white/10 text-brand-accent-light border-none mb-6 px-3 py-1 text-[10px] tracking-widest font-black uppercase">
                AI INSIGHT
              </Badge>
              <h2 className="text-2xl font-bold mb-3 tracking-tight font-display">Field Recommendation</h2>
              <p className="text-emerald-100/80 text-sm leading-relaxed mb-10 max-w-xs font-medium">
                Keep monitoring your crops and ensure consistent watering.
              </p>
              <Button 
                className="w-full bg-brand-accent text-brand-primary hover:bg-brand-accent/90 rounded-2xl font-black tracking-widest text-[10px] py-6 uppercase shadow-xl shadow-brand-primary/20"
                onClick={() => onNavigate('roadmaps')}
              >
                Update Roadmap
              </Button>
            </div>
          </Card>
        </motion.div>
      </section>

      {/* Quick Action Tiles */}
      <section className="grid grid-cols-2 gap-4 px-6">
        <button 
          onClick={() => onNavigate('activities')}
          className="bg-brand-primary hover:bg-brand-primary/95 text-white p-10 rounded-[2rem] flex flex-col items-center justify-center gap-4 transition-all active:scale-95 shadow-xl shadow-brand-primary/10 group"
        >
          <div className="p-2 bg-white/10 rounded-xl group-hover:bg-white/20 transition-colors">
            <Plus className="w-6 h-6" />
          </div>
          <span className="text-[10px] font-black uppercase tracking-[0.25em]">Activity</span>
        </button>
        <button 
          onClick={() => onNavigate('roadmaps')}
          className="bg-white hover:bg-slate-50 text-brand-primary p-10 rounded-[2rem] flex flex-col items-center justify-center gap-4 transition-all active:scale-95 shadow-soft border border-slate-50 group"
        >
          <div className="p-2 bg-brand-background rounded-xl group-hover:bg-slate-100 transition-colors">
            <ClipboardList className="w-6 h-6 text-slate-600" />
          </div>
          <span className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">Roadmap</span>
        </button>
      </section>

      {/* Recent Crops / Active Projects */}
      <section className="px-6 space-y-5">
        <div className="flex items-center justify-between">
           <h3 className="text-lg font-bold text-slate-900 font-display">Winter Wheat 2026</h3>
           <Badge variant="success" className="bg-brand-accent/10 text-brand-accent border-none font-black text-[9px] px-3 py-1 rounded-lg tracking-widest uppercase">
             Active
           </Badge>
        </div>
      </section>
    </div>
    </>
  );
}
