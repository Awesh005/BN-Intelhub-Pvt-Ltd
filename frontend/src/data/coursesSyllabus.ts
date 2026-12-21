import syllabusDataJson from './coursesSyllabus.json';

export interface SyllabusTopic {
  title: string;
  subtopics: string[];
}

export interface CourseSyllabus {
  slug: string;
  file: string;
  title: string;
  pills: string[];
  overview: string[];
  chips: string[];
  objectives: string;
  targetAudience: string;
  prerequisites: string;
  topics: SyllabusTopic[];
}

export const COURSES_SYLLABUS = syllabusDataJson as Record<string, CourseSyllabus>;

export function getCourseSyllabus(slug?: string): CourseSyllabus | null {
  if (!slug) return null;
  return COURSES_SYLLABUS[slug] || null;
}
