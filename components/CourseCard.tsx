'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Course } from '@/lib/data';
import { CheckCircle2, FileText } from 'lucide-react';

export interface CourseSchemeItem {
  id?: string;
  year: string;
  scheme: string;
  pdfUrl: string;
  sortOrder?: number;
}

export interface CourseWithSchemes extends Omit<Course, 'syllabus' | 'intake' | 'fees'> {
  intake?: number;
  fees?: string;
  schemes?: CourseSchemeItem[];
}

interface CourseCardProps {
  course: CourseWithSchemes;
  heroImage?: string;
}

export default function CourseCard({ course, heroImage }: CourseCardProps) {
  const schemes = course.schemes || [];
  const highlights = (course.highlights || []).filter((h) => h && h.trim());
  const displayTitle = course.title || 'Academic Programme';
  const programLevelLabel = course.level || 'Academic Programme';
  const photoSrc = heroImage || '/campus.jpg';
  const descriptionParagraphs = (course.description || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article id={course.id} className="programme-detail w-full space-y-10 sm:space-y-12 font-sans text-left">
      {/* 1. Header: Two-column layout */}
      <header className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left: Title, Description, Duration / Level / Seats */}
        <div className="md:col-span-7 flex flex-col justify-center space-y-4">
          <h2 className="font-serif text-3xl sm:text-4xl text-oxford font-bold tracking-tight leading-tight">
            {displayTitle}
          </h2>

          {descriptionParagraphs.length > 0 && (
            <div className="space-y-3 pt-1">
              {descriptionParagraphs.map((para, idx) => (
                <p key={idx} className="text-gray-600 text-sm sm:text-base leading-relaxed">
                  {para}
                </p>
              ))}
            </div>
          )}

          <Link className="more" href="/admissions">Eligibility, admissions and outcomes ↗</Link>

          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-gray-600 pt-3 border-t border-gray-200">
            {course.duration && (
              <span>
                Duration: <span className="text-gray-900 font-medium">{course.duration}</span>
              </span>
            )}
            {course.duration && course.level && (
              <span className="text-gray-300 select-none" aria-hidden="true">|</span>
            )}
            {course.level && (
              <span>
                Program Level: <span className="text-gray-900 font-medium">{programLevelLabel}</span>
              </span>
            )}
            {typeof course.intake === 'number' && course.intake > 0 && (
              <>
                <span className="text-gray-300 select-none" aria-hidden="true">|</span>
                <span>
                  Intake: <span className="text-gray-900 font-medium">{course.intake} seats</span>
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right: Photo */}
        <div className="md:col-span-5 w-full">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
            <Image
              loading="eager"
              src={photoSrc}
              alt="DDU Kaushal Kendra academic facilities and campus at CUSAT"
              fill
              sizes="(max-width: 768px) 100vw, 420px"
              className="object-cover"
            />
          </div>
        </div>
      </header>

      {/* 2. Eligibility & Highlights */}
      {(course.eligibility || highlights.length > 0) && (
        <section className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {course.eligibility && (
            <div className={`${highlights.length > 0 ? 'md:col-span-5' : 'md:col-span-12'} bg-white border border-gray-200 rounded-lg p-6 space-y-2.5`}>
              <h3 className="font-serif text-lg sm:text-xl text-oxford font-bold">
                Minimum Eligibility
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                {course.eligibility}
              </p>
            </div>
          )}

          {highlights.length > 0 && (
            <div className={`${course.eligibility ? 'md:col-span-7' : 'md:col-span-12'} bg-white border border-gray-200 rounded-lg p-6 space-y-3`}>
              <h3 className="font-serif text-lg sm:text-xl text-oxford font-bold">
                Programme Highlights &amp; Core Areas
              </h3>
              <ul className="space-y-2">
                {highlights.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-gray-700 leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-cyan-dark shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* 3. Curriculum Schemes & Syllabus */}
      <section className="space-y-6 pt-2">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-oxford font-bold tracking-tight">
            Curriculum Structure
          </h2>
        </div>

        {schemes.length > 0 ? (
          <div
            className={`grid grid-cols-1 ${
              schemes.length === 2 ? 'md:grid-cols-2' : schemes.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
            } gap-6`}
          >
            {schemes.map((item, idx) => {
              const displayYear = item.year.replace('Years 2 - 5', 'Years 2-5');

              return (
                <div
                  key={item.id || idx}
                  className="bg-white border border-gray-200 rounded-lg p-6 sm:p-7 flex flex-col justify-between space-y-6 hover:shadow-xs transition-shadow duration-200"
                >
                  <div className="space-y-2">
                    <h3 className="font-serif text-lg sm:text-xl text-gray-900 font-normal">
                      {displayYear}
                    </h3>
                  </div>

                  <div className="pt-2">
                    <a
                      href={item.pdfUrl || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-oxford border border-oxford rounded-lg hover:bg-oxford hover:text-white transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-oxford focus-visible:ring-offset-2"
                    >
                      <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.scheme || 'View Syllabus'}</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-lg p-6 text-gray-500 text-sm">
            Curriculum structure details will be published soon.
          </div>
        )}
      </section>
    </article>
  );
}
