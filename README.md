# URL Shortener with Analytics

A full-stack, responsive, and visual URL Shortener web application built using **React (Vite)**, **Node.js (Express)**, and **MongoDB (Mongoose)**. The application allows users to register, securely shorten links with custom aliases and optional expiry dates, track detailed click trends with interactive charts, view browser/device metrics, and perform bulk CSV imports.

---

## 🎥 Video Demonstration
> [!IMPORTANT]
> **A walkthrough video is mandatory for submission review.** Replace the placeholder link below with your recorded Loom or YouTube video showing: signup, alias creation, redirection, analytics dashboard, public stats, CSV import, and edit/delete actions.

**Demo Link**: [Watch the Loom Video Walkthrough](https://www.loom.com/share/93bc20a0a2fd44e68ef9c13749d6cdf5)

---

## 🧠 AI Planning & Workflow Document

### 1. Planning the App
The application was designed to test core full-stack capabilities (routing, database modeling, API creation, analytics tracking, and advanced frontend dashboard development) while leveraging modern AI-assisted engineering practices.

- **Phase 1: Database Modeling & Auth**: Setup user schemas with hashed password fields, URL schemas with uniqueness validation for custom codes, and analytics schemas logging timestamp, IP address, device, and browser.
- **Phase 2: Redirection & Analytics Pipeline**: Build server-side HTTP 302 redirects. Upon receiving a redirect request, the server parses the visitor's User-Agent string, normalizes the visitor's IP address (cleaning loopback and IPv6 translation headers), saves a click record in MongoDB, and redirects the client browser.
- **Phase 3: Interactive Visual Interface**: Design a responsive developer-console layout using a premium glassmorphic theme. Implement custom SVG line charts for click trends and proportional metric progress bars.
- **Phase 4: Focus-Syncing & State Previews**: Ensure that click counts update immediately in the UI when clicking links, and automatically sync from the database whenever the user focuses back on the dashboard or stats tabs.

### 2. Prompts Utilized for Development
The code was co-authored using specific agentic instructions, focusing on:
- "Normalize local IPv6 loopback address (`::ffff:127.0.0.1` and `::1`) to IPv4 standard and strip IPv6 mapped translation headers so that IPs display cleanly in analytics."
- "Implement a custom SVG line chart with a gradient under-area and interactive client-side hover points showing click tooltips."
- "Build a tabbed Shortener Hub separating single URL creation and bulk CSV upload to keep the dashboard responsive and uncongested."
- "Subscribe to window focus events in React components to refetch and auto-sync click count logs from the database without requiring manual browser page refreshes."

---

## 📐 Architecture Diagram

```mermaid
graph TD
    User[Client Browser] -->|REST Request / JWT Auth| FE[React Frontend Dashboard]
    FE -->|API Calls| BE[Express Node.js Backend]
    BE -->|Query / Update Data| DB[(MongoDB Database)]
    Visitor[Link Clicker] -->|GET /r/:code| BE
    BE -->|Log Visit & Env| DB
    BE -->|302 Redirect| Visitor
```

---

## 🚀 Key Features

1. **Authentication**: Fully secure registration and sign-in routes with JWT session persistence. Passwords hashed using `bcryptjs`.
2. **URL Shortener with Constraints**:
   - Custom alias customization (uniqueness validated on the backend).
   - Optional expiration limits (links automatically deactivate when expired).
3. **Interactive Analytics Console**:
   - Total clicks indicators and last-visited timestamp logs.
   - Interactive SVG graph plotting daily click trends with hover tooltips.
   - Device and browser breakdown represented as horizontal progress-bar metrics.
   - Dynamic QR code generation for every link.
4. **Bonus Capabilities**:
   - **Edit Destination**: Modify the destination URL of any existing short link.
   - **Delete URL**: Scrub short codes and clean up associated database analytics logs.
   - **Share Public Stats**: A public analytics dashboard URL accessible without logging in.
   - **Bulk CSV Upload**: Upload a CSV file to shorten multiple links at once.

---

## 🛠️ Setup Instructions

### Prerequisites
- Node.js (v16+) installed.
- MongoDB installed locally (running on `mongodb://127.0.0.1:27017/url_shortener`) OR a MongoDB Atlas cloud URI.

> [!NOTE]
> **Zero-Config Fallback**: If MongoDB is not running locally, the backend automatically initializes an in-memory database fallback (`mongodb-memory-server`) to let you test the project instantly without any database configuration.

### 1. Backend Setup
1. Navigate to the `backend/` folder:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
   The backend server will run on `http://localhost:5000`.

### 2. Frontend Setup
1. Navigate to the `frontend/` folder:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your web browser.

---

## 💡 Assumptions Made
1. **Redirection Handling**: Redirection occurs through server-side 302 redirects via `http://localhost:5000/r/:code` to allow immediate analytics logging before routing the client.
2. **Security**: JWT secrets are stored locally in the backend `.env` variables.
3. **Local Testing**: The local backend and frontend use a Proxy configuration inside `vite.config.js` to route `/api/*` requests automatically.

---

## 📊 Sample Output Logs & Database Entries

### 1. Sample Database Schema Layout

#### User Document
```json
{
  "_id": "60c72b2f9b1d8b2bad0a1234",
  "email": "user@example.com",
  "password": "$2a$10$hashedpasswordhere...",
  "createdAt": "2026-06-14T09:00:00.000Z"
}
```

#### URL Document
```json
{
  "_id": "60c72b2f9b1d8b2bad0a5678",
  "originalUrl": "https://www.wikipedia.org",
  "shortCode": "wiki-test",
  "creator": "60c72b2f9b1d8b2bad0a1234",
  "expiresAt": "2026-12-31T23:59:59.000Z",
  "createdAt": "2026-06-14T09:05:00.000Z"
}
```

#### Analytics Document (Log)
```json
{
  "_id": "60c72b2f9b1d8b2bad0a9012",
  "urlId": "60c72b2f9b1d8b2bad0a5678",
  "timestamp": "2026-06-14T09:08:18.000Z",
  "ip": "127.0.0.1",
  "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ... Chrome/120.0.0.0",
  "browser": "Chrome",
  "device": "Desktop"
}
```

### 2. Sample Server Logs
```text
Attempting database connection to mongodb://127.0.0.1:27017/url_shortener...
MongoDB connected successfully to local instance.
Backend server listening on port 5000

POST /api/auth/signup - 201 Created
POST /api/urls - 201 Created (Code: wiki-test)
GET /r/wiki-test - 302 Found (IP: 127.0.0.1, Browser: Chrome, Device: Desktop)
GET /api/urls/60c72b2f9b1d8b2bad0a5678/stats - 200 OK
```

---

This project is a part of a hackathon run by https://katomaran.com
