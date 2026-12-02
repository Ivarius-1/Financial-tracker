-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "citext";

-- AlterTable
ALTER TABLE "Categories" ALTER COLUMN "name" SET DATA TYPE CITEXT;
