# Hospital Management System (React + Node + XAMPP MySQL)

A full-stack web application to:
- Add and manage doctor information with full profile details
- Add and manage patient information
- Assign which doctor attends each patient
- Print individual patient case papers
- Print all patient records

## Tech Stack
- Frontend: React + Vite
- Backend: Node.js + Express
- Database: XAMPP MySQL (MariaDB)

## Project Structure
- `client/` React app
- `server/` Express API + MySQL integration

## 1) Install dependencies

```bash
npm install --prefix server
npm install --prefix client
```

## 2) Configure DB for XAMPP

Copy:
- `server/.env.example` -> `server/.env`

Default values are set for XAMPP local MySQL (`root`, no password, `127.0.0.1:3306`).

## 3) Initialize database and tables

```bash
npm run db:init --prefix server
```

## 4) Run backend

```bash
npm run dev --prefix server
```

Backend URL: `http://localhost:5000`

## 5) Run frontend

```bash
npm run dev --prefix client
```

Frontend URL: `http://localhost:5173`

## Printing Features
- Print Case Paper: from patient row "Print Case Paper"
- Print All Patients: dashboard button "Print All Patients"
