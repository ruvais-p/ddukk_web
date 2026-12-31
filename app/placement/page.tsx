import Link from 'next/link';
import { Collection, DepartmentPage } from '@/components/Department';
import media from '@/lib/department-archive.json';

export const metadata = { title: 'Placement cell | DDUKK, CUSAT' };

export default function Page() {
  return <DepartmentPage title="Placement cell" image="/ddu/archive/gallery3.webp">
    <section><h2>Placement support</h2>
    <p>The placement cell connects employers with students throughout the year. Faculty and student coordinators help students prepare for recruitment and find opportunities that match their skills.</p>
    <p><b>Placement coordinator</b> · Dr. Rinu C Varghese, Assistant Professor</p>
    <a href="mailto:ddukkplacement@gmail.com">ddukkplacement@gmail.com</a>
    <Link href="/#recruiters">Companies hiring from DDUKK</Link></section>
    <Collection title="Student coordinators · archived roster" items={media.team.map((item,i)=>({...item,title:['Anand OG','Geethika V','Ganga Mahesh','Gouri Raj','Devananda G S','Revathy A'][i],date:['M.Voc. Software Application Development','M.Voc. Banking and Finance','B.Voc.'][Math.floor(i/2)]}))}/>
    <Collection title="Placements · 2023–25" items={media.year2023}/>
    <Collection title="Placements · 2022–25" items={media.year2022}/>
    <Collection title="Placements · 2021–22" items={media.year2021}/>
    <section><h2>Past placement brochures</h2>
      <a href="https://kaushalkendra.cusat.ac.in/Brochure%20M.voc%20MPAD.pdf">M.Voc. MPAD (PDF)</a>
      <a href="https://kaushalkendra.cusat.ac.in/Brochure%20M.voc%20Tmc%20.pdf">M.Voc. TMC (PDF)</a>
      <a href="https://kaushalkendra.cusat.ac.in/B.Voc%20Brochure%20.pdf">B.Voc. (PDF)</a>
    </section>
  </DepartmentPage>;
}
