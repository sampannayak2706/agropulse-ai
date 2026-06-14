import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../App';
import { Sprout, ShieldCheck, Zap, ArrowRight, BarChart3, Camera, Leaf, Laptop, Chrome, X, AlertCircle } from 'lucide-react';

export default function LandingPage() {
  const { login, demoLogin, localFarmerLogin, language, setLanguage, t } = useAuth();
  const [showGatewayModal, setShowGatewayModal] = useState(false);
  const [showFarmerPortal, setShowFarmerPortal] = useState(false);
  const [portalMode, setPortalMode] = useState<'login' | 'register'>('login');
  
  // Local Farmer authentication fields
  const [selectedProfileId, setSelectedProfileId] = useState('');
  const [password, setPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regAge, setRegAge] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [portalError, setPortalError] = useState('');

  const [profiles, setProfiles] = useState<any[]>(() => {
    try {
      const stored = localStorage.getItem('local_farmer_profiles');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const farmerAvatars = [
    "https://images.unsplash.com/photo-1596733430284-f7437764b1a9?auto=format&fit=crop&q=80&w=100&h=100",
    "https://images.unsplash.com/photo-1595079676339-1534801ad6cf?auto=format&fit=crop&q=80&w=100&h=100",
    "https://images.unsplash.com/photo-1560493676-04071c5f467b?auto=format&fit=crop&q=80&w=100&h=100",
    "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=100&h=100"
  ];

  // Localized strings for the custom auth gateway dialog
  const modalTexts: Record<string, any> = {
    en: {
      title: "Authentication Gateway Control",
      subtitle: "Choose your secure database connection protocol:",
      offlineTitle: "Classroom / Presentation Mode (Local Sandbox)",
      offlineBadge: "Highly Recommended for Mam/Evaluation",
      offlineDesc: "Bypasses external cloud popups. Instantly initializes high-fidelity crop diagnostic engines, crop disease logs, and dashboard metrics. Perfect for local classroom presentation, Safari browsing, or offline screens.",
      offlineAction: "Launch Local Sandbox Profile",
      onlineTitle: "Google Cloud Live Auth (Online Core)",
      onlineBadge: "Requires Configured Domains",
      onlineDesc: "Connect to live Firebase Firestore. Note: If you run from custom LAN/IP addresses or Safari with pop-up blockers, Google Auth may return domain warnings. If so, select Sandbox mode.",
      onlineAction: "Proceed via Google Account",
      close: "Back to Landing Page"
    },
    kn: {
      title: "ದೃಢೀಕರಣ ಗೇಟ್‌ವೇ ನಿಯಂತ್ರಣ",
      subtitle: "ನಿಮ್ಮ ಡೇಟಾಬೇಸ್ ಸಂಪರ್ಕ ವಿಧಾನವನ್ನು ಆಯ್ಕೆಮಾಡಿ:",
      offlineTitle: "ತರಗತಿ ಪ್ರಸ್ತುತಿ / ಸ್ಥಳೀಯ ಮೋಡ್ (Sandbox)",
      offlineBadge: "ಶಿಕ್ಷಕರಿಗೆ ಪ್ರದರ್ಶಿಸಲು ಹೆಚ್ಚು ಶಿಫಾರಸು ಮಾಡಲಾಗಿದೆ",
      offlineDesc: "ಬಾಹ್ಯ ಸರ್ವರ್ ಕ್ಲೌಡ್ ತೊಂದರೆಗಳನ್ನು ಬೈಪಾಸ್ ಮಾಡುತ್ತದೆ. ಪ್ರಸ್ತುತಿಗಳು ಮತ್ತು ಸಫಾರಿಗಾಗಿ ಪ್ರತ್ಯೇಕ ಆಫ್‌ಲೈನ್ ಡೇಟಾಬೇಸ್ ಪ್ರವೇಶವನ್ನು ಸಕ್ರಿಯಗೊಳಿಸುತ್ತದೆ.",
      offlineAction: "ಸ್ಥಳೀಯ ಡೆಮೊ ಪ್ರವೇಶಿಸಿ",
      onlineTitle: "ಗೂಗಲ್ ಕ್ಲೌಡ್ ಪ್ರೊಡಕ್ಷನ್ ಲಾಗಿನ್",
      onlineBadge: "ಸಂಪರ್ಕದ ಅಗತ್ಯವಿದೆ",
      onlineDesc: "ಗೂಗಲ್ ಲೈವ್ ಸರ್ವರ್ ಸಂಪರ್ಕಿಸುತ್ತದೆ. ಸ್ಥಳೀಯ ನೆಟ್‌ವರ್ಕ್ ಮಿತಿಗಳಿದ್ದರೆ ಮೇಲಿನ ಸ್ಯಾಂಡ್‌ಬಾಕ್ಸ್ ಮೋಡ್ ಬಳಸಲು ಸೂಚಿಸಲಾಗುತ್ತದೆ.",
      onlineAction: "ಗೂಗಲ್ ಮೂಲಕ ಲಾಗಿನ್ ಮಾಡಿ",
      close: "ಹಿಂದಕ್ಕೆ ಸರಿಯಿರಿ"
    },
    hi: {
      title: "प्रमाणीकरण गेटवे नियंत्रण",
      subtitle: "अपने सुरक्षित डेटाबेस कनेक्शन प्रोटोकॉल का चयन करें:",
      offlineTitle: "कक्षा / प्रदर्शन मोड (स्थानीय सैंडबॉक्स)",
      offlineBadge: "शिक्षक/प्रदर्शन के लिए अत्यधिक अनुशंसित",
      offlineDesc: "बाहरी क्लाउड पॉपअप को बाईपास करता है। तत्काल डेमो और कॉलेज मूल्यांकन के लिए स्थानीय सैंडबॉक्स शुरू करें। सफारी पर निर्बाध रूप से काम करता है।",
      offlineAction: "स्थानीय सैंडबॉक्स शुरू करें",
      onlineTitle: "गूगल लाइव क्लाउड लॉगिन",
      onlineBadge: "ऑनलाइन संपर्क आवश्यक",
      onlineDesc: "लॉगिन के लिए गूगल लाइव से जुड़ें। नेटवर्क प्रतिबंध होने पर ऊपर दिए गए 'सैंडबॉक्स मोड' का उपयोग करें।",
      onlineAction: "गूगल खाते से लॉगिन करें",
      close: "वापस जाएँ"
    }
  };

  const currentModalText = modalTexts[language] || modalTexts.en;

  return (
    <div className="relative overflow-hidden bg-brand-bg">
      {/* Presentation Mode Top Banner */}
      <div className="w-full bg-gradient-to-r from-emerald-950 via-emerald-900 to-slate-950 border-b border-emerald-500/30 text-white text-center py-3.5 px-4 z-50 relative flex flex-col sm:flex-row items-center justify-center gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2.5 h-2.5 bg-emerald-400 rounded-full animate-ping" />
          <AlertCircle className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs md:text-sm font-bold tracking-tight text-emerald-200">
            {language === 'kn' 
              ? "ಕಾಲೇಜು ಮೌಲ್ಯಮಾಪನ ಮತ್ತು ಪ್ರಸ್ತುತಿ ಮೋಡ್ ಸಕ್ರಿಯವಾಗಿದೆ. ಆಫ್‌ಲೈನ್ ಡೇಟಾಬೇಸ್ ಸಿದ್ಧವಾಗಿದೆ:" 
              : language === 'hi' 
              ? "कॉलेज प्रस्तुति और मूल्यांकन मोड सक्रिय है। ऑफ़लाइन डेटाबेस लोड हो गया है:" 
              : "Presentation & Evaluation Mode Active. Offline sandbox database initialized successfully:"}
          </span>
        </div>
        <button
          onClick={demoLogin}
          className="bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs px-5 py-1.5 rounded-full shadow-lg shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer whitespace-nowrap uppercase tracking-widest"
        >
          {language === 'kn' ? "ಇನ್‌ಸ್ಟಂಟ್ ಲಾಗಿನ್ ಮಾಡಿ" : language === 'hi' ? "त्वरित लॉगिन करें" : "Instant Offline Login"}
        </button>
      </div>

      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none opacity-10">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-500 rounded-full blur-3xl antialiased" />
        <div className="absolute top-1/2 -right-24 w-96 h-96 bg-emerald-700 rounded-full blur-3xl antialiased" />
      </div>

      {/* Navigation */}
      <nav className="relative z-50 max-w-7xl mx-auto px-6 py-8 flex justify-between items-center bg-black/20 backdrop-blur-sm border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-900/40">
            <Sprout className="text-black w-6 h-6" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-white">{t('brand')}</span>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t('selectLanguage')}</span>
            <select 
              value={language}
              onChange={(e) => setLanguage(e.target.value as any)}
              className="bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-emerald-400 font-bold focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all cursor-pointer"
            >
              <option value="en">English</option>
              <option value="kn">ಕನ್ನಡ (Kannada)</option>
              <option value="hi">हिन्दी (Hindi)</option>
            </select>
          </div>
          
          <button 
            onClick={demoLogin}
            className="text-slate-300 hover:text-emerald-400 transition-colors text-sm font-bold mr-2 cursor-pointer py-2 px-3 hover:bg-white/5 rounded-xl transition-all"
          >
            {t('offlineDemo')}
          </button>
          <button 
            onClick={() => {
              setPortalError('');
              setShowFarmerPortal(true);
            }}
            className="bg-emerald-600 text-white px-6 py-2.5 rounded-full font-black hover:bg-emerald-500 transition-all shadow-md active:scale-95 text-sm cursor-pointer"
          >
            {t('signIn')}
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 pt-20 pb-32 grid lg:grid-cols-2 gap-16 items-center text-center lg:text-left">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 bg-emerald-500/10 text-emerald-400 px-4 py-2 rounded-full text-sm font-semibold mb-6 border border-emerald-500/20">
            <Zap className="w-4 h-4 fill-emerald-400" />
            <span>{t('heroSubtitle')}</span>
          </div>
          <h1 className="text-5xl lg:text-7xl font-black text-white leading-[1.1] tracking-tighter mb-8 font-display font-sans">
            {t('heroTitle1')} <br />
            <span className="text-emerald-400">{t('heroTitle2')}</span>
          </h1>
          <p className="text-xl text-slate-400 leading-relaxed max-w-xl mb-10 mx-auto lg:mx-0">
            {t('heroDescription')}
          </p>
          <div className="flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <button 
                onClick={() => {
                  setPortalError('');
                  setShowFarmerPortal(true);
                }}
                className="group bg-emerald-500 text-black px-8 py-3.5 rounded-2xl font-bold text-lg hover:bg-emerald-400 transition-all shadow-2xl shadow-emerald-500/20 flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
              >
                {t('signInToSystem')}
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button 
                onClick={demoLogin}
                className="px-8 py-3.5 rounded-2xl font-bold text-lg text-emerald-400 border border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/10 hover:border-emerald-500/50 transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
              >
                {t('tryOfflineDemo')}
              </button>
            </div>
            <div className="flex items-center justify-center lg:justify-start gap-4">
              <div className="flex -space-x-3">
                {farmerAvatars.map((url, i) => (
                   <img key={i} src={url} className="w-10 h-10 rounded-full border-2 border-slate-900 object-cover" referrerPolicy="no-referrer" />
                ))}
              </div>
              <span className="text-sm font-medium text-slate-400">{t('trustedBy')}</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="relative"
        >
          <div className="relative rounded-[3rem] overflow-hidden shadow-2xl ring-8 ring-white/5 border border-white/10">
            <img 
              src="https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?auto=format&fit=crop&q=80&w=1200" 
              alt="Farmer in Field" 
              className="w-full h-auto opacity-90"
              referrerPolicy="no-referrer" 
            />
            {/* Overlay features */}
            <div className="absolute top-8 left-8 bg-black/40 backdrop-blur-md pb-4 pt-3 px-5 rounded-2xl border border-white/10 shadow-xl flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                <Leaf className="text-emerald-400 w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">{t('healthStatus')}</p>
                <p className="text-emerald-400 font-bold">{t('optimal98')}</p>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* High Fidelity Authentication Gateway Overlay Modal */}
      <AnimatePresence>
        {showGatewayModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-lg p-4 overflow-y-auto">
            {/* Background click to dismiss */}
            <div className="absolute inset-0 cursor-default" onClick={() => setShowGatewayModal(false)} />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-2xl bg-slate-900 border border-emerald-500/30 rounded-[2.5rem] p-8 md:p-10 shadow-3xl overflow-hidden z-10"
            >
              {/* Top ambient color glow */}
              <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
              
              {/* Close Button */}
              <button 
                onClick={() => setShowGatewayModal(false)}
                className="absolute top-6 right-6 p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer z-20"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="relative">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400">
                    <Sprout className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-black text-emerald-400 tracking-widest uppercase">{t('brand')} GATEWAY</span>
                </div>

                <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight mb-2 font-display">
                  {currentModalText.title}
                </h2>
                <p className="text-slate-400 text-sm mb-8 leading-relaxed">
                  {currentModalText.subtitle}
                </p>

                {/* Grid Options */}
                <div className="grid gap-6">
                  {/* OPTION A: OFFLINE DEMO / LOCAL PRESENTATION GUEST ACCESS */}
                  <div className="relative group border-2 border-emerald-500/40 bg-emerald-500/5 p-6 rounded-3xl transition-all hover:bg-emerald-500/10 hover:border-emerald-500 transition-all">
                    <div className="absolute top-4 right-4 bg-emerald-500 text-black text-[10px] uppercase font-black tracking-wider px-3 py-1 rounded-full px-2.5">
                      {currentModalText.offlineBadge}
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-emerald-500/20 rounded-2xl flex items-center justify-center text-emerald-400 shrink-0">
                        <Laptop className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-white mb-2 leading-none">
                          {currentModalText.offlineTitle}
                        </h3>
                        <p className="text-slate-300 text-xs leading-relaxed mb-4">
                          {currentModalText.offlineDesc}
                        </p>
                        <button
                          onClick={() => {
                            setShowGatewayModal(false);
                            demoLogin();
                          }}
                          className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold py-3.5 px-6 rounded-2xl transition-all shadow-lg active:scale-95 cursor-pointer flex items-center justify-center gap-2"
                        >
                          <Laptop className="w-5 h-5 flex-shrink-0" />
                          <span>{currentModalText.offlineAction}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* OPTION B: GOOGLE LIVE CLOUD AUTH */}
                  <div className="border border-white/10 bg-white/5 p-6 rounded-3xl transition-all hover:border-white/20 hover:bg-white/10 transition-all">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-blue-500/20 rounded-2xl flex items-center justify-center text-blue-400 shrink-0">
                        <Chrome className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="text-lg font-bold text-white leading-none">
                            {currentModalText.onlineTitle}
                          </h3>
                        </div>
                        <p className="text-slate-400 text-xs leading-relaxed mb-4">
                          {currentModalText.onlineDesc}
                        </p>
                        <button
                          onClick={async () => {
                            setShowGatewayModal(false);
                            await login();
                          }}
                          className="w-full border border-white/20 hover:bg-white/10 text-white font-bold py-3.5 px-6 rounded-2xl transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2"
                        >
                          <Chrome className="w-5 h-5 flex-shrink-0" />
                          <span>{currentModalText.onlineAction}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8 text-center">
                  <button 
                    onClick={() => setShowGatewayModal(false)}
                    className="text-slate-500 hover:text-white transition-colors text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    {currentModalText.close}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Farmer System Authentication Portal */}
      <AnimatePresence>
        {showFarmerPortal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-lg p-4 overflow-y-auto">
            <div className="absolute inset-0 cursor-default" onClick={() => setShowFarmerPortal(false)} />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-xl bg-slate-950 border border-emerald-500/30 rounded-[2.5rem] p-8 md:p-10 shadow-3xl overflow-hidden z-10 text-white"
            >
              {/* Backlight color glow */}
              <div className="absolute -top-40 -right-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
              
              <button 
                onClick={() => setShowFarmerPortal(false)}
                className="absolute top-6 right-6 p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer z-20"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="relative">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400 shadow-md">
                    <Sprout className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-black text-emerald-400 tracking-widest uppercase">{t('brand')} PORTAL</span>
                </div>

                <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight mb-6 font-display uppercase">
                  {language === 'kn' ? "ರೈತರ ಆಕ್ಟಿವ್ ಖಾತೆಗಳು" : language === 'hi' ? "किसान सक्रिय खाते" : "Farmer Profile Center"}
                </h2>

                {/* Tab Switcher */}
                <div className="grid grid-cols-2 gap-2 bg-white/5 p-1 rounded-2xl mb-8 border border-white/5">
                  <button 
                    type="button"
                    onClick={() => { setPortalMode('login'); setPortalError(''); }}
                    className={`py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${portalMode === 'login' ? 'bg-emerald-500 text-black shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                  >
                    {language === 'kn' ? "ಲಾಗಿನ್" : language === 'hi' ? "लॉगिन करें" : "Farmer Login"}
                  </button>
                  <button 
                    type="button"
                    onClick={() => { setPortalMode('register'); setPortalError(''); }}
                    className={`py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${portalMode === 'register' ? 'bg-emerald-500 text-black shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                  >
                    {language === 'kn' ? "ಹೊಸ ಖಾತೆ" : language === 'hi' ? "नया खाता बनाएं" : "New Account"}
                  </button>
                </div>

                {portalError && (
                  <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 text-rose-300 text-xs font-medium rounded-xl flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>{language === 'kn' ? "ದೋಷ: " : language === 'hi' ? "त्रुटि: " : "Error: "}{portalError}</span>
                  </div>
                )}

                {portalMode === 'login' ? (
                  <form onSubmit={(e) => {
                    e.preventDefault();
                    if (!selectedProfileId) {
                      setPortalError(language === 'kn' ? 'ದಯವಿಟ್ಟು ರೈತರ ಖಾತೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ' : language === 'hi' ? 'कृपया किसान प्रोफ़ाइल चुनें' : 'Please select a profile');
                      return;
                    }
                    const profile = profiles.find(p => p.uid === selectedProfileId);
                    if (!profile) return;
                    if (profile.password === password) {
                      localFarmerLogin(profile);
                      setShowFarmerPortal(false);
                    } else {
                      setPortalError(language === 'kn' ? 'ತಪ್ಪಾದ ಪಾಸ್ವರ್ಡ್' : language === 'hi' ? 'अमान्य पासवर्ड' : 'Incorrect password');
                    }
                  }} className="space-y-6">
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                        {language === 'kn' ? "ನಿಮ್ಮ ಖಾತೆ ಪ್ರೊಫೈಲ್ ಆರಿಸಿ" : language === 'hi' ? "किसान प्रोफ़ाइल का चयन करें" : "Select Profile"}
                      </label>
                      {profiles.length === 0 ? (
                        <div className="p-6 bg-white/5 border border-white/10 rounded-2xl text-center">
                          <p className="text-slate-400 text-xs leading-relaxed">
                            {language === 'kn' 
                              ? "ಯಾವುದೇ ರೈತರ ಖಾತೆಗಳು ಇಲಾಖೆಯಲ್ಲಿ ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ನೋಂದಾಯಿಸಿ ಹೊಸ ಖಾತೆ ತೆರೆಯಿರಿ." 
                              : language === 'hi' 
                              ? "कोई किसान खाता नहीं मिला। कृपया 'नया खाता बनाएं' से नया खाता खोलें।" 
                              : "No registered farmer accounts found. Use 'New Account' tab to create one."}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                          {profiles.map((p) => (
                            <button
                              key={p.uid}
                              type="button"
                              onClick={() => { setSelectedProfileId(p.uid); setPortalError(''); }}
                              className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${selectedProfileId === p.uid ? 'bg-emerald-500/10 border-emerald-500 text-emerald-300' : 'bg-white/5 border-white/10 hover:border-white/20 text-white'}`}
                            >
                              <div className="flex items-center gap-3">
                                <span className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs uppercase">
                                  {p.name.charAt(0)}
                                </span>
                                <div>
                                  <p className="text-sm font-bold leading-none">{p.name}</p>
                                  <p className="text-[10px] text-slate-500 font-mono mt-1">{p.email} | Age: {p.age}</p>
                                </div>
                              </div>
                              {selectedProfileId === p.uid && <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {selectedProfileId && profiles.length > 0 && (
                      <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">
                          {language === 'kn' ? "ಪಾಸ್ವರ್ಡ್ ನಮೂದಿಸಿ" : language === 'hi' ? "खाता पासवर्ड" : "Password"}
                        </label>
                        <input
                          type="password"
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => { setPassword(e.target.value); setPortalError(''); }}
                          className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all font-mono"
                          required
                        />
                      </motion.div>
                    )}

                    <button
                      type="submit"
                      disabled={profiles.length === 0}
                      className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-black font-black py-4 px-6 rounded-2xl transition-all shadow-lg active:scale-95 cursor-pointer uppercase text-xs tracking-wider flex items-center justify-center gap-2"
                    >
                      <span>{language === 'kn' ? "ಸುರಕ್ಷಿತ ಲಾಗಿನ್" : language === 'hi' ? "सुरक्षित लॉगिन" : "Secure Login"}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                ) : (
                  <form onSubmit={(e) => {
                    e.preventDefault();
                    if (!regName.trim() || !regAge.trim() || !regEmail.trim() || !regPassword.trim()) {
                      setPortalError(language === 'kn' ? 'ದಯವಿಟ್ಟು ಎಲ್ಲಾ ವಿಭಾಗಗಳನ್ನು ಭರ್ತಿ ಮಾಡಿ' : language === 'hi' ? 'कृपया सभी रिक्त स्थान भरें' : 'Please fill all sections');
                      return;
                    }
                    
                    const newProfile = {
                      uid: 'local-farmer-' + Date.now(),
                      name: regName.trim(),
                      age: regAge.trim(),
                      email: regEmail.trim(),
                      password: regPassword.trim(),
                      createdAt: new Date().toISOString()
                    };
                    
                    try {
                      const updated = [...profiles, newProfile];
                      localStorage.setItem('local_farmer_profiles', JSON.stringify(updated));
                      setProfiles(updated);
                      localFarmerLogin(newProfile);
                      setShowFarmerPortal(false);
                    } catch (err) {
                      console.error("Failed to register farmer:", err);
                    }
                  }} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                        {language === 'kn' ? "ಹೆಸರು" : language === 'hi' ? "नाम" : "Name"}
                      </label>
                      <input
                        type="text"
                        placeholder={language === 'kn' ? "ರೈತರ ಹೆಸರು (ಉದಾ: ರಮೇಶ್)" : language === 'hi' ? "किसान का नाम (जैसे: रमेश)" : "Farmer Name (e.g. Ramesh)"}
                        value={regName}
                        onChange={(e) => { setRegName(e.target.value); setPortalError(''); }}
                        className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all font-bold"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div className="col-span-1">
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                          {language === 'kn' ? "ವಯಸ್ಸು" : language === 'hi' ? "उम्र" : "Age"}
                        </label>
                        <input
                          type="number"
                          placeholder={language === 'kn' ? "ವಯಸ್ಸು" : language === 'hi' ? "उम्र" : "Age"}
                          value={regAge}
                          onChange={(e) => { setRegAge(e.target.value); setPortalError(''); }}
                          className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all font-bold"
                          required
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                          Gmail / Email
                        </label>
                        <input
                          type="email"
                          placeholder={language === 'kn' ? "ಮೇಲ್ ವಿಳಾಸ" : language === 'hi' ? "ईमेल पता" : "Email Address"}
                          value={regEmail}
                          onChange={(e) => { setRegEmail(e.target.value); setPortalError(''); }}
                          className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all font-bold"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                        {language === 'kn' ? "ಪಾಸ್ವರ್ಡ್ ಹೊಂದಿಸಿ" : language === 'hi' ? "पासवर्ड चुनें" : "Select Password"}
                      </label>
                      <input
                        type="password"
                        placeholder="••••••••"
                        value={regPassword}
                        onChange={(e) => { setRegPassword(e.target.value); setPortalError(''); }}
                        className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all font-mono"
                        required
                      />
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-black py-4 px-6 rounded-2xl transition-all shadow-lg active:scale-95 cursor-pointer uppercase text-xs tracking-wider flex items-center justify-center gap-2"
                      >
                        <span>{language === 'kn' ? "ಖಾತೆ ರಚಿಸಿ ಮತ್ತು ಲಾಗಿನ್" : language === 'hi' ? "खाता बनाएं और लॉगिन" : "Register & Start"}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </form>
                )}

                <div className="mt-8 text-center pt-2 border-t border-white/5">
                  <button 
                    onClick={() => setShowFarmerPortal(false)}
                    className="text-slate-500 hover:text-white transition-colors text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    {language === 'kn' ? "ಹಿಂದಕ್ಕೆ ಸರಿಯಿರಿ" : language === 'hi' ? "वापस जाएँ" : "Back to Landing Page"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Features Grid */}
      <section className="bg-white/[0.02] border-t border-white/5 py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-black text-white mb-4 font-display uppercase tracking-wider">{t('featuresTitle')}</h2>
            <p className="text-slate-400 max-w-2xl mx-auto text-lg leading-relaxed">
              {t('featuresSubtitle')}
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard 
              icon={<Camera className="w-6 h-6" />}
              title={t('feature1Title')}
              description={t('feature1Desc')}
            />
            <FeatureCard 
              icon={<ShieldCheck className="w-6 h-6" />}
              title={t('feature2Title')}
              description={t('feature2Desc')}
            />
            <FeatureCard 
              icon={<Sprout className="w-6 h-6" />}
              title={t('feature3Title')}
              description={t('feature3Desc')}
            />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <div className="flex items-center justify-center gap-2 mb-6 text-white">
             <Sprout className="text-emerald-500 w-6 h-6" />
             <span className="text-xl font-bold">{t('brand')}</span>
          </div>
          <p className="text-slate-500 text-[10px] font-bold tracking-[0.2em]">{t('footer')}</p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="glass-card p-8 rounded-3xl hover:-translate-y-1 group">
      <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-400 mb-6 font-bold group-hover:scale-110 transition-transform">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-white mb-3 font-display uppercase tracking-widest">{title}</h3>
      <p className="text-slate-400 leading-relaxed text-sm">{description}</p>
    </div>
  );
}

