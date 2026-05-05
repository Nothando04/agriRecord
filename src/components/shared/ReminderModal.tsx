import { useEffect, useState } from "react";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";
import { db, auth } from "@/src/lib/firebase";
import { motion, AnimatePresence } from "motion/react";
import { Bell, X, AlertTriangle, Droplets, Sprout, Info, Clock, Calendar } from "lucide-react";
import { format, isPast } from "date-fns";
import { Button } from "./Button";

interface ReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ReminderModal({ isOpen, onClose }: ReminderModalProps) {
  const [reminders, setReminders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const getIcon = (type: string) => {
    switch (type) {
      case 'water': return Droplets;
      case 'harvest': return Sprout;
      case 'weather': return AlertTriangle;
      default: return Info;
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const fetchReminders = async () => {
      if (!auth.currentUser) return;
      setLoading(true);
      try {
        const q = query(
          collection(db, "reminders"),
          where("userId", "==", auth.currentUser.uid),
          where("isRead", "==", false),
          orderBy("scheduledAt", "asc")
        );
        const snap = await getDocs(q);
        setReminders(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (error) {
        console.error("Error fetching reminders:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchReminders();
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2 }}
            className="bg-white rounded-3xl shadow-2xl max-w-md w-full max-h-[80vh] overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="relative p-8 bg-gradient-to-br from-brand-primary/5 to-transparent border-b border-slate-100">
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 hover:bg-slate-100 rounded-lg transition-colors"
                title="Close reminders"
                aria-label="Close reminders"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>

              <div className="flex items-center gap-3 mb-2">
                <div className="p-3 bg-brand-primary rounded-2xl">
                  <Bell className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">
                    Your Reminders
                  </h2>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mt-1">
                    {reminders.length} pending alerts
                  </p>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="p-8 space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-24 bg-slate-100 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : reminders.length > 0 ? (
                <div className="p-6 space-y-3">
                  {reminders.map((reminder, idx) => {
                    const Icon = getIcon(reminder.type);
                    const overdue = isPast(new Date(reminder.scheduledAt));

                    return (
                      <motion.div
                        key={reminder.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className={`p-4 rounded-2xl border ${
                          overdue
                            ? "bg-red-50/50 border-red-100"
                            : "bg-slate-50/50 border-slate-100"
                        }`}
                      >
                        <div className="flex gap-3">
                          <div
                            className={`p-2.5 rounded-lg flex-shrink-0 ${
                              overdue
                                ? "bg-brand-danger/10 text-brand-danger"
                                : "bg-brand-primary/10 text-brand-primary"
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-slate-900">
                              {reminder.message}
                            </p>
                            <div className="flex gap-2 mt-2 flex-wrap">
                              <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-white px-2 py-1 rounded-md">
                                <Calendar className="w-3 h-3" />
                                {format(new Date(reminder.scheduledAt), 'MMM d')}
                              </div>
                              <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-white px-2 py-1 rounded-md">
                                <Clock className="w-3 h-3" />
                                {format(new Date(reminder.scheduledAt), 'p')}
                              </div>
                              {overdue && (
                                <div className="flex items-center gap-1 text-[11px] font-semibold text-brand-danger bg-brand-danger/5 px-2 py-1 rounded-md">
                                  <AlertTriangle className="w-3 h-3" />
                                  Overdue
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 text-center flex flex-col items-center justify-center min-h-[200px]">
                  <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4">
                    <Bell className="w-8 h-8 text-slate-300" />
                  </div>
                  <p className="text-sm font-bold text-slate-900">No pending reminders</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Great job! All your tasks are on track.
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-6 bg-slate-50/50 border-t border-slate-100">
              <Button
                onClick={onClose}
                className="w-full bg-brand-primary text-white hover:bg-brand-primary/90"
              >
                Continue
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
