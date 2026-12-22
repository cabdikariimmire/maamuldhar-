# Tailor Management SaaS

## System Requirements and Overview Document

**Document version:** 1.1\
**Date:** 12 November 2026\
**System type:** Multi-Tenant Tailor Shop Management System (SaaS) — MERN Stack

------------------------------------------------------------------------

## 1. Introduction

This system is a software platform for managing tailoring shops. Its
purpose is to digitize shop operations and reduce dependence on
handwritten notebooks, especially for customer registration,
measurements, fabric selection, orders, staff assignments, deposits, and
payments.

The platform will operate as a **Multi-Tenant SaaS** application.
Multiple tailoring shops will use the same application, while each shop
will have its own isolated customers, employees, fabrics, inventory,
orders, payments, and reports. One shop must never be able to access
another shop's data.

## 2. Existing Problem

In the traditional workflow used by some tailoring shops:

1.  A customer visits the shop.
2.  Staff take the customer's body measurements.
3.  The customer selects a fabric from the fabrics available in the
    shop.
4.  A small piece of the selected fabric is cut and attached to the
    customer's paper record so the shop can identify the fabric if the
    customer returns later.
5.  Measurements and order details are written in a notebook.
6.  The shop collects an advance payment (deposit), and the remaining
    balance is collected when the garment is completed.

This manual process can lead to lost records, incorrect fabric
identification, inaccurate stock counts, and difficulty tracking orders
and payments.

The system will store this information digitally. Each fabric available
in a shop is registered once with its name and image. When creating an
order, staff select from the fabrics already registered for that shop
instead of registering the same fabric again for every customer.

## 3. System Goals

-   Store customer information and measurements in an organized way.
-   Register fabrics available in the shop using a name, image, and
    pricing information.
-   Track fabric quantities in meters accurately.
-   Automatically deduct fabric from inventory after cutting is
    confirmed.
-   Link every order to a customer, measurements, selected fabric, and
    assigned tailor.
-   Track deposits, additional payments, and outstanding balances.
-   Help shop owners understand revenue, costs, and profit.
-   Allow multiple shops to use one platform while keeping their data
    separate.
-   Allow the Super Admin to manage shops and their subscriptions.

## 4. Multi-Tenant SaaS Structure

### 4.1 Super Admin

The Super Admin manages the overall platform. Only the Super Admin can
register new tailoring shops.

Super Admin capabilities: - Register new tailoring shops. - Create
tenant/shop accounts. - Enter shop and owner information. - Assign a
subscription plan. - Set subscription start and end dates. - Monitor
subscription status. - Renew, suspend, and reactivate shop accounts. -
Manage all tenants. - View an overall summary of subscriptions and
platform revenue.

**Confirmed decision:** Shops cannot register themselves. Only the Super
Admin can create a new tenant.

### 4.2 Tenant / Tailor Shop & Multi-Branch

