-- AlterEnum
ALTER TYPE "DocumentStatus" ADD VALUE 'NEEDS_REVIEW';

-- AlterTable
ALTER TABLE "Document" ADD COLUMN     "typeConfidence" DOUBLE PRECISION;
