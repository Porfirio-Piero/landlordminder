# Product Requirements Document

## LandlordMinder - Rental Property Maintenance Scheduler

**Project ID:** LM-2026-0312  
**Source:** Consiglio task-009  
**Score:** 8.0/10  
**Created:** 2026-03-12  
**Status:** Draft - Pending Validation

---

## Executive Summary

Small landlords (1-5 properties) are drowning in maintenance scheduling. They forget HVAC maintenance, air filter replacements, and other recurring tasks, leading to tenant complaints and costly emergency repairs. Most use spreadsheets or nothing at all. Existing solutions are either tenant-submitted requests (reactive) or full property management suites (overkill/expensive).

**LandlordMinder** is a focused, proactive maintenance reminder app for small landlords - $15/month saves $500+ in emergency repairs.

---

## Problem Statement

### The Pain

1. **Memory failures cost real money:** "I forgot to schedule HVAC maintenance and now my tenant is furious"
2. **No good tools for small landlords:** Enterprise solutions are $50+/month with 100+ features nobody needs
3. **Spreadsheets don't remind you:** They're static and require manual checking
4. **Emergency repairs are 10x more expensive:** $500 HVAC call vs $50 routine maintenance

### Target User

- Small landlords with 1-5 rental properties
- Currently using spreadsheets, calendars, or nothing
- Losing track of recurring maintenance tasks
- Frustrated by tenant complaints about forgotten maintenance

### Market Size

- 10.6 million small landlords in the US alone
- Most use spreadsheets or nothing
- Clear willingness to pay $15-25/month

---

## MVP Scope (Overnight Build - 6 hours)

### P0 Features (Must Have - Core)

1. **Property Management**
   - Add/edit/delete properties (name, address, unit count)
   - Property overview dashboard
   - Simple property cards with maintenance status

2. **Maintenance Task Scheduler**
   - Create recurring maintenance tasks per property
   - Pre-built task templates (HVAC filters, gutter cleaning, smoke detectors, water heater flush)
   - Task frequency settings (monthly, quarterly, semi-annually, annually)
   - Due date calculation

3. **Reminder System**
   - Email reminders 7 days before due date
   - In-app notification badge for overdue tasks
   - Mark task as complete → reschedules automatically
   - Snooze functionality (1 day, 3 days, 1 week)

4. **Basic Expense Logging**
   - Log maintenance cost when completing task
   - Simple expense history per property
   - Running total for the year

### P1 Features (Future - Not in MVP)

SMS notifications, service provider directory, tenant portal, mobile app, team accounts, payment processing, document storage.

---

## Technical Architecture

### Frontend
- **Framework:** Next.js 14 (App Router)
- **Styling:** Tailwind CSS + shadcn/ui components
- **State:** React Context + browser storage

### Backend (MVP)
- **Storage:** Browser localStorage (no server storage)
- **User Mode:** Single-user guest mode (no login required)
- **Email:** Resend service for reminders (free tier)

### Data Model

```typescript
interface Property {
  id: string;
  name: string;
  address: string;
  units: number;
  createdAt: string;
}

interface MaintenanceTask {
  id: string;
  propertyId: string;
  name: string;
  category: 'hvac' | 'plumbing' | 'electrical' | 'exterior' | 'safety' | 'other';
  frequency: 'monthly' | 'quarterly' | 'semiannually' | 'annually';
  nextDue: string;
  lastCompleted: string | null;
  estimatedCost: number;
  notes: string;
}

interface Expense {
  id: string;
  taskId: string;
  propertyId: string;
  amount: number;
  date: string;
  vendor: string;
  notes: string;
}

interface AppSettings {
  reminderDays: number;
  notificationEmail: string;
}
```

---

## User Flows

### Flow 1: New User Setup
1. Land on homepage → See "Get Started Free"
2. Enter email for reminders
3. Add first property (name, address, units)
4. See suggested maintenance tasks (pre-populated)
5. Select which tasks to track
6. Dashboard shows upcoming tasks

### Flow 2: Daily Use
1. Open app → Dashboard shows:
   - Overdue tasks (red badge)
   - Tasks due this week (yellow badge)
   - Completed this month (green badge)
2. Click task → Mark complete + log expense
3. Task auto-reschedules for next cycle

