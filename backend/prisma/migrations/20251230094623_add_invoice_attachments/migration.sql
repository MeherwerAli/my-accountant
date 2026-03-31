-- AlterTable
ALTER TABLE "CashPayment" ADD COLUMN     "invoiceId" TEXT;

-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "attachments" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "OfficialPayment" ADD COLUMN     "invoiceId" TEXT;
