import { Link } from 'react-router-dom';
import { Clock, BookOpen, Users, ArrowRight, CheckCircle2 } from 'lucide-react';
import ProgressBar from './ProgressBar';

export default function CourseCard({ course, showProgress = false, progressValue }) {
  const difficultyBadge = {
    Beginner: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    Intermediate: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
    Advanced: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
  };

  const progress =
    typeof progressValue === 'number' ? progressValue : course.progressPercentage || 0;
  const isEnrolled = course.isEnrolled || showProgress;

  return (
    <div className="card group flex flex-col overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">
      <Link to={`/courses/${course._id}`} className="relative block aspect-video overflow-hidden bg-slate-100 dark:bg-slate-800">
        <img
          src={course.thumbnail || '/uploads/thumbnails/default-course.svg'}
          alt={course.title}
          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {course.category?.name && (
            <span className="rounded-lg bg-slate-900/75 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
              {course.category.name}
            </span>
          )}
        </div>
        <span
          className={`absolute top-3 right-3 rounded-lg px-2.5 py-1 text-xs font-semibold shadow-sm ${
            difficultyBadge[course.difficulty] || difficultyBadge.Beginner
          }`}
        >
          {course.difficulty}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <Link
          to={`/courses/${course._id}`}
          className="text-lg font-bold text-slate-900 dark:text-white line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
        >
          {course.title}
        </Link>

        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 line-clamp-2 flex-1">
          {course.description}
        </p>

        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-purple-600 text-[11px] font-bold text-white">
            {course.instructor?.name?.[0]?.toUpperCase() || 'I'}
          </div>
          <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
            {course.instructor?.name || 'SmartLearn Instructor'}
          </span>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-blue-500" />
            {course.duration || '4 hours'}
          </span>
          <span className="inline-flex items-center gap-1">
            <BookOpen className="h-3.5 w-3.5 text-purple-500" />
            {course.lessonCount ?? course.totalLessons ?? 0} lessons
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            {course.enrollmentCount || 0}
          </span>
        </div>

        {isEnrolled && (
          <div className="mt-3.5">
            <ProgressBar value={progress} size="sm" />
          </div>
        )}

        <div className="mt-4">
          {isEnrolled ? (
            <Link
              to={`/learn/${course._id}`}
              className="btn-primary w-full justify-between"
            >
              <span className="inline-flex items-center gap-1.5">
                {progress >= 100 && <CheckCircle2 className="h-4 w-4" />}
                {progress >= 100 ? 'Review Course' : 'Continue Learning'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              to={`/courses/${course._id}`}
              className="btn-secondary w-full justify-between hover:border-blue-300 hover:text-blue-600 dark:hover:border-purple-500/50 dark:hover:text-blue-400"
            >
              <span>View Course Details</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
