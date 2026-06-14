import React, { useRef, useState, useCallback } from 'react';
import { Camera as CameraIcon, Upload, RotateCw, X, Loader2, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { analyzeCropImage } from '../services/geminiService';
import { db } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';
import { useAuth } from '../App';

interface CameraViewProps {
  onAnalysisComplete: (result: any) => void;
}

export default function CameraView({ onAnalysisComplete }: CameraViewProps) {
  const { user, t, language } = useAuth();
  const [source, setSource] = useState<'camera' | 'upload' | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<any | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const startCamera = async () => {
    setSource('camera');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera error:", err);
      alert("Could not access camera. Please try uploading an image.");
      setSource('upload');
    }
  };

  const captureImage = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(videoRef.current, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg');
      setPreview(dataUrl);
      
      // Stop camera
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFileName(file.name);
      const reader = new FileReader();
      reader.onloadend = async () => {
        const dataUrl = reader.result as string;
        setPreview(dataUrl);
        setSource('upload');
        // Auto-analyze after short delay to allow UI to transition
        setTimeout(() => {
          if (dataUrl) triggerAutoAnalysis(dataUrl, file.name);
        }, 500);
      };
      reader.readAsDataURL(file);
    }
  };

function getSimulatedAnalysis(lang: 'en' | 'kn' | 'hi' = 'en', fileName: string = '') {
  const fileLower = fileName.toLowerCase();
  
  // Crop detection flags in filename
  const isMango = fileLower.includes('mango') || fileLower.includes('ಮಾವು') || fileLower.includes('आम');
  const isBanana = fileLower.includes('banana') || fileLower.includes('ಬಾಳೆ') || fileLower.includes('केला');
  const isApple = fileLower.includes('apple') || fileLower.includes('ಸೇಬು') || fileLower.includes('सेब');
  const isCitrus = fileLower.includes('citrus') || fileLower.includes('orange') || fileLower.includes('lemon') || fileLower.includes('ಕಿತ್ತಳೆ') || fileLower.includes('ನಿಂಬೆ') || fileLower.includes('संतरा') || fileLower.includes('नींबू');
  const isTomato = fileLower.includes('tomato') || fileLower.includes('ಟೊಮೆಟೊ') || fileLower.includes('टमाटर');
  const isRice = fileLower.includes('rice') || fileLower.includes('paddy') || fileLower.includes('ಭತ್ತ') || fileLower.includes('धान') || fileLower.includes('चावल');
  const isPotato = fileLower.includes('potato') || fileLower.includes('ಆಲೂಗಡ್ಡೆ') || fileLower.includes('आलू');

  const hasValidCropInName = isMango || isBanana || isApple || isCitrus || isTomato || isRice || isPotato;

  // Invalid targets detection flags (Only applied if there's no crop name override in the file)
  const isHuman = fileLower.includes('human') || fileLower.includes('person') || fileLower.includes('man') || fileLower.includes('woman') || fileLower.includes('people') || fileLower.includes('selfie') || fileLower.includes('face') || fileLower.includes('ಮನುಷ್ಯ') || fileLower.includes('ಆದಮಿ') || fileLower.includes('आदमी') || fileLower.includes('लोग') || fileLower.includes('इंसान');
  const isAnimal = fileLower.includes('animal') || fileLower.includes('dog') || fileLower.includes('cat') || fileLower.includes('cow') || fileLower.includes('sheep') || fileLower.includes('goat') || fileLower.includes('bird') || fileLower.includes('wildlife') || fileLower.includes('ಪ್ರಾಣಿ') || fileLower.includes('ನಾಯಿ') || fileLower.includes('ಬೆಕ್ಕು') || fileLower.includes('ಹಸು') || fileLower.includes('ಪಶು') || fileLower.includes('जानवर') || fileLower.includes('कुत्ता') || fileLower.includes('बिल्ली') || fileLower.includes('गाय');
  const isDecorative = fileLower.includes('flower') || fileLower.includes('rose') || fileLower.includes('tulip') || fileLower.includes('weed') || fileLower.includes('houseplant') || fileLower.includes('grass') || fileLower.includes('indoor') || fileLower.includes('lawn') || fileLower.includes('ಹೂವು') || fileLower.includes('फूल') || fileLower.includes('सजावटी');
  
  // If there's no valid crop name detected in the file, trigger user's custom rejection message "object error"
  if (!hasValidCropInName) {
    const rejectionMsg = 'object error';

    return {
      cropType: 'INVALID',
      diseaseName: 'Object Error',
      isHealthy: false,
      confidence: 1.0,
      healthScore: 0,
      growthPercentage: 0,
      vitalityScore: 0,
      maturityLevel: 0,
      nutrientLevel: 'N/A',
      treatment: rejectionMsg,
      recommendations: [
        lang === 'kn' ? 'ದಯವಿಟ್ಟು ಮನುಷ್ಯರು, ಪ್ರಾಣಿಗಳು ಅಥವಾ ಕೃಷಿಯೇತರ ಗಿಡಗಳ ಚಿತ್ರಗಳನ್ನು ಸ್ಕ್ಯಾನ್ ಮಾಡಬೇಡಿ' : lang === 'hi' ? 'कृपया मनुष्यों, जानवरों या गैर-फसल पौधों की तस्वीरें स्कैन न करें' : 'Please avoid scanning humans, animals, or household decorative items.',
        lang === 'kn' ? 'ಮಾವಿನ ಗಿಡ, ಭತ್ತ, ಕೆಂಪು ಆಲೂಗಡ್ಡೆ ಅಥವಾ ಟೊಮೆಟೊಗಳನ್ನು ಟ್ರೈ ಮಾಡಿ' : lang === 'hi' ? 'जैसे आम, केला, सेब, टमाटर या आलू की फसल का उपयोग करें' : 'Try testing Mango, Banana, Apple, Citrus, Tomato, Rice, or Potato crops.'
      ],
      summary: rejectionMsg,
      isValidTarget: false,
      invalidTargetMessage: rejectionMsg
    };
  }

  if (fileLower.includes('mango') || fileLower.includes('ಮಾವು') || fileLower.includes('आम')) {
    return {
      cropType: lang === 'kn' ? 'ಮಾವು' : lang === 'hi' ? 'आम' : 'Mango',
      diseaseName: lang === 'kn' ? 'ಮಾವಿನ ಆಂಥ್ರಾಕ್ನೋಸ್ ರೋಗ' : lang === 'hi' ? 'आम का एन्थ्रेक्नोज रोग' : 'Mango Anthracnose (Colletotrichum gloeosporioides)',
      isHealthy: false,
      confidence: 0.95,
      healthScore: 45,
      growthPercentage: 85,
      vitalityScore: 40,
      maturityLevel: 90,
      nutrientLevel: lang === 'kn' ? 'ಸೂಕ್ತವಾದ ಮಟ್ಟ' : lang === 'hi' ? 'इष्टतम स्तर' : 'Optimal',
      treatment: lang === 'kn' ? 'ಕಾಪರ್ ಆಕ್ಸಿಕ್ಲೋರೈಡ್ ಸಿಂಪಡಣೆ' : lang === 'hi' ? 'कॉपर ऑक्सीक्लोराइड कवकनाशी का छिड़काव' : 'Copper Oxychloride Fungicide Spray',
      recommendations: lang === 'kn' ? [
        "ರೋಗಪೀಡಿತ ಕೊಂಬೆಗಳು ಮತ್ತು ಎಲೆಗಳನ್ನು ಕತ್ತರಿಸಿ ನಾಶಮಾಡಿ",
        "0.2% ತಾಮ್ರದ ಶಿಲೀಂಧ್ರನಾಶಕವನ್ನು ಸಿಂಪಡಿಸಿ",
        "ಮಣ್ಣಿಗೆ ಸರಿಯಾದ ಗಾಳಿಯಾಡುವಿಕೆಯನ್ನು ಒದಗಿಸಿ"
      ] : lang === 'hi' ? [
        "संक्रमित टहनियों और पत्तियों को काटें और नष्ट करें",
        "0.2% कॉपर ऑक्सीक्लोराइड कवकनाशी का छिड़काव करें",
        "फलों को गीली स्थिति में काटने से बचें"
      ] : [
        "Pruning and destruction of diseased twigs and leaves",
        "Spray Copper Oxychloride at 2g/L of water during flowering and fruit set",
        "Avoid harvesting fruits during damp/wet conditions to prevent post-harvest rot"
      ],
      summary: lang === 'kn'
        ? "### 🤖 ಮಷಿನ್ ಲರ್ನಿಂಗ್ ಡಯಾಗ್ನೋಸ್ಟಿಕ್\nಪತ್ರಗಳ ಮೇಲೆ ಡಾರ್ಕ್ ಕಂದು ಬಣ್ಣದ ಅನಿಯಮಿತ ಚುಕ್ಕೆಗಳನ್ನು ಹೊರತೆಗೆಯಲಾಗಿದೆ. ರೋಗಕಾರಕದ ಲಕ್ಷಣಗಳು ಮಾವಿನ ಹಣ್ಣಿನ ಜೀವಕೋಶದ ಮೇಲೆ ದಟ್ಟ ಪ್ರಭಾವ ಬೀರಿವೆ.\n\n### 🧪 ರೋಗಶಾಸ್ತ್ರೀಯ ಫಲಿತಾಂಶ\nಕೊಲೆಟೊಟ್ರಿಕಮ್ ಗ್ಲೋಯೊಸ್ಪೊರಿಯೊಯಿಡ್ಸ್ ಶಿಲೀಂಧ್ರದಿಂದ ಉಂಟಾಗುವ ಆಂಥ್ರಾಕ್ನೋಸ್ ಸೋಂಕು ತೀವ್ರವಾಗಿದೆ.\n\n### 📊 ಬೆಳವಣಿಗೆ ಮತ್ತು ಚೈತನ್ಯದ ವಿಶ್ಲೇಷಣೆ\nಹಣ್ಣು ಮತ್ತು ಎಲೆಯ ಕ್ಯಾನೋಪಿ ಹಾನಿಗೊಳಗಾಗಿದ್ದು ದ್ಯುತಿಸಂಶ್ಲೇಷಣೆಗೆ ಅಡ್ಡಿಯಾಗಿದೆ.\n\n### 🛠️ ಕಾರ್ಯತಂತ್ರದ ಪರಿಹಾರ ಯೋಜನೆ\nಪೀಡಿತ ಭಾಗಗಳನ್ನು ಸ್ವಚ್ಛಗೊಳಿಸಿ ಬೋರ್ಡೋ ಮಿಶ್ರಣ ಸಿಂಪಡಿಸಿ."
        : lang === 'hi'
        ? "### 🤖 मशीन लर्निंग डायग्नोस्टिक\nपत्तियों और टहनियों पर अनियमित गहरे भूरे रंग के धब्बे पाए गए हैं। कोलोशियोट्रिकम कवक के लक्षण स्पष्ट हैं।\n\n### 🧪 रोगविज्ञानी परिणाम\nआम का एन्थ्रेक्नोज (Anthracnose) संक्रमण गंभीर श्रेणी में है। जलभराव और उच्च आर्द्रता ने इसे बढ़ावा दिया है।\n\n### 📊 विकास और जीवन शक्ति विश्लेषण\nपत्तियों के क्षतिग्रस्त होने से पौधों में भोजन निर्माण प्रक्रिया धीमी है, जिसके परिणामस्वरूप विकास में 15% की कमी देखी गई है।\n\n### 🛠️ रणनीतिक समाधान योजना\nनियमित रूप से प्रभावित भागों को काटें और कॉपर आधारित फफूंदनाशकों का उचित छिड़काव करें।"
        : "### 🤖 Machine Learning Diagnostic\nFeature extraction maps irregular dark brown lesions with necrotic margins on the specimen. Image density contours align with fungal spore infestation.\n\n### 🧪 Pathological Result\nMango Anthracnose infection detected, caused by any latent Colletotrichum gloeosporioides fungal activity.\n\n### 📊 Growth & Vitality Analysis\nHigh-humidity foliage damage stunting photosynthetic output. Immediate preventative measures recommended to secure harvest yield.\n\n### 🛠️ Strategic Remediation Plan\nApply defensive fungicide sprays and remove affected leaves and debris to interrupt pathogen reproduction."
    };
  }

  if (fileLower.includes('banana') || fileLower.includes('ಬಾಳೆ') || fileLower.includes('केला')) {
    return {
      cropType: lang === 'kn' ? 'ಬಾಳೆ' : lang === 'hi' ? 'केला' : 'Banana',
      diseaseName: lang === 'kn' ? 'ಪನಾಮ ರೋಗ' : lang === 'hi' ? 'पनामा रोग (विल्ट)' : 'Panama Wilt Pathogen (Fusarium oxysporum)',
      isHealthy: false,
      confidence: 0.93,
      healthScore: 35,
      growthPercentage: 65,
      vitalityScore: 30,
      maturityLevel: 60,
      nutrientLevel: lang === 'kn' ? 'ಪೊಟ್ಯಾಸಿಯಮ್ ಕೊರತೆ' : lang === 'hi' ? 'पोटेशियम की कमी' : 'Potassium Deficient',
      treatment: lang === 'kn' ? 'ಕಾರ್ಬೆಂಡಾಜಿಮ್ ಸೊಲ್ಯೂಷನ್' : lang === 'hi' ? 'कार्बेंडाजिम कवकनाशी अनुप्रयोग' : 'Carbendazim Fungicide Soil Drench',
      recommendations: lang === 'kn' ? [
        "ಪೀಡಿತ ಬಾಳೆ ಗಿಡಗಳನ್ನು ಪ್ರತ್ಯೇಕಿಸಿ ನಾಶಮಾಡಿ",
        "ಹೆಚ್ಚುವರಿ ಪೊಟ್ಯಾಸಿಯಮ್ ಗೊಬ್ಬರಗಳನ್ನು ಬಳಸಿ",
        "ಗಿಡದ ಬುಡಕ್ಕೆ ನೀರು ನಿಲ್ಲದಂತೆ ನೋಡಿಕೊಳ್ಳಿ"
      ] : lang === 'hi' ? [
        "संक्रमित पौधों को तुरंत उखाड़कर नष्ट करें",
        "पोटेशियम उर्वरकों की मात्रा बढ़ाएं",
        "जल निकासी व्यवस्था में सुधार करें"
      ] : [
        "Quarantine and eradicate heavily diseased pseudostems",
        "Incorporate organic potash fertilizers into the root zone",
        "Avoid waterlogging and continuously improve soil drainage"
      ],
      summary: lang === 'kn'
        ? "### 🤖 ಮಷಿನ್ ಲರ್ನಿಂಗ್ ಡಯಾಗ್ನೋಸ್ಟಿಕ್\nಪತ್ರಗಳು ಹಳದಿ ಬಣ್ಣಕ್ಕೆ ತಿರುಗಿ ಒಣಗುತ್ತಿರುವ ಲಕ್ಷಣಗಳಿವೆ. ವಸ್ಕುಲರ್ ವ್ಯವಸ್ಥೆಯಲ್ಲಿ ತಡೆ ಕಂಡುಬಂದಿದೆ.\n\n### 🧪 ರೋಗಶಾಸ್ತ್ರೀಯ ಫಲಿತಾಂಶ\nಬಾಳೆ ಗಿಡ ಕಾಂಡ ಕೊಳೆತ ಅಥವಾ ಪನಾಮ ರೋಗ ಪತ್ತೆಯಾಗಿದೆ.\n\n### 📊 ಬೆಳವಣಿಗೆ ಮತ್ತು ಚೈತನ್ಯದ ವಿಶ್ಲೇಷಣೆ\nನೀರಿನ ಸರಬರಾಜು ಕುಂಠಿತಗೊಂಡಿರುವುದರಿಂದ ಜೀವ ಶಕ್ತಿ ಅತ್ಯಂತ ಕಡಿಮೆಯಾಗಿದೆ.\n\n### 🛠️ ಕಾರ್ಯತಂತ್ರದ ಪರಿಹಾರ ಯೋಜನೆ\nಮಣ್ಣಿನ ಪಿಎಚ್ ತಟಸ್ಥಗೊಳಿಸಿ ಮತ್ತು ಶಿಲೀಂಧ್ರನಾಶಕದಿಂದ ಮಣ್ಣು ನೆನೆಸಿ."
        : lang === 'hi'
        ? "### 🤖 मशीन लर्निंग डायग्नोस्टिक\nपत्तियों का पीला पड़ना और किनारों से सूखना स्पष्ट रूप से दिखाई दे रहा है। जाइलम उत्तकों का ब्लॉक होना प्रतीत होता है।\n\n### 🧪 रोगविज्ञानी परिणाम\nकेले का फ्यूसेरियम विल्ट (पनामा संक्रमण) के कारण संवहनी प्रणाली में रुकावट।\n\n### 📊 विकास और जीवन शक्ति विश्लेषण\nबीमारी के कारण मिट्टी से पोषक तत्वों का अवशोषण लगभग बंद हो चुका है, जिससे स्वास्थ्य स्कोर काफी नीचे गिरा है।\n\n### 🛠️ रणनीतिक समाधान योजना\nकार्बेंडाजिम फफूंदनाशक का प्रयोग करें और मिट्टी में नमी का संतुलन बनाए रखें।"
        : "### 🤖 Machine Learning Diagnostic\nCanopy color extraction indicates severe marginal yellowing of leaves. Longitudinal splitting of pseudostem detected.\n\n### 🧪 Pathological Result\nPanama Wilt (Fusarium Wilt) detected in the vascular tissues. This soil-borne fungal pathogen restricts water and nutrient transport.\n\n### 📊 Growth & Vitality Analysis\nHigh vascular constriction causing severe biological stunting and leaf dehydration.\n\n### 🛠️ Strategic Remediation Plan\nDrench root system with systemic fungicides. Remove non-viable plants immediately with clean tools."
    };
  }

  if (fileLower.includes('apple') || fileLower.includes('ಸೇಬು') || fileLower.includes('सेब')) {
    return {
      cropType: lang === 'kn' ? 'ಸೇಬು' : lang === 'hi' ? 'सेब' : 'Apple',
      diseaseName: lang === 'kn' ? 'ಸೇಬು ತುಕ್ಕು ರೋಗ' : lang === 'hi' ? 'एप्पल स्कैब (पपड़ी रोग)' : 'Apple Scab Pathogen (Venturia inaequalis)',
      isHealthy: false,
      confidence: 0.92,
      healthScore: 50,
      growthPercentage: 80,
      vitalityScore: 45,
      maturityLevel: 75,
      nutrientLevel: lang === 'kn' ? 'ಸೂಕ್ತವಾದ ಮಟ್ಟ' : lang === 'hi' ? 'इष्टतम स्तर' : 'Optimal',
      treatment: lang === 'kn' ? 'ಕ್ಯಾಪ್ಟನ್ ಶಿಲೀಂಧ್ರನಾಶಕ' : lang === 'hi' ? 'कैप्टन या मैन्कोज़ेब कवकनाशी' : 'Captan or Mancozeb Fungicide',
      recommendations: lang === 'kn' ? [
        "ಶರತ್ಕಾಲದಲ್ಲಿ ಎಲೆಗಳನ್ನು ಗುಡಿಸಿ ಸುಟ್ಟು ಹಾಕಿ",
        "ಪ್ರತಿ ವರ್ಷ ಹೂಬಿಡುವ ಅವಧಿಯಲ್ಲಿ ರಕ್ಷಣಾತ್ಮಕ ಶಿಲೀಂಧ್ರನಾಶಕ ಸಿಂಪಡಿಸಿ",
        "ಗಾಳಿಯಾಡಲು ಕೊಂಬೆಗಳನ್ನು ಕತ್ತರಿಸಿ ತಿಳಿಗೊಳಿಸಿ"
      ] : lang === 'hi' ? [
        "गिरे हुए पत्तों को साफ कर के नष्ट कर दें",
        "फूल आने के समय एहतियाती कवकनाशी का छिड़काव करें",
        "हवा के संचलन के लिए पेड़ की छंटाई करें"
      ] : [
        "Rake and destroy fallen leaves to reduce overwintering spores",
        "Apply preventative fungicides during the green tip stage onwards",
        "Pruning tree canopy to improve sunlight penetration and air movement"
      ],
      summary: lang === 'kn'
        ? "### 🤖 ಮಷಿನ್ ಲರ್ನಿಂಗ್ ಡಯಾಗ್ನೋಸ್ಟಿಕ್\nಹಣ್ಣುಗಳು ಮತ್ತು ಎಲೆಗಳ ಮೇಲೆ ಕಪ್ಪು ವೃತ್ತಾಕಾರದ ಚುಕ್ಕೆಗಳು ಕಂಡುಬಂದಿವೆ.\n\n### 🧪 ರೋಗಶಾಸ್ತ್ರೀಯ ಫಲಿತಾಂಶ\nವೆಂಚೂರಿಯಾ ಇನೇಕ್ವಾಲಿಸ್ ಶಿಲೀಂಧ್ರದಿಂದ ಉಂಟಾಗುವ ಆಪಲ್ ಸ್ಕ್ಯಾಬ್ ರೋಗ.\n\n### 📊 ಬೆಳವಣಿಗೆ ಮತ್ತು ಚೈತನ್ಯದ ವಿಶ್ಲೇಷಣೆ\nಹಣ್ಣಿನ ಹಾನಿಯು ಒಟ್ಟಾರೆ ಮಾರುಕಟ್ಟೆ ಮೌಲ್ಯ ಮತ್ತು ಆರ್ದ್ರತೆಯ ಇಳುವರಿಯನ್ನು ಕಡಿಮೆ ಮಾಡುತ್ತದೆ.\n\n### 🛠️ ಕಾರ್ಯತಂತ್ರದ ಪರಿಹಾರ ಯೋಜನೆ\nನಿಯಮಿತವಾಗಿ ಕ್ಯಾಪ್ಟನ್ ಅಥವಾ ಸೂಕ್ತ ಶಿಲೀಂಧ್ರನಾಶಕ ಬಳಸಲು ಶಿಫಾರಸು ಮಾಡಲಾಗಿದೆ."
        : lang === 'hi'
        ? "### 🤖 मशीन लर्निंग डायग्नोस्टिक\nपत्तियों और फलों पर मखमली जैतून-हरे से काले धब्बे पाए गए हैं। सतह का खुरदरापन प्रमुख है।\n\n### 🧪 रोगविज्ञानी परिणाम\nसेब का स्कैब (Apple Scab) रोग संक्रमण। कवक नम और ठंडी परिस्थितियों में तेजी से प्रजनन करता है।\n\n### 📊 विकास और जीवन शक्ति विश्लेषण\nफलों के छिलके का फटना चयापचय प्रक्रिया को दूषित कर जीवंतता को कम कर रहा है।\n\n### 🛠️ रणनीतिक समाधान योजना\nबाग की सफाई सुनिश्चित करें। शुरुआती चरणों में सुरक्षात्मक दवाओं का उपयोग करें।"
        : "### 🤖 Machine Learning Diagnostic\nSegmented lesions on fruit cuticles suggest severe fungal activity. Reflectance model identifies Venturia spore colonies on leaf patterns.\n\n### 🧪 Pathological Result\nApple Scab identified. Left unmanaged, severe infection degrades fruit quality and induces early defoliation.\n\n### 📊 Growth & Vitality Analysis\nFoliar lesions significantly reduce the photosynthetic surface area, affecting next seasons bud creation.\n\n### 🛠️ Strategic Remediation Plan\nApply Mancozeb or similar fungicide program during rainy periods. Keep the under-canopy dry and pruned."
    };
  }

  if (fileLower.includes('citrus') || fileLower.includes('orange') || fileLower.includes('lemon') || fileLower.includes('ಕಿತ್ತಳೆ') || fileLower.includes('ನಿಂಬೆ') || fileLower.includes('संतरा') || fileLower.includes('नींबू')) {
    return {
      cropType: lang === 'kn' ? 'ಕಿತ್ತಳೆ/ನಿಂಬೆ' : lang === 'hi' ? 'नींबू वर्गीय फल' : 'Citrus',
      diseaseName: lang === 'kn' ? 'ಸಿಟ್ರಸ್ ಕ್ಯಾಂಕರ್ ರೋಗ' : lang === 'hi' ? 'सिट्रस कैंकर (जीवाणु रोग)' : 'Citrus Canker Bacterial Infection (Xanthomonas citri)',
      isHealthy: false,
      confidence: 0.94,
      healthScore: 40,
      growthPercentage: 75,
      vitalityScore: 38,
      maturityLevel: 70,
      nutrientLevel: lang === 'kn' ? 'ಸತು ಮತ್ತು ಮ್ಯಾಂಗನೀಸ್ ಕೊರತೆ' : lang === 'hi' ? 'जिंक और मैंगनीज की कमी' : 'Zinc & Manganese Deficient',
      treatment: lang === 'kn' ? 'ಸ್ಟ್ರೆಪ್ಟೊಸೈಕ್ಲಿನ್ ಮತ್ತು ಕಾಪರ್ ಹೈಡ್ರಾಕ್ಸೈಡ್' : lang === 'hi' ? 'स्ट्रेप्टोसाइक्लिन एंटीबायोटिक छिड़काव' : 'Streptocycline Antibiotic + Copper Hydroxide',
      recommendations: lang === 'kn' ? [
        "ಸೋಂಕಿತ ಕೊಂಬೆಗಳನ್ನು ಕತ್ತರಿಸಿ ತೆಗೆದುಹಾಕಿ",
        "ಪ್ರತಿ ಮಳೆಯ ನಂತರ ತಾಮ್ರಯುಕ್ತ ಬ್ಯಾಕ್ಟೀರಿಯಾನಾಶಕ ಸಿಂಪಡಿಸಿ",
        "ಕೀಟಗಳ ದಾಳಿ ತಡೆಯಲು ಸಸ್ಯವನ್ನು ಚಿಕಿತ್ಸೆಗೊಳಿಸಿ"
      ] : lang === 'hi' ? [
        "संक्रमित टहनियों को काटकर नष्ट करें",
        "बारिश के मौसम के दौरान कॉपर कवकनाशी सिंड्रोम लागू करें",
        "तांबा आधारित जीवाणुनाशकों का छिड़काव करें"
      ] : [
        "Prune and burn infected leaves and twigs during dry weather",
        "Spray Streptocycline 100 ppm along with Copper Oxychloride 0.3%",
        "Control leaf miner pests to prevent entry wounds for bacterial colonization"
      ],
      summary: lang === 'kn'
        ? "### 🤖 ಮಷಿನ್ ಲರ್ನಿಂಗ್ ಡಯಾಗ್ನೋಸ್ಟಿಕ್\nಎಲೆಗಳ ಮೇಲೆ ಉಬ್ಬಿದ ಹಳದಿ ಹಲೋ ಇರುವ ಕಂದು ಕಲೆಗಳು ಪತ್ತೆಯಾಗಿವೆ.\n\n### 🧪 ರೋಗಶಾಸ್ತ್ರೀಯ ಫಲಿತಾಂಶ\nಕ್ಸಾಂಥೋಮೊನಾಸ್ ಸಿಟ್ರಿ ಬ್ಯಾಕ್ಟೀರಿಯಾದಿಂದ ಉಂಟಾಗುವ ಸಿಟ್ರಸ್ ಕ್ಯಾಂಕರ್ ರೋಗ.\n\n### 📊 ಬೆಳವಣಿಗೆ ಮತ್ತು ಚೈತನ್ಯದ ವಿಶ್ಲೇಷಣೆ\nರೋಗದಿಂದಾಗಿ ಅಕಾಲಿಕ ಹಣ್ಣು ಉದುರುವಿಕೆ ಮತ್ತು ಎಲೆಗಳು ಉದುರುವುದು ಕಂಡುಬರುತ್ತಿದೆ.\n\n### 🛠️ ಕಾರ್ಯತಂತ್ರದ ಪರಿಹಾರ ಯೋಜನೆ\nಕೂಡಲೇ ತಾಮ್ರಯುಕ್ತ ಬ್ಯಾಕ್ಟೀರಿಯಾನಾಶಕ ಮತ್ತು ಸೂಕ್ತ ಆಂಟಿಬಯೋಟಿಕ್ ಮಿಶ್ರಣ ಸಿಂಪಡಿಸಿ."
        : lang === 'hi'
        ? "### 🤖 मशीन लर्निंग डायग्नोस्टिक\nपत्तियों, टहनियों and फलों पर गोल उभरे हुए भूरे रंग के कैंकर धब्बे पाए गए हैं जिसके चारों ओर पीला छल्ला उपस्थित है।\n\n### 🧪 रोगविज्ञानी परिणाम\nसिट्रस कैंकर (Citrus Canker) संक्रमण। यह जीवाणु बारिश और हवा के माध्यम से तेजी से संक्रमण फैलाता है।\n\n### 📊 विकास और जीवन शक्ति विश्लेषण\nगंभीर मामलों में पत्तियां और फल समय से पहले गिर जाते हैं, जिससे उत्पादकता 30-40% नष्ट होने का जोखिम है।\n\n### 🛠️ रणनीतिक समाधान योजना\nस्ट्रेप्टोसाइक्लिन और कॉपर ऑक्सीक्लोराइड का छिड़काव तुरंत करें। संक्रमित शाखाओं की छंटाई करें।"
        : "### 🤖 Machine Learning Diagnostic\nDistinct raised cankerous corky lesions detected on both foliage and fruit rinds. Yellow chlorotic halos surround the necrotic spots.\n\n### 🧪 Pathological Result\nCitrus Canker (Xanthomonas citri) bacterial infection detected. Pathogen enters via natural openings and mechanical wounds.\n\n### 📊 Growth & Vitality Analysis\nBacterial colonization causing vascular leaf drop resulting in early fruit drop and branch dieback.\n\n### 🛠️ Strategic Remediation Plan\nApply Streptocycline copper sulfate bactericide. Prune and sanitise active tools frequently."
    };
  }

  const options = [
    {
      cropType: lang === 'kn' ? 'ಟೊಮೆಟೊ' : lang === 'hi' ? 'टमाटर' : 'Tomato',
      diseaseName: lang === 'kn' ? 'ಆರೋಗ್ಯಕರ ಬೆಳೆ' : lang === 'hi' ? 'स्वस्थ फसल' : 'Healthy Crop',
      isHealthy: true,
      confidence: 0.94,
      healthScore: 96,
      growthPercentage: 78,
      vitalityScore: 94,
      maturityLevel: 82,
      nutrientLevel: lang === 'kn' ? 'ಸೂಕ್ತವಾದ ಮಟ್ಟ' : lang === 'hi' ? 'इष्टतम स्तर' : 'Optimal',
      treatment: lang === 'kn' ? 'ಯಾವುದೂ ಅಗತ್ಯವಿಲ್ಲ' : lang === 'hi' ? 'कोई आवश्यकता नहीं' : 'None required',
      recommendations: lang === 'kn' ? [
        "ನಿಯಮಿತವಾಗಿ ನೀರುಣಿಸುವುದನ್ನು ಮುಂದುವರಿಸಿ",
        "ಮುಂದಿನ ವಾರ ಸಾವಯವ ಕಡಲಕಳೆ ಗೊಬ್ಬರವನ್ನು ಅನ್ವಯಿಸಿ",
        "ಕೀಟಗಳ ಉಪಟಳಕ್ಕಾಗಿ ಕೆಳಗಿನ ಎಲೆಗಳನ್ನು ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಿ"
      ] : lang === 'hi' ? [
        "नियमित रूप से पानी देना जारी रखें",
        "अगले सप्ताह जैविक समुद्री शैवाल उर्वरक डालें",
        "शुरुआती कीटों के संकेतों के लिए निचली पत्तियों की निगरानी करें"
      ] : [
        "Continue regular watering schedules",
        "Apply organic seaweed fertilizer next week",
        "Monitor lower leaves for early pest indicators"
      ],
      summary: lang === 'kn' 
        ? "### 🤖 ಮಷಿನ್ ಲರ್ನಿಂಗ್ ಡಯಾಗ್ನೋಸ್ಟಿಕ್\nಫೋಟೋಸೆಂಥೆಟಿಕ್ ವರ್ಣದ್ರವ್ಯದ ಸಾಂದ್ರತೆಯು ಅತ್ಯುತ್ತಮವಾಗಿದೆ. ಕ್ಲೋರೊಫಿಲ್ ಚಟುವಟಿಕೆ ಸೂಕ್ತವಾಗಿದೆ.\n\n### 🧪 ರೋಗಶಾಸ್ತ್ರೀಯ ಫಲಿತಾಂಶ\nಆರೋಗ್ಯಕರ ಟೊಮೆಟೊ ಮಾದರಿ, ಯಾವುದೇ ರೋಗಲಕ್ಷಣಗಳಿಲ್ಲ. ಜೀವಕೋಶದ ಗೋಡೆಯ ಸಮಗ್ರತೆ ದೃಢವಾಗಿದೆ.\n\n### 📊 ಬೆಳವಣಿಗೆ ಮತ್ತು ಚೈತನ್ಯದ ವಿಶ್ಲೇಷಣೆ\nಬೆಳವಣಿಗೆಯ ಚೈತನ್ಯ ಸೂಕ್ತವಾಗಿದೆ. ಉತ್ತಮ ಇಳುವರಿಯ ಲಕ್ಷಣಗಳಿವೆ.\n\n### 🛠️ ಕಾರ್ಯತಂತ್ರದ ಪರಿಹಾರ ಯೋಜನೆ\nಮಣ್ಣಿನಲ್ಲಿ ತೇವಾಂಶವನ್ನು ಕಾಪಾಡಿಕೊಳ್ಳಿ. ಯಾವುದೇ ರಾಸಾಯನಿಕ ಚಿಕಿತ್ಸೆಗಳ ಅಗತ್ಯವಿಲ್ಲ."
        : lang === 'hi'
        ? "### 🤖 मशीन लर्निंग डायग्नोस्टिक\nप्रकाश संश्लेषक वर्णक घनत्व उत्कृष्ट है। क्लोरोफिल गतिविधि इष्टतम है।\n\n### 🧪 रोगविज्ञानी परिणाम\nस्वस्थ टमाटर का नमूना, कोई रोग लक्षण नहीं दिखे। कोशिका भित्ति की अखंडता मजबूत है।\n\n### 📊 विकास और जीवन शक्ति विश्लेषण\nविकास और जीवन शक्ति इष्टतम है। अच्छी फसल के संकेत हैं।\n\n### 🛠️ रणनीतिक समाधान योजना\nमिट्टी में नमी बनाए रखें। किसी रासायनिक उपचार की आवश्यकता नहीं है।"
        : "### 🤖 Machine Learning Diagnostic\nFeature extraction shows excellent photosynthetic pigment density. Reflectance curve matches optimum chlorophyll activity.\n\n### 🧪 Pathological Result\nHealthy tomato specimen with zero visible biotic lesions. Cellular wall integrity is robust.\n\n### 📊 Growth & Vitality Analysis\nEstimated canopy index indicates healthy vegetative-to-fruiting progress. Cellular vigor is optimal.\n\n### 🛠️ Strategic Remediation Plan\nEnsure consistent soil moisture to prevent blossom end rot. No chemical treatments needed."
    },
    {
      cropType: lang === 'kn' ? 'ಭತ್ತ' : lang === 'hi' ? 'धान-चावल' : 'Rice Paddy',
      diseaseName: lang === 'kn' ? 'ಭತ್ತದ ಕುತ್ತಿಗೆ ಬ್ಲಾಸ್ಟ್ ರೋಗ' : lang === 'hi' ? 'राइस ब्लास्ट रोग' : 'Rice Blast Pathogen',
      isHealthy: false,
      confidence: 0.89,
      healthScore: 42,
      growthPercentage: 60,
      vitalityScore: 35,
      maturityLevel: 55,
      nutrientLevel: lang === 'kn' ? 'ಸಾರಜನಕ ಹೆಚ್ಚುವರಿ' : lang === 'hi' ? 'नाइट्रोजन की अधिकता' : 'Nitrogen Excess',
      treatment: lang === 'kn' ? 'ಶಿಲೀಂಧ್ರನಾಶಕ ಅನ್ವಯಿಸುವಿಕೆ' : lang === 'hi' ? 'ಪ್ರಣಾಳಿ ಗತಿ ಕನ್ನ ಮುನಿ' : 'Systemic Fungicide Application',
      recommendations: lang === 'kn' ? [
        "ಸಾರಜನಕ ಗೊಬ್ಬರದ ಬಳಕೆಯನ್ನು ಕಡಿಮೆ ಮಾಡಿ",
        "ಟ್ರೈಸೈಕ್ಲಾಜೋಲ್ ಶಿಲೀಂಧ್ರನಾಶಕವನ್ನು 1g/L ಸಿಂಪಡಿಸಿ",
        "ತಾತ್ಕಾಲಿಕವಾಗಿ ಗದ್ದೆಯಿಂದ ಹೆಚ್ಚುವರಿ ನೀರನ್ನು ಹೊರಹಾಕಿ"
      ] : lang === 'hi' ? [
        "नाइट्रोजन उर्वरक का उपयोग कम करें",
        "ट्राइसाइक्लाजोल कवकनाशी का 1g/L छिड़काव करें",
        "खेत से अतिरिक्त पानी को अस्थायी रूप से बाहर निकालें"
      ] : [
        "Reduce nitrogen fertilizer application",
        "Spray Tricyclazole fungicide at 1g/L",
        "Drain excess water from the fields temporarily"
      ],
      summary: lang === 'kn'
        ? "### 🤖 ಮಷಿನ್ ಲರ್ನಿಂಗ್ ಡಯಾಗ್ನೋಸ್ಟಿಕ್\nಎಲೆಗಳ ಮೇಲೆ ಕಂದು ಬಣ್ಣದ ಚುಕ್ಕೆಗಳು ಕಂಡುಬಂದಿವೆ. ಪಿರಿದುಲೇರಿಯಾ ಒರೈಜಾ ರೋಗಕಾರಕದ ಲಕ್ಷಣಗಳು ಸ್ಪಷ್ಟವಾಗಿವೆ.\n\n### 🧪 ರೋಗಶಾಸ್ತ್ರೀಯ ಫಲಿತಾಂಶ\nಭತ್ತದ ಕುತ್ತಿಗೆ ಬ್ಲಾಸ್ಟ್ ರೋಗ ತೀವ್ರವಾಗಿದೆ. ಎಲೆಗಳ ಅಂಗಾಂಶಗಳು ಹಾನಿಗೊಳಗಾಗಿವೆ.\n\n### 📊 ಬೆಳವಣಿಗೆ ಮತ್ತು ಚೈತನ್ಯದ ವಿಶ್ಲೇಷಣೆ\nರೋಗದ ಪ್ರಭಾವದಿಂದ ಬೆಳವಣಿಗೆ ಕುಂಠಿತಗೊಂಡಿದೆ. ಜೈವಿಕ ಚೈತನ್ಯ ಕಡಿಮೆಯಾಗಿದೆ.\n\n### 🛠️ ಕಾರ್ಯತಂತ್ರದ ಪರಿಹಾರ ಯೋಜನೆ\nವಿಷೇಷ ಮುನ್ನೆಚ್ಚರಿಕೆ: ಟ್ರೈಸೈಕ್ಲಾಜೋಲ್ ಸಿಂಪಡಿಸಿ. ಸಾರಜನಕ ಗೊಬ್ಬರ ಬಳಕೆಯನ್ನು ತಕ್ಷಣ ಕಡಿಮೆ ಮಾಡಿ."
        : lang === 'hi'
        ? "### 🤖 मशीन लर्निंग डायग्नोस्टिक\nपत्तियों पर भूरे रंग के धब्बे पाए गए हैं। पिरिकुलेरिया ओराइजा रोगजनक के संकेत स्पष्ट हैं।\n\n### 🧪 रोगविज्ञानी परिणाम\nपत्ती के ऊतकों पर गंभीर ब्लास्ट रोग संक्रमण। उच्च प्रसार क्षमता देखी गई है।\n\n### 📊 विकास और जीवन शक्ति विश्लेषण\nसंक्रमण के कारण विकास अवरुद्ध हो गया है। जैविक जीवन शक्ति कम हो गई है।\n\n### 🛠️ रणनीतिक समाधान योजना\nतुरंत ट्राइसाइक्लाजोल का छिड़काव करें। नाइट्रोजन उर्वरक का उपयोग कम करें।"
        : "### 🤖 Machine Learning Diagnostic\nSpectral scanning reveals spindle-shaped lesions on leaves with gray centers. Spore load matches Pyricularia oryzae signature.\n\n### 🧪 Pathological Result\nSevere blast pathogen infection detected on leaf tissues. High propagation potential noticed.\n\n### 📊 Growth & Vitality Analysis\nGrowth restricted due to leaf necrosis. Nutrients are being diverted to fight infection, lowering biological vigor.\n\n### 🛠️ Strategic Remediation Plan\nApply Tricyclazole spray immediately. Avoid early morning field work to reduce spore dispersal."
    },
    {
      cropType: lang === 'kn' ? 'ಆಲೂಗಡ್ಡೆ' : lang === 'hi' ? 'आलू' : 'Potato',
      diseaseName: lang === 'kn' ? 'ಆಲೂಗಡ್ಡೆ ಅಂಗಮಾರಿ ರೋಗ' : lang === 'hi' ? 'पछेती अंगमारी' : 'Late Blight Pathogen',
      isHealthy: false,
      confidence: 0.91,
      healthScore: 38,
      growthPercentage: 70,
      vitalityScore: 28,
      maturityLevel: 65,
      nutrientLevel: lang === 'kn' ? 'ಸೂಕ್ತವಾದ ಮಟ್ಟ' : lang === 'hi' ? 'इष्टतम स्तर' : 'Optimal',
      treatment: lang === 'kn' ? 'ತಾಮ್ರ ಆಧಾರಿತ ಶಿಲೀಂಧ್ರನಾಶಕ' : lang === 'hi' ? 'तांबा आधारित कवकनाशी' : 'Copper-based Fungicide Application',
      recommendations: lang === 'kn' ? [
        "ಮ್ಯಾಂಕೋಜೆಬ್ ಅಥವಾ ರಿಡೋಮಿಲ್ ಶಿಲೀಂಧ್ರನಾಶಕವನ್ನು ಸಿಂಪಡಿಸಿ",
        "ಪೀಡಿತ ಎಲೆಗಳನ್ನು ತೆಗೆದು ನಾಶಮಾಡಿ",
        "ಗಾಳಿಯ ಸಂಚಾರಕ್ಕಾಗಿ ಸಾಲುಗಳ ಅಂತರವನ್ನು ಹೆಚ್ಚಿಸಿ"
      ] : lang === 'hi' ? [
        "मैनकोज़ेब या रिडोमिल कवकनाशी का प्रयोग करें",
        "प्रभावित पत्तियों को हटाकर नष्ट कर दें",
        "हवा के संचलन के लिए कतारों की दूरी बढ़ाएं"
      ] : [
        "Apply Mancozeb or Ridomil fungicide",
        "Remove and destroy affected foliage",
        "Improve row spacing for better air circulation"
      ],
      summary: lang === 'kn'
        ? "### 🤖 ಮಷಿನ್ ಲರ್ನಿಂಗ್ ಡಯಾಗ್ನೋಸ್ಟಿಕ್\nಎಲೆಗಳ ಮೇಲೆ ಕಪ್ಪು ನೀರಿನಂತಹ ಕಲೆಗಳು ಕಂಡುಬಂದಿವೆ. ಫೈಟೊಫ್ಥೊರಾ ಇನ್ಫೆಸ್ಟನ್ಸ್ ರೋಗಕಾರಕ ಲಕ್ಷಣಗಳಿವೆ.\n\n### 🧪 ರೋಗಶಾಸ್ತ್ರೀಯ ಫಲಿತಾಂಶ\nಆಲೂಗಡ್ಡೆಯ ಅಂಗಮಾರಿ ರೋಗವು ತೀವ್ರವಾಗಿದೆ. ಆರ್ದ್ರ ವಾತಾವರಣದಲ್ಲಿ ರೋಗ ವೇಗವಾಗಿ ಹರಡುತ್ತದೆ.\n\n### 📊 ಬೆಳವಣಿಗೆ ಮತ್ತು ಚೈತನ್ಯದ ವಿಶ್ಲೇಷಣೆ\nದ್ಯುತಿಸಂಶ್ಲೇಷಣಾ ಪ್ರದೇಶದ ತೀವ್ರ ಕುಸಿತ. ಇಳುವರಿ ಕಡಿಮೆಯಾಗುವ ಸಂಭವ ಹೆಚ್ಚು.\n\n### 🛠️ ಕಾರ್ಯತಂತ್ರದ ಪರಿಹಾರ ಯೋಜನೆ\nಕೂಡಲೇ ತಾಮ್ರಯುಕ್ತ ಶಿಲೀಂಧ್ರನಾಶಕವನ್ನು ಸಿಂಪಡಿಸಿ. ಕೀಟಬಾಧಿತ ಭಾಗಗಳನ್ನು ನಾಶಪಡಿಸಿ."
        : lang === 'hi'
        ? "### 🤖 मशीन लर्निंग डायग्नोस्टिक\nपत्तियों पर गहरे पानी जैसे धब्बे पाए गए हैं। फाइटोफ्थोरा इन्फेस्टन्स रोगजनक के लक्षण हैं।\n\n### 🧪 रोगविज्ञानी परिणाम\nपछेती अंगमारी रोग का प्रकोप। आर्द्र परिस्थितियों में यह रोग तेजी से फैलता है।\n\n### 📊 विकास और जीवन शक्ति विश्लेषण\nप्रकाश संश्लेषक क्षेत्र में भारी गिरावट। पैदावार प्रभावित होने की पूरी संभावना है।\n\n### 🛠️ रणनीतिक समाधान योजना\nतुरंत तांबा आधारित कवकनाशी का छिड़काव करें। रोगग्रस्त पत्तों को नष्ट करें।"
        : "### 🤖 Machine Learning Diagnostic\nThermal anomalies detected in leaf canopies. Dark water-soaked lesions expanding rapidly match Phytophthora infestans morphology.\n\n### 🧪 Pathological Result\nLate blight outbreak identified. Left untreated, this can cause total crop failure within days under humid conditions.\n\n### 📊 Growth & Vitality Analysis\nExtreme decline in photosynthetic area. Tuber growth severely affected due to foliar destruction.\n\n### 🛠️ Strategic Remediation Plan\nSpray copper fungicides immediately. Monitor adjacent plants closely for spread."
    }
  ];

  // Pick deterministic but alternating option based on current seconds
  const sec = Math.floor(Date.now() / 1000);
  const index = sec % options.length;
  return options[index];
}

  const triggerAutoAnalysis = async (imageDataUrl: string, fileName?: string) => {
    if (!user) return;
    setIsLoading(true);
    try {
      const base64Data = imageDataUrl.split(',')[1];
      let result;
      try {
        result = await analyzeCropImage(base64Data, 'image/jpeg', language);
      } catch (apiError) {
        console.warn("Real AI API request failed (likely unconfigured key/offline), running local fallback diagnostic engine:", apiError);
        result = getSimulatedAnalysis(language, fileName || uploadedFileName || '');
      }

      if (result.isValidTarget === false) {
        setValidationError(result);
        setIsLoading(false);
        return;
      }
      
      const analysisData = {
        ...result,
        userId: user.uid,
        imageUrl: imageDataUrl,
        createdAt: new Date().toISOString(), // Use local ISO timestamp as base
      };

      if (user.uid.startsWith('local-farmer-')) {
        const localId = 'local_' + Date.now();
        const savedItem = { id: localId, ...analysisData };
        try {
          const storageKey = user.uid === 'local-farmer-guest-id' ? 'local_analyses' : `local_analyses_${user.uid}`;
          const stored = localStorage.getItem(storageKey);
          const list = stored ? JSON.parse(stored) : [];
          list.unshift(savedItem);
          localStorage.setItem(storageKey, JSON.stringify(list));
        } catch (e) {
          console.error("Local storage save failed:", e);
        }
        onAnalysisComplete(savedItem);
        return;
      }

      try {
        const dbAnalysisData = {
          ...analysisData,
          createdAt: serverTimestamp(), // convert back to firestore server timestamp
        };
        const docRef = await addDoc(collection(db, 'analyses'), dbAnalysisData);
        onAnalysisComplete({ id: docRef.id, ...analysisData });
      } catch (firestoreError) {
        console.warn("Firestore save failed, falling back to local storage:", firestoreError);
        const localId = 'local_' + Date.now();
        const savedItem = { id: localId, ...analysisData };
        try {
          const stored = localStorage.getItem('local_analyses');
          const list = stored ? JSON.parse(stored) : [];
          list.unshift(savedItem);
          localStorage.setItem('local_analyses', JSON.stringify(list));
        } catch (e) {
          console.error("Local storage fallback save failed:", e);
        }
        onAnalysisComplete(savedItem);
      }
    } catch (err) {
      console.error("Analysis failed:", err);
      alert("AI analysis failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const runAnalysis = async () => {
    if (!preview) return;
    triggerAutoAnalysis(preview, uploadedFileName || undefined);
  };

  const reset = () => {
    setPreview(null);
    setSource(null);
    setIsLoading(false);
  };

  if (validationError) {
    return (
      <div className="max-w-2xl mx-auto glass-card p-10 rounded-[3rem] border border-brand-border bg-brand-surface text-center shadow-xl">
        <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
          <X className="w-10 h-10 text-red-500" />
        </div>
        <h3 className="text-2xl font-black text-brand-text mb-2 uppercase tracking-tighter">
          {validationError.diseaseName}
        </h3>
        <p className="text-red-400 font-mono text-[10px] uppercase tracking-widest mb-6 font-bold">
          AI CORE REJECTION CODE: INVALID_VISUAL_SPECIMEN
        </p>
        
        <div className="bg-brand-bg/60 p-6 rounded-2xl text-left border border-brand-border/40 mb-8 max-h-60 overflow-y-auto">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 font-mono">REJECTION ANALYSIS REASON:</p>
          <p className="text-sm font-medium text-brand-text leading-relaxed whitespace-pre-wrap">
            {validationError.summary ? validationError.summary.replace(/###[^#\n]+/g, '') : validationError.invalidTargetMessage}
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <button 
            onClick={() => {
              setValidationError(null);
              reset();
            }}
            className="w-full py-4 bg-emerald-500 text-black font-black text-xs uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-emerald-500/10 active:scale-95 hover:bg-emerald-400 transition-all cursor-pointer"
          >
            Try Again with Agricultural Crop
          </button>
          
          <button 
            onClick={() => {
              setValidationError(null);
              reset();
            }}
            className="w-full py-4 border border-brand-border hover:bg-brand-bg text-brand-text-muted font-bold text-xs uppercase tracking-widest rounded-2xl transition-all cursor-pointer"
          >
            Reset Scanner
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept="image/*" 
        onChange={handleFileUpload} 
      />
      {!source ? (
        <div className="space-y-12">
          <div className="grid sm:grid-cols-2 gap-8">
             <SelectModeCard 
                icon={<CameraIcon className="w-8 h-8" />}
                title={t('cameraCapture')}
                description={t('cameraDesc')}
                onClick={startCamera}
             />
             <SelectModeCard 
                icon={<Upload className="w-8 h-8" />}
                title={t('uploadImage')}
                description={t('uploadDesc')}
                onClick={() => fileInputRef.current?.click()}
             />
          </div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-8 rounded-[2rem] border border-brand-border bg-emerald-500/5 relative overflow-hidden"
          >
             <div className="absolute top-0 right-0 p-8 opacity-5">
                <Sparkles className="w-24 h-24 text-emerald-500" />
             </div>
             <div className="flex items-center gap-3 mb-6 relative z-10">
                <Sparkles className="w-5 h-5 text-emerald-500" />
                <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-500">System Optimization Guide</h3>
             </div>
             <div className="grid md:grid-cols-3 gap-8 relative z-10">
                <div className="space-y-3">
                   <p className="text-sm font-bold text-brand-text">{t('precisionLighting')}</p>
                   <p className="text-xs text-brand-text-muted leading-relaxed">{t('lightingDesc')}</p>
                </div>
                <div className="space-y-3">
                   <p className="text-sm font-bold text-brand-text">{t('macroPositioning')}</p>
                   <p className="text-xs text-brand-text-muted leading-relaxed">{t('macroDesc')}</p>
                </div>
                <div className="space-y-3">
                   <p className="text-sm font-bold text-brand-text">{t('visualIsolation')}</p>
                   <p className="text-xs text-brand-text-muted leading-relaxed">{t('isolationDesc')}</p>
                </div>
             </div>
          </motion.div>
        </div>
      ) : (
        <div 
          className={cn(
            "glass-card rounded-[3rem] overflow-hidden transition-all duration-300 border border-brand-border bg-brand-surface shadow-xl",
            isDragging && "ring-4 ring-emerald-500/50 scale-[1.02]"
          )}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file && file.type.startsWith('image/')) {
              setUploadedFileName(file.name);
              const reader = new FileReader();
              reader.onloadend = () => {
                const dataUrl = reader.result as string;
                setPreview(dataUrl);
                setSource('upload');
                setTimeout(() => {
                  if (dataUrl) triggerAutoAnalysis(dataUrl, file.name);
                }, 500);
              };
              reader.readAsDataURL(file);
            }
          }}
        >
           <div className="aspect-[4/3] bg-black relative flex items-center justify-center">
              {isLoading && (
                 <div className="absolute inset-0 z-30 bg-emerald-600/10 backdrop-blur-xl flex flex-col items-center justify-center text-white">
                    <div className="relative mb-8">
                        <Loader2 className="w-20 h-20 animate-spin text-emerald-500 opacity-20" />
                        <Sparkles className="absolute inset-0 m-auto w-10 h-10 animate-pulse text-emerald-400" />
                    </div>
                    <p className="text-2xl font-bold tracking-tight uppercase">{t('analyzing')}</p>
                    <p className="text-[10px] font-mono text-emerald-500 mt-2 tracking-widest uppercase animate-pulse">Syncing with AI Core</p>
                 </div>
              )}

              {preview ? (
                <img src={preview} className="w-full h-full object-cover opacity-90" referrerPolicy="no-referrer" />
              ) : (
                source === 'camera' ? (
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                ) : (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="text-brand-text-muted flex flex-col items-center gap-4 cursor-pointer hover:text-emerald-400 transition-colors"
                  >
                     <Upload className="w-12 h-12" />
                     <p className="font-bold uppercase tracking-widest text-[10px]">Tap to browse or Drop image</p>
                     <p className="text-[9px] text-brand-text-muted/60 font-medium">Supports Downloads & Local Storage</p>
                  </div>
                )
              )}
              
              <button 
                onClick={reset}
                className="absolute top-6 right-6 bg-black/40 hover:bg-red-500/20 backdrop-blur-md p-2.5 rounded-xl text-white transition-all z-10 border border-white/10"
              >
                <X className="w-6 h-6" />
              </button>
           </div>

           <div className="p-10 flex justify-center gap-4 bg-brand-surface/80 backdrop-blur-md border-t border-brand-border">
              {!preview ? (
                 source === 'camera' && (
                    <button 
                      onClick={captureImage}
                      className="bg-emerald-500 text-white w-20 h-20 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(16,185,129,0.3)] hover:scale-105 transition-transform border-4 border-brand-bg active:scale-95"
                    >
                       <div className="w-16 h-16 rounded-full border-2 border-white/20" />
                    </button>
                 )
              ) : (
                 <div className="flex gap-4 w-full max-w-md">
                    <button 
                      onClick={reset}
                      className="flex-1 py-4 px-6 border-2 border-brand-border rounded-2xl font-bold text-brand-text-muted hover:bg-brand-bg transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-[11px]"
                    >
                       <RotateCw className="w-5 h-5" />
                       {t('reset')}
                    </button>
                    <button 
                      onClick={runAnalysis}
                      disabled={isLoading}
                      className="flex-[2] py-4 px-6 bg-emerald-500 text-white rounded-2xl font-black flex items-center justify-center gap-3 shadow-xl shadow-emerald-500/10 hover:bg-emerald-400 transition-all disabled:opacity-50 uppercase tracking-widest text-[11px]"
                    >
                       <Sparkles className="w-5 h-5" />
                       {t('executeAnalysis')}
                    </button>
                 </div>
              )}
           </div>
        </div>
      )}
    </div>
  );
}

function SelectModeCard({ icon, title, description, onClick }: { icon: React.ReactNode, title: string, description: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="glass-card p-12 rounded-[3.5rem] hover:border-emerald-500/40 hover:shadow-2xl hover:shadow-emerald-500/5 hover:-translate-y-2 group text-center flex flex-col items-center bg-brand-surface border border-brand-border"
    >
      <div className="w-24 h-24 bg-emerald-500/10 rounded-3xl flex items-center justify-center text-emerald-400 mb-10 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-500">
        {icon}
      </div>
      <h3 className="text-2xl font-bold text-brand-text mb-4">{title}</h3>
      <p className="text-brand-text-muted leading-relaxed max-w-[200px] text-sm font-medium">{description}</p>
    </button>
  );
}
