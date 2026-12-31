import { Collection, DepartmentPage } from '@/components/Department';
import media from '@/lib/department-archive.json';

export const metadata = { title: 'Kaushal Ideate | DDUKK, CUSAT' };

export default function Page() {
  return <DepartmentPage title="Kaushal Ideate" image="/ddu/archive/gallery4.webp">
    <section><h2>Entrepreneurship Development Club</h2>
    <p>Kaushal Ideate brings students, alumni and staff together to test ideas for businesses and social enterprises. Students can pitch to business leaders, meet founders and find collaborators before they graduate.</p>
    <p>The club connects aspiring founders with university mentors, entrepreneurs in residence at CITTIC, incubator managers and the Kerala Startup Mission network.</p>
    <a href="https://kaushalkendra.cusat.ac.in/kaushalideate.html">Club information ↗</a></section>
    <Collection title="Startup Stories · 2021–22" items={media['eventsstartup-stories']}/>
  </DepartmentPage>;
}
