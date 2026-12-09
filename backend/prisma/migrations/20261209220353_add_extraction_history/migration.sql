-- CreateTable
CREATE TABLE "ExtractionHistory" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "attempt" INTEGER NOT NULL,
    "type" "DocumentType" NOT NULL,
    "status" "DocumentStatus" NOT NULL,
    "fields" JSONB NOT NULL,
    "reason" TEXT,
    "reviewer" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExtractionHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ExtractionHistory_documentId_idx" ON "ExtractionHistory"("documentId");

-- CreateIndex
CREATE UNIQUE INDEX "ExtractionHistory_documentId_attempt_key" ON "ExtractionHistory"("documentId", "attempt");

-- AddForeignKey
ALTER TABLE "ExtractionHistory" ADD CONSTRAINT "ExtractionHistory_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;
