import Link from 'next/link';
import { DepartmentPage } from '@/components/Department';
import { programmes as fallbackProgrammes } from '@/lib/ddu-content';
import { getCourseNavInfo, getCourseOrderFallback } from '@/lib/nav-programmes';
import { getPageHero } from '@/lib/page-hero';
import { prisma } from '@/lib/public-prisma';

export const revalidate = 300;

export const metadata = { title: 'Admissions and programme outcomes | DDUKK, CUSAT' };

export default async function Admissions() {
  const [dbCourses, heroData] = await Promise.all([
    prisma.course
      .findMany({
        select: {
          id: true,
          code: true,
          title: true,
          level: true,
          duration: true,
          intake: true,
          eligibility: true,
          description: true,
          highlights: true,
          sortOrder: true,
          schemes: {
            select: { id: true, year: true, scheme: true, pdfUrl: true, sortOrder: true },
            orderBy: { sortOrder: 'asc' },
          },
        },
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      })
      .catch((error) => {
        console.error('Failed to fetch courses for admissions:', error);
        return [];
      }),
    getPageHero('admissions'),
  ]);

  const courses = (dbCourses.length > 0 ? dbCourses : fallbackProgrammes)
    .slice()
    .sort((a, b) => {
      if ((a.sortOrder ?? 0) !== (b.sortOrder ?? 0)) {
        return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      }
      return getCourseOrderFallback(a) - getCourseOrderFallback(b);
    });

  return (
    <DepartmentPage title={heroData.title} subtitle={heroData.subtitle} image={heroData.image}>
      <section>
        <h2>Applying through CUSAT CAT</h2>
        <p>
          DDUKK selects students through the Cochin University of Science and Technology Common Admission Test.
          Kerala government reservation rules and applicable marks relaxations apply. Check the current CUSAT
          prospectus for final eligibility, equivalence, seats and deadlines before applying.
        </p>
        <a href="https://admissions.cusat.ac.in/" target="_blank" rel="noopener noreferrer">
          Admissions and prospectus ↗
        </a>
        <a href="https://admissions.cusat.ac.in/?tag=lastrank" target="_blank" rel="noopener noreferrer">
          Previous closing ranks ↗
        </a>
      </section>

      <section id="outcomes">
        <h2>Eligibility and programme overview</h2>
        {courses.map((course) => {
          const navInfo = getCourseNavInfo(course);
          const highlights = (course.highlights || []).filter((h) => h && h.trim());
          const firstScheme = course.schemes?.[0];

          return (
            <article id={course.id} key={course.id}>
              <h3>
                {course.title} · {course.duration}
                {typeof course.intake === 'number' && course.intake > 0 ? ` · ${course.intake} seats` : ''}
              </h3>
              {course.eligibility && (
                <p>
                  <b>Entry requirements.</b> {course.eligibility}
                </p>
              )}
              {course.description && (
                <p>
                  <b>Overview.</b> {course.description.split(/\n{2,}/)[0]}
                </p>
              )}
              {highlights.length > 0 && (
                <p>
                  <b>Key focus areas.</b> {highlights.join('; ')}
                </p>
              )}
              {firstScheme?.pdfUrl && (
                <a href={firstScheme.pdfUrl} target="_blank" rel="noopener noreferrer">
                  {firstScheme.scheme || 'Syllabus (PDF)'}
                </a>
              )}
              <Link href={navInfo.href}>Programme curriculum &amp; details →</Link>
            </article>
          );
        })}
        <p>
          <a href="https://kaushalkendra.cusat.ac.in/po.html" target="_blank" rel="noopener noreferrer">
            Full educational objectives and programme outcomes ↗
          </a>
        </p>
      </section>
    </DepartmentPage>
  );
}
