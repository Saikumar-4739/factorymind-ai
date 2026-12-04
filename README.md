# FactoryMind AI — Intelligent Manufacturing Operations Platform

**FactoryMind AI** is an AI-powered manufacturing operations platform built specifically for **apparel and garment manufacturing industries**, integrating **Google Gemini** (function calling, structured JSON output, multimodal vision/audio, and SSE streaming) with a modular **NestJS + TypeORM (MySQL)** backend and **React + TypeScript + Ant Design + Tailwind + Recharts** frontend.

---

## Core Architecture

- **Frontend (`/frontend`)**: React 18, TypeScript, Tailwind CSS, Ant Design, Recharts, responsive desktop/tablet/mobile UI with light green accent palette.
- **Backend (`/backend`)**: NestJS 11, TypeScript, TypeORM, JWT Authentication, RBAC (`OWNER`, `PRODUCTION_MANAGER`, `INVENTORY_MANAGER`, `SUPERVISOR`, `VIEWER`), Helmet, Rate Limiting (`@nestjs/throttler`), Input Validation, AES-256-GCM Encrypted AI Key Storage, and Audit Logs.
- **Database**: MySQL 8.4 (Docker / Production via `DB_TYPE=mysql`) with a zero-dependency local `sqljs` mode (`DB_TYPE=sqljs`) for instant local testing.
- **Background Processing**: Redis + BullMQ (`REDIS_ENABLED=true`) for asynchronous AI report generation, with an automatic in-process queue runner when Redis is disabled locally.
- **AI Engine (`@google/genai`)**:
  - **Authorized ERP Tool Calling**: Gemini never runs raw SQL or fabricates figures; all queries route through validated, tenant-scoped NestJS backend services (`get_dashboard_kpis`, `get_production_orders`, `get_production_efficiency`, `get_bottlenecks`, `get_inventory_status`, `get_material_shortages`, `get_delivery_risk_predictions`, `get_alerts`, `create_replenishment_request`).
  - **Human-in-the-Loop Governance**: Sensitive actions (PO replenishment, overtime) create `PENDING` approval records requiring manager sign-off.
  - **Deterministic ERP Fallback**: If `GEMINI_API_KEY` is not yet set, the platform executes the exact same validated ERP tools deterministically so all workflows remain testable.

---

## Application Modules (13 Modules)

1. **AI Dashboard** (`DashboardPage`) — Order KPIs, efficiency, availability, planned vs actual chart, AI operational insights.
2. **AI Chat Assistant** (`AiChatPage`) — Persistent history, SSE streaming, voice input, image/spec attachment, inline charts/tables, source citations.
3. **Voice Assistant** (`VoiceAssistantPage`) — Web Speech + audio upload to `/api/ai/voice` + spoken TTS responses.
4. **Production Intelligence** (`ProductionPage`) — Line efficiency, 7-day trend, defect/rework rates, shift output logging.
5. **Inventory Intelligence** (`InventoryPage`) — Real-time stock, slow-moving/excess capital detector, consumption variance.
6. **Material Shortage Analysis** (`ShortagesPage`) — Live BOM explosion across pending orders with net deficit & replenishment approval trigger.
7. **Order Tracking** (`OrdersPage`) — Order filter/search, stage progress, BOM check drawer, order CRUD.
8. **Bottleneck Detection** (`BottlenecksPage`) — Bay constraint scores, WIP backlog days, downtime & rebalancing advice.
9. **Predictive Insights** (`PredictionsPage`) — Clearly labeled `PREDICTION` delivery delay & stockout forecasts.
10. **AI Reports** (`ReportsPage`) — Queue-backed reports (Daily Production, Inventory, Efficiency, Pending Orders, Shortage, Executive Summary) + JSON/Print export.
11. **Alerts & Notifications** (`AlertsPage`) — Priority alerts + Human Approval Queue (`Approve` / `Reject`).
12. **User & Role Management** (`UsersPage`) — RBAC team management, permissions matrix, and security/AI audit logs.
13. **AI Configuration & Settings** (`SettingsPage`) — Encrypted Gemini API key config, model selector, connection test, and Demo Data reset.

---

## Quick Start (Docker Compose — MySQL + Redis + Nginx)

```bash
cp .env.example .env
# Add your GEMINI_API_KEY in .env (or configure it inside AI Settings UI)
docker compose up --build
```

Access the platform at `http://localhost:8080`.

---

## Local Development (Without Docker/MySQL/Redis)

1. **Backend**:
   ```bash
   cd backend
   npm install
   npm run build
   npm run start:dev
   ```
   Runs on `http://localhost:3001/api` using `backend/.env` (`DB_TYPE=sqljs`, `REDIS_ENABLED=false`).

2. **Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Runs on `http://localhost:5173` (proxied to `/api`).

---

## Demo Accounts (Aurora Apparel Demo Plant)

Password for all demo accounts: `FactoryMind@2026`

- `owner@factorymind.ai` — **Owner** (Full Access + AI Config + User Management)
- `production@factorymind.ai` — **Production Manager**
- `inventory@factorymind.ai` — **Inventory Manager**
- `supervisor@factorymind.ai` — **Supervisor**
- `viewer@factorymind.ai` — **Viewer**
