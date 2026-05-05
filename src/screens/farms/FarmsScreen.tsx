import { useEffect, useState } from "react";
import { collection, query, where, getDocs, addDoc, updateDoc, doc } from "firebase/firestore";
import { db, auth } from "@/src/lib/firebase";
import { Card } from "@/src/components/shared/Card";
import { Button } from "@/src/components/shared/Button";
import { Input } from "@/src/components/shared/Input";
import { Badge } from "@/src/components/shared/Badge";
import { Map as MapIcon, Plus, X, Globe, Ruler, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export function FarmsScreen() {
  const [farms, setFarms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    location: "",
    sizeHectares: "",
    description: ""
  });

  const fetchData = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    try {
      const q = query(collection(db, "farms"), where("ownerId", "==", auth.currentUser.uid), where("isActive", "==", true));
      const snap = await getDocs(q);
      setFarms(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error(error);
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
      await addDoc(collection(db, "farms"), {
        ...formData,
        sizeHectares: Number(formData.sizeHectares),
        ownerId: auth.currentUser.uid,
        isActive: true,
        createdAt: new Date().toISOString(),
      });
      setIsModalOpen(false);
      fetchData();
      setFormData({ name: "", location: "", sizeHectares: "", description: "" });
    } catch (error) {
       console.error(error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure? This will soft-delete the farm.")) return;
    try {
      await updateDoc(doc(db, "farms", id), { isActive: false });
      fetchData();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="space-y-10 pb-12">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Location Portfolio</h1>
          <p className="text-sm text-slate-400 font-medium">Strategic oversight of your agricultural zones</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="h-12 px-6 rounded-xl shadow-lg shadow-brand-primary/10">
          <Plus className="w-5 h-5 mr-2" />
          Add New Site
        </Button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {loading ? (
          [1,2,3].map(i => <div key={i} className="h-64 bg-white animate-pulse rounded-[2rem] border border-slate-50" />)
        ) : farms.length > 0 ? (
          farms.map((farm, idx) => (
            <motion.div 
              key={farm.id} 
              layout 
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.1 }}
            >
              <Card className="h-full flex flex-col group border-none hover:shadow-2xl hover:shadow-brand-primary/5 transition-all duration-500 overflow-hidden rounded-[2rem]">
                <div className="p-8 pb-4 flex-1">
                  <div className="flex justify-between items-start mb-6">
                    <div className="p-4 bg-brand-primary/5 text-brand-primary rounded-2xl group-hover:scale-110 transition-transform duration-300">
                      <MapIcon className="w-7 h-7" />
                    </div>
                    <Button 
                      variant="ghost" 
                      className="text-slate-300 hover:text-brand-danger p-2 h-auto opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleDelete(farm.id)}
                    >
                      <Trash2 className="w-5 h-5" />
                    </Button>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 tracking-tight group-hover:text-brand-primary transition-colors">{farm.name}</h3>
                  <div className="mt-4 space-y-3">
                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-400 uppercase tracking-widest">
                      <Globe className="w-4 h-4 text-brand-primary/40" />
                      {farm.location}
                    </div>
                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-400 uppercase tracking-widest">
                      <Ruler className="w-4 h-4 text-brand-primary/40" />
                      {farm.sizeHectares} Hectares
                    </div>
                  </div>
                  {farm.description && (
                    <p className="mt-6 text-sm text-slate-400 font-medium leading-relaxed line-clamp-3 italic">"{farm.description}"</p>
                  )}
                </div>
                <div className="p-6 pt-0 flex justify-end">
                  <div className="bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-[0.2em] px-4 py-2 rounded-xl">
                    Operational
                  </div>
                </div>
              </Card>
            </motion.div>
          ))
        ) : (
          <Card className="col-span-full p-24 text-center flex flex-col items-center bg-white/50 border-2 border-dashed border-slate-100 rounded-[3rem]">
            <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center mb-8 shadow-sm">
              <MapIcon className="w-10 h-10 text-slate-200" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 tracking-tight mb-3">No sites found</h3>
            <p className="text-slate-400 font-medium max-w-sm mx-auto mb-8 leading-relaxed">Map your first agricultural location to start generating insights and managed roadmaps.</p>
            <Button onClick={() => setIsModalOpen(true)} className="px-10 py-7 rounded-2xl shadow-xl shadow-brand-primary/10">
              Register Initial Location
            </Button>
          </Card>
        )}
      </div>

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
              className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              <div className="p-10 pb-6 border-b border-slate-50 mt-1 flex justify-between items-center">
                <div>
                  <h3 className="text-2xl font-bold text-slate-900 font-display leading-none mb-1">New Agricultural Site</h3>
                  <p className="text-sm text-slate-400 font-bold uppercase tracking-widest leading-none">Registration Portal</p>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="p-3 bg-slate-50 text-slate-400 hover:text-slate-900 rounded-2xl transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-10 space-y-6">
               
                <Input label=" Location" placeholder="e.g. Durban, KZN" required value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} />
                <Input label="number of hectares(Ha)" type="number" step="0.01" placeholder="0.00" required value={formData.sizeHectares} onChange={e => setFormData({...formData, sizeHectares: e.target.value})} />
                
                <div className="space-y-2 text-left">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">farm description</label>
                  <textarea 
                    className="w-full rounded-2xl border border-slate-100 bg-slate-50/50 px-6 py-4 text-sm font-medium focus:ring-4 focus:ring-brand-primary/5 focus:border-brand-primary focus:outline-none transition-all" 
                    rows={4}
                    placeholder="Terrain type, micro-climate factors, etc..."
                    value={formData.description} 
                    onChange={e => setFormData({...formData, description: e.target.value})} 
                  />
                </div>

                <div className="pt-6">
                  <Button type="submit" className="w-full py-8 rounded-2xl shadow-xl shadow-brand-primary/20 text-sm font-bold tracking-widest uppercase">Create Location</Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
