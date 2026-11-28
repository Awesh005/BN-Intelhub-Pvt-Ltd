import { jsPDF } from 'jspdf';
import { LETTERHEAD_HEADER, LETTERHEAD_FOOTER } from './letterheadAssets';
import type { CourseSyllabus } from '../data/coursesSyllabus';

interface CourseMeta {
  title?: string;
  duration?: string;
  level?: string;
  technologies?: string[];
}

export function generateSyllabusPDF(syllabus: CourseSyllabus, courseMeta?: CourseMeta) {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginLeft = 16;
  const marginRight = 194;
  const contentWidth = marginRight - marginLeft; // 178mm

  const headerHeight = 31.5;
  const footerHeight = 23;
  const topContentY = 36;
  const bottomContentLimit = pageHeight - footerHeight - 5; // 269mm

  let currentY = topContentY;
  let pageCount = 1;

  // Helper to draw letterhead header and footer on current page
  const drawLetterhead = () => {
    try {
      pdf.addImage(LETTERHEAD_HEADER, 'PNG', 0, 0, pageWidth, headerHeight, undefined, 'FAST');
      pdf.addImage(LETTERHEAD_FOOTER, 'PNG', 0, pageHeight - footerHeight, pageWidth, footerHeight, undefined, 'FAST');
    } catch (e) {
      console.error('Error drawing letterhead:', e);
    }
  };

  // Helper for page break
  const checkPageBreak = (neededHeight: number) => {
    if (currentY + neededHeight > bottomContentLimit) {
      pdf.addPage();
      pageCount++;
      drawLetterhead();
      currentY = topContentY;
    }
  };

  // 1. Initial Page Letterhead
  drawLetterhead();

  // Document Heading
  const courseTitle = syllabus.title || courseMeta?.title || 'Course Syllabus';
  const duration = courseMeta?.duration || 'Flexible Duration';
  const level = courseMeta?.level || 'All Levels';

  // Subtitle / Department tag
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.setTextColor(234, 88, 12); // Orange #EA580C
  pdf.text('OFFICIAL CURRICULUM & TRAINING SYLLABUS', marginLeft, currentY);
  currentY += 6;

  // Course Title
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(20);
  pdf.setTextColor(15, 23, 42); // Slate #0F172A
  const titleLines = pdf.splitTextToSize(courseTitle, contentWidth);
  pdf.text(titleLines, marginLeft, currentY);
  currentY += titleLines.length * 8 + 3;

  // Key Information Summary Box
  checkPageBreak(24);
  pdf.setFillColor(248, 250, 252); // Slate 50
  pdf.setDrawColor(226, 232, 240); // Slate 200
  pdf.roundedRect(marginLeft, currentY, contentWidth, 20, 2.5, 2.5, 'FD');

  const colW = contentWidth / 4;
  
  // Col 1: Duration
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  pdf.setTextColor(100, 116, 139);
  pdf.text('DURATION', marginLeft + 5, currentY + 6);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);
  pdf.setTextColor(15, 23, 42);
  pdf.text(duration, marginLeft + 5, currentY + 14);

  // Col 2: Skill Level
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  pdf.setTextColor(100, 116, 139);
  pdf.text('SKILL LEVEL', marginLeft + colW + 5, currentY + 6);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);
  pdf.setTextColor(15, 23, 42);
  pdf.text(level, marginLeft + colW + 5, currentY + 14);

  // Col 3: Mode
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  pdf.setTextColor(100, 116, 139);
  pdf.text('DELIVERY MODE', marginLeft + colW * 2 + 5, currentY + 6);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);
  pdf.setTextColor(15, 23, 42);
  pdf.text('Live Interactive', marginLeft + colW * 2 + 5, currentY + 14);

  // Col 4: Certification
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  pdf.setTextColor(100, 116, 139);
  pdf.text('AFFILIATION', marginLeft + colW * 3 + 5, currentY + 6);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);
  pdf.setTextColor(16, 185, 129); // Emerald 500
  pdf.text('MSME / Startup India', marginLeft + colW * 3 + 5, currentY + 14);

  currentY += 26;

  // Course Overview Section
  if (syllabus.overview && syllabus.overview.length > 0) {
    checkPageBreak(25);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(13);
    pdf.setTextColor(15, 23, 42);
    pdf.text('1. Course Overview', marginLeft, currentY);
    currentY += 6;

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9.5);
    pdf.setTextColor(51, 65, 85); // Slate 700

    syllabus.overview.forEach((paragraph) => {
      const pLines = pdf.splitTextToSize(paragraph, contentWidth);
      checkPageBreak(pLines.length * 5 + 3);
      pdf.text(pLines, marginLeft, currentY);
      currentY += pLines.length * 5 + 3;
    });

    currentY += 2;
  }

  // Key Technologies / Chips
  const techList = courseMeta?.technologies || syllabus.chips || [];
  if (techList.length > 0) {
    checkPageBreak(16);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.setTextColor(100, 116, 139);
    pdf.text('COVERED TECHNOLOGIES & TOOLS:', marginLeft, currentY);
    currentY += 5;

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    pdf.setTextColor(234, 88, 12);
    const techText = techList.join('   •   ');
    const techLines = pdf.splitTextToSize(techText, contentWidth);
    pdf.text(techLines, marginLeft, currentY);
    currentY += techLines.length * 4.5 + 5;
  }

  // Objectives Section
  if (syllabus.objectives) {
    checkPageBreak(20);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(13);
    pdf.setTextColor(15, 23, 42);
    pdf.text('2. Course Objectives', marginLeft, currentY);
    currentY += 6;

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9.5);
    pdf.setTextColor(51, 65, 85);
    const objLines = pdf.splitTextToSize(syllabus.objectives, contentWidth);
    checkPageBreak(objLines.length * 5 + 4);
    pdf.text(objLines, marginLeft, currentY);
    currentY += objLines.length * 5 + 6;
  }

  // Target Audience & Prerequisites
  if (syllabus.targetAudience || syllabus.prerequisites) {
    checkPageBreak(25);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(13);
    pdf.setTextColor(15, 23, 42);
    pdf.text('3. Target Audience & Prerequisites', marginLeft, currentY);
    currentY += 6;

    if (syllabus.targetAudience) {
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9);
      pdf.setTextColor(71, 85, 105);
      pdf.text('Who should enroll:', marginLeft, currentY);
      currentY += 4.5;

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(51, 65, 85);
      const audLines = pdf.splitTextToSize(syllabus.targetAudience, contentWidth);
      checkPageBreak(audLines.length * 4.5 + 3);
      pdf.text(audLines, marginLeft, currentY);
      currentY += audLines.length * 4.5 + 4;
    }

    if (syllabus.prerequisites) {
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9);
      pdf.setTextColor(71, 85, 105);
      pdf.text('Prerequisites:', marginLeft, currentY);
      currentY += 4.5;

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(51, 65, 85);
      const preLines = pdf.splitTextToSize(syllabus.prerequisites, contentWidth);
      checkPageBreak(preLines.length * 4.5 + 3);
      pdf.text(preLines, marginLeft, currentY);
      currentY += preLines.length * 4.5 + 6;
    }
  }

  // Course Curriculum Modules
  if (syllabus.topics && syllabus.topics.length > 0) {
    checkPageBreak(25);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(13);
    pdf.setTextColor(15, 23, 42);
    pdf.text(`4. Detailed Course Curriculum (${syllabus.topics.length} Modules)`, marginLeft, currentY);
    currentY += 7;

    syllabus.topics.forEach((topic, idx) => {
      // Module Title Banner
      checkPageBreak(14);
      pdf.setFillColor(241, 245, 249); // Slate 100
      pdf.roundedRect(marginLeft, currentY, contentWidth, 7, 1.5, 1.5, 'F');

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9.5);
      pdf.setTextColor(15, 23, 42);
      pdf.text(`Module ${idx + 1}:  ${topic.title}`, marginLeft + 3, currentY + 5);

      if (topic.subtopics && topic.subtopics.length > 0) {
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(100, 116, 139);
        const countText = `${topic.subtopics.length} topics`;
        pdf.text(countText, marginRight - pdf.getTextWidth(countText) - 3, currentY + 5);
      }

      currentY += 10;

      // Subtopics list
      if (topic.subtopics && topic.subtopics.length > 0) {
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8.5);
        pdf.setTextColor(51, 65, 85);

        topic.subtopics.forEach((subtopic) => {
          const subLines = pdf.splitTextToSize(`•  ${subtopic}`, contentWidth - 6);
          checkPageBreak(subLines.length * 4 + 1.5);
          pdf.text(subLines, marginLeft + 3, currentY);
          currentY += subLines.length * 4 + 1.5;
        });

        currentY += 3;
      }
    });
  }

  // Footer page numbering across all pages
  const totalPages = pdf.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    pdf.setPage(i);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184); // Slate 400
    const pageText = `Page ${i} of ${totalPages}  |  BN Intelhub Pvt Ltd  |  Confidential Training Syllabus`;
    pdf.text(pageText, pageWidth / 2, pageHeight - footerHeight - 2, { align: 'center' });
  }

  // Sanitize filename
  const cleanName = courseTitle.replace(/[^a-zA-Z0-9_-]/g, '_');
  pdf.save(`BN-Intelhub_${cleanName}_Syllabus.pdf`);
}
