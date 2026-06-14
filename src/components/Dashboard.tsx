import React, { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { db } from '../lib/firebase';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot,
  deleteDoc,
  doc
} from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';
import { 
  LayoutDashboard, 
  Camera as CameraIcon, 
  History, 
  User as UserIcon, 
  LogOut, 
  Plus,
  Trash2,
  ChevronRight,
  TrendingUp,
  BarChart3,
  AlertCircle,
  CheckCircle2,
  Activity,
  Sprout
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import CameraView from './CameraView';
import AnalysisReport from './AnalysisReport';
import { cn } from '../lib/utils';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

type Tab = 'overview' | 'analyze' | 'history' | 'profile';

export default function Dashboard() {
  const { user, profile, logout, theme, setTheme, language, setLanguage, t } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [analyses, setAnalyses] = useState<any[]>([]);
  const [selectedAnalysis, setSelectedAnalysis] = useState<any | null>(null);

  useEffect(() => {
    if (!user) return;

    // Check if user is operating under local offline mode / simulated guest session
    if (user.uid.startsWith('local-farmer-')) {
      const loadLocalAnalyses = () => {
        try {
          const storageKey = user.uid === 'local-farmer-guest-id' ? 'local_analyses' : `local_analyses_${user.uid}`;
          const stored = localStorage.getItem(storageKey);
          if (stored) {
            setAnalyses(JSON.parse(stored));
          } else {
            setAnalyses([]);
          }
        } catch (e) {
          console.error("Failed to fetch local storage analyses:", e);
        }
      };

      loadLocalAnalyses();
      window.addEventListener('storage', loadLocalAnalyses);
      return () => window.removeEventListener('storage', loadLocalAnalyses);
    }

    const q = query(
      collection(db, 'analyses'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAnalyses(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      console.warn("Firestore listener failed or was blocked. Loading cached local-storage history instead.", error);
      try {
        const stored = localStorage.getItem('local_analyses');
        if (stored) {
          setAnalyses(JSON.parse(stored));
        }
      } catch (e) {
        handleFirestoreError(error, OperationType.LIST, 'analyses');
      }
    });

    return () => unsubscribe();
  }, [user]);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this analysis?')) {
      if (user?.uid.startsWith('local-farmer-')) {
        try {
          const storageKey = user.uid === 'local-farmer-guest-id' ? 'local_analyses' : `local_analyses_${user.uid}`;
          const stored = localStorage.getItem(storageKey);
          if (stored) {
            const list = JSON.parse(stored);
            const updated = list.filter((item: any) => item.id !== id);
            localStorage.setItem(storageKey, JSON.stringify(updated));
            setAnalyses(updated);
            if (selectedAnalysis && selectedAnalysis.id === id) {
              setSelectedAnalysis(null);
            }
          }
        } catch (err) {
          console.error("Local delete failed:", err);
        }
        return;
      }

      try {
        await deleteDoc(doc(db, 'analyses', id));
      } catch (error) {
        console.warn("Failed to delete from Firestore, removing from browser local storage fallback", error);
        try {
          const stored = localStorage.getItem('local_analyses');
          if (stored) {
            const list = JSON.parse(stored);
            const updated = list.filter((item: any) => item.id !== id);
            localStorage.setItem('local_analyses', JSON.stringify(updated));
            setAnalyses(updated);
            if (selectedAnalysis && selectedAnalysis.id === id) {
              setSelectedAnalysis(null);
            }
          }
        } catch {
          handleFirestoreError(error, OperationType.DELETE, `analyses/${id}`);
        }
      }
    }
  };

  return (
    <div className="flex h-screen bg-brand-bg text-brand-text transition-colors duration-300">
      {/* Sidebar */}
      <aside className="w-64 bg-brand-surface border-r border-brand-border hidden md:flex flex-col shadow-xl">
        <div className="p-6">
          <div className="flex items-center gap-2 mb-10">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Activity className="text-white w-5 h-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-brand-text">{t('brand')}</span>
          </div>

          <nav className="space-y-2">
            <SidebarLink 
              icon={<LayoutDashboard className="w-5 h-5" />} 
              label={t('dashboard')} 
              active={activeTab === 'overview'} 
              onClick={() => setActiveTab('overview')} 
            />
            <SidebarLink 
              icon={<CameraIcon className="w-5 h-5" />} 
              label={t('executeAnalysis')} 
              active={activeTab === 'analyze'} 
              onClick={() => setActiveTab('analyze')} 
            />
            <SidebarLink 
              icon={<History className="w-5 h-5" />} 
              label={t('history')} 
              active={activeTab === 'history'} 
              onClick={() => setActiveTab('history')} 
            />
            <SidebarLink 
              icon={<UserIcon className="w-5 h-5" />} 
              label={t('profile')} 
              active={activeTab === 'profile'} 
              onClick={() => setActiveTab('profile')} 
            />
          </nav>
        </div>

        <div className="mt-8 mx-6 bg-emerald-600 rounded-2xl p-5 text-white flex flex-col gap-3">
          <p className="text-sm font-bold">{t('premiumFarmer')}</p>
          <p className="text-[10px] opacity-80 leading-relaxed uppercase tracking-wider">{t('active')}</p>
          <button 
            onClick={() => setActiveTab('analyze')}
            className="w-full py-2.5 bg-white text-emerald-700 rounded-xl font-bold text-xs shadow-lg shadow-emerald-900/20 active:scale-95 transition-transform"
          >
            {t('executeScan')}
          </button>
        </div>

        <div className="mt-auto p-6 border-t border-white/5">
          <button 
            onClick={logout}
            className="flex items-center gap-3 text-slate-500 hover:text-red-400 transition-colors w-full px-4 py-2 rounded-xl hover:bg-red-500/10"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-bold text-xs uppercase tracking-widest">{t('logout')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden">
        <header className="h-20 px-8 flex justify-between items-center glass-header sticky top-0 z-20 border-b border-brand-border">
          <div>
            <h1 className="text-xl font-bold text-brand-text capitalize leading-none mb-1">
              {activeTab === 'overview' ? t('dashboard') : t(activeTab as any)}
            </h1>
            <p className="text-[10px] text-emerald-500/80 font-mono">SYSTEM READY // AI CORE: ACTIVE</p>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-4">
              <select 
                value={language}
                onChange={(e) => setLanguage(e.target.value as any)}
                className="bg-brand-surface border border-brand-border text-brand-text text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg outline-none focus:ring-1 focus:ring-emerald-500/50 transition-all cursor-pointer"
              >
                <option value="en">English</option>
                <option value="kn">ಕನ್ನಡ</option>
                <option value="hi">हिन्दी</option>
              </select>
              
              <select 
                value={theme}
                onChange={(e) => setTheme(e.target.value as 'light' | 'dark')}
                className="bg-brand-surface border border-brand-border text-brand-text text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg outline-none focus:ring-1 focus:ring-emerald-500/50 transition-all cursor-pointer hidden lg:block"
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>
            
            <div className="h-8 w-px bg-brand-border hidden sm:block" />
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-brand-text leading-none">{profile?.name}</p>
                <p className="text-[10px] text-emerald-500 uppercase tracking-widest mt-1 opacity-80">{profile?.role}</p>
              </div>
              <img 
                src={user?.photoURL || 'https://images.unsplash.com/photo-1596733430284-f7437764b1a9?auto=format&fit=crop&q=80&w=300'} 
                className="w-11 h-11 rounded-full border border-emerald-500/30 p-0.5 bg-brand-bg shadow-sm object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto">
          <AnimatePresence mode="wait">
            {activeTab === 'overview' && (
              <motion.div 
                key="overview"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                {/* Stats Grid */}
                <div className="grid md:grid-cols-4 gap-6">
                  <StatCard label={t('totalScans')} value={analyses.length.toString()} icon={<TrendingUp className="text-emerald-400" />} />
                  <StatCard label={t('healthyCrops')} value={analyses.filter(a => a.isHealthy).length.toString()} icon={<CheckCircle2 className="text-blue-400" />} />
                  <StatCard label={t('pathogensDetected')} value={analyses.filter(a => !a.isHealthy).length.toString()} icon={<AlertCircle className="text-amber-400" />} />
                  <StatCard label={t('systemLoad')} value="12%" icon={<Activity className="text-purple-400" />} />
                </div>

                <div className="grid lg:grid-cols-12 gap-8">
                  {/* Trends Summary Area - Simplified without Chart since Yield Forecast is removed */}
                  <div className="lg:col-span-8 glass-card p-12 rounded-[2.5rem] border border-brand-border bg-brand-surface flex flex-col justify-center items-center text-center">
                    <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mb-6">
                      <Sprout className="w-10 h-10 text-emerald-500" />
                    </div>
                    <h3 className="text-2xl font-black text-brand-text mb-4 uppercase tracking-tighter">{t('precisionFieldMonitoring')}</h3>
                    <p className="text-brand-text-muted max-w-md mx-auto text-sm leading-relaxed mb-8">
                      {t('fieldDataSyncDesc')}
                    </p>
                    <button 
                      onClick={() => setActiveTab('analyze')}
                      className="px-10 py-4 bg-emerald-500 text-black font-black text-xs uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-emerald-500/20 active:scale-95 transition-all"
                    >
                      {t('executeScan')}
                    </button>
                  </div>

                  {/* Recent Activities */}
                  <div className="lg:col-span-4 glass-card p-6 rounded-[2.5rem] flex flex-col border border-brand-border bg-brand-surface">
                    <h3 className="font-bold text-brand-text uppercase tracking-widest text-xs mb-6 px-2">{t('aiInsights')}</h3>
                    <div className="space-y-4 flex-1 overflow-y-auto max-h-[300px]">
                      {analyses.slice(0, 5).map((analysis) => (
                        <div 
                          key={analysis.id}
                          onClick={() => { setSelectedAnalysis(analysis); setActiveTab('analyze'); }}
                          className="flex items-center gap-4 p-4 rounded-2xl bg-brand-bg border border-brand-border hover:bg-emerald-500/5 cursor-pointer transition-all hover:translate-x-1"
                        >
                          <img src={analysis.imageUrl} className="w-12 h-12 rounded-xl object-cover grayscale opacity-70 group-hover:grayscale-0 transition-all" referrerPolicy="no-referrer" />
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-sm text-brand-text truncate">{analysis.cropType}</p>
                            <p className="text-[10px] text-emerald-500 font-mono truncate uppercase">{analysis.diseaseName}</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-brand-text-muted" />
                        </div>
                      ))}
                      {analyses.length === 0 && (
                         <div className="flex flex-col items-center justify-center py-10 opacity-40">
                             <Activity className="w-10 h-10 mb-4" />
                             <p className="text-xs font-bold uppercase tracking-widest">{t('noData')}</p>
                         </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Weather Simulation Row */}
                <div className="bg-brand-surface border border-brand-border rounded-[2.5rem] p-8 flex flex-col md:flex-row items-center gap-12">
                   <div className="flex items-center gap-6">
                      <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-400">
                        <TrendingUp className="w-8 h-8" />
                      </div>
                      <div>
                        <p className="text-3xl font-bold text-brand-text leading-none mb-1">24.5°C</p>
                        <p className="text-xs text-brand-text-muted font-medium uppercase tracking-wider">{t('ambientCondition')}: {t('optimal')}</p>
                      </div>
                   </div>
                   <div className="h-10 w-px bg-brand-border hidden md:block"></div>
                   <div className="flex-1 flex gap-8">
                      <div className="text-center">
                        <p className="text-[10px] text-brand-text-muted mb-2 uppercase font-bold tracking-widest">{t('humidity')}</p>
                        <p className="text-lg font-bold text-brand-text">62%</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] text-brand-text-muted mb-2 uppercase font-bold tracking-widest">{t('uvIndex')}</p>
                        <p className="text-lg font-bold text-amber-500">MOD</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] text-brand-text-muted mb-2 uppercase font-bold tracking-widest">{t('watering')}</p>
                        <p className="text-lg font-bold text-emerald-400">{t('scheduled')}</p>
                      </div>
                   </div>
                   <button className="px-8 py-3 bg-emerald-500 text-black text-xs font-bold rounded-xl shadow-lg shadow-emerald-500/20 active:scale-95 transition-transform">
                      {t('diagnosticReport')}
                   </button>
                </div>
              </motion.div>
            )}

            {activeTab === 'analyze' && (
              <motion.div 
                key="analyze"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                {selectedAnalysis ? (
                   <AnalysisReport analysis={selectedAnalysis} onBack={() => setSelectedAnalysis(null)} />
                ) : (
                   <CameraView onAnalysisComplete={(result) => {
                     setSelectedAnalysis(result);
                     setAnalyses(prev => {
                       if (prev.some((a) => a.id === result.id)) return prev;
                       return [result, ...prev];
                     });
                   }} />
                )}
              </motion.div>
            )}

            {activeTab === 'history' && (
              <motion.div 
                key="history"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {analyses.map(analysis => (
                  <div 
                    key={analysis.id}
                    onClick={() => { setSelectedAnalysis(analysis); setActiveTab('analyze'); }}
                    className="group glass-card rounded-[2.5rem] overflow-hidden hover:shadow-2xl hover:border-emerald-500/30 transition-all cursor-pointer relative"
                  >
                    <div className="relative">
                      <img src={analysis.imageUrl} className="w-full h-56 object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-500" referrerPolicy="no-referrer" />
                      <div className="absolute inset-0 bg-gradient-to-t from-brand-bg to-transparent opacity-60" />
                    </div>
                    <div className="p-6 relative">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-bold text-white text-lg">{analysis.cropType}</h4>
                        <span className={cn(
                          "px-2 py-1 rounded bg-black/40 text-[10px] font-bold uppercase tracking-widest border",
                          analysis.isHealthy ? "text-emerald-400 border-emerald-500/30" : "text-amber-400 border-amber-500/30"
                        )}>
                          {analysis.diseaseName}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest">
                        {analysis.createdAt 
                          ? (analysis.createdAt.seconds 
                              ? new Date(analysis.createdAt.seconds * 1000).toLocaleDateString() 
                              : new Date(analysis.createdAt).toLocaleDateString())
                          : new Date().toLocaleDateString()
                        }
                      </p>
                      <button 
                         onClick={(e) => handleDelete(e, analysis.id)}
                         className="absolute bottom-6 right-6 p-2 bg-red-500/10 text-red-400 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:text-white"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}

            {activeTab === 'profile' && (
               <motion.div 
                key="profile"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="max-w-2xl glass-card p-10 rounded-[3rem]"
              >
                <div className="flex flex-col items-center text-center">
                  <div className="relative mb-8">
                    <div className="w-32 h-32 rounded-full border-4 border-emerald-500/20 p-2 bg-brand-surface">
                      <img 
                        src={user?.photoURL || 'https://images.unsplash.com/photo-1594488651390-00b857775bac?auto=format&fit=crop&q=80&w=300'} 
                        className="w-full h-full rounded-full ring-2 ring-emerald-500 object-cover shadow-2xl"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="absolute bottom-2 right-2 w-7 h-7 bg-emerald-500 border-4 border-brand-bg rounded-full shadow-lg" />
                  </div>
                   <h2 className="text-3xl font-bold text-brand-text mb-1">{profile?.name}</h2>
                   {profile?.age && (
                     <p className="text-emerald-500 text-xs font-black uppercase tracking-wider mb-2">Age: {profile?.age}</p>
                   )}
                   <p className="text-brand-text-muted text-sm font-medium mb-10">{profile?.email}</p>

                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                      <div className="p-6 bg-brand-surface border border-brand-border rounded-3xl text-left hover:bg-emerald-500/5 transition-colors">
                         <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest mb-2 block">{t('systemRank')}</span>
                         <p className="text-lg font-bold text-brand-text uppercase">{profile?.role}</p>
                      </div>
                      <div className="p-6 bg-brand-surface border border-brand-border rounded-3xl text-left hover:bg-emerald-500/5 transition-colors">
                         <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest mb-2 block">{t('fieldSync')}</span>
                         <p className="text-lg font-bold text-brand-text">{t('active')}</p>
                      </div>
                   </div>
                   
                   <p className="mt-12 text-sm text-brand-text-muted italic font-medium leading-relaxed max-w-sm">
                     "Transforming agricultural heritage with artificial intelligence and precision monitoring."
                   </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function SidebarLink({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 w-full px-4 py-3 rounded-xl font-bold text-[13px] transition-all duration-300 border border-transparent",
        active 
          ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.05)]" 
          : "text-brand-text-muted hover:text-brand-text hover:bg-brand-bg"
      )}
    >
      <span className={cn(active ? "text-emerald-500" : "text-brand-text-muted")}>{icon}</span>
      {label}
    </button>
  );
}

function StatCard({ label, value, icon }: { label: string, value: string, icon: React.ReactNode }) {
  return (
    <div className="glass-card p-6 rounded-3xl group border border-brand-border bg-brand-surface">
      <div className="flex justify-between items-center mb-6">
        <div className="w-10 h-10 bg-brand-bg rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
          {icon}
        </div>
        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]" />
      </div>
      <p className="text-[10px] text-brand-text-muted font-bold uppercase tracking-widest mb-2">{label}</p>
      <h3 className="text-3xl font-bold text-brand-text">{value}</h3>
    </div>
  );
}
