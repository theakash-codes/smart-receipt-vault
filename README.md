# Smart Receipt Vault

Smart Receipt Vault is an AI-powered receipt management and warranty tracking web application built using React, Firebase, and Gemini AI. The application allows users to securely upload receipts, extract receipt details using OCR and AI, track warranties, manage expenses, and view analytics through an interactive dashboard.

## 🚀 Features
- Google Authentication with Firebase
- AI-powered receipt scanning and OCR extraction
- Gemini AI receipt data analysis
- Automatic warranty tracking
- Firestore cloud storage
- Expense analytics dashboard
- Email notifications and reminders
- Responsive modern UI

## 🛠️ Tech Stack
- React + TypeScript
- Vite
- Firebase Authentication
- Firestore Database
- Gemini AI API
- OCR Text Extraction
- Tailwind CSS
- Recharts

## ⚙️ Environment Variables
Create a `.env` file in the root directory:

```env
VITE_GEMINI_API_KEY=your_gemini_api_key
VITE_EMAILJS_SERVICE_ID=your_service_id
VITE_EMAILJS_TEMPLATE_ID=your_template_id
VITE_EMAILJS_PUBLIC_KEY=your_public_key

🔥 Firebase Setup
Create a Firebase project
Enable Google Authentication
Enable Firestore Database
Configure Firebase Hosting
Add localhost and deployed domains to Authorized Domains
Replace Firebase config inside src/lib/firebase.ts
▶️ Run Locally
npm install
npm run dev
🌐 Deployment
npm run build
firebase deploy
📊 Dashboard Features
Expense tracking
Category analytics
Warranty reminders
AI-generated insights
Purchase history
🔒 Security
Firebase Authentication
Firestore security rules
Environment variable protection
Secure API handling
👨‍💻 Author

Akash Jyothibabu

GitHub: https://github.com/theakash-codes
