# Accounts Payable (AP) Manager

A minimal Accounts Payable web application inspired by Ramp Bill Pay.

The goal was to build a simple but complete system where a bill can go from creation to payment with a clear and controlled workflow.

---

## What This Product Does

AP Manager allows users to:

- Create bills (vendor, amount, due date)
- Submit bills for approval
- Approve bills
- Mark bills as paid
- View all bills and their current status

---

## Core Workflow (Bill Lifecycle)

The application follows a strict state machine:

- **DRAFT**: Newly created bill
- **SUBMITTED**: Waiting for approval
- **APPROVED**: Ready to be paid
- **PAID**: Final state

Invalid transitions are rejected to avoid inconsistent states.

---

## Architecture Overview

### Backend
- Node.js + Express
- Prisma ORM
- SQLite database

### Frontend
- React (Vite)
- TailwindCSS
- React Router

### Data Model (simplified)

- **Vendor**: name  
- **Bill**: vendor, amount, due date, status  

---

## Key Design Insights

- I used a strict state machine to control the bill lifecycle and avoid invalid transitions.
- Duplicate bills are a common issue in AP systems, so I added a simple check on creation (vendor + amount + due date).
- Small bills (under $1000) are auto-approved to reduce friction in the workflow.
- I focused on getting the full lifecycle working end-to-end instead of adding multiple partial features.

---

## Scope Decision

Given the time constraint, I focused on delivering a complete and reliable workflow instead of covering all ingestion methods.

I intentionally left out:

- OCR / file upload
- Email ingestion
- CSV imports
- External payment integrations
- Roles and permissions
- Background jobs / queues

The goal was to build something correct and easy to extend later.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/bills` | List all bills |
| GET | `/bills/:id` | Get bill details |
| POST | `/bills` | Create bill |
| POST | `/bills/:id/submit` | Submit bill |
| POST | `/bills/:id/approve` | Approve bill |
| POST | `/bills/:id/pay` | Mark as paid |

---

## Frontend Pages

- **Bills List** (`/`) → table with status and basic filtering  
- **Create Bill** (`/create`) → simple form  
- **Bill Detail** (`/bill/:id`) → view + actions (submit / approve / pay)  

---

## How to Test

1. **Create a bill**
   - Go to Create Bill page
   - Enter vendor name, amount, and due date
   - Submit the form

2. **Submit it**
   - Go to the bill detail page
   - Click "Submit for Approval" (if status is DRAFT)

3. **Approve it**
   - Click "Approve Bill" (if status is SUBMITTED)

4. **Mark it as paid**
   - Click "Mark as Paid" (if status is APPROVED)

### Edge Cases to Test

- **Duplicate detection**: Try creating the same bill twice (same vendor, amount, due date)
- **Auto-approval**: Create a bill with amount under $1000 - it should start as APPROVED
- **Invalid transitions**: Try to approve a DRAFT bill directly - it should fail
- **Validation**: Try creating a bill with negative amount - it should be rejected

---

## Setup Instructions

### Backend

```bash
cd backend
cp .env.example .env  # Set up database URL
npm install
npx prisma migrate dev
npm run dev
```

The backend will run on `http://localhost:3001`

### Frontend Setup

```bash
cd frontend  
npm install
npm run dev
```

The frontend will run on `http://localhost:5173`