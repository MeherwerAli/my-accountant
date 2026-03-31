-- UUID generator extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create Enums
CREATE TYPE "Role" AS ENUM ('ADMIN', 'ACCOUNTANT', 'VIEWER');
CREATE TYPE "PaymentMethod" AS ENUM ('bank_transfer', 'card', 'cheque', 'other');
CREATE TYPE "InvoiceStatus" AS ENUM ('draft', 'sent', 'partially_paid', 'paid', 'overdue');
CREATE TYPE "VendorBillStatus" AS ENUM ('unpaid', 'partially_paid', 'paid', 'overdue');
CREATE TYPE "PaymentSourceType" AS ENUM ('CASH', 'OFFICIAL');
CREATE TYPE "SalaryAdvanceStatus" AS ENUM ('open', 'applied');

-- Users and Auth
CREATE TABLE "User" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "email" TEXT NOT NULL UNIQUE,
    "name" TEXT,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'ACCOUNTANT',
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE "RefreshToken" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "token" TEXT NOT NULL UNIQUE,
    "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE "AuditLog" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "oldValue" JSONB,
    "newValue" JSONB,
    "userId" UUID REFERENCES "User"("id") ON DELETE SET NULL,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Master data
CREATE TABLE "Client" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "openingBalance" NUMERIC NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "deletedAt" TIMESTAMP WITH TIME ZONE
);

CREATE TABLE "Vendor" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "openingBalance" NUMERIC NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "deletedAt" TIMESTAMP WITH TIME ZONE
);

CREATE TABLE "Employee" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "email" TEXT,
    "position" TEXT,
    "startDate" TIMESTAMP WITH TIME ZONE,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE "Category" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL UNIQUE,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE "Project" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL UNIQUE,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE "Tag" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL UNIQUE,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Cash payments
CREATE TABLE "CashPayment" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "date" TIMESTAMP WITH TIME ZONE NOT NULL,
    "clientId" UUID NOT NULL REFERENCES "Client"("id"),
    "amount" NUMERIC(14,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'AED',
    "notes" TEXT,
    "categoryId" UUID REFERENCES "Category"("id"),
    "projectId" UUID REFERENCES "Project"("id"),
    "tagId" UUID REFERENCES "Tag"("id"),
    "attachmentUrl" TEXT,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "deletedAt" TIMESTAMP WITH TIME ZONE,
    "createdByUserId" UUID NOT NULL REFERENCES "User"("id")
);

-- Official payments
CREATE TABLE "OfficialPayment" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "date" TIMESTAMP WITH TIME ZONE NOT NULL,
    "clientId" UUID NOT NULL REFERENCES "Client"("id"),
    "invoiceNumber" TEXT NOT NULL,
    "amountBeforeTax" NUMERIC(14,2) NOT NULL,
    "taxPercent" NUMERIC(5,2) NOT NULL,
    "taxAmount" NUMERIC(14,2) NOT NULL,
    "totalAmount" NUMERIC(14,2) NOT NULL,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "referenceNumber" TEXT,
    "notes" TEXT,
    "attachmentUrl" TEXT,
    "categoryId" UUID REFERENCES "Category"("id"),
    "projectId" UUID REFERENCES "Project"("id"),
    "tagId" UUID REFERENCES "Tag"("id"),
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "deletedAt" TIMESTAMP WITH TIME ZONE,
    "createdByUserId" UUID NOT NULL REFERENCES "User"("id")
);

-- Invoices
CREATE TABLE "Invoice" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "clientId" UUID NOT NULL REFERENCES "Client"("id"),
    "invoiceNumber" TEXT NOT NULL,
    "invoiceDate" TIMESTAMP WITH TIME ZONE NOT NULL,
    "dueDate" TIMESTAMP WITH TIME ZONE NOT NULL,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'draft',
    "subtotal" NUMERIC(14,2) NOT NULL,
    "taxPercent" NUMERIC(5,2),
    "taxAmount" NUMERIC(14,2) NOT NULL DEFAULT 0,
    "totalAmount" NUMERIC(14,2) NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "deletedAt" TIMESTAMP WITH TIME ZONE,
    CONSTRAINT "Invoice_client_invoiceNumber_unique" UNIQUE ("clientId", "invoiceNumber")
);

