import { Collection, DepartmentPage } from '@/components/Department';
import media from '@/lib/department-archive.json';

export const metadata = { title: 'Campus gallery | DDUKK, CUSAT' };

export default function Page() {
  return <DepartmentPage title="Campus gallery" image="/ddu/archive/gallery1.webp">
    <Collection title="Life at DDUKK" items={media.gallery} photos/>
  </DepartmentPage>;
}
