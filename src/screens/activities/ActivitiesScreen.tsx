import { useEffect, useState } from "react";
import { collection, query, where, getDocs, addDoc, doc, updateDoc, deleteDoc, orderBy } from "firebase/firestore";
import { db, auth, handleFirestoreError, OperationType } from "@/src/lib/firebase";
import { Card } from "@/src/components/shared/Card";
import { Button } from "@/src/components/shared/Button";
import { Input } from "@/src/components/shared/Input";
import { Badge } from "@/src/components/shared/Badge";
import { 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Sprout, 
  Droplets, 
  Trash2, 
  Edit2,
  Calendar,
  X,
  ClipboardList,
  TrendingUp,
  Map as MapIcon
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { format } from "date-fns";
import { DatePicker } from "@/src/components/shared/DatePicker";

const ACTIVITY_TYPES = [
  { id: 'planting', label: 'Planting', icon: Sprout, color: 'text-emerald-600 bg-emerald-50' },
  { id: 'fertilising', label: 'Fertilising', icon: ClipboardList, color: 'text-blue-600 bg-blue-50' },
  { id: 'pesticide', label: 'Pesticide', icon: Filter, color: 'text-amber-600 bg-amber-50' },
  { id: 'harvesting', label: 'Harvesting', icon: TrendingUp, color: 'text-brand-primary bg-brand-primary/10' },
  { id: 'irrigation', label: 'Irrigation', icon: Droplets, color: 'text-cyan-600 bg-cyan-50' },
  { id: 'other', label: 'Other', icon: MoreVertical, color: 'text-slate-600 bg-slate-50' },
];

export function ActivitiesScreen() {
  const [activities, setActivities] = useState<any[]>([]);
  const [farms, setFarms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Form State
  const [formData, setFormData] = useState({
    farmId: "",
    location: "",
    type: "planting",
    cropName: "",
    productUsed: "",
    quantity: "",
    unit: "",
    date: format(new Date(), 'yyyy-MM-dd'),
    notes: ""
  });

  const fetchData = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    try {
      // Fetch Farms for dropdown
      const farmsSnap = await getDocs(query(collection(db, "farms"), where("ownerId", "==", auth.currentUser.uid), where("isActive", "==", true)));
      const farmsList = farmsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setFarms(farmsList);

      // Fetch Activities
      const activitiesSnap = await getDocs(query(
        collection(db, "activityLogs"), 
        where("recordedBy", "==", auth.currentUser.uid),
        where("isActive", "==", true),
        orderBy("date", "desc")
      ));
      setActivities(activitiesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    try {
      await addDoc(collection(db, "activityLogs"), {
        ...formData,
        quantity: Number(formData.quantity),
        recordedBy: auth.currentUser.uid,
        isActive: true,
        createdAt: new Date().toISOString(),
      });
      setIsModalOpen(false);
      fetchData();
      setFormData({
        farmId: "",
        location: "",
        type: "planting",
        cropName: "",
        productUsed: "",
        quantity: "",
        unit: "",
        date: format(new Date(), 'yyyy-MM-dd'),
        notes: ""
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "activityLogs");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this log?")) return;
    try {
      await updateDoc(doc(db, "activityLogs", id), { isActive: false });
      fetchData();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, "activityLogs");
    }
  };

  const filteredActivities = activities.filter(a => 
    a.cropName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-10 pb-12">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Activity Registry</h1>
          <p className="text-sm text-slate-400 font-medium">Historical logs of your farming operations</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 transition-colors group-focus-within:text-brand-primary" />
            <input
              type="text"
              placeholder="Filter by crop..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full lg:w-64 pl-11 pr-4 h-12 bg-white border border-slate-100 rounded-xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-brand-primary/5 focus:border-brand-primary transition-all shadow-sm"
            />
          </div>
          <Button 
            onClick={() => setIsModalOpen(true)} 
            className="h-12 px-6 rounded-xl shadow-lg shadow-brand-primary/10"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Log
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          [1,2,3,4].map(i => <div key={i} className="h-32 bg-white animate-pulse rounded-2xl border border-slate-50" />)
        ) : filteredActivities.length > 0 ? (
          filteredActivities.map((activity, idx) => {
            const type = ACTIVITY_TYPES.find(t => t.id === activity.type) || ACTIVITY_TYPES[5];
            return (
              <motion.div
                key={activity.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="p-6 lg:p-8 flex items-center gap-6 border-none group cursor-pointer hover:bg-slate-50/50 transition-all">
                  <div className={`p-4 rounded-2xl ${type.color} transition-transform duration-300 group-hover:scale-110 shadow-sm`}>
                    <type.icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1">
                      <h4 className="text-lg font-bold text-slate-900 truncate tracking-tight">{activity.cropName}</h4>
                      <Badge variant={activity.type === 'harvesting' ? 'success' : 'primary'} className="rounded-md">
                        {activity.type}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-bold text-slate-400 uppercase tracking-widest">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        {format(new Date(activity.date), 'MMM d, yyyy')}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapIcon className="w-3.5 h-3.5" />
                        {activity.location || farms.find(f => f.id === activity.farmId)?.name || `Area: ${activity.farmId.slice(-4) || 'General'}`}
                      </div>
                    </div>
                  </div>
                  <div className="hidden sm:block text-right px-8 border-x border-slate-50">
                    <p className="text-xl font-bold text-brand-primary leading-none mb-1">
                      {activity.quantity} <span className="text-sm font-medium text-slate-400">{activity.unit}</span>
                    </p>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest truncate max-w-[120px]">
                      {activity.productUsed || 'N/A'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" className="w-11 h-11 p-0 rounded-xl text-slate-300 hover:text-slate-900 bg-slate-50 opacity-0 group-hover:opacity-100 transition-all">
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      className="w-11 h-11 p-0 rounded-xl text-slate-300 hover:text-brand-danger bg-slate-50 opacity-0 group-hover:opacity-100 transition-all"
                      onClick={() => handleDelete(activity.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              </motion.div>
            );
          })
        ) : (
          <Card className="p-24 border-none text-center flex flex-col items-center">
            <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mb-6">
              <ClipboardList className="w-10 h-10 text-slate-200" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">No activities recorded</h3>
            <p className="text-slate-400 font-medium max-w-sm">Every story begins with a single seed. Log your first activity to start building your farm history.</p>
            <Button onClick={() => setIsModalOpen(true)} className="mt-8 px-8 rounded-2xl">
              Get Started
            </Button>
          </Card>
        )}
      </div>

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-brand-primary/20 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              className="relative w-full max-w-xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              <div className="p-10 pb-6 border-b border-slate-50 flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-bold text-slate-900 font-display">Log Agricultural activity</h3>
                  <p className="text-sm text-slate-400 font-medium mt-1">Provide details about your farm activity</p>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="p-3 bg-slate-50 text-slate-400 hover:text-slate-900 rounded-2xl transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-10 pt-8 space-y-6 max-h-[75vh] overflow-y-auto custom-scrollbar">
                <Input 
                  label="Specific Location" 
                  placeholder="e.g. North Side, Greenhouse 2, or Coordinates" 
                  value={formData.location}
                  onChange={(e) => setFormData({...formData, location: e.target.value})}
                />

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2 text-left">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Action Type</label>
                    <select 
                      required
                      className="w-full h-14 rounded-2xl border border-slate-100 bg-slate-50/50 px-5 text-sm font-semibold focus:ring-4 focus:ring-brand-primary/5 focus:border-brand-primary transition-all focus:outline-none appearance-none"
                      value={formData.type}
                      onChange={(e) => setFormData({...formData, type: e.target.value})}
                    >
                      {ACTIVITY_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                    </select>
                  </div>
                  <DatePicker 
                    label="Transaction Date" 
                    value={formData.date}
                    onChange={(d) => setFormData({...formData, date: d})}
                  />
                </div>

                <Input 
                  label="Crop Name" 
                  placeholder="e.g.Tomatoes" 
                  value={formData.cropName}
                  onChange={(e) => setFormData({...formData, cropName: e.target.value})}
                  required
                />

                <Input 
                  label="Fertilizer Used" 
                  placeholder="e.g. Nitrogen-rich Compost" 
                  value={formData.productUsed}
                  onChange={(e) => setFormData({...formData, productUsed: e.target.value})}
                />

                <div className="grid grid-cols-2 gap-6">
                  <Input 
                    label="Volume" 
                    type="number" 
                    placeholder="0.00" 
                    value={formData.quantity}
                    onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                    required
                  />
                  <Input 
                    label=" Unit" 
                    placeholder="kg..." 
                    value={formData.unit}
                    onChange={(e) => setFormData({...formData, unit: e.target.value})}
                    required
                  />
                </div>

                <div className="space-y-2 text-left">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Additional Notes</label>
                  <textarea 
                    className="w-full rounded-2xl border border-slate-100 bg-slate-50/50 px-5 py-4 text-sm font-medium focus:ring-4 focus:ring-brand-primary/5 focus:border-brand-primary focus:outline-none transition-all"
                    rows={4}
                    placeholder="Describe environmental factors or observations..."
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  />
                </div>

                <div className="pt-6 flex gap-4">
                  <Button type="button" variant="ghost" className="flex-1 py-7 rounded-2xl text-slate-400 font-bold tracking-widest uppercase text-xs" onClick={() => setIsModalOpen(false)}>
                    Discard
                  </Button>
                  <Button type="submit" className="flex-[2] py-7 rounded-2xl shadow-xl shadow-brand-primary/20 font-bold tracking-widest uppercase text-xs">
                    Save Record
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
