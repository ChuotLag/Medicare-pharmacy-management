# MediCare Pharmacy Management System

A full-stack multi-tenant pharmacy management system designed to support pharmacy operations, point-of-sale transactions, inventory tracking, prescription management, electronic invoices, reporting, customer management, doctor workflows, and multi-store administration.

**Frontend:** Angular  
**Backend:** ASP.NET Core Web API  
**Database:** SQL Server  
**Architecture:** Multi-tenant / Clean Architecture  

---

## Tech Stack

### Frontend

- Angular
- TypeScript
- HTML5 / CSS3
- Angular Standalone Components
- Responsive UI
- Internationalization (i18n)

### Backend

- ASP.NET Core Web API
- Entity Framework Core
- JWT Authentication & Authorization
- RESTful API
- Clean Architecture

### Database

- Microsoft SQL Server
- Entity Framework Core Migrations
- Multi-tenant database architecture

---

## Main Features

### Authentication & Authorization

- JWT-based authentication
- Role-based authorization
- System Admin
- Store Owner
- Doctor
- Customer

### System Administration

- System administrator dashboard
- Pharmacy/store management
- Doctor account management

### Store Management

- Store dashboard
- Multi-store management
- Automatic store database provisioning
- Store owner management
- Store settings

### Product & Category Management

- Product CRUD
- Product category management
- Barcode support
- Product image upload
- Search and pagination

### Inventory Management

- Inventory batch management
- Batch number tracking
- Manufacturing and expiration dates
- Low-stock detection
- Near-expiry detection
- Stock status indicators

### Point of Sale

- Pharmacy POS interface
- Product selection and order processing
- Customer selection
- Sales transaction management

### Prescription Management

- Prescription management for pharmacies
- Doctor prescription management
- Prescription review workflow

### Doctor Portal

- Doctor dashboard
- Prescription management

### Customer Management

- Customer CRUD
- Customer search
- Customer account status management

### Electronic Invoices

- Electronic invoice management

### Reports

- Pharmacy reports and statistics

### Dashboards

- Store operational dashboard
- System administrator dashboard
- Doctor dashboard

---

## Architecture

The project is divided into two main applications:

```text
MediCare Pharmacy
│
├── frontend/
│   └── Angular
│       └── src/app/pages/
│           ├── system-admin/
│           │   ├── dashboard/
│           │   ├── doctors/
│           │   └── stores/
│           │
│           ├── doctor/
│           │   ├── dashboard/
│           │   └── prescriptions/
│           │
│           └── store/
│               ├── dashboard/
│               ├── categories/
│               ├── products/
│               ├── inventory/
│               ├── customers/
│               ├── pos/
│               ├── prescriptions/
│               ├── electronic-invoices/
│               ├── reports/
│               └── settings/
│
└── backend/
    ├── MediCarePharmacy.Api
    ├── MediCarePharmacy.Application
    ├── MediCarePharmacy.Domain
    └── MediCarePharmacy.Infrastructure
```
---

The backend follows a Clean Architecture approach, separating API, application logic, domain models, and infrastructure concerns. 
The system also uses a multi-tenant database architecture to support multiple pharmacy stores with isolated store data.




