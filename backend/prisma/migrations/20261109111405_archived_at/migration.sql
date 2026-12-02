/*
  Warnings:

  - You are about to drop the column `isArchived` on the `Accounts` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Accounts" DROP COLUMN "isArchived",
ADD COLUMN     "archivedAt" TIMESTAMP(3);
