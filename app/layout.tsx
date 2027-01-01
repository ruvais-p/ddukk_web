import { connection } from 'next/server';
import { previewWithoutDatabase } from '@/lib/public-prisma';
import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/dm-sans/standard.css';
import '@fontsource-variable/fraunces/standard-italic.css';
import '@/app/globals.css';
import '@/app/site.css';
import '@/app/ddu.css';
import LayoutWrapper from '@/components/LayoutWrapper';
import { getProgrammesNavItems } from '@/lib/nav-programmes-server';
import { DEFAULT_PROGRAMME_ITEMS } from '@/lib/nav-programmes';
import { DEFAULT_DEPARTMENT_EMAIL, getPublicDepartmentEmail } from '@/lib/site-settings';


export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: {
    default: 'DDU Kaushal Kendra | CUSAT',
    template: '%s | DDU Kaushal Kendra - CUSAT',
  },
  description: 'Explore vocational degree programmes in data science, software development and finance at DDU Kaushal Kendra, CUSAT.',
  authors: [{ name: 'DDU Kaushal Kendra, CUSAT' }],
  icons: {
    icon: '/ddu/tree.png',
    shortcut: '/ddu/tree.png',
    apple: '/ddu/tree.png',
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // A Docker build has no DB connection. Render on request instead of caching empty pages.
  if (previewWithoutDatabase && process.env.NODE_ENV === 'production') await connection();

  let programmes = DEFAULT_PROGRAMME_ITEMS;
  let departmentEmail = DEFAULT_DEPARTMENT_EMAIL;
  try {
    [programmes, departmentEmail] = await Promise.all([
      getProgrammesNavItems(),
      getPublicDepartmentEmail(),
    ]);
  } catch (error) {
    console.error('Error fetching programmes in RootLayout:', error);
  }

  return (
    <html lang="en" className="font-sans" suppressHydrationWarning>
      <body
        className="min-h-screen flex flex-col bg-surface-canvas text-on-surface font-sans antialiased"
        suppressHydrationWarning
      >
        <LayoutWrapper initialProgrammes={programmes} departmentEmail={departmentEmail}>
          {children}
        </LayoutWrapper>
      </body>
    </html>
  );
}
