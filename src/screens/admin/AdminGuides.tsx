import { useState, useEffect } from "react";
import { auth } from "@/src/lib/firebase";
import { useAuth } from "@/src/hooks/useAuth";
import { Card } from "@/src/components/shared/Card";
import { Button } from "@/src/components/shared/Button";
import { Input } from "@/src/components/shared/Input";
import { 
  FileText, 
  Plus, 
  Search, 
  Eye, 
  X, 
  BookOpen,
  Trash2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export function AdminGuides() {
  const { profile } = useAuth();
  
  // Guide State
  const [guides, setGuides] = useState<any[]>([]);
  const [guidesLoading, setGuidesLoading] = useState(true);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const limit = 6;

  const [searchTerm, setSearchTerm] = useState("");
  const [guideActiveFilter, setGuideActiveFilter] = useState<'active' | 'inactive'>('active');

  const [editingGuide, setEditingGuide] = useState<any>(null);

  const [formData, setFormData] = useState({
    title: "",
    content: "",
  });

  useEffect(() => {
    fetchGuides();
  }, [page]);

  const openCreateModal = () => {
    setEditingGuide(null);
    setFormData({ title: "", content: "" });
    setIsGuideModalOpen(true);
  };

  const openEditModal = (guide: any) => {
    setEditingGuide(guide);
    setFormData({ title: guide.title, content: guide.content });
    setIsGuideModalOpen(true);
  };

  const fetchGuides = async () => {
    try {
      setGuidesLoading(true);
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch(`/api/admin/course-guides?limit=${limit}&offset=${page * limit}`, {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      const data = await response.json();
      setGuides(data.guides || []);
      setTotal(data.total || 0);
    } catch (error) {
      console.error("Error fetching guides:", error);
    } finally {
      setGuidesLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.content) return;

    try {
      const token = await auth.currentUser?.getIdToken();
      const url = editingGuide 
        ? `/api/admin/course-guides/${editingGuide.id}` 
        : "/api/admin/course-guides";
      const method = editingGuide ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) throw new Error("Failed to save");

      setIsGuideModalOpen(false);
      setFormData({ title: "", content: "" });
      fetchGuides();
    } catch (error) {
      alert("Error saving guide: " + (error as Error).message);
    }
  };

  const toggleStatus = async (guide: any) => {
    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch(`/api/admin/course-guides/${guide.id}/deactivate`, {
        method: "PATCH",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error("Failed to deactivate");
      fetchGuides();
    } catch (error) {
      alert("Error updating status");
    }
  };

  const handleDeleteGuide = async (guideId: string) => {
    if (!confirm("Are you sure you want to delete this guide? This action is irreversible.")) return;

    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch(`/api/admin/course-guides/${guideId}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error("Failed to delete");
      fetchGuides();
    } catch (error) {
      alert("Error deleting guide: " + (error as Error).message);
    }
  };

  const filteredGuides = guides.filter(g => 
    (guideActiveFilter === 'active' ? g.isActive : !g.isActive) &&
    g.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-10 pb-12">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 px-6 lg:px-0">
        <div className="space-y-1">
          <h1 className="text-4xl font-bold text-slate-900 tracking-tight font-display">Admin Dashboard</h1>
          <p className="text-sm text-slate-400 font-medium">Manage educational guides and resources</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 transition-colors group-focus-within:text-brand-primary" />
            <input
              placeholder="Search guides..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full lg:w-72 pl-11 pr-4 h-12 bg-white border border-slate-100 rounded-xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-brand-primary/5 focus:border-brand-primary transition-all shadow-sm"
            />
          </div>
        </div>
      </div>

      <div className="space-y-10">
        <div className="flex justify-between items-center px-6 lg:px-0">
           <div className="flex gap-4">
              {(['active', 'inactive'] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setGuideActiveFilter(filter)}
                  className={`px-4 py-2 rounded-full text-xs font-bold capitalize transition-all ${
                    guideActiveFilter === filter 
                      ? "bg-brand-primary text-white" 
                      : "bg-slate-100 text-slate-400 hover:bg-slate-200"
                  }`}
                >
                  {filter}
                </button>
              ))}
           </div>
           <Button 
              className="h-10 px-6 rounded-xl flex items-center gap-2 font-bold whitespace-nowrap"
              onClick={openCreateModal}
            >
              <Plus className="w-4 h-4" />
              Add Guide
            </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 px-4 lg:px-0">
          {guidesLoading ? (
            Array(6).fill(0).map((_, i) => (
              <Card key={i} className="h-48 animate-pulse bg-white/50 border-none shadow-soft" />
            ))
          ) : filteredGuides.length > 0 ? (
            filteredGuides.map((guide) => (
              <motion.div
                key={guide.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <Card className="group relative overflow-hidden bg-white border-none shadow-soft hover:shadow-xl transition-all duration-500 rounded-[2rem] h-full flex flex-col">
                  <div className="p-8 flex-1">
                    <div className="flex justify-between items-start mb-4">
                      <div className={`p-4 rounded-2xl ${guide.isActive ? 'bg-emerald-50 text-brand-primary' : 'bg-slate-100 text-slate-400'}`}>
                        <BookOpen className="w-6 h-6" />
                      </div>
                      <div className="flex items-center gap-2">
                         <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                           guide.isActive ? 'bg-emerald-100 text-brand-primary' : 'bg-slate-100 text-slate-400'
                         }`}>
                           {guide.isActive ? 'Active' : 'Inactive'}
                         </span>
                      </div>
                    </div>
                    
                    <h3 className="text-xl font-bold text-slate-900 group-hover:text-brand-primary transition-colors line-clamp-1">
                      {guide.title}
                    </h3>
                    <p className="text-sm text-slate-400 mt-2 line-clamp-3 leading-relaxed">
                      {guide.content}
                    </p>
                  </div>

                  <div className="p-6 bg-slate-50/50 flex justify-end gap-2">
                     <Button 
                      variant="outline" 
                      className="rounded-xl font-bold px-4 py-2"
                      onClick={() => openEditModal(guide)}
                    >
                      Edit
                    </Button>
                    {guide.isActive && (
                      <Button 
                          variant="secondary" 
                          className="rounded-xl font-bold px-4 py-2"
                          onClick={() => toggleStatus(guide)}
                      >
                          Deactivate
                      </Button>
                    )}
                    <Button 
                      variant="outline" 
                      className="rounded-xl font-bold px-4 py-2 text-red-500 hover:bg-red-50"
                      onClick={() => handleDeleteGuide(guide.id)}
                    >
                      Delete
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))
          ) : (
            <div className="col-span-full py-20 text-center">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <FileText className="w-8 h-8 text-slate-300" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">No guides found</h3>
              <p className="text-slate-400 mt-2">Start by adding a new educational guide.</p>
            </div>
          )}
        </div>

        {/* Pagination */}
        {total > limit && (
          <div className="flex items-center justify-center gap-4 mt-8">
            <Button
              variant="outline"
              disabled={page === 0}
              onClick={() => setPage(p => p - 1)}
              className="rounded-xl px-6"
            >
              Previous
            </Button>
            <span className="text-sm font-bold text-slate-500">
              Page {page + 1} of {Math.ceil(total / limit)}
            </span>
            <Button
              variant="outline"
              disabled={(page + 1) * limit >= total}
              onClick={() => setPage(p => p + 1)}
              className="rounded-xl px-6"
            >
              Next
            </Button>
          </div>
        )}
      </div>

      {/* Guide Create/Edit Modal */}
      <AnimatePresence>
        {isGuideModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsGuideModalOpen(false)}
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
                    {editingGuide ? 'Edit Guide' : 'Add New Guide'}
                  </h2>
                  <p className="text-sm text-slate-400 font-medium">
                    {editingGuide ? 'Update content' : 'Add content'} for AI context calibration
                  </p>
                </div>
                <button 
                  onClick={() => setIsGuideModalOpen(false)}
                  className="p-3 hover:bg-white rounded-2xl text-slate-400 transition-all border border-transparent hover:border-slate-100 shadow-sm"
                  title="Close modal"
                  aria-label="Close modal"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <Input 
                  label="Guide Title"
                  placeholder="e.g. Tomato Disease Management"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                  className="font-bold border-none"
                />

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Content</label>
                  <textarea 
                    className="w-full h-64 p-6 rounded-[1.5rem] bg-slate-50/50 border border-slate-100 text-sm font-semibold focus:ring-4 focus:ring-brand-primary/5 focus:border-brand-primary transition-all focus:outline-none resize-none leading-relaxed"
                    placeholder="Enter detailed content here..."
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    required
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    className="flex-1 h-14 rounded-2xl font-bold"
                    onClick={() => setIsGuideModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    className="flex-1 h-14 rounded-2xl font-bold shadow-xl shadow-brand-primary/20"
                    disabled={!formData.title || !formData.content}
                  >
                    {editingGuide ? 'Update Guide' : 'Create Guide'}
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
