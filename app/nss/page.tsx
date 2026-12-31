import { Collection, DepartmentPage } from '@/components/Department';
import media from '@/lib/department-archive.json';

export const metadata = { title: 'National Service Scheme · Unit 11 | DDUKK, CUSAT' };

export default function Page() {
  return <DepartmentPage title="National Service Scheme · Unit 11" image="/ddu/archive/service3.webp">
    <section><h2>Community service at DDUKK</h2>
    <p>Unit 11 began in 2022 with 109 B.Voc. and M.Voc. volunteers and programme officer Sukrutha A.K. Its first project was a two-day clean-up around the CIRM building on 30 and 31 March.</p>
    <dl>
      <dt>May 2022</dt><dd>Ambily Rajesh represented the unit at the National Integration Camp in Peerumedu.</dd>
      <dt>3–9 June 2022</dt><dd>Volunteers planted saplings, distributed handmade paper bags and started a vegetable garden at the department.</dd>
      <dt>International Day of Yoga</dt><dd>Dr. Rani Mathews led a discussion on mental health during the pandemic, followed by a yoga session.</dd>
      <dt>17 September 2022</dt><dd>Thirteen volunteers joined a coastal clean-up organised by the Forest Department’s Social Forestry Division in Ernakulam.</dd>
    </dl></section>
    <Collection title="Camps, outreach and celebrations" items={media.service} photos/>
  </DepartmentPage>;
}
