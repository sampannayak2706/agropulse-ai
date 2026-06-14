import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

// Load environment variables from .env file
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Set higher limits so base64 image uploads don't crash Express
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  // API health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Secure full-stack Gemini API endpoint to make running locally direct, secure, and robust
  app.post("/api/analyze", async (req, res) => {
    try {
      const { base64Image, mimeType, language } = req.body;

      if (!base64Image || !mimeType) {
        return res.status(400).json({ error: "Missing base64Image or mimeType in request body." });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        console.error("GEMINI_API_KEY environment variable is not defined on the server.");
        return res.status(500).json({ 
          error: "GEMINI_API_KEY is missing on the server. Please define GEMINI_API_KEY inside your local .env file in the root directory (e.g. GEMINI_API_KEY=AIzaSy...)." 
        });
      }

      // Initialize SDK dynamically/lazily
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
      const currentLanguage = language || "en";

      const prompt = `You are a Senior Machine Learning Engineer and Plant Pathologist.
  
  CROP CLASSIFICATION & TARGET PRE-CHECK RULES:
  - Check if the image contains any edible agricultural crops, fruits, vegetables, cereal grains, horticultures, agricultural leaves, or plant-associated food items.
  - SENSITIVE HAND/HUMAN TOLERANCE (CRITICAL): In real farming photography, people/farmers often hold a piece of fruit, leaf, or plant stem in their HAND or fingers. If any crop/fruit/plant/leaf is present, you MUST prioritize the crop/fruit/plant/leaf! Identify the proper name of the crop/fruit (e.g. "Mango", "Banana", "Tomato", "Apple") and run the normal diagnostic. Set 'isValidTarget' to true. DO NOT falsely classify or reject it as human/invalid just because a hand, finger, arm, body, or face is holding or appearing next to the crop!
  - ANIMAL, ONLY HUMAN, & ONLY NON-CROP EXCLUSION: If the image contains ONLY humans, human faces, pets, wild animals, or general non-crop objects (with ABSOLUTELY NO crops, fruits, vegetables, or agricultural plants), then you MUST set 'isValidTarget' to false.
  - REJECTION VALUE RULES: If 'isValidTarget' is false, you must populate:
    1. 'isValidTarget': false
    2. 'cropType': "INVALID"
    3. 'diseaseName': "object error"
    4. 'invalidTargetMessage': "object error"
    5. 'summary': "object error"
    6. All other numerical fields (confidence, healthScore, growthPercentage, vitalityScore, maturityLevel) must be 0, isHealthy must be false, nutrientLevel: "N/A", treatment: "object error", and recommendations must be an empty array [].

  CRITICAL: Respond in ${currentLanguage === 'kn' ? 'Kannada' : currentLanguage === 'hi' ? 'Hindi' : 'English'}.
  All fields including 'summary', 'treatment', 'recommendations', and 'invalidTargetMessage' MUST be in ${currentLanguage === 'kn' ? 'Kannada' : currentLanguage === 'hi' ? 'Hindi' : 'English'}.
  The 'cropType' should also be in ${currentLanguage === 'kn' ? 'Kannada' : currentLanguage === 'hi' ? 'Hindi' : 'English'}.
  The 'diseaseName' should be in ${currentLanguage === 'kn' ? 'Kannada' : currentLanguage === 'hi' ? 'Hindi' : 'English'}.
  The 'isHealthy' field MUST be true if the crop is healthy, false otherwise.

  Analyze this crop specimen using a high-precision "Deep Neural Network" architecture (Synthetic TensorFlow/PyTorch Inference Model).

  DIAGNOSTIC PROTOCOL:
  1. FEATURE EXTRACTION: Identify species, cultivar, and morphological signatures.
  2. PATTERN RECOGNITION: Scan for biotics (fungal pathogens, bacteria, viral loads, insect vectors) and abiotics (nutrient deficiencies using spectral color analysis).
  3. ML INFERENCE: Calculate a health score based on synthetic training data for over 2,000 crop varieties.
  4. CONFIDENCE SCORING: Provide a high-precision probability using statistical Bayesian modeling.

  SPECIAL INSTRUCTIONS FOR GROWTH METRICS:
  - If diseased: Vitality score should be lower than health score. Growth percentage might be stunted.
  - If healthy: Vitality score should be near 100. Growth percentage should reflect natural lifecycle progress.
  - Always provide numerical values for maturityLevel (0-100).

  STRICT FORMATTING FOR 'summary' (PROFESSIONAL & NEAT):
  - Section 1: ### 🤖 Machine Learning Diagnostic
    (Provide a deep technical breakdown of the visual features detected by the neural network)
  - Section 2: ### 🧪 Pathological Result
    (The specific scientific diagnosis with categorical classification)
  - Section 3: ### 📊 Growth & Vitality Analysis
    (Explain the growth metrics and why they are at their current levels)
  - Section 4: ### 🛠️ Strategic Remediation Plan
    (Precise, step-by-step actions using modern agricultural practices)

  TONE: High-tech, scientific, authoritative, and extremely detailed. Use professional agricultural and ML terminology.
  
  Return the analysis in a strict JSON format following the schema provided.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: {
          parts: [
            { inlineData: { data: base64Image, mimeType } },
            { text: prompt }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              cropType: { type: Type.STRING, description: "Type of crop or fruit detected (or 'INVALID' if invalid target)" },
              diseaseName: { type: Type.STRING, description: "Name of the detected disease" },
              isHealthy: { type: Type.BOOLEAN, description: "Whether the crop is healthy" },
              confidence: { type: Type.NUMBER, description: "Confidence score between 0 and 1" },
              healthScore: { type: Type.NUMBER, description: "Overall health score between 0 and 100" },
              growthPercentage: { type: Type.NUMBER, description: "Estimated growth stage percentage 0-100" },
              vitalityScore: { type: Type.NUMBER, description: "Calculated biological vigor score 0-100" },
              maturityLevel: { type: Type.NUMBER, description: "Cellular maturity level 0-100" },
              nutrientLevel: { type: Type.STRING, description: "Detected nutrient level (e.g., Optimal, Deficient (N, P, or K), Toxic)" },
              treatment: { type: Type.STRING, description: "Recommended treatment or 'None required'" },
              recommendations: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "List of organic/chemical treatments and preventive measures"
              },
              summary: { type: Type.STRING, description: "Professional summary of the crop's condition or visual rejection description" },
              isValidTarget: { type: Type.BOOLEAN, description: "True if target is a valid agricultural crop, fruit, or vegetable; false if human/pet/houseplant" },
              invalidTargetMessage: { type: Type.STRING, description: "Message explaining rejection in requested language if isValidTarget is false, empty string otherwise" }
            },
            required: ["cropType", "diseaseName", "isHealthy", "confidence", "healthScore", "growthPercentage", "vitalityScore", "maturityLevel", "nutrientLevel", "treatment", "recommendations", "summary", "isValidTarget", "invalidTargetMessage"]
          }
        }
      });

      const text = response.text || "";
      const result = JSON.parse(text);
      return res.json(result);
    } catch (error) {
      console.error("Failed to process Gemini API request:", error);
      return res.status(500).json({ error: error instanceof Error ? error.message : "Internal API error" });
    }
  });

  // Example API route for crop history
  app.get("/api/crop/history", (req, res) => {
    res.json({ message: "Use direct Firestore queries from frontend for real-time capabilities." });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Bind to 0.0.0.0 for container accessibility, but display localhost for user browser friendliness
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`\n🚀 AgroPulse AI Backend Server successfully running locally!\n👉 Open in your browser: http://localhost:${PORT}\n`);
  });
}

startServer();
