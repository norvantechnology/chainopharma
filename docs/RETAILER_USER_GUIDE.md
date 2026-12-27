# Chaino Pharma — Retailer / Medical Store User Guide

> **Who this is for:** Medical shop owners, pharmacists, and staff who signed up as **Retailer**.  
> **Goal:** Learn every menu, tab, button, and field so you can run purchases, counter sales, stock, payments, and reports confidently.

---

## Table of contents

1. [Quick start](#1-quick-start)
2. [Sign up, login & approval](#2-sign-up-login--approval)
3. [App layout (sidebar & header)](#3-app-layout-sidebar--header)
4. [Dashboard](#4-dashboard)
5. [Master setup](#5-master-setup)
6. [Purchases & stock in](#6-purchases--stock-in)
7. [Sales & billing (counter)](#7-sales--billing-counter)
8. [Returns](#8-returns)
9. [Payments](#9-payments)
10. [Wholesaler marketplace & orders](#10-wholesaler-marketplace--orders)
11. [Prescriptions](#11-prescriptions)
12. [Reports](#12-reports)
13. [Users, roles & profile](#13-users-roles--profile)
14. [Important concepts](#14-important-concepts)
15. [Everyday checklist](#15-everyday-checklist)

---

## 1. Quick start

| Step | What to do |
|------|------------|
| 1 | Open the user app and choose **Retailer** on login/register |
| 2 | Complete registration → verify OTP → wait for **Admin approval** |
| 3 | Add **Suppliers**, **Manufacturers**, **Products** (+ batches) |
| 4 | Record a **Purchase** and **Confirm** to add stock |
| 5 | Create a **Bill**, confirm, and optionally mark paid |
| 6 | Use **Reports** for stock, day book, ledger, and GSTR |

> **Tip:** Menu items appear only if your role has permission. Account owners usually see everything; staff see what you assign under **Roles & Access**.

---

## 2. Sign up, login & approval

### 2.1 Register (new medical store)

1. Open **Register** and select the **Retailer** chip.
2. Complete **4 steps**:

| Step | Fields |
|------|--------|
| **1 — Account** | Full name*, Email*, Phone* (country code + number), Password* (min 8 characters) |
| **2 — Firm** | Firm name*, Pin code* (6 digits), City*, State*, Address* |
| **3 — Licenses** | GST number* (15 characters), Drug license 1 number*, Drug license 2 number* |
| **4 — Documents** | GST certificate*, Drug license 1*, Drug license 2* (image upload, max ~5 MB each) |

3. Submit → you are sent to **Verify OTP**.
4. Account status stays **PENDING** until an admin approves you.

### 2.2 Verify OTP

| Field / action | Meaning |
|----------------|---------|
| OTP* (6 digits) | Code from email |
| Resend OTP | Request a new code |
| Verify & continue | Saves session and opens the app (or approval screen) |

### 2.3 Login

| Field | Meaning |
|-------|---------|
| Role chip | Must select **Retailer** |
| Email address* | Login email |
| Password* | Account password |
| Remember me | Keep session longer on this device |
| Forgot password | Reset via OTP + new password |

After login you may be redirected to:

- **First login change password** — if admin/system requires a password change  
- **Approval pending / rejected / blocked** — until admin action  

### 2.4 Forgot password

1. Enter email → receive OTP  
2. Enter 6-digit OTP + **New password*** + **Confirm password***  
3. Return to login  

---

## 3. App layout (sidebar & header)

### Sidebar (Retailer)

| Section | Menu | Opens |
|---------|------|-------|
| Main | Dashboard | Overview & alerts |
| Master Setup | Products | Product + batch master |
| Master Setup | Manufacturers | Manufacturer master |
| Master Setup | Suppliers | Local suppliers you buy from |
| Master Setup | Customers | Regular customers (not walk-in master) |
| Transactions | Sales & Billing | Counter bills |
| Transactions | Purchases | Stock purchases |
| Transactions | Purchase Returns | Returns to suppliers |
| Transactions | Sales Returns | Counter / invoice returns |
| Transactions | Customer Payments | Money received from customers |
| Transactions | Supplier Payments | Money paid to suppliers |
| Marketplace | Wholesalers | Find & connect wholesalers |
| Marketplace | Order Products | Order from connected wholesalers |
| Marketplace | My Orders | Track marketplace orders |
| Pharmacy | Prescriptions | Rx linked to sales |
| Reports | Inventory Reports | Stock List / Mfg Stockist / Non Moving |
| Reports | Day Book | Daily cash & credit summary |
| Reports | Ledger | Customer & Supplier ledgers |
| Reports | GSTR-1 / GSTR-2 | GST returns data |
| Management | Users | Staff accounts |
| Management | Roles & Access | Permissions |

### Header

| Control | Use |
|---------|-----|
| Menu (☰) | Open/close sidebar on mobile |
| Profile settings | Firm, GST, documents, address |
| Log out | End session |

---

## 4. Dashboard

**Purpose:** See today’s business health and jump to common actions.

### What you see

- Summary cards / charts for the selected period (**Today / Month / Quarter / Year**)
- Alert chips such as:
  - Near expiry  
  - Non-moving stock  
  - Receivables  
  - Low stock  
  - Overdue payables  

### Quick actions

| Button | Goes to |
|--------|---------|
| New Bill | Sales & Billing |
| New Purchase | Purchases |
| Sales Return | Sales Returns |
| Record Payment | Supplier Payments (retailer default from dashboard) |

---

## 5. Master setup

### 5.1 Products (`Products`)

**Purpose:** Your shop catalog (SKUs) and batches (lots with expiry, rates, stock).

#### List tools

| Action | Meaning |
|--------|---------|
| Search / filters | Find products; filter by batches, expiry, stock alerts |
| Add | Open Add Product modal |
| Import / Export | CSV/Excel wizard for products & batches |
| Delete selected | Soft-delete selected products (history kept) |
| Open product | Opens **Batches** drawer for that SKU |
| Show locked manufacturer stock | Include stock from manufacturers with visibility lock |

#### Add / Edit Product — fields

| Field / section | Required | Description |
|-----------------|----------|-------------|
| Manufacturer | Optional (retailer) | Link to manufacturer master |
| SKU / Code | — | Internal product code |
| Product name | * | Display name |
| Generic / drug name | — | Composition / drug name |
| HSN | — | HSN for GST |
| Rack or shelf | — | Physical location in shop |
| Packaging | — | Pack description |
| GST % | — | Tax rate |
| Stockable | — | Can hold stock |
| Discountable | — | Allow discount on bill |
| Controlled | — | Needs prescription at billing |
| OTC | — | Over-the-counter (mutually exclusive with Controlled) |
| Low stock threshold | — | Alert when total qty ≤ this |

#### Batches drawer

| Action | Meaning |
|--------|---------|
| Add batch | New lot for this product |
| Edit / Delete | Manage lot |
| Select + Delete selected | Soft-delete multiple lots |

#### Add / Edit Batch — fields

| Field | Required | Description |
|-------|----------|-------------|
| Product | * | Parent product |
| Batch No | * | Lot number |
| Barcode | — | Optional scan code |
| Expiry date | * | Expiry; past date saves as **EXPIRED** |
| Mfg date | — | Manufacture date |
| MRP | * | Maximum retail price |
| Purchase rate | — | Cost rate |
| Retail margin % | — | Margin helper |
| Sales / Retail / Special / Net rates | — | Selling rate options |
| Discount fields | — | Scheme / disc helpers |
| GST | — | Batch GST if needed |
| Opening Qty / Free | — | Opening stock (locked after movements) |
| Tabs per strip | — | Packing units for loose sale |
| Loose qty in stock | — | Loose tablets already available |
| Loose unit name | — | e.g. Tab |
| Threshold / packing / bulk / case | — | Extra packing info |
| Hold reason | — | Why batch is on hold |
| Controlled note | — | Reminds Rx required at billing |

> **Loose sale:** On a bill you can sell in **strips** and/or **tabs**. Stock is tracked with packing units and loose stock. Confirming a sale posts inventory correctly.

---

### 5.2 Manufacturers

**Purpose:** Brand / company master used on products and purchases.

| Field / control | Description |
|-----------------|-------------|
| Code | Short code |
| Name* | Manufacturer name |
| Short name | Abbreviation |
| Rack | Storage hint |
| Main company | Parent grouping |
| Password (optional) | Protection for edits |
| Emails | MR / C&F / Mfg / Other routing |
| Sale lock | Blocks confirming sales for this mfg |
| Purchase lock | Blocks confirming purchases |
| Stock visibility lock | Hides/controls stock visibility |
| Prevent free qty / discount / net rate / returns / expiry-damage | Billing restrictions |
| Out bill / day limit | Overdue age limit (days) |
| Credit limit | Credit cap |

---

### 5.3 Suppliers

**Purpose:** Local wholesalers / distributors you purchase stock from.

#### List

- Search, filters, Add / Edit / Delete / Import / Export  
- Type filter: **WHOLESALER / DISTRIBUTOR / DIRECT_MFG / OTHER**

#### Add / Edit Supplier — fields

| Field | Required | Description |
|-------|----------|-------------|
| Name | * | Supplier name |
| Code / Short name | — | Identifiers |
| Supplier type | — | WHOLESALER, DISTRIBUTOR, DIRECT_MFG, OTHER |
| Main brand | — | Optional brand focus |
| Credit days | — | Default due days |
| Phone / Email | — | Contact |
| Address / Notes | — | Details |
| Active | — | Soft disable |

---

### 5.4 Customers

**Purpose:** Regular customers for credit bills and ledger.  
**Note:** Built-in **Walk-in / Counter Sale** is used on bills and is **not** listed as a normal customer master row.

#### Types (retailer)

`PATIENT` · `CLINIC` · `DOCTOR` · `HOSPITAL` · `OTHER`

#### Add / Edit Customer — fields

| Field | Required | Description |
|-------|----------|-------------|
| Customer name | * | Display name |
| Type | — | See types above |
| Code / Short name | — | Identifiers |
| Phone / Email | — | Contact |
| Address / City / State / Pincode | — | Location |
| GSTIN / Drug license / DL expiry | — | Compliance (hidden for PATIENT) |
| Cash customer | — | No credit terms |
| Active | — | Soft disable |
| Credit days / Credit limit / Default discount % | — | If not cash customer |
| Notes | — | Free text |

#### Extra actions

| Action | Meaning |
|--------|---------|
| Open ledger | Customer ledger entries |
| Print ledger | Print view |
| Record payment | Allocate cash/advance against invoices |

---

## 6. Purchases & stock in

### 6.1 Purchases

**Purpose:** Record stock bought from suppliers. **Confirm** posts stock into batches.

#### List filters & actions

| Control | Meaning |
|---------|---------|
| Status | DRAFT / CONFIRMED / CANCELLED |
| Payment | UNPAID / PARTIAL / PAID |
| Supplier | Filter by supplier |
| Add Purchase | New invoice modal |
| Import / Export | Bulk tools |
| Confirm & post stock | Confirm drafts |
| Complete Payment | Record payment against bills |
| Email PDF to supplier | Send invoice email |
| Cancel | Cancel selected |

#### Purchase modal — header fields

| Field | Required | Description |
|-------|----------|-------------|
| Supplier | * | Who you bought from |
| Invoice Date | * | Purchase date |
| Supplier Invoice No | — | Their bill number (duplicate warning if reused) |
| Due date | — | Often from supplier credit days |
| Notes | — | Optional |

#### Purchase line fields

| Field | Description |
|-------|-------------|
| Product | Select product |
| Batch | Existing or create/select batch |
| Expiry | From batch |
| Stock | Current stock hint |
| Qty (strips) | Purchase quantity |
| Free | Free quantity |
| Purchase Rate / MRP / Sales Rate | Pricing |
| Disc % / GST % / Amount | Tax & totals |

> **Confirm** increases stock. **Cancel** on a confirmed purchase reverses stock via compensating inventory. If manufacturer has **Purchase lock**, confirm is blocked.

### 6.2 Purchase Returns

**Purpose:** Return stock to suppliers from confirmed purchases.

| Action | Meaning |
|--------|---------|
| New return | Opens from purchase invoice flow |
| Confirm | Posts return and reduces stock |
| Filters | Status / Supplier |

---

## 7. Sales & billing (counter)

**Purpose:** Create counter bills, post stock on confirm, collect cash or leave due.

### List tools

| Action | Meaning |
|--------|---------|
| New bill | Open billing editor |
| Filters | Status, payment, customer |
| Confirm & post stock | Confirm drafts |
| Complete Payment | Collect balance |
| Bulk Print / Email | Documents |
| Cancel | Cancel invoices |
| Per-row icons | View / Edit draft / Confirm / Print / Email / Pay / Return / Cancel |

### Bill editor — header

| Field | Required | Description |
|-------|----------|-------------|
| Customer | * | Defaults to Walk-in for counter sale |
| Invoice Date | * | Bill date |
| Due Date | — | For walk-in usually same as invoice date |
| Patient Name / Patient Phone | — | Retailer walk-in patient details |
| Bill Type | — | Cash Memo / Tax Invoice / Debit / Credit |
| Overall Disc % | — | Bill-level discount |
| Notes | — | Optional |
| Rate bar | — | Quick pick: MRP / other rate slots |

### Line items

| Field | Description |
|-------|-------------|
| Product | Search & select |
| Batch | Select batch (expiry/stock shown) |
| Strips | Pack quantity |
| Free | Free strips |
| Tabs (loose) | Loose tablet qty |
| Unit | Unit label |
| MRP / Rate | Pricing |
| Disc % / GST % / Amount | Line calc |
| Prescription No* / Doctor Name* | Required on **Controlled** lines |

### Footer actions (common)

| Button | Meaning |
|--------|---------|
| Create Draft / Save Changes | Save without posting stock |
| Create & Confirm / Save & Confirm | Post stock (sale) |
| Confirm & Mark Paid / Save, Confirm & Mark Paid | Post stock + full payment |
| Send to customer | Email flow |

### Walk-in cash row

| Field | Meaning |
|-------|---------|
| Cash Received | Cash tendered |
| Change to Return | Auto-calculated change |

> Cash received here is for **change display**. Full payment against the bill is done with **Confirm & Mark Paid** or later via **Customer Payments**.

---

## 8. Returns

### 8.1 Sales Returns (counter-friendly)

| Field | Required | Description |
|-------|----------|-------------|
| Customer | * | Who returned goods |
| Linked Invoice | Optional (retailer) | Leave blank for counter return without bill |
| Return Date | * | Date of return |
| Reason | — | DAMAGED / EXPIRED / WRONG_PRODUCT / EXCESS / PATIENT_RETURNED / OTHER |
| Notes | — | Optional |
| Return Items | — | Product, batch, return strips, return tabs (loose) |

**Confirm** posts `SALE_RETURN` stock back.

---

## 9. Payments

### 9.1 Customer Payments

| Mode | Title | Use |
|------|-------|-----|
| Invoice | Record Payment | Against a sales invoice |
| Advance | Record Advance | On-account credit |

| Field | Description |
|-------|-------------|
| Customer* | Payer |
| Invoice | Required for invoice mode |
| Use customer advance first | Apply advance before cash |
| Date* | Payment date |
| Cash received now* | Amount collected now |
| Mode | CASH / CHEQUE / NEFT / UPI / CARD / OTHER |
| Reference | Cheque/UTR/etc. |

Summary shows: **Due**, **Advance used**, **Collect now**.

### 9.2 Supplier Payments

| Toggle | Meaning |
|--------|---------|
| Invoice | Pay against a purchase bill |
| Advance | Pay supplier on account |

| Field | Description |
|-------|-------------|
| Supplier* | Payee |
| Invoice* | For invoice payments |
| Date* / Amount* | Payment |
| Mode / Reference | Same modes as above |

---

## 10. Wholesaler marketplace & orders

### 10.1 Wholesalers

| Action | Meaning |
|--------|---------|
| Search / browse | Find approved wholesalers |
| Send request | Ask to connect |
| PENDING | Waiting for wholesaler accept/reject |
| ACTIVE | Connected — you can order |
| BLOCKED | Cannot order |

### 10.2 Order Products

| Control | Meaning |
|---------|---------|
| Wholesaler filter | Browse that wholesaler’s catalog |
| Qty stepper | Set quantity |
| Add to cart | Build cart |
| Place order wizard | Steps: products → cart/notes → confirm |

If no wholesaler is connected, you’ll be guided to **Wholesalers**.

### 10.3 My Orders

| Status / action | Meaning |
|-----------------|---------|
| View | Order details |
| Cancel | Only while PENDING |
| Confirm delivery | When DISPATCHED |
| Add Purchase | After DELIVERED — create purchase invoice from received qty |

---

## 11. Prescriptions

**Purpose:** List prescriptions captured from controlled sales.

| Column | Meaning |
|--------|---------|
| Date / Patient / Doctor | Rx details |
| Prescription No | Rx number |
| Invoice | Linked sales invoice |
| Notes | Extra text |

Import / Export available when permitted. There is no separate “Add Prescription” screen — data comes from billing.

---

## 12. Reports

### 12.1 Inventory Reports

| Tab | Shows |
|-----|-------|
| **Stock List** | Products, suppliers/rates context, batch stock |
| **Mfg Stockist** | Which suppliers stock each manufacturer |
| **Non Moving** | Stock with no recent sales (default window ~90 days) |

### 12.2 Day Book

Daily money movement for a date:

- **Money In:** Cash sales (walk-in), Credit sales, Customer payments  
- **Money Out:** Supplier payments  
- **Cash in hand:** Opening / closing style summary  

### 12.3 Ledger

| Tab | Shows |
|-----|-------|
| Customer Ledger | Customer-wise balances & entries |
| Supplier Ledger | Supplier-wise balances & entries |

Also available from a customer/supplier **Ledger** action.

### 12.4 GSTR-1 / GSTR-2

| Tab | Content |
|-----|---------|
| GSTR-1 | Outward supplies: B2B, B2C, CDN/Returns, HSN |
| GSTR-2 | Inward supplies: B2B purchases, CDN, HSN |

Use **From / To** dates and **Apply**. **Export CSV** downloads the active section.

---

## 13. Users, roles & profile

### 13.1 Users

Create staff under your account.

| Field | Required | Description |
|-------|----------|-------------|
| Full name | * | Staff name |
| Email | * | Login email |
| Role | * | Custom/system role you assign |

Filters: Status (Approved/Pending/Rejected/Blocked), Role. Delete soft-removes access as designed by permissions.

### 13.2 Roles & Access

Create roles and tick permissions:

**Add / View / Update / Delete** per resource (Users, Roles, Products, Purchases, Sales, Payments, Reports-related resources, etc.).

### 13.3 Profile settings

| Section | Fields |
|---------|--------|
| Personal | Full name*, Email (read-only), Code, Phone |
| Business | Firm, GST, Status, Drug licenses |
| Documents | Certificate / license uploads |
| Address | Address, City, State, Pin |
| Badges | Role, approval status, email verified |

---

## 14. Important concepts

| Concept | Simple meaning |
|---------|----------------|
| **Draft vs Confirmed** | Draft = saved only. Confirm = posts stock / finalizes. |
| **Soft delete** | Hidden from lists; history on old bills remains. |
| **Walk-in customer** | Built-in counter party; not managed like normal customers. |
| **Advance** | Money kept on account; can auto-apply before cash. |
| **Manufacturer locks** | Sale/Purchase locks block confirm until unlocked. |
| **Loose qty** | Sell strips + loose tabs; stock uses packing + loose. |
| **Permissions** | Sidebar and buttons respect role permissions. |
| **Admin approval** | New retailer accounts need admin APPROVED status. |

---

## 15. Everyday checklist

1. **Morning:** Dashboard alerts (expiry, low stock, overdue).  
2. **Stock in:** Enter purchases → Confirm.  
3. **Counter:** New bill → lines → Confirm / Mark Paid.  
4. **Returns:** Sales or purchase return → Confirm.  
5. **Collections:** Customer Payments for dues / advances.  
6. **Pay suppliers:** Supplier Payments.  
7. **Month end:** Day Book, Ledgers, GSTR export.  

---

*App: Chaino Pharma · Audience: Retailer · Keep this file with your team for training new staff.*
