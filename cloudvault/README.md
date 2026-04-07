# ☁️ CloudVault — AI-Powered Personal Cloud Storage

A production-ready, full-stack cloud storage system with deep AI integration.
Upload, organize, search, and interact with your files using natural language.

---

## ✨ Features

### 🗂️ File Management
- Upload images, PDFs, videos, audio, documents (up to 100MB)
- Create folders with custom colors, drag-to-organize
- Star, rename, move, share, trash/restore files
- Grid and list view with sort/filter
- Public share links with optional expiry
- Bulk delete/download

### 🤖 AI Features
| Feature | Technology |
|---------|-----------|
| **Semantic Search** | OpenAI embeddings + Pinecone vector DB |
| **Auto Tagging** | GPT-4o Vision for images, GPT-4o-mini for text |
| **OCR** | Tesseract.js (images) + pdf-parse (PDFs) |
| **Duplicate Detection** | SHA-256 file hashing |
| **AI Chat (RAG)** | GPT-4o-mini + context from your files |
| **AI Summarization** | GPT-4o-mini |
| **Image Editing** | Replicate AI (bg removal, upscale, style transfer) |

### 📊 Dashboard
- Storage usage with charts
- File type breakdown (pie chart)
- Upload activity (30-day area chart)
- AI suggestions (duplicates, large files)
- Recent files

### 🔐 Authentication
- Email/password registration & login
- Google OAuth 2.0
- JWT sessions (7-day expiry)

---

## 🧱 Tech Stack

```
Frontend          Backend           AI / Storage
─────────         ──────────        ────────────
React 18          Node.js 18        OpenAI API
TypeScript        Express 4         Pinecone (vectors)
Vite 5            MongoDB           Cloudinary
Tailwind CSS      Mongoose          Replicate AI
Zustand           Passport.js       Tesseract.js
React Query       JWT Auth          pdf-parse
Framer Motion     Multer
Recharts          Cloudinary SDK
```

---

## 📁 Project Structure

```
cloudvault/
├── package.json              ← Root: runs both client + server
├── .env.example              ← Copy to server/.env
├── scripts/
│   └── setup.js              ← Setup helper
│
├── server/                   ← Express API
│   ├── index.js              ← Entry point
│   ├── .env                  ← Your environment variables
│   ├── package.json
│   ├── config/
│   │   ├── database.js       ← MongoDB connection
│   │   ├── cloudinary.js     ← Cloudinary + Multer setup
│   │   ├── passport.js       ← JWT + Google OAuth
│   │   └── pinecone.js       ← Pinecone vector DB client
│   ├── models/
│   │   ├── User.js           ← User schema
│   │   ├── File.js           ← File schema (with AI fields)
│   │   ├── Folder.js         ← Folder schema
│   │   └── Chat.js           ← Chat session schema (RAG)
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── fileController.js
│   │   ├── folderController.js
│   │   ├── aiController.js
│   │   └── dashboardController.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── fileRoutes.js
│   │   ├── folderRoutes.js
│   │   ├── aiRoutes.js
│   │   ├── dashboardRoutes.js
│   │   └── shareRoutes.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── ai-services/
│   │   └── aiService.js      ← All AI logic (OpenAI, OCR, Replicate)
│   └── utils/
│       └── fileUtils.js
│
└── client/                   ← React + Vite frontend
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.js
    ├── index.html
    └── src/
        ├── App.tsx            ← Router
        ├── main.tsx
        ├── index.css          ← Tailwind + custom styles
        ├── types/index.ts     ← TypeScript types
        ├── store/index.ts     ← Zustand stores (auth, UI, files)
        ├── services/api.ts    ← Axios API layer
        ├── utils/helpers.ts   ← Utility functions
        ├── pages/
        │   ├── LoginPage.tsx
        │   ├── RegisterPage.tsx
        │   ├── DashboardPage.tsx
        │   ├── FilesPage.tsx
        │   ├── AISearchPage.tsx
        │   ├── AIChatPage.tsx
        │   ├── AIImageEditorPage.tsx
        │   ├── StarredPage.tsx
        │   ├── TrashPage.tsx
        │   ├── SettingsPage.tsx
        │   ├── SharedPage.tsx
        │   └── AuthCallbackPage.tsx
        └── components/
            ├── layout/
            │   ├── AppLayout.tsx
            │   ├── Sidebar.tsx
            │   └── Header.tsx
            └── files/
                ├── FileCard.tsx
                ├── FilePreview.tsx
                ├── UploadModal.tsx
                ├── NewFolderModal.tsx
                └── UploadProgress.tsx
```

