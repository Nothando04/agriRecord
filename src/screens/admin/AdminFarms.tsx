import { useState, useEffect } from "react";
import { auth } from "@/src/lib/firebase";
import { Card } from "@/src/components/shared/Card";
import { Button } from "@/src/components/shared/Button";
import { Input } from "@/src/components/shared/Input";
import { 
  Sprout, 
  Plus, 
  Search, 
  Trash2, 
  X,
  MapPin,
  AlertTriangle,
  Combine
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export function AdminFarms({ searchTerm }: { searchTerm: string }) {
  const [farms, setFarms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFarm, setEditingFarm] = useState<any | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    location: "",
    size: "",
    ownerId: "",
  });

  useEffect(() => {
    fetchFarms();
  }, []);

  const fetchFarms = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = await auth.currentUser?.getIdToken();
      
      if (!token) {
        setError("Not authenticated");
        return;
      }

      const response = await fetch("/api/admin/farms", {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      setFarms(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching farms:", err);
      setError(err instanceof Error ? err.message : "Failed to load farms");
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch("/api/admin/farms", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) throw new Error("Failed to create");

      setIsModalOpen(false);
      setEditingFarm(null);
      setFormData({ name: "", location: "", size: "", ownerId: "" });
      fetchFarms();
    } catch (error) {
      alert("Error creating farm: " + (error as Error).message);
    }
  };

  const openEditModal = (farm: any) => {
    setEditingFarm(farm);
    setFormData({
      name: farm.name,
      location: farm.location,
      size: farm.size.toString(),
      ownerId: farm.ownerId || "",
    });
    setIsModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFarm) return;

    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch(`/api/admin/farms/${editingFarm.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) throw new Error("Failed to update");

      setIsModalOpen(false);
      setEditingFarm(null);
      setFormData({ name: "", location: "", size: "", ownerId: "" });
      fetchFarms();
    } catch (error) {
      alert("Error updating farm: " + (error as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this farm? This action is irreversible.")) return;

    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch(`/api/admin/farms/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error("Failed to delete");
      fetchFarms();
    } catch (error) {
      alert("Error deleting farm");
    }
  };

  const filteredFarms = farms.filter(f => 
    f.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.location?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-10 pb-12">
      <div className="flex justify-end px-6 lg:px-0">
        <Button 
          className="h-10 px-6 rounded-xl flex items-center gap-2 font-bold whitespace-nowrap"
          onClick={() => {
            setEditingFarm(null);
            setFormData({ name: "", location: "", size: "", ownerId: "" });
            setIsModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Add Farm
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 px-4 lg:px-0">
        {loading ? (
          Array(6).fill(0).map((_, i) => (
            <Card key={i} className="h-48 animate-pulse bg-white/50 border-none shadow-soft" />
          ))
        ) : error ? (
          <div className="col-span-full py-20 text-center">
            <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">Error loading farms</h3>
            <p className="text-red-500 mt-2">{error}</p>
            <Button 
              className="mt-4"
              onClick={() => fetchFarms()}
            >
              Try Again
            </Button>
          </div>
        ) : filteredFarms.length > 0 ? (
          filteredFarms.map((farm) => (
            <motion.div
              key={farm.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <Card 
                className="group relative overflow-hidden bg-white border-none shadow-soft hover:shadow-xl transition-all duration-500 rounded-[2rem] h-full flex flex-col p-8 cursor-pointer"
                onClick={() => openEditModal(farm)}
              >
                <div className="flex justify-between items-start mb-6">
                  <div className="p-4 rounded-2xl bg-emerald-50 text-brand-primary">
                    <Combine className="w-6 h-6" />
                  </div>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(farm.id);
                    }}
                    className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                    title="Delete farm"
                    aria-label="Delete farm"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>

                <h3 className="text-xl font-bold text-slate-900 group-hover:text-brand-primary transition-colors">
                  {farm.name}
                </h3>
                
                <div className="mt-4 space-y-3">
                  <div className="flex items-center gap-3 text-slate-400">
                    <MapPin className="w-4 h-4" />
                    <span className="text-sm font-medium">{farm.location}</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-400">
                    <Sprout className="w-4 h-4" />
                    <span className="text-sm font-medium">{farm.size}ha</span>
                  </div>
                </div>

                <div className="mt-auto pt-4 border-t border-slate-100">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Click to edit</p>
                </div>
              </Card>
            </motion.div>
          ))
        ) : (
          <div className="col-span-full py-20 text-center">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Sprout className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">No farms found</h3>
            <p className="text-slate-400 mt-2">Manage your farms here.</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                    {editingFarm ? 'Edit Farm' : 'Add New Farm'}
                  </h2>
                  <p className="text-sm text-slate-400 font-medium">
                    {editingFarm ? 'Update farm information' : 'Create a new farm'}
                  </p>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="p-3 hover:bg-white rounded-2xl text-slate-400 transition-all border border-transparent hover:border-slate-100 shadow-sm"
                  title="Close modal"
                  aria-label="Close modal"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={editingFarm ? handleSaveEdit : handleCreate} className="p-8 grid grid-cols-2 gap-6">
                <div className="col-span-2">
                  <Input 
                    label="Farm Name"
                    placeholder="Green Valley Farm"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="col-span-2">
                  <Input 
                    label="Location"
                    placeholder="e.g., Northern Province, District X"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    required
                  />
                </div>
                <Input 
                  label="Farm Size (hectares)"
                  type="number"
                  placeholder="10"
                  step="0.1"
                  value={formData.size}
                  onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                  required
                />
                <Input 
                  label="Owner ID (Optional)"
                  placeholder="Farmer ID"
                  value={formData.ownerId}
                  onChange={(e) => setFormData({ ...formData, ownerId: e.target.value })}
                />

                <div className="col-span-2 flex gap-4 pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    className="flex-1 h-14 rounded-2xl font-bold"
                    onClick={() => {
                      setIsModalOpen(false);
                      setEditingFarm(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    className="flex-1 h-14 rounded-2xl font-bold shadow-xl shadow-brand-primary/20"
                  >
                    {editingFarm ? 'Update Farm' : 'Create Farm'}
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
