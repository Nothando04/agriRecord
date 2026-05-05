import { useEffect, useState } from "react";
import { collection, query, where, getDocs, updateDoc, doc, orderBy, deleteDoc } from "firebase/firestore";
import { db, auth } from "@/src/lib/firebase";
import { Card } from "@/src/components/shared/Card";
import { Badge } from "@/src/components/shared/Badge";
import { Button } from "@/src/components/shared/Button";
import { 
  Bell, 
  BellOff, 
  Check, 
  Clock, 
  Calendar,
  Droplets,
  Sprout,
  AlertTriangle,
  Info,
  Trash2
} from "lucide-react";
import { motion } from "motion/react";
import { format, isPast } from "date-fns";

export function RemindersScreen() {
  const [reminders, setReminders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchReminders = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    try {
      const q = query(
        collection(db, "reminders"),
        where("userId", "==", auth.currentUser.uid),
        orderBy("scheduledAt", "asc")
      );
      const snap = await getDocs(q);
      setReminders(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error("Reminders error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReminders();
  }, []);

  const markAsRead = async (id: string) => {
    try {
      await updateDoc(doc(db, "reminders", id), { isRead: true });
      setReminders(prev => prev.map(r => r.id === id ? { ...r, isRead: true } : r));
    } catch (error) {
      console.error("Mark read error:", error);
    }
  };

  const deleteReminder = async (id: string) => {
    try {
      setDeletingId(id);
      await deleteDoc(doc(db, "reminders", id));
      setReminders(prev => prev.filter(r => r.id !== id));
    } catch (error) {
      console.error("Delete reminder error:", error);
    } finally {
      setDeletingId(null);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'water': return Droplets;
      case 'harvest': return Sprout;
      case 'weather': return AlertTriangle;
      default: return Info;
    }
  };

  const pendingReminders = reminders.filter(r => !r.isRead);
  const pastReminders = reminders.filter(r => r.isRead);

  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-12">
      <header>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Notifications Center</h1>
        <p className="text-sm text-slate-400 font-medium">Keep track of your agricultural schedule and AI alerts</p>
      </header>

      <section className="space-y-6">
        <div className="flex items-center justify-between border-b border-slate-50 pb-4">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-3 font-display">
            <div className="p-2 bg-brand-primary/5 rounded-lg">
              <Bell className="w-5 h-5 text-brand-primary" />
            </div>
            Active Alerts
          </h3>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-widest">{pendingReminders.length} Pending</span>
            <Badge variant="danger" className="rounded-md">URGENT</Badge>
          </div>
        </div>

        <div className="space-y-4">
          {loading ? (
            [1,2,3].map(i => <div key={i} className="h-28 bg-white animate-pulse rounded-[1.5rem] border border-slate-50" />)
          ) : pendingReminders.length > 0 ? (
            pendingReminders.map((reminder, idx) => {
              const Icon = getIcon(reminder.type);
              const overdue = isPast(new Date(reminder.scheduledAt));
              
              return (
                <motion.div
                  key={reminder.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <Card className={`p-6 flex items-center gap-6 border-none shadow-soft group relative overflow-hidden transition-all duration-300 hover:shadow-xl ${overdue ? "bg-red-50/10 ring-1 ring-red-100" : "bg-white"}`}>
                    {overdue && <div className="absolute top-0 left-0 w-1.5 h-full bg-brand-danger" />}
                    
                    <div className={`p-4 rounded-2xl transition-transform duration-300 group-hover:scale-110 shadow-sm ${overdue ? "bg-brand-danger/10 text-brand-danger" : "bg-brand-primary/10 text-brand-primary"}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <p className="text-base font-bold text-slate-900 leading-snug group-hover:text-brand-primary transition-colors">{reminder.message}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 uppercase tracking-widest bg-slate-50 px-2 py-1 rounded-md">
                          <Calendar className="w-3.5 h-3.5" />
                          {format(new Date(reminder.scheduledAt), 'MMM d, yyyy')}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 uppercase tracking-widest bg-slate-50 px-2 py-1 rounded-md">
                          <Clock className="w-3.5 h-3.5" />
                          {format(new Date(reminder.scheduledAt), 'p')}
                        </div>
                        {overdue && (
                          <div className="flex items-center gap-1.5 text-xs font-bold text-brand-danger bg-brand-danger/5 px-2 py-1 rounded-md animate-pulse">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Overdue
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button 
                        variant="ghost" 
                        onClick={() => markAsRead(reminder.id)}
                        className="w-12 h-12 p-0 rounded-2xl text-slate-300 hover:text-brand-primary hover:bg-brand-primary/5 transition-all"
                      >
                        <Check className="w-6 h-6" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        onClick={() => deleteReminder(reminder.id)}
                        disabled={deletingId === reminder.id}
                        className="w-12 h-12 p-0 rounded-2xl text-slate-300 hover:text-brand-danger hover:bg-brand-danger/5 transition-all"
                      >
                        <Trash2 className="w-6 h-6" />
                      </Button>
                    </div>
                  </Card>
                </motion.div>
              );
            })
          ) : (
            <Card className="p-24 border-none text-center flex flex-col items-center bg-white/50 border-2 border-dashed border-slate-100 rounded-[2.5rem]">
              <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center mb-8 shadow-sm">
                <BellOff className="w-10 h-10 text-slate-200" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 tracking-tight mb-3">All caught up</h3>
              <p className="text-slate-400 font-medium max-w-sm mx-auto leading-relaxed">No pending alerts. Your agricultural operations are currently operating within scheduled parameters.</p>
            </Card>
          )}
        </div>
      </section>

      {pastReminders.length > 0 && (
        <section className="space-y-6 pt-12 border-t border-slate-100">
          <div className="flex items-center justify-between opacity-50">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.3em]">Historical Archive</h3>
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Showing last 8 sessions</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pastReminders.slice(0, 8).map((reminder) => (
              <Card key={reminder.id} className="p-4 bg-slate-50/50 border-none flex items-center gap-4 group hover:bg-white transition-all duration-300 opacity-60 hover:opacity-100">
                <div className="p-2.5 rounded-xl bg-slate-100 text-slate-300 group-hover:text-slate-500 transition-colors">
                  <Check className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-600 truncate group-hover:text-slate-900 transition-colors">{reminder.message}</p>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{format(new Date(reminder.scheduledAt), 'MMM d, h:mm a')}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
