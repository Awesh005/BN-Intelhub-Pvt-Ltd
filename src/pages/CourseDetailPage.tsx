import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, Clock, Award, CheckCircle2, ChevronDown, ChevronUp, 
  Search, Sparkles, BookOpen, Users, 
  Layers, ShieldCheck, HelpCircle, MessageSquare, Download
} from 'lucide-react';
import { COURSES } from '../constants';
import { getCourseSyllabus } from '../data/coursesSyllabus';
import { generateSyllabusPDF } from '../lib/pdfGenerator';
import { Container, SectionWrapper } from '../components/ui/Layout';
import { Badge } from '../components/ui/Badge';
import BootcampEnquiryModal from '../components/BootcampEnquiryModal';

export default function CourseDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [searchTopic, setSearchTopic] = useState('');
  const [expandedTopics, setExpandedTopics] = useState<Record<number, boolean>>({});
  const [isAllExpanded, setIsAllExpanded] = useState(false);
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Find course from constants and syllabus data
  const course = useMemo(() => COURSES.find(c => c.slug === slug), [slug]);
  const syllabus = useMemo(() => getCourseSyllabus(slug), [slug]);

  const courseTitle = syllabus?.title || course?.title || 'Course Details';
  const duration = course?.duration || 'Flexible Duration';
  const level = course?.level || 'All Levels';
  const technologies = course?.technologies || syllabus?.chips || [];

  const handleDownloadPdf = () => {
    if (!syllabus) return;
    try {
      setIsGeneratingPdf(true);
      setTimeout(() => {
        generateSyllabusPDF(syllabus, {
          title: courseTitle,
          duration,
          level,
          technologies,
        });
        setIsGeneratingPdf(false);
      }, 150);
    } catch (error) {
      console.error('Failed to generate PDF:', error);
      alert('Failed to generate PDF. Please try again.');
      setIsGeneratingPdf(false);
    }
  };

  // Scroll to top when page opens
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  // Filter topics based on search
  const filteredTopics = useMemo(() => {
    if (!syllabus?.topics) return [];
    if (!searchTopic.trim()) return syllabus.topics;
    const query = searchTopic.toLowerCase();
    return syllabus.topics.filter(t => 
      t.title.toLowerCase().includes(query) || 
      t.subtopics.some(s => s.toLowerCase().includes(query))
    );
  }, [syllabus, searchTopic]);

  const toggleTopic = (index: number) => {
    setExpandedTopics(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const toggleAllTopics = () => {
    const nextState = !isAllExpanded;
    setIsAllExpanded(nextState);
    const newExpanded: Record<number, boolean> = {};
    if (syllabus?.topics) {
      syllabus.topics.forEach((_, idx) => {
        newExpanded[idx] = nextState;
      });
    }
    setExpandedTopics(newExpanded);
  };

  if (!syllabus && !course) {
    return (
      <div className="pt-28 pb-20 min-h-screen bg-slate-50 flex items-center justify-center">
        <Container>
          <div className="max-w-md mx-auto text-center bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Course Not Found</h2>
            <p className="text-slate-600 mb-6">
              The syllabus or course you are looking for does not exist or has been moved.
            </p>
            <button
              onClick={() => navigate('/courses')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold transition-all shadow-md"
            >
              <ArrowLeft size={18} />
              <span>Back to Courses</span>
            </button>
          </div>
        </Container>
      </div>
    );
  }


  return (
    <div className="pt-20 min-h-screen bg-slate-50">
      <BootcampEnquiryModal isOpen={isEnquiryOpen} onClose={() => setIsEnquiryOpen(false)} />

      {/* Hero Header Section */}
      <section className="bg-white border-b border-slate-200/80 pt-10 pb-12 sm:pb-16 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-orange-100/40 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-50/50 rounded-full blur-3xl pointer-events-none" />

        <Container className="relative z-10">
          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-6">
            <Link to="/" className="hover:text-orange-600 transition-colors">Home</Link>
            <span>/</span>
            <Link to="/courses" className="hover:text-orange-600 transition-colors">Courses</Link>
            <span>/</span>
            <span className="text-slate-900 font-semibold truncate max-w-xs sm:max-w-md">{courseTitle}</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-3xl">
              {/* Pills / Tags */}
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <Badge variant="outline" className="bg-orange-50 text-orange-600 border-orange-200 flex items-center gap-1.5 text-xs font-semibold py-1">
                  <Sparkles size={12} className="text-orange-500" />
                  <span>Verified Syllabus</span>
                </Badge>
                <Badge variant="secondary" className="bg-slate-100 text-slate-700 text-xs py-1">
                  {level}
                </Badge>
                {syllabus?.pills?.map((pill, idx) => (
                  <span key={idx} className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">
                    {pill}
                  </span>
                ))}
              </div>

              {/* Title */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
                {courseTitle}
              </h1>

              {/* Course short description */}
              <p className="text-slate-600 text-base sm:text-lg mt-4 leading-relaxed max-w-2xl">
                {course?.description || syllabus?.overview?.[0] || 'Comprehensive syllabus designed with real-world industry scenarios.'}
              </p>

              {/* Key Meta Badges */}
              <div className="flex flex-wrap items-center gap-4 sm:gap-6 mt-6 pt-6 border-t border-slate-100 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-orange-500" />
                  <span>Duration: <strong className="text-slate-800">{duration}</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <Users size={16} className="text-orange-500" />
                  <span>Mode: <strong className="text-slate-800">Live Interactive Coding</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-emerald-500" />
                  <span>Recognition: <strong className="text-slate-800">Govt. MSME & Startup India</strong></span>
                </div>
              </div>
            </div>

            {/* Top Action CTAs */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 min-w-[260px] lg:items-end">
              <button
                type="button"
                onClick={() => setIsEnquiryOpen(true)}
                className="w-full sm:w-auto lg:w-full px-6 py-3.5 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white font-bold rounded-xl shadow-md shadow-orange-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer text-base"
              >
                <span>Enroll in Course</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isGeneratingPdf}
                className="w-full sm:w-auto lg:w-full px-6 py-3.5 bg-white hover:bg-orange-50 text-slate-800 hover:text-orange-600 border border-slate-200 font-semibold rounded-xl transition-all flex items-center justify-center gap-2 text-sm cursor-pointer shadow-sm hover:border-orange-300 disabled:opacity-60"
              >
                <Download size={16} className={isGeneratingPdf ? 'animate-bounce text-orange-600' : 'text-orange-500'} />
                <span>{isGeneratingPdf ? 'Preparing PDF...' : 'Download Syllabus (PDF)'}</span>
              </button>

              <Link
                to="/courses"
                className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-orange-600 transition-colors py-1"
              >
                <ArrowLeft size={14} />
                <span>Browse All Courses</span>
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* Main Body Content & Sidebar */}
      <SectionWrapper background="default" className="py-10 sm:py-14">
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10">
            {/* Left Column: Syllabus & Details */}
            <div className="lg:col-span-8 space-y-8">
              {/* Course Overview Section */}
              {syllabus?.overview && syllabus.overview.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
                  <div className="flex items-center gap-2.5 mb-4">
                    <div className="p-2 rounded-lg bg-orange-50 text-orange-600">
                      <BookOpen size={20} />
                    </div>
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Course Overview</h2>
                  </div>
                  <div className="space-y-3 text-slate-600 text-sm sm:text-base leading-relaxed">
                    {syllabus.overview.map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                  </div>

                  {/* Skills / Tech Chips */}
                  {technologies.length > 0 && (
                    <div className="mt-6 pt-5 border-t border-slate-100">
                      <p className="text-xs uppercase font-bold text-slate-400 tracking-wider mb-3">Key Technologies & Skills</p>
                      <div className="flex flex-wrap gap-2">
                        {technologies.map((tech, idx) => (
                          <span
                            key={idx}
                            className="px-3 py-1 rounded-lg bg-slate-100 border border-slate-200/60 text-slate-700 text-xs sm:text-sm font-medium hover:border-orange-200 transition-colors"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Objectives & Prerequisites Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {syllabus?.objectives && (
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-3">
                      <Award size={18} className="text-orange-500" />
                      <h3 className="font-bold text-slate-900 text-lg">Course Objectives</h3>
                    </div>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      {syllabus.objectives}
                    </p>
                  </div>
                )}

                {(syllabus?.prerequisites || syllabus?.targetAudience) && (
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-3">
                      <Users size={18} className="text-purple-500" />
                      <h3 className="font-bold text-slate-900 text-lg">Who Should Attend</h3>
                    </div>
                    {syllabus.targetAudience && (
                      <p className="text-slate-600 text-sm leading-relaxed mb-3">
                        {syllabus.targetAudience}
                      </p>
                    )}
                    {syllabus.prerequisites && (
                      <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
                        <strong className="text-slate-700">Prerequisites:</strong> {syllabus.prerequisites}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Complete Course Curriculum Modules */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
                      <Layers className="text-orange-500" size={22} />
                      Course Content & Syllabus
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      {syllabus?.topics?.length || 0} modules detailing step-by-step practical topics
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={toggleAllTopics}
                      className="text-xs font-semibold text-orange-600 hover:text-orange-700 bg-orange-50 hover:bg-orange-100 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                    >
                      {isAllExpanded ? 'Collapse All' : 'Expand All'}
                    </button>
                  </div>
                </div>

                {/* Search in Syllabus */}
                <div className="relative mb-6">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="text"
                    placeholder="Search specific topic or skill in syllabus..."
                    value={searchTopic}
                    onChange={(e) => setSearchTopic(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100 outline-none transition-all text-sm text-slate-700"
                  />
                  {searchTopic && (
                    <button
                      onClick={() => setSearchTopic('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Topics Accordion List */}
                {filteredTopics.length > 0 ? (
                  <div className="space-y-3">
                    {filteredTopics.map((topic, index) => {
                      const isExpanded = expandedTopics[index] ?? (index === 0 || isAllExpanded);
                      return (
                        <div
                          key={index}
                          className="border border-slate-200 rounded-xl overflow-hidden transition-all duration-200 hover:border-slate-300"
                        >
                          <button
                            type="button"
                            onClick={() => toggleTopic(index)}
                            className="w-full px-4 sm:px-5 py-3.5 bg-slate-50 hover:bg-slate-100/80 transition-colors flex items-center justify-between text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-6 h-6 rounded-full bg-white border border-slate-200 text-slate-600 text-xs font-bold flex items-center justify-center shrink-0">
                                {index + 1}
                              </span>
                              <span className="font-semibold text-slate-900 text-sm sm:text-base">
                                {topic.title}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 text-xs text-slate-500">
                              <span className="hidden sm:inline-block px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600">
                                {topic.subtopics.length} {topic.subtopics.length === 1 ? 'topic' : 'topics'}
                              </span>
                              {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                            </div>
                          </button>

                          <AnimatePresence>
                            {isExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="p-4 sm:p-5 bg-white border-t border-slate-100">
                                  {topic.subtopics && topic.subtopics.length > 0 ? (
                                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm text-slate-700">
                                      {topic.subtopics.map((sub, sIdx) => (
                                        <li key={sIdx} className="flex items-start gap-2 py-1">
                                          <CheckCircle2 size={15} className="text-orange-500 shrink-0 mt-0.5" />
                                          <span>{sub}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  ) : (
                                    <p className="text-xs text-slate-400 italic">Core concepts and practical implementation covered in detail.</p>
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <p className="text-sm text-slate-500">No topics match &quot;{searchTopic}&quot;</p>
                    <button
                      onClick={() => setSearchTopic('')}
                      className="mt-2 text-xs text-orange-600 font-semibold hover:underline"
                    >
                      Clear search
                    </button>
                  </div>
                )}
              </div>

              {/* Bottom CTA Banner */}
              <div className="rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 p-6 sm:p-8 text-white shadow-lg flex flex-col sm:flex-row items-center justify-between gap-6">
                <div>
                  <h3 className="text-xl sm:text-2xl font-bold">Ready to Learn {courseTitle}?</h3>
                  <p className="text-orange-50 text-sm mt-1 max-w-md">
                    Enroll now to get live mentor guidance, hands-on projects, and certificate upon completion.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEnquiryOpen(true)}
                  className="px-6 py-3 bg-white hover:bg-orange-50 text-slate-900 font-bold rounded-xl shadow-md transition-all whitespace-nowrap cursor-pointer text-sm sm:text-base"
                >
                  Start Registration
                </button>
              </div>
            </div>

            {/* Right Column: Sticky Course Overview Sidebar */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm sticky top-24 space-y-6">
                <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
                  Course Features
                </h3>

                <ul className="space-y-4 text-sm text-slate-600">
                  <li className="flex items-start gap-3">
                    <Clock size={18} className="text-orange-500 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block text-slate-800">Duration</strong>
                      <span>{duration}</span>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <Layers size={18} className="text-orange-500 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block text-slate-800">Skill Level</strong>
                      <span>{level}</span>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <Users size={18} className="text-orange-500 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block text-slate-800">Mentorship</strong>
                      <span>1:1 Weekly Guidance with Senior Developers</span>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <Award size={18} className="text-orange-500 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block text-slate-800">Certificate</strong>
                      <span>Industry-Recognized Completion Certificate</span>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <ShieldCheck size={18} className="text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block text-slate-800">Affiliation</strong>
                      <span>Recognised by Startup India & MSME</span>
                    </div>
                  </li>
                </ul>

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={isGeneratingPdf}
                    className="w-full py-3 px-4 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl shadow-md shadow-orange-500/15 transition-all flex items-center justify-center gap-2 cursor-pointer text-sm disabled:opacity-60"
                  >
                    <Download size={16} className={isGeneratingPdf ? 'animate-bounce' : ''} />
                    <span>{isGeneratingPdf ? 'Preparing PDF...' : 'Download Syllabus (PDF)'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsEnquiryOpen(true)}
                    className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer text-xs"
                  >
                    <span>Enroll / Enquire in Course</span>
                  </button>

                  <a
                    href="https://wa.me/919939523277?text=Hi,%20I%20want%20details%20about%20the%20course"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold rounded-xl border border-emerald-200 transition-all flex items-center justify-center gap-2 text-xs cursor-pointer"
                  >
                    <MessageSquare size={14} className="text-emerald-600" />
                    <span>Chat on WhatsApp</span>
                  </a>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-500 flex items-start gap-2.5">
                  <HelpCircle size={16} className="text-orange-500 shrink-0 mt-0.5" />
                  <p>Need customized training for corporate or college groups? Contact us for specialized schedules.</p>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </SectionWrapper>
    </div>
  );
}
