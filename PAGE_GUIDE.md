# PotholeFix Pro - Complete Page Guide

## Site Architecture

```
Home (/)
├── Public Dashboard (/public) - NO LOGIN
│   ├── Stats Cards (4 total)
│   ├── Latest Reports List (interactive)
│   ├── Map Placeholder
│   └── Info Sections
│
├── Report Form (/public/report) - NO LOGIN
│   ├── Step 1: Photo Upload
│   ├── Step 4: GPS Location
│   ├── Feature 2&3: Detection & Classification
│   ├── Step 5: AI Complaint Generation
│   ├── Step 6: Complaint Submission
│   └── Success Page with Tracking ID
│
├── Tracking Page (/public/track) - NO LOGIN
│   ├── Ticket ID Search
│   ├── Status Timeline
│   ├── Report Details
│   ├── Updates History
│   └── Next Steps Guide
│
├── Sign In (/auth/login) - PUBLIC FORM
│
├── Sign Up (/auth/sign-up) - PUBLIC FORM
│
└── Dashboard (/protected) - LOGIN REQUIRED
    ├── Analytics View
    ├── Map View
    └── Admin Dashboard (/protected/admin)
        ├── Statistics Cards
        ├── Filterable Reports List
        └── Details Panel
            ├── Report Information
            ├── Status Management
            ├── Add Update Form
            ├── Photo Verification
            ├── Recent Updates
            └── Delete Button
```

---

## Public User Journey (No Account Needed)

### Scenario: Report a Pothole

```
START → Home Page (/)
   ↓
   [Click "Report a Pothole Now"]
   ↓
Report Form (/public/report)
   ├─ 1. Upload Photo
   │  └─ [Snap/Select photo] → Preview shown
   │
   ├─ 4. Get GPS Location
   │  └─ [Click "Get GPS"] → Coordinates captured
   │
   ├─ Feature 2&3: Classification
   │  ├─ Select Severity (LOW/MEDIUM/HIGH/CRITICAL)
   │  ├─ Select Size (small/medium/large)
   │  ├─ Enter Depth (e.g., ~8cm)
   │  ├─ Select Road Type (main/residential/highway/street)
   │  ├─ Select Confidence (low/medium/high)
   │  └─ Auto-calculate Cost & Priority
   │
   ├─ 5. AI Complaint
   │  ├─ [Click "Generate"] → AI fills complaint text
   │  └─ [Edit if needed]
   │
   └─ 6. Submit
      └─ [Click "File complaint to GHMC"]
         ↓
      Success Page
         ├─ ✓ Complaint filed confirmation
         ├─ Ticket ID displayed (PHC-2026-ABC123)
         ├─ Status badges (Submitted, GHMC notified, ₹2,500, 26 Mar 2026)
         └─ Track Complaint section
            └─ [Keep Ticket ID for tracking]
               ↓
Track Pothole (/public/track)
   ├─ [Paste Ticket ID]
   │  ├─ Status Timeline (4 steps shown)
   │  ├─ Report Details (severity, size, location, cost)
   │  └─ Status Updates (history of changes)
   └─ Next Steps (what to expect)

END → Check back anytime with Ticket ID
```

---

## Administrator Journey (Account Required)

### Scenario: Manage a Pothole Report

```
START → Home Page (/)
   ├─ [Not logged in]
   │  └─ Click "Sign In"
   │
   → Login Page (/auth/login)
      ├─ Enter email & password
      └─ [Login]
         ↓
Home Page (logged in)
   └─ [Click "Admin" button in header]
      ↓
Admin Dashboard (/protected/admin)
   ├─ VIEW: Statistics Cards (4 total)
   │  ├─ Total Reports
   │  ├─ Active
   │  ├─ In Progress
   │  └─ Fixed
   │
   ├─ FILTER: Status Tabs
   │  ├─ All
   │  ├─ Active
   │  ├─ In Progress
   │  └─ Fixed
   │
   ├─ SELECT: Click Report in List
   │  └─ Shows:
   │     ├─ Severity icon + details
   │     ├─ Location coordinates
   │     ├─ Creation date
   │     └─ Current status badge
   │
   └─ MANAGE: Right Panel (Details)
      ├─ Report Information
      │  ├─ Severity
      │  ├─ Size
      │  ├─ Depth
      │  ├─ Road Type
      │  ├─ Est. Cost
      │  └─ Confidence Level
      │
      ├─ Update Status
      │  ├─ [Dropdown: active/assigned/in_progress/fixed]
      │  └─ [Update Status button]
      │
      ├─ Add Update
      │  ├─ [Text area for notes]
      │  └─ [Send Update button]
      │
      ├─ Verify Repair (if status = Fixed)
      │  ├─ [File input for photo]
      │  └─ [Upload button]
      │
      ├─ Recent Updates
      │  └─ Timeline of all changes
      │
      └─ Delete Report
         └─ [Destructive button]

ACTIONS:
1. Assign → Change status to "Assigned"
2. Work → Change status to "In Progress"
3. Complete → Change status to "Fixed" + upload photo
4. Updates → Show automatically on public tracking

END → Changes visible immediately at /public/track
```

---

## Page Details

### 1. HOME PAGE (/)

**URL**: https://app.com

**Authentication**: None

**Sections**:
- Header with navigation
- Hero section ("Report Potholes, Fix Roads")
- CTA buttons:
  - "Report a Pothole Now" → `/public/report`
  - "Public Dashboard" → `/public`
  - "Sign In" → `/auth/login` (if not logged in)
  - "Admin" → `/protected/admin` (if logged in)