### Flow 3: Reminder Flow
1. User receives email 7 days before due date
2. Clicks link → Opens app to task detail
3. Completes task or snoozes
4. Confirmation shown

---

## Pre-Built Task Templates

| Task | Frequency | Category |
|------|-----------|----------|
| Replace HVAC air filter | Quarterly | HVAC |
| Schedule HVAC inspection | Annually | HVAC |
| Clean gutters | Semiannually | Exterior |
| Test smoke detectors | Quarterly | Safety |
| Replace smoke detector batteries | Annually | Safety |
| Flush water heater | Annually | Plumbing |
| Check carbon monoxide detectors | Quarterly | Safety |
| Inspect fire extinguisher | Annually | Safety |
| Clean dryer vents | Annually | Safety |
| Check caulk/grout | Annually | Plumbing |

---

## Success Metrics

1. **MVP Launch Success:**
   - App deployed and functional
   - Email reminders working
   - At least 5 pre-built task templates
   - Browser storage persistence working

2. **User Engagement (Post-launch):**
   - User adds at least 1 property
   - User tracks at least 3 maintenance tasks
   - User completes at least 1 task in first week

---

## Complexity Analysis

### Build Estimate: 6 hours

| Component | Time | Notes |
|-----------|------|-------|
| Project setup (Next.js + Tailwind) | 0.5h | Standard boilerplate |
| Property CRUD | 1h | Simple forms + cards |
| Task management | 1.5h | Templates + scheduling logic |
| Dashboard UI | 1h | Cards + badges + filtering |
| Expense logging | 0.5h | Simple form on task completion |
| Email reminders | 0.5h | Simple notification system |
| Browser storage persistence | 0.5h | Auto-save on changes |
| Deployment (Vercel) | 0.5h | Standard deploy |

### Why This Fits Overnight Build

- **No server storage** - Uses browser localStorage
- **No account system** - Guest mode only
- **No live features** - Simple static pages
- **No complex integrations** - Just email notifications
- **Simple CRUD** - Basic forms and lists

### P0 Feature Count: 4 (within acceptable range)

1. Property Management
2. Maintenance Task Scheduler
3. Reminder System
4. Basic Expense Logging

---

## Competitive Analysis

| Competitor | Pricing | Focus | Gap |
|------------|---------|-------|-----|
| Landlord Studio | $12-25/mo | Full PM suite | Too complex for small landlords |
| TurboTenant | $0-99/mo | Tenant mgmt | Reactive, not proactive maintenance |
| HonestFix | Service fee | Tenant requests | Not landlord-scheduled |
| Property Meld | $1/unit/mo | Enterprise | Overkill for 1-5 properties |

**Opportunity:** Focused, proactive maintenance reminders - not tenant requests, not full property management.

---

## Value Proposition

**Stop forgetting HVAC maintenance.**

- Prevent tenant complaints
- Protect your investment
- $15/month vs $500+ emergency repair
- 5-minute setup, zero learning curve

---

## Revenue Model (Future)

- **Free tier:** 1 property, 5 tasks, email reminders
- **Pro tier ($15/mo):** 5 properties, unlimited tasks, SMS reminders, expense reports
- **Target:** Convert 10% of free users to paid

---

## Roadmap After Launch

Phase 2: SMS reminders and service provider directory.  
Phase 3: Tenant portal and document storage.  
Phase 4: Mobile app and team accounts.

---

## Deployment

- **Platform:** Vercel (free tier)
- **Domain:** landlordminder.app (or similar)
- **Email:** Resend (free tier = 100 emails/day)

---

## Project Structure

Standard Next.js app with app router, components folder, and lib utilities.

---

## References

- Source: Consiglio task-009
- Scout Run ID: de4acfc4-f438-4ba0-9f41-3020d591b7c0
- Evidence:
  - https://medium.com/@reviewraccoon/5-microniche-saas-ideas-with-zero-competition-and-high-demand-with-reddit-validation-4427c7dd79a3
  - https://www.reddit.com/r/RealEstateAdvice/comments/1rjl28o/how_are_you_tracking_rental_income_and_expenses
  - https://www.biggerpockets.com/forums/67/topics/346081-excel-spreadsheet-for-landlords