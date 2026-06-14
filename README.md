# AgroPulse AI: Smart Crop Health Monitoring & Yield Prediction

AgroPulse AI is a comprehensive agricultural technology platform designed to empower farmers with cutting-edge artificial intelligence. By leveraging computer vision and advanced data analytics, AgroPulse helps detect crop diseases, evaluate plant health, and predict yields with precision.

## 🌟 Key Features

- **AI Disease Detection**: Snap a photo or upload an image to identify over 120 varieties of crop diseases instantly.
- **360° Health Metrics**: Get a detailed breakdown of leaf health, nutrient deficiencies, and growth stages.
- **Yield Forecasting**: AI-driven predictions for expected harvest quality and quantity.
- **Expert Recommendations**: Receive tailored organic and chemical treatment suggestions, fertilization plans, and prevention strategies.
- **Cloud Analytics Dashboard**: Track your farm's health trends over time with visual data representation.
- **Secure Farmer Portals**: Protect your data with enterprise-grade security and authentication.

## 🚀 Tech Stack

- **Frontend**: React, Vite, Tailwind CSS, Framer Motion
- **Backend**: Node.js, Express.js
- **Database**: Firebase Firestore (NoSQL)
- **AI Engine**: Google Gemini Pro Vision (via @google/genai)
- **Auth**: Firebase Authentication (Google OAuth)

## 🛠️ Installation & Setup

1. **Environment Variables**:
   Ensure `GEMINI_API_KEY` is set in your environment or `.env` file.
   
2. **Deploying Rules**:
   The application uses Firebase Security Rules. Ensure they are deployed via `deploy_firebase`.

3. **Running the App**:
   ```bash
   npm install
   npm run dev
   ```

## 📈 Future Roadmap

- [ ] Multi-language support for rural accessibility.
- [ ] Offline-first sync for remote field usage.
- [ ] Integration with IoT soil moisture sensors.
- [ ] Marketplace for suggested fertilizers and pesticides.

---
Built with ❤️ for the future of sustainable agriculture.
