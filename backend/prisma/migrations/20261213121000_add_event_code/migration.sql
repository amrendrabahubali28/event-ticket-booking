-- AlterTable
ALTER TABLE "Event" ADD COLUMN "code" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Event_code_key" ON "Event"("code");