- Features overview
- Call-to-action sections

**Buttons**:
- Public Dashboard
- Report a Pothole Now (prominent)
- Create Account / Sign In

---

### 2. PUBLIC DASHBOARD (/public)

**URL**: https://app.com/public

**Authentication**: None (public page)

**Sections**:
1. **Header** with "Report a Pothole" + "Sign In" buttons
2. **Stats Cards** (4 cards):
   - Active Reports: count
   - Critical Priority: count
   - Resolved: count
   - Community Reports: total
3. **Main Content**:
   - Interactive map (placeholder)
   - Latest Reports List (sidebar)
4. **Info Sections**:
   - How to Report (step-by-step)
   - About Dashboard (capabilities)

**Interactive Elements**:
- Report buttons link to `/public/report`
- List items show latest potholes
- Filter/sort options

---

### 3. PUBLIC REPORT FORM (/public/report)

**URL**: https://app.com/public/report

**Authentication**: None (public form)

**Steps** (Multi-step form):

#### Step 1: Upload Photo
- Drag & drop or click upload
- Image preview shown
- "Change" button to select different photo

#### Step 4: GPS Location
- "Get GPS" button (triggers geolocation)
- Latitude input field
- Longitude input field

#### Feature 2&3: Detection & Classification
- Severity selector (dropdown)
- Size selector (dropdown)
- Depth input field
- Road type selector (dropdown)
- Confidence selector (dropdown)
- Estimated repair cost (₹ input)
- Priority score (read-only)
- Ticket ID (read-only, auto-generated)

#### Step 5: AI-Generated Complaint
- "Generate" button (creates template)
- Editable text area
- Pre-filled with all data

#### Step 6: Complaint Submission
- "File complaint to GHMC" button
- Submits all data

**Success Page**:
- ✓ Complaint filed confirmation
- Ticket ID display (green highlight)
- Status badges
- Track complaint section (shows ticket ID)
- After-repair verification section

---

### 4. PUBLIC TRACKING PAGE (/public/track)

**URL**: https://app.com/public/track

**Authentication**: None (public page)

**Sections**:

1. **Search Box**:
   - Ticket ID input field
   - "Track" button
   - Error messages if not found

2. **Status Overview** (after search):
   - Visual timeline (4 steps)
   - Current status badge
   - Report date

3. **Report Details**:
   - Severity level
   - Size dimensions
   - Road type
   - Est. repair cost
   - Location coordinates

4. **Status Updates**:
   - Timeline of changes
   - Status badges
   - Timestamps
   - Administrator notes

5. **Next Steps**:
   - Context-specific guidance
   - What to expect next
   - Contact information (optional)

---

### 5. ADMIN DASHBOARD (/protected/admin)

**URL**: https://app.com/protected/admin

**Authentication**: Required (login needed)

**Sections**:

1. **Header**:
   - "Admin Dashboard" title
   - "Export Report" button

2. **Statistics Cards** (4 cards):
   - Total Reports: count
   - Active: count
   - In Progress: count
   - Fixed: count

3. **Filter Tabs**:
   - All (all statuses)
   - Active (status = active)
   - In Progress (status = in_progress)
   - Fixed (status = fixed)

4. **Reports List** (left side, scrollable):
   - Severity icon (color-coded)
   - Report title (severity + size)
   - Location coordinates
   - Creation date
   - Status badge
   - Highlighted selection

5. **Details Panel** (right side):

   a. **Report Information**:
      - Severity
      - Size
      - Depth
      - Road Type
      - Est. Cost
      - Confidence Level

   b. **Update Status**:
      - Status dropdown (4 options)
      - Update button

   c. **Add Update**:
      - Text area for notes
      - Send button

   d. **Photo Verification** (if status = Fixed):
      - File upload
      - Verify button

   e. **Recent Updates**:
      - Timeline of changes
      - Scrollable list
      - Empty state if none

   f. **Delete Report**:
      - Destructive button

---

## Navigation Map

```
Public Access (No Auth):
├── Home (/)
├── Public Dashboard (/public)
├── Report Form (/public/report)
├── Tracking (/public/track)
├── Login (/auth/login)
└── Sign Up (/auth/sign-up)

Protected Access (Auth Required):
├── Dashboard (/protected)
├── Analytics (/protected/analytics)
├── Map View (/protected/map)
├── Potholes List (/protected/potholes)
├── Pothole Detail (/protected/potholes/{id})
└── Admin (/protected/admin) ← Main management interface
```

---

## URL Quick Reference

| Page | URL | Auth | Purpose |
|------|-----|------|---------|
| Home | `/` | None | Landing page, navigation hub |
| Public Dashboard | `/public` | None | View all reports + stats |
| Report Form | `/public/report` | None | Submit new pothole report |
| Tracking | `/public/track` | None | Track submitted report |
| Admin | `/protected/admin` | Yes | Manage all reports |
| Login | `/auth/login` | Form | Authenticate user |
| Sign Up | `/auth/sign-up` | Form | Create account |

---

## Mobile Responsiveness

All pages are **mobile-first responsive**:
- Form inputs stack vertically on mobile
- Cards adapt to screen size
- Touch-friendly buttons (min 44px)
- Readable text at all sizes
- Map/list sidebar becomes stacked on mobile

---

## Performance Notes

- Public pages optimized for fast loading
- Admin dashboard uses client-side state
- Images lazy-loaded
- Geolocation async (non-blocking)
- API calls throttled on list filtering

