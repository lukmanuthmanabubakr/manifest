-- CreateEnum
CREATE TYPE "Severity" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- AlterTable
ALTER TABLE "Discrepancy" ADD COLUMN     "severity" "Severity" NOT NULL DEFAULT 'MEDIUM';