CREATE TABLE "InvoiceLineItem" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "invoiceId" UUID NOT NULL REFERENCES "Invoice"("id") ON DELETE CASCADE,
    "description" TEXT NOT NULL,
    "qty" NUMERIC(10,2) NOT NULL,
    "rate" NUMERIC(14,2) NOT NULL,
    "lineTotal" NUMERIC(14,2) NOT NULL
);

CREATE TABLE "InvoicePaymentAllocation" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "invoiceId" UUID NOT NULL REFERENCES "Invoice"("id") ON DELETE CASCADE,
    "paymentSourceType" "PaymentSourceType" NOT NULL,
    "paymentSourceId" TEXT NOT NULL,
    "allocatedAmount" NUMERIC(14,2) NOT NULL,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Vendor payables
CREATE TABLE "VendorBill" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "vendorId" UUID NOT NULL REFERENCES "Vendor"("id"),
    "billNumber" TEXT NOT NULL,
    "billDate" TIMESTAMP WITH TIME ZONE NOT NULL,
    "dueDate" TIMESTAMP WITH TIME ZONE NOT NULL,
    "amount" NUMERIC(14,2) NOT NULL,
    "status" "VendorBillStatus" NOT NULL DEFAULT 'unpaid',
    "notes" TEXT,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "deletedAt" TIMESTAMP WITH TIME ZONE,
    CONSTRAINT "VendorBill_vendor_bill_unique" UNIQUE ("vendorId", "billNumber")
);

CREATE TABLE "VendorPayment" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "vendorId" UUID NOT NULL REFERENCES "Vendor"("id"),
    "date" TIMESTAMP WITH TIME ZONE NOT NULL,
    "amount" NUMERIC(14,2) NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "referenceNumber" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE "VendorPaymentAllocation" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "vendorBillId" UUID NOT NULL REFERENCES "VendorBill"("id") ON DELETE CASCADE,
    "vendorPaymentId" UUID NOT NULL REFERENCES "VendorPayment"("id") ON DELETE CASCADE,
    "allocatedAmount" NUMERIC(14,2) NOT NULL,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Salaries
CREATE TABLE "SalaryPolicy" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "employeeId" UUID NOT NULL UNIQUE REFERENCES "Employee"("id"),
    "baseSalary" NUMERIC(14,2) NOT NULL,
    "startDate" TIMESTAMP WITH TIME ZONE NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT TRUE,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE "SalaryDue" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "employeeId" UUID NOT NULL REFERENCES "Employee"("id"),
    "yearMonth" TEXT NOT NULL,
    "baseSalary" NUMERIC(14,2) NOT NULL,
    "advancesApplied" NUMERIC(14,2) NOT NULL DEFAULT 0,
    "amountPaid" NUMERIC(14,2) NOT NULL DEFAULT 0,
    "remainingDue" NUMERIC(14,2) NOT NULL,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT "SalaryDue_employee_month_unique" UNIQUE ("employeeId", "yearMonth")
);

CREATE TABLE "SalaryPayment" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "employeeId" UUID NOT NULL REFERENCES "Employee"("id"),
    "date" TIMESTAMP WITH TIME ZONE NOT NULL,
    "yearMonthApplied" TEXT NOT NULL,
    "amount" NUMERIC(14,2) NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE "SalaryAdvance" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "employeeId" UUID NOT NULL REFERENCES "Employee"("id"),
    "date" TIMESTAMP WITH TIME ZONE NOT NULL,
    "amount" NUMERIC(14,2) NOT NULL,
    "notes" TEXT,
    "remainingAdvance" NUMERIC(14,2) NOT NULL,
    "status" "SalaryAdvanceStatus" NOT NULL DEFAULT 'open',
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);
