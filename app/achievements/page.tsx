import { Collection, DepartmentPage } from '@/components/Department';
import media from '@/lib/department-archive.json';

export const metadata = { title: 'Student and alumni achievements | DDUKK, CUSAT' };

export default function Page() {
  return <DepartmentPage title="Student and alumni achievements" image="/ddu/archive/gallery0.webp">
    <section><h2>Alumni spotlight</h2><p>Devaki R Menon works with micro, small and medium enterprises on management challenges.</p><a href={media.awards[0].href}>Read the interview with Devaki R Menon ↗</a></section>
    <Collection title="Student achievements" items={media.awards.slice(1)}/>
  </DepartmentPage>;
}
