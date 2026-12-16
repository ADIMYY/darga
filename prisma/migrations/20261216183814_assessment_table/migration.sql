/*
  Warnings:

  - You are about to drop the column `date` on the `Grade` table. All the data in the column will be lost.
  - You are about to drop the column `maxScore` on the `Grade` table. All the data in the column will be lost.
  - You are about to drop the column `subjectId` on the `Grade` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[studentId,assessmentId]` on the table `Grade` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `assessmentId` to the `Grade` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Grade" DROP CONSTRAINT "Grade_subjectId_fkey";

-- DropIndex
DROP INDEX "Grade_studentId_date_idx";

-- AlterTable
ALTER TABLE "Grade" DROP COLUMN "date",
DROP COLUMN "maxScore",
DROP COLUMN "subjectId",
ADD COLUMN     "assessmentId" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "Assessment" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "maxScore" DOUBLE PRECISION NOT NULL,
    "subjectId" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,

    CONSTRAINT "Assessment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Assessment_teacherId_date_idx" ON "Assessment"("teacherId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "Assessment_teacherId_title_date_key" ON "Assessment"("teacherId", "title", "date");

-- CreateIndex
CREATE INDEX "Grade_assessmentId_idx" ON "Grade"("assessmentId");

-- CreateIndex
CREATE UNIQUE INDEX "Grade_studentId_assessmentId_key" ON "Grade"("studentId", "assessmentId");

-- AddForeignKey
ALTER TABLE "Assessment" ADD CONSTRAINT "Assessment_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Assessment" ADD CONSTRAINT "Assessment_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Grade" ADD CONSTRAINT "Grade_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "Assessment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
