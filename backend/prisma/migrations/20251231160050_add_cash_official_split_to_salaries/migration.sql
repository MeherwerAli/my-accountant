-- AlterTable
ALTER TABLE "SalaryDue" ADD COLUMN     "cashAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
ADD COLUMN     "officialAmount" DECIMAL(14,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "SalaryPolicy" ADD COLUMN     "cashSalary" DECIMAL(14,2) NOT NULL DEFAULT 0,
ADD COLUMN     "officialSalary" DECIMAL(14,2) NOT NULL DEFAULT 0;
