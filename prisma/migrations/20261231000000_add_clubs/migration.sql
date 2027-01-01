-- Add student clubs and club photo galleries
CREATE TABLE IF NOT EXISTS "clubs" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "tagline" TEXT,
  "category" TEXT DEFAULT 'Student Club',
  "description" TEXT NOT NULL,
  "image" TEXT,
  "coordinator_name" TEXT,
  "coordinator_email" TEXT,
  "join_link" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "clubs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "clubs_slug_key"
ON "clubs"("slug");

CREATE INDEX IF NOT EXISTS "clubs_is_active_sort_order_created_at_idx"
ON "clubs"("is_active", "sort_order", "created_at" DESC);

CREATE TABLE IF NOT EXISTS "club_images" (
  "id" SERIAL NOT NULL,
  "club_id" TEXT NOT NULL,
  "image_path" TEXT NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "caption" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "club_images_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "club_images_club_id_fkey" FOREIGN KEY ("club_id") REFERENCES "clubs"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "club_images_club_id_sort_order_idx"
ON "club_images"("club_id", "sort_order");

CREATE TABLE IF NOT EXISTS "_FacultyClubs" (
  "A" TEXT NOT NULL,
  "B" TEXT NOT NULL,

  CONSTRAINT "_FacultyClubs_AB_pkey" PRIMARY KEY ("A", "B"),
  CONSTRAINT "_FacultyClubs_A_fkey" FOREIGN KEY ("A") REFERENCES "clubs"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "_FacultyClubs_B_fkey" FOREIGN KEY ("B") REFERENCES "Faculty"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "_FacultyClubs_B_index"
ON "_FacultyClubs"("B");
