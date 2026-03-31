-- AlterTable
ALTER TABLE "SalaryPolicy" ADD COLUMN     "allowances" DECIMAL(14,2) NOT NULL DEFAULT 0,
ADD COLUMN     "cashIncentives" DECIMAL(14,2) NOT NULL DEFAULT 0;
