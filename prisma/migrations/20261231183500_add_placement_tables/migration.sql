-- CreateTable
CREATE TABLE "placement_recruiters" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "logo_path" TEXT NOT NULL,
    "website_url" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_visible" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "placement_recruiters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_items" (
    "id" SERIAL NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "batch" TEXT,
    "file_path" TEXT NOT NULL,
    "contact_email" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_visible" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "placement_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "placement_recruiters_is_visible_sort_order_idx" ON "placement_recruiters"("is_visible", "sort_order");

-- CreateIndex
CREATE INDEX "placement_items_type_is_visible_sort_order_idx" ON "placement_items"("type", "is_visible", "sort_order");
