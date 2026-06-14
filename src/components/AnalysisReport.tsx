import React from 'react';
import { useAuth } from '../App';
import { 
  ArrowLeft, 
  Download, 
  ShieldCheck, 
  Sprout, 
  Droplets, 
  Bug, 
  ThermometerSun, 
  Calendar,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  FileText
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import ReactMarkdown from 'react-markdown';

interface AnalysisReportProps {
  analysis: any;
  onBack: () => void;
}

export default function AnalysisReport({ analysis, onBack }: AnalysisReportProps) {
  const { t } = useAuth();
  const isHealthy = analysis.isHealthy;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-5xl mx-auto"
    >
      <div className="glass-card rounded-[3rem] overflow-hidden mb-12">
        {/* Header */}
        <div className="p-10 border-b border-brand-border flex flex-col md:flex-row justify-between items-start md:items-center gap-8 bg-brand-surface/50">
          <div className="flex items-center gap-8">
            <button 
              onClick={onBack}
              className="p-3.5 bg-brand-surface rounded-2xl hover:bg-emerald-500/10 text-brand-text-muted hover:text-emerald-500 transition-all border border-brand-border"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h2 className="text-3xl font-black text-brand-text tracking-tighter flex items-center gap-4 font-display">
                  {analysis.cropType} {t('diagnosticReport').split(' ')[0]}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[8px] font-black uppercase tracking-widest border border-emerald-500/20">Precision Neural Core V3</span>
              </div>
              <div className="flex items-center gap-3">
                {isHealthy ? 
                  <span className="flex items-center gap-1.5 text-emerald-500 text-[10px] font-bold uppercase tracking-widest font-mono"><CheckCircle2 className="w-3.5 h-3.5" /> {t('stabilityOptimal')}</span> : 
                  <span className="flex items-center gap-1.5 text-amber-500 text-[10px] font-bold uppercase tracking-widest font-mono"><AlertTriangle className="w-3.5 h-3.5" /> {t('anomalyDetected')}</span>
                }
                <span className="text-brand-text-muted/40 text-[10px]">•</span>
                <p className="text-emerald-500/60 font-mono text-[9px] tracking-widest uppercase">NODE_ID: {analysis.id.slice(0,12)}</p>
              </div>
            </div>
          </div>
          <button className="bg-emerald-500 text-black px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-3 hover:bg-emerald-400 transition-all shadow-xl shadow-emerald-500/10 active:scale-95">
            <Download className="w-5 h-5" />
            {t('exportIntelligence')}
          </button>
        </div>

        <div className="grid lg:grid-cols-5">
          {/* Main Visuals */}
          <div className="lg:col-span-2 border-r border-brand-border p-10 bg-brand-surface/30">
             <div className="relative rounded-[2rem] overflow-hidden shadow-2xl mb-8 border border-brand-border">
                <img src={analysis.imageUrl} className="w-full aspect-[4/5] object-cover opacity-90" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-bg/80 via-transparent to-transparent" />
                <div className="absolute bottom-6 left-6 right-6">
                   <div className="bg-brand-surface/80 backdrop-blur-xl p-5 rounded-2xl flex justify-between items-center border border-brand-border shadow-2xl">
                      <div>
                         <p className="text-[10px] font-bold text-brand-text-muted uppercase tracking-widest mb-1">{t('systemTrust')}</p>
                         <p className="text-2xl font-black text-emerald-400">{Math.round(analysis.confidence * 100)}%</p>
                      </div>
                      <ShieldCheck className="text-emerald-500 w-10 h-10 drop-shadow-[0_0_10px_#10b981]" />
                   </div>
                </div>
             </div>

             <div className="space-y-8">
                <MetricBar label={t('surfaceVitality')} val={analysis.healthScore} color="emerald" />
                <MetricBar label={t('deepFeatureMatch')} val={Math.round(analysis.confidence * 100)} color="blue" />
             </div>
          </div>

          {/* Analysis Details */}
          <div className="lg:col-span-3 p-10 space-y-12">
             {/* Key Metrics Grid */}
             <div className="grid grid-cols-2 gap-6">
                <DetailBox 
                  icon={<Sprout className="w-5 h-5 text-emerald-400" />}
                  label={t('status')}
                  value={analysis.isHealthy ? t('healthy') : analysis.diseaseName}
                  status={isHealthy ? 'success' : 'warning'}
                />
                <DetailBox 
                  icon={<ShieldCheck className="w-5 h-5 text-emerald-400" />}
                  label={t('vitalityScore')}
                  value={`${analysis.vitalityScore}%`}
                />
                <DetailBox 
                  icon={<TrendingUp className="w-5 h-5 text-blue-400" />}
                  label={t('growthMetric')}
                  value={`${analysis.growthPercentage}%`}
                />
                <DetailBox 
                  icon={<Droplets className="w-5 h-5 text-blue-400" />}
                  label={t('nutrientLevel')}
                  value={analysis.nutrientLevel}
                />
                <DetailBox 
                  icon={<ThermometerSun className="w-5 h-5 text-orange-400" />}
                  label={t('maturityLevel')}
                  value={`${analysis.maturityLevel}%`}
                />
                <DetailBox 
                  icon={<Calendar className="w-5 h-5 text-purple-400" />}
                  label={t('fieldPriority')}
                  value={isHealthy ? t('optimal') : "CRITICAL"}
                  status={isHealthy ? 'default' : 'warning'}
                />
             </div>

             {/* AI Summary */}
             <div className="bg-brand-surface rounded-[2rem] p-8 border border-brand-border relative overflow-hidden group shadow-inner">
                <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-[0.07] transition-all transform group-hover:scale-110 duration-500">
                   <Sprout className="w-48 h-48 text-emerald-500" />
                </div>
                <div className="flex items-center justify-between mb-8 relative z-10">
                   <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-emerald-500" />
                      <h3 className="font-black text-xs text-brand-text uppercase tracking-[0.2em] font-display">{t('visualDiagnostics')}</h3>
                   </div>
                   <div className="px-2 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded text-[8px] font-bold text-emerald-500 uppercase tracking-widest font-mono">
                      {t('aiNeuralReport')}
                   </div>
                </div>
                <div className="prose dark:prose-invert prose-emerald max-w-none text-brand-text-muted leading-relaxed text-sm relative z-10 prose-headings:text-brand-text prose-headings:font-bold prose-headings:text-lg prose-headings:font-display prose-strong:text-emerald-500 prose-p:mb-4">
                   <ReactMarkdown>{analysis.summary}</ReactMarkdown>
                </div>
             </div>
 
             {/* Recommendations */}
             <div className="space-y-8">
                <h3 className="font-bold text-lg text-brand-text flex items-center gap-3 uppercase tracking-widest">
                   <Droplets className="w-6 h-6 text-blue-400" />
                   {t('optimizationProtocol')}
                </h3>
                <div className="grid sm:grid-cols-2 gap-4">
                   {analysis.recommendations.map((rec: string, i: number) => (
                      <div key={i} className="flex gap-4 p-5 rounded-2xl bg-brand-surface border border-brand-border hover:bg-emerald-500/5 transition-all group">
                         <div className="w-8 h-8 min-w-[32px] bg-emerald-500/10 text-emerald-400 rounded-lg flex items-center justify-center font-bold text-xs ring-4 ring-emerald-500/5 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                            {i + 1}
                         </div>
                         <p className="text-sm font-medium text-brand-text-muted leading-relaxed">{rec}</p>
                      </div>
                   ))}
                </div>

                {!isHealthy && (
                   <div className="mt-8 p-8 bg-amber-500/5 rounded-[2.5rem] border border-amber-500/20 flex gap-6 items-start">
                      <div className="w-14 h-14 bg-amber-500/20 rounded-2xl flex items-center justify-center text-amber-500 shrink-0 shadow-[0_0_20px_rgba(245,158,11,0.1)]">
                         <Bug className="w-8 h-8" />
                      </div>
                      <div>
                         <h4 className="font-bold text-amber-500 uppercase tracking-widest text-xs mb-2">{t('interventionRequired')}</h4>
                         <p className="text-sm text-brand-text-muted font-medium leading-relaxed">
                            {analysis.treatment}
                         </p>
                      </div>
                   </div>
                )}
             </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function MetricBar({ label, val, color }: { label: string, val: number, color: 'emerald' | 'blue' }) {
  const colorClass = color === 'emerald' ? 'bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]' : 'bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.5)]';
  const bgClass = color === 'emerald' ? 'bg-emerald-500/10' : 'bg-blue-500/10';
  
  return (
    <div className="w-full">
      <div className="flex justify-between text-[10px] mb-3 px-1 uppercase tracking-widest font-bold">
        <span className="text-brand-text-muted">{label}</span>
        <span className="text-brand-text">{val}%</span>
      </div>
      <div className={cn("h-2 w-full rounded-full overflow-hidden p-0.5 border border-brand-border", bgClass)}>
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${val}%` }}
          transition={{ duration: 1.5, ease: "circOut" }}
          className={cn("h-full rounded-full transition-all duration-500", colorClass)}
        />
      </div>
    </div>
  );
}

function DetailBox({ icon, label, value, status }: { icon: React.ReactNode, label: string, value: string, status?: 'success' | 'warning' | 'default' }) {
  return (
    <div className="p-6 bg-brand-surface rounded-[2rem] border border-brand-border group hover:bg-emerald-500/5 hover:border-emerald-500/20 transition-all text-center flex flex-col items-center">
      <div className="mb-4 group-hover:scale-110 transition-transform">{icon}</div>
      <p className="text-[10px] font-bold text-brand-text-muted uppercase tracking-widest mb-2">{label}</p>
      <p className={cn(
        "text-lg font-bold truncate tracking-tight uppercase",
        status === 'success' ? 'text-emerald-500' : 
        status === 'warning' ? 'text-amber-500' : 'text-brand-text'
      )}>
        {value}
      </p>
    </div>
  );
}
