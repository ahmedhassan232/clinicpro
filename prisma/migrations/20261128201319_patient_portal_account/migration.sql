-- AlterTable
ALTER TABLE "patients" ADD COLUMN     "userId" TEXT;

-- CreateIndex
CREATE INDEX "patients_userId_idx" ON "patients"("userId");

-- AddForeignKey
ALTER TABLE "patients" ADD CONSTRAINT "patients_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
