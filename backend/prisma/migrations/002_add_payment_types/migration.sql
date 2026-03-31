-- Add payment type fields to VendorBill
ALTER TABLE "VendorBill" ADD COLUMN "paymentType" TEXT DEFAULT 'official';
ALTER TABLE "VendorBill" ADD COLUMN "taxAmount" DECIMAL(14,2);
ALTER TABLE "VendorBill" ADD COLUMN "totalAmount" DECIMAL(14,2);

-- Add split payment fields to SalaryPayment
ALTER TABLE "SalaryPayment" ADD COLUMN "officialAmount" DECIMAL(14,2);
ALTER TABLE "SalaryPayment" ADD COLUMN "cashAmount" DECIMAL(14,2);
