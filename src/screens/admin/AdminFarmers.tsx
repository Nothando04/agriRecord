import { useState, useEffect } from "react";
import { auth, db } from "@/src/lib/firebase";
import { collection, getDocs } from "firebase/firestore";
import { Card } from "@/src/components/shared/Card";
import { Button } from "@/src/components/shared/Button";
import { Input } from "@/src/components/shared/Input";
import { 
  Users, 
  Plus, 
  Search, 
  Trash2, 
  X, 
  MapPin,
  Mail,
  User as UserIcon,
  Sprout,
  Activity,
  Droplets,
  AlertTriangle,
  Wheat,
  Leaf,
  Clock
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { format } from "date-fns";

export function AdminFarmers({ searchTerm }: { searchTerm: string }) {
  const [farmers, setFarmers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedFarmer, setSelectedFarmer] = useState<any | null>(null);
  const [farmerActivities, setFarmerActivities] = useState<any[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [activitiesError, setActivitiesError] = useState<string | null>(null);
  const [editingFarmer, setEditingFarmer] = useState<any | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    farmName: "",
    farmSize: "",
  });

  useEffect(() => {
    fetchFarmers();
  }, []);

  const fetchFarmers = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = await auth.currentUser?.getIdToken();
      
      if (!token) {
        setError("Not authenticated");
        return;
      }

      const response = await fetch("/api/admin/users", {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      setFarmers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching farmers:", err);
      setError(err instanceof Error ? err.message : "Failed to load farmers");
    } finally {
      setLoading(false);
    }
  };

  const fetchFarmerActivities = async (farmerId: string) => {
    try {
      setActivitiesLoading(true);
      setActivitiesError(null);
      // Fetch activities directly from Firestore where recordedBy matches the farmer
      const activitiesRef = collection(db, "activityLogs");
      const querySnapshot = await getDocs(activitiesRef);
      const activities = querySnapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter((activity: any) => activity.recordedBy === farmerId)
        .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setFarmerActivities(activities);
    } catch (err) {
      console.error("Error fetching activities:", err);
      setActivitiesError(err instanceof Error ? err.message : "Failed to load activities");
      setFarmerActivities([]);
    } finally {
      setActivitiesLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) throw new Error("Failed to create");

      setIsModalOpen(false);
      setEditingFarmer(null);
      setFormData({ name: "", email: "", password: "", farmName: "", farmSize: "" });
      fetchFarmers();
    } catch (error) {
      alert("Error creating farmer: " + (error as Error).message);
    }
  };

  const openEditModal = (farmer: any) => {
    setEditingFarmer(farmer);
    setFormData({
      name: farmer.name,
      email: farmer.email,
      password: "",
      farmName: farmer.farmName,
      farmSize: farmer.farmSize.toString(),
    });
    setIsModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFarmer) return;

    try {
      const token = await auth.currentUser?.getIdToken();
      const updateData = {
        name: formData.name,
        farmName: formData.farmName,
        farmSize: formData.farmSize,
      };

      const response = await fetch(`/api/admin/users/${editingFarmer.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(updateData)
      });

      if (!response.ok) throw new Error("Failed to update");

      setIsModalOpen(false);
      setEditingFarmer(null);
      setFormData({ name: "", email: "", password: "", farmName: "", farmSize: "" });
      fetchFarmers();
      if (selectedFarmer?.id === editingFarmer.id) {
        setSelectedFarmer(null);
      }
    } catch (error) {
      alert("Error updating farmer: " + (error as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this farmer? This action is irreversible.")) return;

    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch(`/api/admin/users/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error("Failed to delete");
      fetchFarmers();
      setSelectedFarmer(null);
    } catch (error) {
      alert("Error deleting farmer");
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'planting': return Wheat;
      case 'fertilising': return Leaf;
      case 'irrigation': return Droplets;
      case 'pesticide': return AlertTriangle;
      case 'harvesting': return Sprout;
      default: return Activity;
    }
  };

  const filteredFarmers = farmers.filter(f => 
    f.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.farmName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (selectedFarmer) {
    return (
      <div className="space-y-8 pb-12">
        <div className="flex items-center gap-4 px-6 lg:px-0">
          <button 
            onClick={() => {
              setSelectedFarmer(null);
              setFarmerActivities([]);
            }}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            title="Back to farmers list"
            aria-label="Back to farmers list"
          >
            <X className="w-5 h-5 text-slate-400" />
          </button>
          <div>
            <h2 className="text-3xl font-bold text-slate-900">{selectedFarmer.name}</h2>
            <p className="text-sm text-slate-400 font-medium mt-1">{selectedFarmer.email} • {selectedFarmer.farmName}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 px-6 lg:px-0">
          <Card className="p-6 bg-white border-none shadow-soft rounded-2xl">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Farm Size</p>
            <p className="text-3xl font-bold text-slate-900 mt-2">{selectedFarmer.farmSize}ha</p>
          </Card>
          <Card className="p-6 bg-white border-none shadow-soft rounded-2xl">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Activities</p>
            <p className="text-3xl font-bold text-slate-900 mt-2">{farmerActivities.length}</p>
          </Card>
          <Card className="p-6 bg-white border-none shadow-soft rounded-2xl">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</p>
            <p className="text-lg font-bold text-brand-primary mt-2">{selectedFarmer.isActive ? 'Active' : 'Inactive'}</p>
          </Card>
        </div>

        <div className="space-y-4 px-6 lg:px-0">
          <div className="flex justify-between items-center">
            <h3 className="text-2xl font-bold text-slate-900">Recent Activities</h3>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                className="rounded-xl px-4 py-2 font-bold text-sm"
                onClick={() => openEditModal(selectedFarmer)}
              >
                <UserIcon className="w-4 h-4 mr-2" />
                Edit Farmer
              </Button>
              <Button 
                variant="outline" 
                className="rounded-xl px-4 py-2 font-bold text-sm"
                onClick={() => handleDelete(selectedFarmer.id)}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Farmer
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            {activitiesLoading ? (
              Array(5).fill(0).map((_, i) => (
                <div key={i} className="h-20 bg-white animate-pulse rounded-2xl border border-slate-50" />
              ))
            ) : activitiesError ? (
              <Card className="p-8 text-center bg-white border-none shadow-soft rounded-2xl">
                <AlertTriangle className="w-8 h-8 text-red-500 mx-auto mb-4" />
                <p className="text-red-500 font-medium">Error loading activities</p>
                <p className="text-sm text-slate-400 mt-1">{activitiesError}</p>
              </Card>
            ) : farmerActivities.length > 0 ? (
              farmerActivities.map((activity) => {
                const ActivityIcon = getActivityIcon(activity.type);
                return (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Card className="p-6 bg-white border-none shadow-soft hover:shadow-xl transition-all rounded-2xl flex items-center gap-4">
                      <div className="p-3 rounded-xl bg-brand-primary/10 text-brand-primary flex-shrink-0">
                        <ActivityIcon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-900 capitalize">{activity.type}</p>
                        <p className="text-xs text-slate-400 mt-1">{activity.cropName} {activity.quantity ? `• ${activity.quantity}${activity.unit}` : ''}</p>
                      </div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 bg-slate-50 px-3 py-1.5 rounded-lg whitespace-nowrap flex-shrink-0">
                        <Clock className="w-3.5 h-3.5" />
                        {format(new Date(activity.date), 'MMM d, yyyy')}
                      </div>
                    </Card>
                  </motion.div>
                );
              })
            ) : (
              <Card className="p-12 text-center bg-white border-none shadow-soft rounded-2xl">
                <Activity className="w-8 h-8 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-400 font-medium">No activities recorded yet</p>
              </Card>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-12">
      <div className="flex justify-end px-6 lg:px-0">
        <Button 
          className="h-10 px-6 rounded-xl flex items-center gap-2 font-bold whitespace-nowrap"
          onClick={() => {
            setEditingFarmer(null);
            setFormData({ name: "", email: "", password: "", farmName: "", farmSize: "" });
            setIsModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Add Farmer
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
            <h3 className="text-xl font-bold text-slate-900">Error loading farmers</h3>
            <p className="text-red-500 mt-2">{error}</p>
            <Button 
              className="mt-4"
              onClick={() => fetchFarmers()}
            >
              Try Again
            </Button>
          </div>
        ) : filteredFarmers.length > 0 ? (
          filteredFarmers.map((farmer) => (
            <motion.div
              key={farmer.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <Card 
                className="group relative overflow-hidden bg-white border-none shadow-soft hover:shadow-xl transition-all duration-500 rounded-[2rem] h-full flex flex-col p-8 cursor-pointer"
                onClick={() => {
                  setSelectedFarmer(farmer);
                  fetchFarmerActivities(farmer.id);
                }}
              >
                <div className="flex justify-between items-start mb-6">
                  <div className="p-4 rounded-2xl bg-emerald-50 text-brand-primary">
                    <UserIcon className="w-6 h-6" />
                  </div>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(farmer.id);
                    }}
                    className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                    title="Delete farmer"
                    aria-label="Delete farmer"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>

                <h3 className="text-xl font-bold text-slate-900 group-hover:text-brand-primary transition-colors">
                  {farmer.name}
                </h3>
                
                <div className="mt-4 space-y-3">
                  <div className="flex items-center gap-3 text-slate-400">
                    <Mail className="w-4 h-4" />
                    <span className="text-sm font-medium">{farmer.email}</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-400">
                    <Sprout className="w-4 h-4" />
                    <span className="text-sm font-medium">{farmer.farmName} • {farmer.farmSize}ha</span>
                  </div>
                </div>

                <div className="mt-auto pt-4 border-t border-slate-100">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Click to view activities</p>
                </div>
              </Card>
            </motion.div>
          ))
        ) : (
          <div className="col-span-full py-20 text-center">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Users className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">No farmers found</h3>
            <p className="text-slate-400 mt-2">Manage your community of farmers here.</p>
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
                    {editingFarmer ? 'Edit Farmer' : 'Add New Farmer'}
                  </h2>
                  <p className="text-sm text-slate-400 font-medium">
                    {editingFarmer ? 'Update farmer information' : 'Create a new farmer profile'}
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

              <form onSubmit={editingFarmer ? handleSaveEdit : handleCreate} className="p-8 grid grid-cols-2 gap-6">
                <div className="col-span-2">
                  <Input 
                    label="Full Name"
                    placeholder="John Doe"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <Input 
                  label="Email Address"
                  type="email"
                  placeholder="john@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  disabled={editingFarmer}
                  required
                />
                {!editingFarmer && (
                  <Input 
                    label="Temporary Password"
                    type="password"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                  />
                )}
                <Input 
                  label="Farm Name"
                  placeholder="Green Valley"
                  value={formData.farmName}
                  onChange={(e) => setFormData({ ...formData, farmName: e.target.value })}
                  required
                />
                <Input 
                  label="Farm Size (ha)"
                  type="number"
                  placeholder="10"
                  value={formData.farmSize}
                  onChange={(e) => setFormData({ ...formData, farmSize: e.target.value })}
                  required
                />

                <div className="col-span-2 flex gap-4 pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    className="flex-1 h-14 rounded-2xl font-bold"
                    onClick={() => {
                      setIsModalOpen(false);
                      setEditingFarmer(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    className="flex-1 h-14 rounded-2xl font-bold shadow-xl shadow-brand-primary/20"
                  >
                    {editingFarmer ? 'Update Farmer' : 'Create Farmer'}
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
