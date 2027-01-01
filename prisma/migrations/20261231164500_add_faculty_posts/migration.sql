-- Add faculty shared external posts with link preview metadata
CREATE TABLE IF NOT EXISTS "FacultyPost" (
  "id" TEXT NOT NULL,
  "facultyId" TEXT NOT NULL,
  "postUrl" TEXT NOT NULL,
  "platform" TEXT NOT NULL DEFAULT 'External Link',
  "siteName" TEXT,
  "previewTitle" TEXT,
  "previewDescription" TEXT,
  "previewImage" TEXT,
  "caption" TEXT,
  "isVisible" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "FacultyPost_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "FacultyPost_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "Faculty"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "FacultyPost_facultyId_isVisible_sortOrder_createdAt_idx"
ON "FacultyPost"("facultyId", "isVisible", "sortOrder", "createdAt" DESC);
