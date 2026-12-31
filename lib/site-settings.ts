import { prisma as publicPrisma } from '@/lib/public-prisma';

export const DEFAULT_DEPARTMENT_EMAIL = 'kaushalkendra@cusat.ac.in';

export async function getPublicDepartmentEmail(): Promise<string> {
  try {
    const settings = await publicPrisma.generalSettings.findUnique({
      where: { id: 'general' },
      select: { departmentEmail: true },
    });
    const email = settings?.departmentEmail?.trim();
    return email || DEFAULT_DEPARTMENT_EMAIL;
  } catch (error) {
    console.error('Failed to load general settings:', error);
    return DEFAULT_DEPARTMENT_EMAIL;
  }
}
