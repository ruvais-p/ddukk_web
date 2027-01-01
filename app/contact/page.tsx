import { Metadata } from 'next';
import ContactPageClient from '@/components/ContactPageClient';
import { getPageHero } from '@/lib/page-hero';
import { getPublicDepartmentEmail } from '@/lib/site-settings';

export const metadata: Metadata = {
  title: 'Contact Department | DDU Kaushal Kendra, CUSAT',
  description: 'Get in touch with the DDU Kaushal Kendra, Cochin University of Science and Technology (CUSAT). Office locations, phone contacts, and enquiry form.',
};

export const revalidate = 300;

export default async function ContactPage() {
  const [heroData, departmentEmail] = await Promise.all([
    getPageHero('contact'),
    getPublicDepartmentEmail(),
  ]);
  return <ContactPageClient heroData={heroData} departmentEmail={departmentEmail} />;
}