---

## ⚡ Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or [Atlas free tier](https://www.mongodb.com/atlas))
- npm 9+

### 1. Clone / Extract the project
```bash
cd cloudvault
```

### 2. Install all dependencies
```bash
npm run install:all
```
This installs root, server, and client dependencies in one command.

### 3. Configure environment variables
```bash
# server/.env is pre-created with defaults
# Edit it with your actual API keys:
nano server/.env    # or code server/.env
```

**Minimum required (app runs without others, but with limited features):**
```env
MONGODB_URI=mongodb://localhost:27017/cloudvault
JWT_SECRET=any_random_32char_string_here_change_it
SESSION_SECRET=another_random_secret_here
```

### 4. Start MongoDB (if running locally)
```bash
# macOS (Homebrew)
brew services start mongodb-community

# Ubuntu/Debian
sudo systemctl start mongod

# Windows
net start MongoDB

# Or use Docker:
docker run -d -p 27017:27017 --name mongo mongo:7
```

### 5. Run the project
```bash
npm run dev
```

This starts both server (port 5000) and client (port 5173) concurrently.

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:5000 |
| Health Check | http://localhost:5000/health |

---

## 🔑 API Keys Setup (Optional but recommended)

### Cloudinary (File Storage)
1. Sign up free at [cloudinary.com](https://cloudinary.com)
2. Dashboard → Copy Cloud Name, API Key, API Secret
3. Add to `server/.env`

### OpenAI (AI Features)
1. Sign up at [platform.openai.com](https://platform.openai.com)
2. Create API key
3. Add `OPENAI_API_KEY=sk-...` to `server/.env`

### Pinecone (Semantic Search)
1. Sign up free at [pinecone.io](https://www.pinecone.io)
2. Create index: **Name:** `cloudvault-files`, **Dimensions:** `1536`, **Metric:** `cosine`
3. Copy API key and add to `server/.env`

### Replicate (AI Image Editing)
1. Sign up at [replicate.com](https://replicate.com)
2. Account → API Tokens → Create token
3. Add `REPLICATE_API_TOKEN=r8_...` to `server/.env`

### Google OAuth
1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create project → APIs & Services → Credentials
3. Create OAuth 2.0 Client ID (Web application)
4. Authorized redirect URIs: `http://localhost:5000/api/auth/google/callback`
5. Add Client ID and Secret to `server/.env`

---

## 📡 API Reference

### Authentication
```
POST /api/auth/register     { name, email, password }
POST /api/auth/login        { email, password }
GET  /api/auth/me           → current user
PUT  /api/auth/profile      { name, preferences }
PUT  /api/auth/password     { currentPassword, newPassword }
GET  /api/auth/google       → OAuth redirect
GET  /api/auth/google/callback
```

### Files
```
POST   /api/files/upload         multipart/form-data (files[], folderId?)
GET    /api/files                ?page=1&limit=20&fileType=image&folderId=&search=&starred=&trashed=
GET    /api/files/:id
PUT    /api/files/:id/rename     { name }
PUT    /api/files/:id/move       { folderId }
PUT    /api/files/:id/star
PUT    /api/files/:id/trash
PUT    /api/files/:id/tags       { tags: string[] }
POST   /api/files/:id/share      { expiresIn?: number (hours) }
DELETE /api/files/:id/share
DELETE /api/files/:id
DELETE /api/files/bulk           { fileIds: string[] }
```

### Folders
```
POST   /api/folders              { name, parentId?, color? }
GET    /api/folders              ?parentId=root
GET    /api/folders/:id/contents → { folders, files, breadcrumb }
PUT    /api/folders/:id          { name?, color?, icon? }
PUT    /api/folders/:id/star
PUT    /api/folders/:id/trash
DELETE /api/folders/:id
```

### AI
```
POST /api/ai/search          { query, fileType?, limit? }
POST /api/ai/chat            { message, fileId?, sessionId? }
GET  /api/ai/chat/history
GET  /api/ai/chat/:sessionId
POST /api/ai/ocr/:fileId
POST /api/ai/tag/:fileId
POST /api/ai/summarize/:fileId
POST /api/ai/image-edit      { fileId, operation, prompt? }
GET  /api/ai/duplicates
```

### Dashboard
```
GET /api/dashboard/stats
GET /api/dashboard/analytics
GET /api/dashboard/suggestions
```

### Public Share
```
GET /api/share/:token    → public file info (no auth required)
```

---

## 🧪 Test the API (curl examples)

```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@test.com","password":"test1234"}'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"test1234"}'
# Copy the token from response

# Upload a file (replace TOKEN)
curl -X POST http://localhost:5000/api/files/upload \
  -H "Authorization: Bearer TOKEN" \
  -F "files=@/path/to/image.jpg"

# Semantic search
curl -X POST http://localhost:5000/api/ai/search \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"query":"sunset beach photo"}'

# Chat with AI
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"message":"What documents do I have uploaded?"}'
```

---

## 🐛 Troubleshooting

### "Cannot connect to MongoDB"
- Ensure MongoDB is running: `mongod --version`
- Check `MONGODB_URI` in `server/.env`
- For Atlas: whitelist your IP in Network Access

### "Cloudinary upload failed"
- Verify `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- Files still upload but won't be stored without Cloudinary

### "OpenAI API error"
- Check your API key and billing status
- AI features degrade gracefully — the app still works without it

### "Pinecone error"
- Verify index name matches `PINECONE_INDEX_NAME` in `.env`
- Index dimensions must be `1536` (text-embedding-3-small)
- Semantic search falls back to MongoDB text search if Pinecone is unavailable

### "Port already in use"
```bash
# Kill port 5000
lsof -ti:5000 | xargs kill -9
# Kill port 5173
lsof -ti:5173 | xargs kill -9
```

### Tesseract OCR slow/failing
- Tesseract downloads language models on first use (~100MB)
- OCR runs as background process — files are still accessible immediately

---

## 🔒 Security Notes

- JWT tokens expire in 7 days (configurable via `JWT_EXPIRE`)
- Passwords are hashed with bcrypt (12 rounds)
- Rate limiting: 200 requests per 15 minutes per IP
- Helmet.js security headers enabled
- CORS restricted to `CLIENT_URL`
- File uploads validated by MIME type
- Max file size: 100MB

---

## 📦 Production Deployment

### Backend (e.g., Railway, Render, Fly.io)
```bash
cd server
npm install
NODE_ENV=production node index.js
```

### Frontend (e.g., Vercel, Netlify)
```bash
cd client
npm run build
# Deploy the dist/ folder
```

### Environment variables for production:
- Set `NODE_ENV=production`
- Update `CLIENT_URL` to your frontend domain
- Update `GOOGLE_CALLBACK_URL` to your production URL
- Use a strong `JWT_SECRET` (32+ random characters)
- Use MongoDB Atlas instead of local MongoDB

---

## 📄 License

MIT — free to use, modify, and distribute.

---

Built with ❤️ using Node.js, React, OpenAI, Pinecone, Cloudinary, and Replicate.
