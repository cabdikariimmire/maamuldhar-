# TailorFlow SaaS — Multi-Tenant Tailor Shop Management System

**Stack:** MERN (MongoDB, Express.js, React + Vite + Tailwind CSS, Node.js)  
**Currency:** USD (`$`) always  
**Languages:** Bilingual (Somali & English)  

## Structure
- `backend/` — Express API, Mongoose models (`tenant_id` & `branch_id` isolation, `Decimal128` precision), RBAC, Subscription Read-Only enforcement, Integration tests.
- `frontend/` — React + Vite + Tailwind CSS UI with Somali/English switcher, Multi-Branch selector, Super Admin portal, and Shop operations.

## Quick Start (Instant Demo with In-Memory MongoDB)
If you don't have a local MongoDB server running yet, you can start the backend with `USE_MEMORY_DB=true` (it will automatically seed demo data):

```powershell
# Terminal 1 — Backend
cd backend
$env:USE_MEMORY_DB="true"
npm.cmd run dev

# Terminal 2 — Frontend
cd frontend
npm.cmd run dev
```

Open `http://localhost:5173` and sign in with the demo accounts:
- **Super Admin:** `superadmin` / `Admin123!`
- **Shop Owner:** `owner` / `Owner123!`
- **Tailor:** `tailor1` / `Tailor123!`

## Running with Persistent MongoDB
1. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI`.
2. Seed initial data: `cd backend; npm.cmd run seed`
3. Start backend: `cd backend; npm.cmd run dev`
4. Start frontend: `cd frontend; npm.cmd run dev`

## Running Backend Integration Tests
```powershell
cd backend
npm.cmd test
```