Each tenant represents one independent tailoring shop and may have **multiple branches**. Every shop has its own: - Shop name and profile. - Owner (Shop Owner). - One or more branches. - Employees and individual user accounts (assigned to a specific branch or across branches). - Customers (shared across the shop's branches). - Measurements. - Fabrics and branch-level inventory. - Branch-level orders, payments, and expenses. - Per-branch and consolidated shop reports.

**Confirmed decision:** A single shop (tenant) can have multiple branches. The Shop Owner can view all branches of their shop, while branch staff operate within their assigned branch.

**Critical rule:** Tenant A must never view, modify, or delete Tenant
B's data. Data isolation must be enforced by the backend and database,
not merely by hiding information in the frontend.

### 4.3 Creating a New Shop

When the Super Admin creates a shop, the initial information may
include: - Shop name. - Owner's name. - Owner's phone number. - Login
username or email. - Initial password or a secure password setup
process. - Subscription plan. - Subscription start date. - Subscription
end date. - Account status.

The shop owner can then create individual accounts for employees.

## 5. Users, Roles, and Permissions

Each person using the system must have an individual account. Employees
must not share one account.

Planned roles:

  -----------------------------------------------------------------------
  Role                                Description
  ----------------------------------- -----------------------------------
  Super Admin                         Manages the platform, tenants, and
                                      subscriptions

  Shop Owner                          Owns the shop and manages its
                                      operations and employees

  Manager                             Manages daily shop operations
                                      according to assigned permissions

  Receptionist                        Registers customers, measurements,
                                      and orders

  Tailor                              Views assigned orders,
                                      measurements, and work details

  Cashier                             Records deposits and customer
                                      payments
  -----------------------------------------------------------------------

The exact permissions for each role must be defined during API and UI
design. Users should only be allowed to perform actions relevant to
their responsibilities.

## 6. Subscription Management

### 6.1 Subscription Plans and Payment Verification

The platform will support: - Monthly subscriptions. - Yearly
subscriptions.

**Confirmed decision:** Subscription payments and renewals are verified **manually by the Super Admin**. The Super Admin confirms receipt of payment and sets or renews the subscription start and end dates (including any trial period if granted). Plan prices and feature limits can be configured by the Super Admin.

### 6.2 While a Subscription Is Active

The shop can use the features allowed by its plan, such as: - Creating
and editing records. - Registering customers. - Creating orders. -
Managing fabrics and inventory. - Recording payments. - Viewing reports.

### 6.3 When a Subscription Expires

**Confirmed decision: Read-only access (Option B).**

When a shop's subscription expires: - The owner and employees can still
log in. - They can view existing data. - They can view customers,
measurements, fabrics, orders, and reports. - They cannot create new
records. - They cannot edit existing records. - They cannot record new
payments. - The system displays a message explaining that the
subscription has expired and renewal is required. - Once the Super Admin
confirms renewal, write access is automatically restored.

This restriction must be enforced by the backend for all write
operations. Disabling buttons in the frontend alone is not sufficient.

## 7. Customer Management

Each customer will have an individual profile.

Basic information: - Customer name. - Phone number. - Unique Customer
ID. - Registration date. - Optional additional notes.

Features: - Register a new customer. - Search for an existing
customer. - View the customer's previous orders. - View the customer's
measurements. - View payments and outstanding balances. - Create a new
order for an existing customer.

## 8. Measurements Management

Customer measurements must be stored digitally and linked to the
customer and relevant order.

Measurements depend on the garment type. Examples include: - Shoulder. -
Chest. - Waist. - Sleeve. - Length. - Other measurements required by the
tailor.

The system must support different measurement sets for different garment
types. Creating new measurements must not accidentally overwrite
measurements used for an older order. Each order should preserve the
measurements used at the time it was created, either directly or through
a measurement snapshot.

## 9. Fabric Management and Fabric Inventory

### 9.1 Registering Fabric

Whenever new fabric arrives at a shop, it is registered once. Staff do
not create a new fabric record every time a customer selects fabric.
Customers select from the fabrics already registered for that shop.

The registration form should remain simple and contain: 1. Fabric name.
2. Fabric image. 3. Total quantity received, in meters. 4. Total
purchase cost. 5. Total intended selling value.

These are the main values entered by staff. The system calculates the
per-meter cost and expected profit automatically.

### 9.2 Fabric Pricing Example

Example fabric: - Name: Navy Blue. - Quantity: 30 meters. - Total
purchase cost: \$30. - Total selling value: \$60.

The system calculates:

  Calculation                 Result
  ------------------------- --------
  Cost per meter                 \$1
  Selling price per meter        \$2
  Profit per meter               \$1
  Total cost                    \$30
  Total selling value           \$60
  Expected total profit         \$30

Formulas: - Cost per meter = Total purchase cost ÷ Total meters. -
Selling price per meter = Total selling value ÷ Total meters. - Expected
profit per meter = Selling price per meter − Cost per meter. - Expected
total profit = Total selling value − Total purchase cost.

### 9.3 Fabric Consumption

A standard fabric consumption amount will be configured for each garment
type.

Examples: - Shirt: 2 meters. - Trousers: 1.5 meters.

When creating an order, the system automatically suggests the standard
quantity required for the selected garment. The cutting staff member can
adjust the quantity to the actual amount before confirming the cutting.

**Confirmed decision:** Standard consumption is configured in advance,
and staff can correct the quantity before confirming the cut.

### 9.4 When Inventory Is Deducted

Fabric must not be deducted when an order is merely created or when a
fabric is selected. It is deducted only after the cutting staff member
confirms that the fabric has actually been cut.

Example: - Previous stock: 30 meters. - Fabric cut for a shirt: 2
meters. - Remaining stock: 28 meters.

Formula:

`Remaining stock = Previous stock − Confirmed used meters`

If an order is cancelled before cutting, no stock is deducted. If the
fabric has already been cut and the order is later cancelled, stock can
only be restored when the fabric is physically returned and confirmed
reusable.

### 9.5 Stock Movement History

The system must keep a record of every inventory movement: - New fabric
received. - Fabric cut for an order. - Fabric returned to inventory. -
Stock adjustment made by an authorized manager.

Each movement record should show the date, quantity, movement type,
related order, and user who performed or confirmed the action.

### 9.6 Low Stock Alerts

The shop should be able to set a low-stock threshold. When the remaining
fabric quantity reaches or falls below that threshold, the system
displays an alert.

### 9.7 Fabric Sales (by the Meter) vs. Fabric Used for Tailoring

**Confirmed decision:** Fabric can be sold directly to customers **by the meter** (Direct Fabric Sale).

The system must distinguish between: - Fabric sold directly to a
customer by the meter. - Fabric consumed as part of a tailoring order.

Inventory for the relevant branch (`branch_id`) is deducted when the sale or cutting is confirmed. However,
reports and profit calculations must distinguish these two cases.

## 10. Order Management

Every order should be linked to: - Customer. - Garment type. -
Measurements. - Selected fabric. - Estimated and actual fabric
consumption. - Assigned tailor. - Total order price. - Deposit and other
payments. - Remaining balance. - Order date. - Expected completion
date. - Order status.

Examples of garment types include shirts, trousers, suits, and other
types that the shop can configure.

### 10.1 Order Workflow

Planned order statuses:

1.  Pending -- The order has been registered.
2.  Assigned -- A tailor has been assigned.
3.  In Progress -- Work is underway.
4.  Ready -- The garment is completed.
5.  Delivered -- The garment has been handed to the customer.

Additional statuses such as Cancelled or On Hold may be added when the
workflow is finalized.

### 10.2 Tailor Assignment

The owner, manager, or another authorized user assigns an order to a
specific tailor.

The tailor can view: - Orders assigned to them. - Customer name. -
Garment type. - Measurements. - Fabric name and image. - Allocated
fabric quantity. - Expected completion date.

Tailors must not access unrelated information or modify records unless
they have been granted the required permission.

## 11. Payments and Deposits

The system must support partial payments.

Example: - Shirt price: \$10. - Deposit paid: \$4. - Remaining balance:
\$6.

Formula:

`Remaining balance = Order total − Total payments received`

Customers may make multiple payments at different times. Example: -
First payment: \$4. - Second payment: \$3. - Final payment: \$3. - Total
paid: \$10. - Remaining balance: \$0.

Each payment must be stored as a separate record containing: - Related
order. - Amount paid. - Payment date. - Payment method, if used. -
Employee who recorded the payment.

The system automatically displays: - Total order amount. - Total amount
paid. - Remaining balance. - Payment status: Unpaid, Partially Paid, or
Paid.

A receipt should be available for each payment.

## 12. Profit, Revenue, and Expenses

The system must distinguish costs, selling prices, revenue, and profit.
It must avoid counting the same value as profit twice.

### 12.1 Fabric Profit

For the 30-meter example: - Total purchase cost: \$30. - Total selling
value: \$60. - Expected profit: \$30. - Cost per meter: \$1. - Selling
price per meter: \$2. - Expected profit per meter: \$1.

If 2 meters are used: - Cost of fabric consumed: \$2. - Reference
selling value of 2 meters: \$4. - Difference: \$2.

However, if those 2 meters are used in a tailoring order, the \$2 must
not automatically be treated as realized profit. The order price and all
relevant costs must be accounted for correctly.

### 12.2 Tailoring Profit

For a tailoring order, the system should distinguish: - Amount charged
to the customer. - Cost of fabric used. - Tailoring labor cost. - Other
direct order costs. - Net profit for the order.

**Confirmed decision (Labor cost):** Each shop is free to configure and record labor costs in the way that suits its workflow (e.g., entering labor cost per order or setting default labor rates per garment type).

General formula:

`Order profit = Order revenue − Fabric cost − Labor cost − Other direct costs`

The method for including fabric value in the order price must be defined
so that fabric is not counted as revenue twice.

### 12.3 Expenses

The shop should be able to record other business expenses, such as rent,
electricity, equipment, and miscellaneous expenses. This helps calculate
the actual business profit.

### 12.4 Reports

Planned reports: - Daily, weekly, and monthly revenue. - Payments
received and outstanding balances. - Orders in progress and completed
orders. - Fabric consumption. - Fabric inventory. - Inventory
valuation. - Fabric profit. - Order profit. - Shop expenses. - Employee
performance.

## 13. Dashboards

### Shop Dashboard

The shop dashboard should provide a concise operational overview: -
Number of customers. - New orders. - Orders in progress. - Orders ready
for collection. - Payments received today. - Outstanding customer
balances. - Fabric quantities and low-stock alerts. - Expenses and
profit for the selected period.

The dashboard must only display data belonging to the currently
authenticated tenant.

### Super Admin Dashboard

The Super Admin dashboard may display: - Total number of shops. - Active
shops. - Shops with expired subscriptions. - Subscriptions expiring
soon. - Monthly and yearly subscriptions. - Subscription revenue. -
Newly registered shops.

## 14. System Modules

The planned main modules are:

1.  Dashboard
2.  Customers
3.  Measurements
4.  Fabrics
5.  Fabric Inventory
6.  Orders
7.  Tailors & Assignments
8.  Payments
9.  Expenses
10. Reports
11. Employees & Permissions
12. Shop Settings
13. Super Admin / Tenant Management
14. Subscription Management

The shop navigation should remain simple. Avoid placing every page
directly in the main sidebar; group less frequently used pages under
appropriate sections.

## 15. Tech Stack & Database Architecture -- Principles

**Technology Stack:** **MERN Stack** (MongoDB, Express.js, React, Node.js).

The preferred database architecture is:

**Shared Database + Shared Collections + `tenant_id` (and `branch_id` where applicable)**

All tenants share the same MongoDB database and collections, while each shop's records
are isolated using `tenant_id`, and branch-scoped records are further separated using `branch_id`.

Expected collections include:

### Platform and tenants

-   `tenants`
-   `branches` (linked to `tenant_id`)
-   `subscriptions`
-   `subscription_plans`
-   `users`
-   `roles`
-   `permissions`

### Shop operations

-   `shop_settings`
-   `customers` (`tenant_id`)
-   `measurements` (`tenant_id`)
-   `fabrics` (`tenant_id`, `branch_id`)
-   `fabric_stock_movements` (`tenant_id`, `branch_id`)
-   `fabric_sales` (`tenant_id`, `branch_id`)
-   `garment_types` (`tenant_id`)
-   `orders` (`tenant_id`, `branch_id`)
-   `tailor_assignments` (`tenant_id`, `branch_id`)
-   `payments` (`tenant_id`, `branch_id`)
-   `expenses` (`tenant_id`, `branch_id`)

The final collection schemas and references will be finalized during MongoDB Schema Design. Every tenant-owned collection must include `tenant_id`.

### Database rules

-   Tenant-owned documents must include `tenant_id` (and `branch_id` for branch-scoped records).
-   Document references (`ObjectId`) must ensure that linked records belong to the same
    tenant.
-   Tenant-scoped unique indexes must include `tenant_id` where
    appropriate.
-   Stock movement and payment records must not be casually deleted;
    corrections must be handled through an auditable process.
-   Money (always USD) and meter quantities must use `Decimal128` (or integer cents)
    rather than floating-point types.
-   Orders must preserve a snapshot of the price and measurement values used when
    the order was created, so later changes do not rewrite historical
    order details.

## 16. Security and Data Isolation

Security requirements: - Secure authentication. - Password hashing. -
Role-based access control (RBAC). - Tenant isolation enforced by the
backend. - The backend must determine the user's tenant from
authenticated server-side context; it must not trust a `tenant_id`
supplied by the browser. - Every API operation that accesses tenant data
must verify tenant ownership. - Super Admin and Shop Owner permissions
must be strictly separated. - Subscription expiry must be checked by the
backend. - Audit logs for important actions, including stock changes,
payments, order changes, user changes, and subscription changes. -
Regular backups and a tested restore process. - Data belonging to one
tenant must never be exposed to another tenant.

## 17. UI/UX and Ease of Use

The system must be simple enough for shop staff to use without
unnecessary complexity.

Principles: - **Language:** The interface supports **both Somali and English** with a language switcher. - **Currency:** All monetary values are always in **USD (`$`)**. - Keep forms short and avoid unnecessary fields. - When registering fabric, staff enter its name, image, total meters, total purchase cost, and total selling value. - The system automatically
calculates per-meter prices, expected profit, and remaining stock. -
Show fabrics by image and name when customers select them. - Allow quick
search for existing customers. - Present measurements and order details
clearly. - Show payment summaries with total, paid, and balance. -
Tailors should see only the work assigned to them. - Display clear
alerts when stock is low or a subscription expires.

## 18. Development Workflow

The project should follow this development sequence:

1.  Requirements -- confirm system requirements and workflows.
2.  Project Plan -- define modules and development phases.
3.  Database Design (ERD) -- design the database structure.
4.  API Design -- define endpoints, permissions, and data contracts.
5.  Frontend -- build the user interface; mock data may be used when
    appropriate.
6.  Backend -- implement business logic, authentication, tenant
    isolation, and APIs.
7.  Database Implementation -- create tables, relationships, indexes,
    and constraints.
8.  Integration -- Frontend → API → Backend → Database.
9.  Testing -- unit, integration, security, tenant-isolation, and
    browser tests.

## 19. Important Test Cases

Before production, the following must be tested.

### Tenant isolation

-   Tenant A cannot view Tenant B's customers.
-   Tenant A cannot view Tenant B's fabrics or orders.
-   A user from Tenant A cannot modify a record belonging to Tenant B.
-   Changing `tenant_id` in a request must not bypass backend
    authorization.

### Fabric inventory

-   For 30 meters purchased for \$30 and intended to be sold for \$60:
    cost per meter = \$1, selling price per meter = \$2, expected margin
    per meter = \$1.
-   After confirming that 2 meters have been cut, stock becomes 28
    meters.
-   An order that has not been cut must not reduce stock.
-   Stock movement history records the cut and the user who confirmed
    it.
-   Stock must not become negative unless explicitly permitted.
-   Stock adjustments must include a reason and an audit record.

### Payments

-   A \$10 order with a \$4 deposit shows a \$6 balance.
-   Multiple payments are added together correctly.
-   Total payments must not exceed the allowed amount unless
    overpayments are explicitly supported.
-   Payment receipts must be accurate.

### Subscription

-   An active subscription allows actions permitted by its plan.
-   An expired subscription allows login and read-only access.
-   An expired subscription blocks create, update, delete, and new
    payment operations.
-   Write access returns after renewal.

## 20. Confirmed Decisions

  -----------------------------------------------------------------------
  Area                                Confirmed decision
  ----------------------------------- -----------------------------------
  System type                         Multi-Tenant Tailor Management SaaS

  Tech Stack                          MERN Stack (MongoDB, Express.js,
                                      React, Node.js)

  Currency                            USD (`$`) always

  UI Languages                        Somali and English (Bilingual)

  Multi-Branch                        A single shop can have multiple
                                      branches

  Shop registration                   Super Admin only

  Subscriptions                       Monthly and Yearly; manual payment
                                      verification by Super Admin

  Employees                           Each employee has an individual
                                      account

  Expired subscription                Read-only access

  Fabric registration                 Name, image, meters, total purchase
                                      cost, and total selling value

  Fabric pricing                      System automatically calculates
                                      per-meter values

  Fabric selection                    Customers select from fabrics
                                      already registered by the shop

  Direct Fabric Sales                 Fabric can be sold directly by the
                                      meter

  Fabric consumption                  Standard consumption per garment;
                                      staff can adjust it

  Stock deduction                     Only after cutting is confirmed

  Labor cost                          Shop-configurable / flexible per
                                      shop workflow

  Deposits                            Partial payments are supported

  Payment balance                     Total order amount minus payments
                                      received

  Employee accounts                   Separate accounts with roles and
                                      permissions
  -----------------------------------------------------------------------

## 21. Items Still Requiring Decisions

The following items have not yet been finalized and must not be treated
as confirmed requirements:

1.  Standardized monthly and yearly subscription prices (managed by Super Admin).
2.  Default seeded garment types and measurement templates (shops can customize their own).
3.  Detailed policy for refunds, orders cancelled after cutting, and reusable fabric returns.

------------------------------------------------------------------------

## Conclusion

This product is a multi-tenant SaaS platform for tailoring shops. The
Super Admin controls shop registration and subscriptions. Each shop has
its own isolated data, employees, customers, fabrics, orders, and
payments.

The Fabric Inventory workflow is intentionally simple. Staff enter the
fabric name, image, quantity in meters, total purchase cost, and total
intended selling value. The system calculates per-meter cost and
expected profit automatically. When fabric is cut for an order and the
cut is confirmed, the inventory quantity is deducted automatically.

The system must be easy to use, financially accurate, and designed to
strictly isolate each tenant's data.
