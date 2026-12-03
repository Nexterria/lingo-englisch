import { getCourses, getUserProgress } from "@/db/queries";
import { t } from "@/lib/i18n";

import { List } from "./list";

const CoursesPage = async () => {
  const [courses, userProgress] = await Promise.all([
    getCourses(),
    getUserProgress(),
  ]);

  return (
    <div className="mx-auto h-full max-w-[912px] px-3">
      <h1 className="text-2xl font-bold text-neutral-700">{t.courses.title}</h1>

      {courses.length === 0 && (
        <p className="pt-6 text-muted-foreground">{t.courses.empty}</p>
      )}

      <List courses={courses} activeCourseId={userProgress?.activeCourseId} />
    </div>
  );
};

export default CoursesPage;
