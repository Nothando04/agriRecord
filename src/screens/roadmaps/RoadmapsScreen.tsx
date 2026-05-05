import { useEffect, useState } from "react";
import { collection, query, where, getDocs, addDoc, doc, updateDoc, writeBatch, orderBy, limit } from "firebase/firestore";
import { db, auth, handleFirestoreError, OperationType } from "@/src/lib/firebase";
import { Card } from "@/src/components/shared/Card";
import { Button } from "@/src/components/shared/Button";
import { Input } from "@/src/components/shared/Input";
import { Badge } from "@/src/components/shared/Badge";
import { 
  Sparkles, 
  Plus, 
  Map as MapIcon, 
  ChevronRight, 
  CheckCircle2, 
  Calendar,
  Clock,
  Layout,
  X,
  PlusCircle,
  Lightbulb,
  ArrowRight,
  Sprout
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { format, addDays } from "date-fns";
import ReactMarkdown from "react-markdown";
import { generateRoadmapAI, generateRecommendationAI } from "@/src/lib/gemini";

export function RoadmapsScreen() {
  const [roadmaps, setRoadmaps] = useState<any[]>([]);
  const [farms, setFarms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [recommendation, setRecommendation] = useState("");
  const [loadingRec, setLoadingRec] = useState(false);
  const [selectedRoadmap, setSelectedRoadmap] = useState<any | null>(null);
  const [roadmapSteps, setRoadmapSteps] = useState<any[]>([]);

  // Form State
  const [formData, setFormData] = useState({
    farmId: "",
    cropName: "",
    plantingEnvironment: "outdoor",
    additionalNotes: ""
  });

  const fetchData = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    try {
      const farmsSnap = await getDocs(query(collection(db, "farms"), where("ownerId", "==", auth.currentUser.uid), where("isActive", "==", true)));
      const fetchedFarms = farmsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setFarms(fetchedFarms);

      const roadmapsSnap = await getDocs(query(
        collection(db, "roadmaps"), 
        where("createdBy", "==", auth.currentUser.uid),
        where("isActive", "==", true),
        orderBy("createdAt", "desc")
      ));
      setRoadmaps(roadmapsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      // Get initial recommendations for the first farm
      if (fetchedFarms.length > 0) {
        getAIRecommendations(fetchedFarms[0].id);
      }
    } catch (error) {
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSteps = async (roadmap: any) => {
    try {
      const stepsSnap = await getDocs(query(
        collection(db, "roadmapSteps"), 
        where("roadmapId", "==", roadmap.id),
        orderBy("stepNumber", "asc")
      ));
      setRoadmapSteps(stepsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      
      // Get specific crop tips
      setLoadingRec(true);
      const tips = await generateRecommendationAI(roadmap.cropName, [], roadmap.cropName);
      setRecommendation(tips);
    } catch (error) {
      console.error("Steps fetch error:", error);
    } finally {
      setLoadingRec(false);
    }
  };

  const getAIRecommendations = async (farmId: string) => {
    if (!farmId) return;
    setLoadingRec(true);
    try {
      const recommendation = await generateRecommendationAI(
        farms.find(f => f.id === farmId)?.name || 'General',
        []
      );
      setRecommendation(recommendation);
    } catch (error) {
      console.error("AI Recommendation error:", error);
    } finally {
      setLoadingRec(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setGenerating(true);

    try {
      // 0. Fetch Context for AI
      const historySnap = await getDocs(query(
        collection(db, "activityLogs"),
        where("recordedBy", "==", auth.currentUser.uid),
        orderBy("date", "desc"),
        limit(10)
      ));
      const activityHistory = historySnap.docs.map(d => ({
        cropName: d.data().cropName,
        type: d.data().type,
        date: d.data().date,
        notes: d.data().notes
      }));

      // Auto-select first farm if farmId is empty (since selector is removed)
      const targetFarmId = formData.farmId || (farms.length > 0 ? farms[0].id : "");
      
      // 1. Get AI Generated Steps
      const steps = await generateRoadmapAI(
        formData.cropName, 
        formData.plantingEnvironment, 
        formData.additionalNotes, 
        activityHistory
      );

      if (!steps || !Array.isArray(steps)) {
        throw new Error("Invalid roadmap steps received from AI");
      }

      // 2. Create Roadmap Document
      const roadmapRef = await addDoc(collection(db, "roadmaps"), {
        ...formData,
        farmId: targetFarmId,
        createdBy: auth.currentUser.uid,
        status: "active",
        isActive: true,
        title: `${formData.cropName} Planting Plan`,
        createdAt: new Date().toISOString(),
      });

      // 3. Batch Write Roadmap Steps
      const batch = writeBatch(db);
      const startDate = new Date();
      
      steps.forEach((step: any) => {
        const stepRef = doc(collection(db, "roadmapSteps"));
        batch.set(stepRef, {
          roadmapId: roadmapRef.id,
          stepNumber: step.stepNumber,
          title: step.title,
          description: step.description,
          dueDate: addDays(startDate, step.daysFromStart).toISOString(),
          isCompleted: false,
          category: step.category,
        });

        // 4. Create Reminders
        const reminderRef = doc(collection(db, "reminders"));
        batch.set(reminderRef, {
          userId: auth.currentUser!.uid,
          farmId: targetFarmId,
          roadmapStepId: stepRef.id,
          type: "custom",
          message: `Reminder: ${step.title} for your ${formData.cropName} roadmap is due soon.`,
          scheduledAt: addDays(startDate, step.daysFromStart - 2).toISOString(),
          isSent: false,
          isRead: false,
        });
      });

      await batch.commit();
      
      setIsModalOpen(false);
      fetchData();
      setFormData({ farmId: "", cropName: "", plantingEnvironment: "outdoor", additionalNotes: "" });
    } catch (error) {
      console.error("Generation Error:", error);
    } finally {
      setGenerating(false);
    }
  };

  const toggleStep = async (stepId: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(db, "roadmapSteps", stepId), { isCompleted: !currentStatus });
      setRoadmapSteps(prev => prev.map(s => s.id === stepId ? { ...s, isCompleted: !currentStatus } : s));
    } catch (error) {
      console.error("Step update error:", error);
    }
  };

  return (
    <div className="max-w-4xl mx-auto pt-10 pb-24 px-4 lg:px-0">
      <AnimatePresence mode="wait">
        {selectedRoadmap ? (
          <motion.div
            key="roadmap-active"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-8"
          >
            <div className="flex items-center justify-between mb-2">
              <button 
                onClick={() => setSelectedRoadmap(null)}
                className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] hover:text-brand-primary transition-all group"
              >
                <ChevronRight className="w-3 h-3 rotate-180 transition-transform group-hover:-translate-x-1" />
                Back to Planning
              </button>
              <Badge variant="primary" className="rounded-lg px-3 py-1 text-[10px] tracking-[0.2em] uppercase">
                {selectedRoadmap.status}
              </Badge>
            </div>

            <Card className="rounded-[3rem] border-none shadow-soft overflow-hidden bg-white mb-8">
              <div className="p-10 lg:p-14 bg-[#1B4332] text-white relative">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl opacity-50" />
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="px-3 py-1 bg-white/10 rounded-lg text-[10px] font-black tracking-widest uppercase text-emerald-300">
                      {selectedRoadmap.plantingEnvironment}
                    </div>
                  </div>
                  <h1 className="text-3xl lg:text-5xl font-bold font-display leading-tight mb-4">
                    {selectedRoadmap.title}
                  </h1>
                  <p className="text-emerald-100/60 font-medium max-w-xl text-sm lg:text-base leading-relaxed">
                    {selectedRoadmap.additionalNotes || "Optimized strategic deployment for your specific environmental conditions."}
                  </p>
                </div>
              </div>

              <div className="p-10 lg:p-14 space-y-10 relative">
                <div className="absolute left-[59px] top-20 bottom-20 w-0.5 bg-slate-50 lg:block hidden" />
                {roadmapSteps.map((step, i) => (
                  <motion.div 
                    key={step.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex gap-6 lg:gap-10 items-start group"
                  >
                    <button 
                      onClick={() => toggleStep(step.id, step.isCompleted)}
                      className={`w-12 h-12 lg:w-16 lg:h-16 rounded-[1.25rem] shrink-0 flex items-center justify-center transition-all duration-500 shadow-lg ${
                        step.isCompleted 
                          ? "bg-brand-accent text-brand-primary shadow-brand-accent/20" 
                          : "bg-slate-50 text-slate-300 border-2 border-slate-100/50 hover:border-brand-accent/40"
                      }`}
                    >
                      {step.isCompleted ? <CheckCircle2 className="w-6 h-6 lg:w-8 lg:h-8 font-black" /> : <div className="w-1.5 h-1.5 bg-current rounded-full" />}
                    </button>
                    <div className="flex-1 pt-1">
                      <div className="flex items-center gap-4 mb-2">
                        <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest leading-none">
                          Step {step.stepNumber} • {format(new Date(step.dueDate), 'MMM d')}
                        </span>
                      </div>
                      <h4 className={`text-xl font-bold tracking-tight transition-colors ${step.isCompleted ? "text-slate-400 line-through" : "text-slate-900"}`}>
                        {step.title}
                      </h4>
                      <p className="text-slate-400 text-sm mt-2 leading-relaxed max-w-lg">
                        {step.description}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </Card>

            {/* AI Suggestions Section */}
            {recommendation && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-brand-accent-light/30 border border-brand-accent/20 rounded-[2rem] p-8 lg:p-12 relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <Sparkles className="w-24 h-24 text-brand-primary" />
                </div>
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-brand-primary rounded-xl flex items-center justify-center">
                      <Sparkles className="w-5 h-5 text-brand-accent" />
                    </div>
                    <h3 className="text-xl font-bold text-brand-primary">AI Expert Insights</h3>
                  </div>
                  <div className="prose prose-slate prose-sm lg:prose-base max-w-none prose-headings:text-brand-primary prose-strong:text-brand-primary text-slate-700">
                    <ReactMarkdown>{recommendation}</ReactMarkdown>
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        ) : (
          <div className="space-y-12">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-4xl font-bold text-slate-900 tracking-tight">Planting Roadmap</h1>
                <p className="text-slate-500 mt-2">Strategic plans for your seasonal crops.</p>
              </div>
              <Button 
                onClick={() => setIsModalOpen(true)}
                className="rounded-2xl h-14 px-8 bg-brand-primary text-white shadow-xl shadow-brand-primary/20"
              >
                <Plus className="w-5 h-5 mr-2" />
                New Plan
              </Button>
            </div>

            {loadingRec && (
              <div className="animate-pulse flex items-center gap-3 bg-brand-accent-light/20 p-6 rounded-2xl border border-brand-accent/10">
                <Sparkles className="w-5 h-5 text-brand-primary" />
                <span className="text-sm font-bold text-brand-primary">AI is preparing custom suggestions...</span>
              </div>
            )}

            {!loadingRec && recommendation && !isModalOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-brand-accent-light/30 border border-brand-accent/20 rounded-[2rem] p-8 relative overflow-hidden"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 bg-brand-primary rounded-lg flex items-center justify-center">
                    <Lightbulb className="w-4 h-4 text-brand-accent" />
                  </div>
                  <h3 className="text-lg font-bold text-brand-primary">Seasonal Guidance</h3>
                </div>
                <div className="prose prose-slate prose-sm max-w-none text-slate-700">
                  <ReactMarkdown>{recommendation}</ReactMarkdown>
                </div>
              </motion.div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {roadmaps.map((roadmap) => (
                <button
                  key={roadmap.id}
                  onClick={() => {
                    setSelectedRoadmap(roadmap);
                    fetchSteps(roadmap);
                  }}
                  className="text-left"
                >
                  <Card className="p-8 rounded-[2rem] border-none shadow-soft hover:shadow-xl transition-all group active:scale-[0.98]">
                    <div className="flex justify-between items-start mb-6">
                      <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center text-[#1B4332]">
                        <Sprout className="w-7 h-7" />
                      </div>
                      <Badge variant="secondary" className="rounded-lg tracking-widest text-[10px] uppercase">
                        {roadmap.plantingEnvironment}
                      </Badge>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">{roadmap.title}</h3>
                    <p className="text-slate-400 text-sm line-clamp-2 mb-6">
                      {roadmap.additionalNotes || "Strategic planting roadmap optimized by AI."}
                    </p>
                    <div className="flex items-center text-brand-primary font-bold text-sm">
                      View Timeline
                      <ChevronRight className="w-4 h-4 ml-1 transition-transform group-hover:translate-x-1" />
                    </div>
                  </Card>
                </button>
              ))}

              {roadmaps.length === 0 && !loading && (
                <div className="col-span-full py-20 flex flex-col items-center justify-center bg-slate-50/50 rounded-[3rem] border-2 border-dashed border-slate-100">
                  <div className="w-20 h-20 bg-white rounded-3xl shadow-soft flex items-center justify-center mb-6">
                    <MapIcon className="w-10 h-10 text-slate-200" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">No Roadmaps Yet</h3>
                  <p className="text-slate-400 mt-2 text-center max-w-xs">
                    Start your agricultural journey by generating an AI-powered planting plan.
                  </p>
                </div>
              )}
            </div>

            {/* Modal for Generation */}
            {isModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                  onClick={() => !generating && setIsModalOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  className="bg-white rounded-[2.5rem] p-8 lg:p-12 shadow-2xl relative z-10 w-full max-w-lg overflow-hidden"
                >
                  <div className="absolute top-0 left-0 w-full h-2 bg-[#1B4332]" />
                  <button 
                    onClick={() => setIsModalOpen(false)}
                    className="absolute top-8 right-8 p-2 hover:bg-slate-50 rounded-full transition-colors"
                    title="Close modal"
                    aria-label="Close modal"
                  >
                    <X className="w-6 h-6 text-slate-400" />
                  </button>

                  <div className="flex items-center gap-4 mb-8">
                    <div className="w-14 h-14 bg-[#1B4332] rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-950/20">
                      <MapIcon className="w-7 h-7 text-white" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-slate-900 tracking-tight">New Roadmap</h3>
                      <p className="text-slate-400 text-sm">Strategic AI planning session</p>
                    </div>
                  </div>

                  <form onSubmit={handleGenerate} className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-1">
                        What crop are you planting?
                      </label>
                      <input
                        required
                        type="text"
                        placeholder="e.g. Tomatoes"
                        className="w-full h-14 rounded-[1.25rem] border border-slate-100 bg-slate-50/50 px-6 text-sm font-semibold focus:ring-4 focus:ring-emerald-500/5 focus:border-[#1B4332] transition-all outline-none placeholder:text-slate-300"
                        value={formData.cropName}
                        onChange={(e) => setFormData({...formData, cropName: e.target.value})}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-1">
                        Planting Environment
                      </label>
                      <div className="flex gap-2">
                        {['Outdoor', 'Indoor', 'Greenhouse'].map((env) => (
                          <button
                            key={env}
                            type="button"
                            onClick={() => setFormData({...formData, plantingEnvironment: env.toLowerCase()})}
                            className={`flex-1 h-14 rounded-xl border-2 text-[10px] font-black tracking-widest uppercase transition-all duration-300 ${
                              formData.plantingEnvironment === env.toLowerCase()
                                ? "border-[#1B4332] text-[#1B4332] bg-emerald-50/20 shadow-lg shadow-emerald-950/5"
                                : "border-slate-50 text-slate-300 bg-transparent"
                            }`}
                          >
                            {env}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-1">
                        Additional Context
                      </label>
                      <textarea
                        rows={3}
                        placeholder="e.g. Clay soil, coastal climate..."
                        className="w-full rounded-[1.25rem] border border-slate-100 bg-slate-50/50 px-6 py-4 text-sm font-semibold focus:ring-4 focus:ring-emerald-500/5 focus:border-[#1B4332] transition-all outline-none resize-none placeholder:text-slate-300"
                        value={formData.additionalNotes}
                        onChange={(e) => setFormData({...formData, additionalNotes: e.target.value})}
                      />
                    </div>

                    <Button 
                      type="submit" 
                      disabled={generating}
                      className="w-full h-16 rounded-[1.25rem] bg-[#1B4332] hover:bg-[#081C15] text-white font-bold tracking-tight text-base shadow-2xl shadow-emerald-950/20 transition-all hover:scale-[1.01] active:scale-[0.99]"
                    >
                      {generating ? (
                        <div className="flex items-center gap-3">
                          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Generating Strategy...</span>
                        </div>
                      ) : (
                        "Generate Custom Roadmap"
                      )}
                    </Button>
                  </form>
                </motion.div>
              </div>
            )}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
