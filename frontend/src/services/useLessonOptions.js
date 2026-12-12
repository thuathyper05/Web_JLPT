import { useEffect, useState } from 'react';
import { lessonService } from './api';

const emptyLessons = [];

export default function useLessonOptions(level) {
  const [catalog, setCatalog] = useState(null);
  useEffect(() => {
    let active = true;
    lessonService.getLessons({ level }).then(({ data }) => {
      if (active) setCatalog({ level, lessons: Array.isArray(data) ? data : [] });
    }).catch(() => {
      if (active) setCatalog({ level, lessons: [] });
    });
    return () => { active = false; };
  }, [level]);
  return catalog?.level === level ? catalog.lessons : emptyLessons;
}
