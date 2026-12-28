# Chaino Pharma — Admin Panel Guide

> **Who this is for:** Platform administrators who approve medical stores (retailers) and wholesalers/manufacturers, edit account details, block misuse, and publish a global notice bar.  
> **Admin URL pattern:** `https://admin.<your-host>/login` (example live: admin host beside the user app).

---

## Table of contents

1. [What the admin panel does](#1-what-the-admin-panel-does)
2. [Login & security](#2-login--security)
3. [Layout (sidebar & header)](#3-layout-sidebar--header)
4. [Dashboard](#4-dashboard)
5. [Users (core feature)](#5-users-core-feature)
6. [Notice bar](#6-notice-bar)
7. [How admin connects to the user app](#7-how-admin-connects-to-the-user-app)
8. [What admin does *not* manage](#8-what-admin-does-not-manage)
9. [Recommended daily workflow](#9-recommended-daily-workflow)
10. [Troubleshooting](#10-troubleshooting)

---

## 1. What the admin panel does

The admin app is intentionally focused. It has **four** routes:

| Route | Purpose |
|-------|---------|
| `/login` | Admin sign-in |
| `/dashboard` | Simple landing after login |
| `/users` | Search, view, edit, approve/reject, block/unblock, delete platform users |
| `/notice-bar` | One global announcement shown inside the **user** app |

Admin accounts live in a separate **admin user** table (not the same as retailer/wholesaler logins).

---

## 2. Login & security

### Login fields

| Field | Description |
|-------|-------------|
| Email | Admin email (must be valid format) |
| Password | Admin password (show/hide toggle) |
| Sign in | Calls admin `POST /auth/login` |

### After login

- Access + refresh tokens are stored in browser session storage  
- API calls send Bearer access token  
- HTTP **401** clears session and returns you to login  
- Inactive admins are rejected (`ADMIN_DISABLED`)

### Logout

Available from:

- Sidebar account menu  
- Header profile dropdown  

### Not available in admin UI

- Admin self-registration  
- Forgot password / OTP  
- Remember-me checkbox (UI always uses session-style storage)  
- Token refresh screen (frontend clears on 401)

---

## 3. Layout (sidebar & header)

### Sidebar

| Section | Item | Path |
|---------|------|------|
| Main | Dashboard | `/dashboard` |
| Management | Users | `/users` |
| Management | Notice bar | `/notice-bar` |

Also: collapse sidebar, mobile overlay, **Logout**, version label `v1 · Admin Panel`.

### Header

| Control | Behaviour |
|---------|-----------|
| Breadcrumbs | Dashboard / Users / Notice bar |
| Search | Placeholder only (disabled) |
| Notifications / Messages / Settings | Visual stubs (not wired) |
| Profile | Shows **ADMIN** chip + Logout |

---

## 4. Dashboard

**Path:** `/dashboard`

Shows a simple “Signed in as **{email}**” confirmation.  
There are **no** KPI cards, tabs, or tables on this page yet. Use **Users** and **Notice bar** for real work.

---

## 5. Users (core feature)

**Path:** `/users`  
**Purpose:** Manage every registered platform account (retailers, wholesalers, account owners, and their sub-users).

> Users are **not created here**. They register in the **user app**. Admin only reviews and maintains them.

### 5.1 Table columns

| Column | Meaning |
|--------|---------|
| Name | Full name + avatar initials; badge **Account owner** or **Sub-user**; parent shown for sub-users |
| Email | Login email |
| Role | System role (e.g. RETAILER, WHOLESALER) + optional custom role assigned inside user app |
| Phone | Country code + number |
| Joined | Created date |
| Status | PENDING / APPROVED / REJECTED styling |
| Actions | View · Edit · Delete |

### 5.2 Filters & search

| Control | Options / behaviour |
|---------|---------------------|
| Search | Debounced (~250 ms) across name, email, phone |
| System role | From admin roles API |
| Status | All / Pending / Approved / Rejected |
| Account type | All / Account owners / Sub-users |
| Blocked | All / Blocked / Not blocked |
| Sort | Name, email, role, phone, joined, status |
| Pagination | 25 rows per page |

### 5.3 Open a user (detail drawer)

Click row, **View**, or **Edit** to open the side panel.

#### Read-only / display sections

| Section | Contents |
|---------|----------|
| Hero | Name, email (copy), system role badge, email verified chip |
| Contact & Identity | Full name, email, phone, created at |
| Business | Firm name, GST number, GST certificate link |
| Location | Address, city, state, pin |
| Account Status | Approval status, blocked chip, system role (immutable), email verified |
| Drug licenses | License 1 & 2 numbers + document links |

#### Editable fields (Edit → Save)

| UI field | Saved as |
|----------|----------|
| Full name | `full_name` |
| Email | `email` |
| Phone country + number | `phone_country_code`, `phone_number` |
| Business name | `firm_name` |
| GST number | `gst_number` |
| GST certificate URL | `gst_certificate_url` |
| Address / City / State / Pin | `address`, `city`, `state`, `pin_code` |
| Drug license 1/2 number + URL | `drug_license_*` fields |
| Blocked | `is_blocked` via Block / Unblock |

#### Approval dropdown

| Value | Effect on user app |
|-------|--------------------|
| **Pending** | User stays on Approval Pending screen |
| **Approved** | Full access (if not blocked) |
| **Rejected** | Approval Rejected screen |

Approval is saved with `PATCH /admin/users/{id}/status`.  
Blocking is separate from status (use **Block / Unblock**).

#### Delete

Opens confirm dialog → `DELETE /admin/users/{id}`.

### 5.4 What you cannot change in admin UI

| Item | Why |
|------|-----|
| System role (RETAILER ↔ WHOLESALER) | Role reassignment is forbidden in admin patch API |
| Custom role inside a shop | Managed by account owner under user-app **Roles & Access** |
| Create new users | Registration is only in the user app |
| Products, invoices, stock, orders | Belong to the user panel |

### 5.5 Role badges you may see

`WHOLESALER` · `RETAILER` · `ADMIN` · `PHARMACIST` (styling support in UI)

---

## 6. Notice bar

**Path:** `/notice-bar`  
**Purpose:** Publish one platform-wide banner to **all signed-in user-app users** (owners and staff).

### Fields

| Field | Type | Description |
|-------|------|-------------|
| Show notice bar | Checkbox | Turns banner on/off (`enabled`) |
| Message | Textarea | Banner text; HTML allowed (sanitized in user app) |
| Background colour | Color + hex text | Banner background |
| Text colour | Color + hex text | Banner text colour |
| Button label | Optional text | CTA label |
| Button link | Optional URL | `https://…` or in-app `/path` |

> Label and link must be provided **together** (backend validates both or neither).

### Defaults

- Background `#e0f2fe`  
- Text `#0c4a6e`  
- Disabled until you enable and save  

Save reloads the stored announcement. User app reads it via public/user announcement API and can dismiss per session.

---

## 7. How admin connects to the user app

```
User registers (Retailer or Wholesaler)  →  status = PENDING
                 │
                 ▼
        Admin Users page
     Approve / Reject / Block / Edit
                 │
                 ▼
   APPROVED + not blocked  →  full user app
                 │
                 ▼
 Retailers can discover APPROVED wholesalers
 Wholesalers can accept match requests & orders
```

| Admin action | User impact |
|--------------|-------------|
| Approve | Leaves `/approval` gate; can use masters, billing, reports |
| Reject | Sees rejection screen; cannot use product routes |
| Block | Login/API may return blocked; forced approval/blocked UI |
| Edit documents/GST/address | Corrects KYC data used by the business profile |
| Notice bar | Banner appears across user sessions |

Sub-users appear under their **account owner**. You can still view/edit/delete them.

---

## 8. What admin does *not* manage

| Area | Where it lives instead |
|------|------------------------|
| Products, batches, stock | User app |
| Purchases, sales, payments | User app |
| Retailer ↔ wholesaler **match** accept/reject | Wholesaler user app (**Match Requests**) |
| Staff roles inside a shop | User app **Roles & Access** |
| Creating retailer/wholesaler accounts | User app **Register** |
| Changing system role after signup | Not supported in admin UI |

---

## 9. Recommended daily workflow

1. Open **Users** → filter **Status = Pending**.  
2. Open each new firm → verify GST, licenses, documents, phone.  
3. Set **Approved** (or **Rejected** with internal note process).  
4. For abuse/non-payment risk, use **Block** (keeps history).  
5. Update **Notice bar** for downtime, GST deadlines, or product tips.  
6. Spot-check **Blocked** and **Rejected** lists weekly.  

---

## 10. Troubleshooting

| Problem | What to check |
|---------|----------------|
| Cannot log in | Correct admin email/password; admin may be disabled |
| User says “Approval pending” forever | Users → that email → Status must be **Approved** and not Blocked |
| Retailer cannot find a wholesaler | Wholesaler must be **Approved** and not blocked |
| Notice bar not visible | Enabled checkbox saved; user may have dismissed for the session; hard refresh |
| Edit save fails | Email format, required pairs (button label+link), network/401 session expiry |
| Deleted user still referenced | Soft business history may remain in user-tenant data; deletion removes admin-managed user record as designed by API |

### Admin API map (reference)

| Method | Path | Use |
|--------|------|-----|
| POST | `/auth/login` | Admin login |
| GET | `/admin/users` | List/filter users |
| GET | `/admin/users/{id}` | Detail |
| PATCH | `/admin/users/{id}` | Edit + block |
| PATCH | `/admin/users/{id}/status` | Approval status |
| DELETE | `/admin/users/{id}` | Delete |
| GET | `/admin/roles` | Role filter options |
| GET/PUT | `/admin/announcement` | Notice bar |

---

*App: Chaino Pharma · Audience: Platform Admin · Pair with the Retailer and Wholesaler user guides for end-to-end training.*
