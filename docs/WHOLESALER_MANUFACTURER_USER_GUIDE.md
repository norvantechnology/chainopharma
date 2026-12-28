# Chaino Pharma — Wholesaler / Manufacturer User Guide

> **Who this is for:** Wholesalers, distributors, and manufacturer accounts who signed up as **Wholesaler**.  
> **Goal:** Learn every menu, tab, button, and field for divisions, B2B sales, purchases, marketplace orders, payments, and reports.

---

## Table of contents

1. [Quick start](#1-quick-start)
2. [Sign up, login & approval](#2-sign-up-login--approval)
3. [App layout (sidebar & header)](#3-app-layout-sidebar--header)
4. [Dashboard](#4-dashboard)
5. [Master setup](#5-master-setup)
6. [Purchases & stock](#6-purchases--stock)
7. [Sales & billing (B2B)](#7-sales--billing-b2b)
8. [Returns](#8-returns)
9. [Payments](#9-payments)
10. [Match requests & incoming orders](#10-match-requests--incoming-orders)
11. [Reports](#11-reports)
12. [Users, roles & profile](#12-users-roles--profile)
13. [Retailer vs Wholesaler differences](#13-retailer-vs-wholesaler-differences)
14. [Important concepts](#14-important-concepts)
15. [Everyday checklist](#15-everyday-checklist)

---

## 1. Quick start

| Step | What to do |
|------|------------|
| 1 | Register/Login with role chip **Wholesaler** |
| 2 | Verify OTP → wait for **Admin approval** |
| 3 | Create **Manufacturers**, **Divisions**, **Products** + batches |
| 4 | Add **Customers** (retailers/hospitals/etc.) |
| 5 | Enter **Purchases** (by Division) → Confirm stock |
| 6 | Create **Sales invoices** → Confirm; accept marketplace **Orders** |
| 7 | Use **Reports** for inventory, ledger, GSTR |

> **Note:** In Chaino Pharma, the business role code is **WHOLESALER**. The UI may say Wholesaler even when the firm is a manufacturer/distributor.

---

## 2. Sign up, login & approval

### 2.1 Register

Same 4-step registration as retailers, but select **Wholesaler**:

| Step | Fields |
|------|--------|
| 1 | Full name*, Email*, Phone*, Password* (≥8) |
| 2 | Firm name*, Pin code* (6), City*, State*, Address* |
| 3 | GST number* (15), Drug license 1/2 numbers* |
| 4 | GST certificate*, Drug license 1*, Drug license 2* (images, max ~5 MB) |

Status remains **PENDING** until admin approves.

### 2.2 OTP / Login / Forgot password / First password change

Same flows as the retailer guide:

- Verify 6-digit OTP  
- Login with **Wholesaler** chip + email/password  
- Forgot password via OTP  
- Forced password change when required  
- Approval / Rejected / Blocked gate screens  

---

## 3. App layout (sidebar & header)

### Sidebar (Wholesaler)

| Section | Menu | Opens |
|---------|------|-------|
| Main | Dashboard | KPIs & alerts |
| Master Setup | Products | Catalog + batches |
| Master Setup | Manufacturers | Manufacturer master + locks |
| Master Setup | Divisions | Supplier divisions under manufacturers |
| Master Setup | Customers | Trade customers |
| Transactions | Sales & Billing | B2B sales invoices |
| Transactions | Purchases | Purchases by division |
| Transactions | Purchase Returns | Returns |
| Transactions | Sales Returns | Invoice-linked returns |
| Transactions | Customer Payments | Collections |
| Transactions | Division Payments | Payables by division |
| Marketplace | Match Requests | Retailer connection requests |
| Marketplace | Orders | Incoming retailer orders |
| Reports | Inventory / Day Book / Ledger / GSTR | Same report hubs |
| Management | Users / Roles & Access | Staff & permissions |

**Not shown for wholesaler:** Prescriptions menu, Order Products catalog (retailer-only), Suppliers label (you use **Divisions**).

### Header

Profile settings · Log out · Mobile menu toggle.

---

## 4. Dashboard

Same period presets and alert chips as retailer.

| Quick action | Destination |
|--------------|-------------|
| New Bill | Sales & Billing |
| New Purchase | Purchases |
| Sales Return | Sales Returns |
| Record Payment | **Customer Payments** (wholesaler default) |

---

## 5. Master setup

### 5.1 Products

**Purpose:** Sellable SKUs with division/manufacturer linkage and schemes.

#### List differences vs retailer

- Columns emphasize **Division** + **Manufacturer**  
- Filters include Manufacturer and Division  
- Scheme fields available on product  
- Policy: **Controlled (Rx)**; OTC pairing is retailer-oriented  

#### Add / Edit Product — key fields

| Field / section | Required | Description |
|-----------------|----------|-------------|
| Manufacturer | * | Owning manufacturer |
| Division (context) | Often via filters / batch flow | Purchase/sales filtering |
| SKU / Code | — | Product code |
| Product name | * | Name |
| Generic / drug name | — | Composition |
| Packaging | — | Pack info |
| GST % | — | Tax |
| Scheme block | — | Paid+free scheme rules (wholesaler) |
| Stockable / Discountable | — | Policy flags |
| Controlled (Rx) | — | Prescription required at billing |
| Low stock threshold | — | Alert level |

#### Batches

Same batch structure as retailer, with label **Wholesale margin** (instead of Retail margin).

Important batch fields:

| Field | Required | Description |
|-------|----------|-------------|
| Batch No | * | Lot |
| Expiry | * | Past date → EXPIRED status |
| MRP / Purchase rate / Sales & special rates | MRP* | Pricing ladder |
| Opening Qty / Free | — | Opening stock (locked after movements) |
| Tabs per strip / Loose qty | — | Packing & loose stock |
| Hold reason | — | Hold batch |

---

### 5.2 Manufacturers

Same fields as retailer master, heavily used for **locks**:

| Lock / restriction | Effect |
|--------------------|--------|
| Sale lock | Blocks confirming sales for products of this mfg |
| Purchase lock | Blocks confirming purchases |
| Stock visibility lock | Controls stock visibility |
| Prevent free qty / discount / net rate / returns / expiry-damage | Restricts billing behaviours |
| Out day limit / Credit limit | Financial limits |

Enabling **Sale lock** asks for confirmation because it can block many products/batches.

---

### 5.3 Divisions

**Purpose:** Purchase/sales parties under a manufacturer (C&F / division style).

> Retailer accounts redirect `/divisions` → Suppliers. Wholesaler uses Divisions as the main purchase counterparty.

#### List actions

Add · Edit · Delete · Import · Export  

Soft-delete is **blocked** if non-cancelled purchase invoices exist for that division.

#### Add / Edit Division — fields

| Field | Required | Description |
|-------|----------|-------------|
| Manufacturer | * | Parent manufacturer |
| Code | — | Division code (required on edit flows as designed) |
| Name | * | Division name |
| Short name | — | Abbreviation |
| Credit days | — | Default due days |
| Phone / Email | — | Contact |
| Address / Notes | — | Details |

When a manufacturer is selected, restriction chips may appear (Sale locked, Purchase locked, No discount, Credit ₹…).

---

### 5.4 Customers (trade)

#### Types (wholesaler)

`RETAILER` · `HOSPITAL` · `CLINIC` · `DISTRIBUTOR` · `PATIENT` · `OTHER`

#### Fields

| Field | Required | Description |
|-------|----------|-------------|
| Customer name | * | Name |
| Type | — | Trade type (default often RETAILER) |
| Code / Short name | — | Identifiers |
| Phone / Email | — | Contact |
| Address / City / State / Pincode | — | Location |
| GSTIN / Drug license / DL expiry | — | Compliance (always shown) |
| Cash customer / Active | — | Terms |
| Credit days / limit / Default discount % | — | If not cash |
| Notes | — | Free text |

Actions: Ledger · Print · Record payment with advance allocation.

---

### 5.5 Vendors (if enabled)

Wholesaler may still access vendor-style master in some setups (Rack, Linked manufacturer). Primary purchase UX is **Divisions**.

---

## 6. Purchases & stock

### 6.1 Purchases

**Title:** Purchases (Purchase Invoices)

#### Filters

Status · Payment · **Division** · **Manufacturer**

#### Header fields in modal

| Field | Required | Description |
|-------|----------|-------------|
| Division | * | Purchase counterparty |
| Invoice Date | * | Date |
| Division Invoice No | — | Their bill number |
| Due date | — | From credit days |
| Notes | — | Optional |

#### Line fields

Product · Batch · Expiry · Stock · Qty · Free · Purchase Rate · MRP · Sales Rate · Disc% · GST% · Amount

**Confirm** posts PURCHASE stock. Purchase lock on manufacturer blocks confirm. Cancel confirmed bills reverses stock.

### 6.2 Purchase Returns

List + Confirm. New returns are created from the purchase invoice return flow. Party column shows division/party context.

---

## 7. Sales & billing (B2B)

**Purpose:** Create sales invoices to trade customers, post stock on confirm, track credit.

### Differences from retailer billing

| Topic | Wholesaler behaviour |
|-------|----------------------|
| Default rate | **Sales rate** (not MRP-first) |
| Division | Optional/filter to limit products |
| Walk-in cash row | Not used |
| Rate bar / Bill type strip | Retailer-oriented; wholesaler focuses on invoice + credit |
| Credit banner | Outstanding / credit context for customer |
| Primary buttons | Add sales invoice / Confirm / Mark Paid / Email |

### Invoice header

| Field | Required | Description |
|-------|----------|-------------|
| Customer | * | Trade customer |
| Division | — | Filters product set |
| Invoice Date | * | Date |
| Due Date | — | Credit due |
| Notes | — | Optional |

### Lines

Product · Batch · Expiry · Stock · Strips · Free · Tabs (if used) · MRP · Rate · Disc% · GST% · Amount  

Controlled lines still need **Prescription No*** and **Doctor Name*** when marked controlled.

### Footer actions

Create Draft · Save Changes · Create & Confirm · Confirm & Mark Paid · Save & Confirm · Save, Confirm & Mark Paid · Send to customer  

### Payment from invoice

**Use customer advance first** applies advance pools before collecting cash.

---

## 8. Returns

### Sales Returns

| Field | Required | Description |
|-------|----------|-------------|
| Customer | * | Customer |
| Linked Invoice | * | Required for wholesaler |
| Return Date | * | Date |
| Reason | — | DAMAGED / EXPIRED / WRONG_PRODUCT / EXCESS / PATIENT_RETURNED / OTHER |
| Notes | — | Optional |
| Return qty | — | Strips / tabs within returnable max |

**Confirm** posts `SALE_RETURN` stock.

---

## 9. Payments

### 9.1 Customer Payments

Record Payment / Record Advance  

Fields: Customer* · Invoice · Use advance first · Date* · Cash received now* · Mode · Reference  

Modes: CASH · CHEQUE · NEFT · UPI · CARD · OTHER  

### 9.2 Division Payments

**Purpose:** Money paid against purchases by division.

| Field | Description |
|-------|-------------|
| Division* | Payee division |
| Invoice* | For invoice payments |
| Date* / Amount* | Payment |
| Mode / Reference | Same modes |

(Wholesaler UI is invoice-oriented for division payments; retailer supplier payments also expose an Advance toggle.)

---

## 10. Match requests & incoming orders

### 10.1 Match Requests

Retailers send connection requests. You decide:

| Action | Meaning |
|--------|---------|
| Accept | Retailer can browse your catalog & place orders |
| Reject | Decline (optional reason) |

Only **APPROVED** (by admin) and not blocked wholesalers appear for retailers to discover.

### 10.2 Orders (incoming)

| Status | Your actions |
|--------|----------------|
| PENDING | **Accept** or **Reject** |
| ACCEPTED | **Dispatch** |
| Others | View details |

#### Accept modal fields

| Field | Description |
|-------|-------------|
| Accepted qty | Qty you accept |
| Free qty | Free goods if any |
| Batch id | Batch to fulfill |
| Wholesaler notes | Note to retailer |
| Rejection reason | If rejecting |

Retailer side later confirms delivery and may convert to a purchase.

---

## 11. Reports

Same hubs as retailer:

### Inventory Reports

| Tab | Content |
|-----|---------|
| Stock List | Stock & product/supplier context |
| Mfg Stockist | Manufacturer ↔ stockist view |
| Non Moving | Slow / non-moving stock |

### Day Book

Money in (sales + customer payments) · Money out (division/supplier payments) · Cash position for a date.

### Ledger

| Tab | Content |
|-----|---------|
| Customer Ledger | Receivables |
| Supplier Ledger | Payables / supplier side |

### GSTR-1 / GSTR-2

| Tab | Content |
|-----|---------|
| GSTR-1 | B2B, B2C, CDN/Returns, HSN (sales) |
| GSTR-2 | Purchase B2B, CDN, HSN |

Date range + Apply + **Export CSV** per section.

---

## 12. Users, roles & profile

### Users

Add staff: Full name* · Email* · Role*

### Roles & Access

Permission matrix: Add / View / Update / Delete on resources (Users, Roles, Divisions, Vendors, Manufacturers, Products, Purchases, Sales, Payments, Orders, etc.).

### Profile settings

Personal · Business (Firm, GST, licenses) · Documents · Address · Status badges.

---

## 13. Retailer vs Wholesaler differences

| Area | Retailer | Wholesaler / Manufacturer |
|------|----------|---------------------------|
| Role chip | Retailer | Wholesaler |
| Buy-from master | **Suppliers** | **Divisions** |
| Sales UX | Counter, walk-in, MRP, loose tabs, cash change | B2B invoice, sales rate, credit focus |
| Sales return | Invoice optional | Invoice required |
| Payables menu | Supplier Payments (+ Advance) | Division Payments |
| Marketplace | Find wholesalers, order catalog, my orders | Match requests, incoming orders |
| Prescriptions | Yes | Hidden |
| Product schemes | Limited | Scheme block on products |
| Dashboard Record Payment | Supplier payments | Customer payments |

---

## 14. Important concepts

| Concept | Meaning |
|---------|---------|
| Division | Purchase/sales node under a manufacturer |
| Confirm | Posts immutable inventory transactions |
| Sale / Purchase lock | Blocks confirm until cleared |
| Soft delete | Hide master; keep historical references |
| Advance | On-account money applied before cash |
| Match request | Retailer ↔ Wholesaler trading connection |
| Admin approval | Required before full app + marketplace visibility |

---

## 15. Everyday checklist

1. Clear **Match Requests** and process **Orders** (Accept → Dispatch).  
2. Confirm **Purchases** to keep batch stock correct.  
3. Raise **Sales invoices**; Confirm; collect via **Customer Payments**.  
4. Pay divisions via **Division Payments**.  
5. Watch manufacturer **locks** before month-end confirms.  
6. Export **GSTR** and review **Ledger** / **Non Moving**.  

---

*App: Chaino Pharma · Audience: Wholesaler / Manufacturer account · Use with your sales & warehouse team.*
