import { DepartmentPage } from '@/components/Department';
import { programmes } from '@/lib/ddu-content';

export const metadata = { title: 'Admissions and programme outcomes | DDUKK, CUSAT' };

const details = [
  {
    source: 'admission_bvoc',
    entry: 'Pass 10+2 from a recognised board with at least 50% and one of these subjects — Mathematics (basic or advanced), Applied Mathematics, Business Mathematics or Statistics. The department lists 40 seats and CAT test code 103.',
    study: 'Students use Python, R and SQL to analyse data. The course covers cloud systems, big data, natural language processing and deep learning alongside enterprise planning, HR analytics and business strategy.',
    outcome: 'Build and evaluate models, manage databases and communicate findings responsibly. Students can exit with a certificate after year one, a diploma after year two, a B.Voc. after year three or honours after year four.',
  },
  {
    source: 'admission_sad',
    entry: 'At least 50% or equivalent CGPA in engineering (IT, computer science or electronics and communication) or a degree in computer science, computer applications, IT, electronics or software development. Relevant B.Voc. degrees in software, AI, data, cloud technologies, IT infrastructure, cybersecurity and electronics are also eligible. The department lists 40 seats.',
    study: 'Students build web and mobile applications using Java, Python, Swift, Android, iOS, SQLite, MEAN and MERN. Other topics include interface design, Unity, C#, cloud services, entrepreneurship, an internship and a final project.',
    outcome: 'Translate user needs into secure applications, test software and work in teams to deliver full-stack and mobile products.',
  },
  {
    source: 'admission_bf',
    entry: 'A bachelor’s degree in any discipline from a recognised university with at least 50% or equivalent CGPA.',
    study: 'Corporate finance, international banking, investment services and risk management are taught alongside Python, AI and financial analytics. Electives cover green finance, wealth management, financial modelling and credit analysis. Students complete short internships and a semester in industry.',
    outcome: 'Handle banking transactions, interpret financial statements, assess credit, use financial software and apply tax and regulatory requirements.',
  },
];

export default function Admissions() {
  return <DepartmentPage title="Admissions" image="/ddu/archive/gallery1.webp">
    <section><h2>Applying through CUSAT CAT</h2>
      <p>DDUKK selects students through the Cochin University of Science and Technology Common Admission Test. Kerala government reservation rules and applicable marks relaxations apply. Check the current CUSAT prospectus for final eligibility, equivalence, seats and deadlines before applying.</p>
      <a href="https://admissions.cusat.ac.in/">Admissions and prospectus ↗</a>
      <a href="https://admissions.cusat.ac.in/?tag=lastrank">Previous closing ranks ↗</a>
    </section>
    <section id="outcomes"><h2>Eligibility and programme outcomes</h2>
      {programmes.map((course,i)=>{
        const item = details[i];
        return <article id={course.id} key={course.id}>
          <h3>{course.title} · {course.duration}</h3>
          <p><b>Entry requirements.</b> {item.entry}</p>
          <p><b>Coursework.</b> {item.study}</p>
          <p><b>Graduate skills.</b> {item.outcome}</p>
          <a href={course.schemes[0].pdfUrl}>Syllabus (PDF)</a>
          <a href={'https://kaushalkendra.cusat.ac.in/'+item.source+'.html'}>Department admission notice ↗</a>
        </article>;
      })}
      <p><a href="https://kaushalkendra.cusat.ac.in/po.html">Full educational objectives and programme outcomes ↗</a></p>
    </section>
  </DepartmentPage>;
}
