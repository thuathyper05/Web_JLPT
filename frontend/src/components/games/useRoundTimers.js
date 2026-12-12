import { useEffect, useRef } from 'react';

function startTimer(task, tasks) {
  task.startedAt = performance.now();
  task.id = setTimeout(() => {
    tasks.delete(task);
    task.callback();
  }, task.remaining);
}

export default function useRoundTimers(stage, restartKey, paused) {
  const timers = useRef(new Set());

  useEffect(() => {
    const tasks = timers.current;
    return () => {
      tasks.forEach(task => clearTimeout(task.id));
      tasks.clear();
    };
  }, [stage, restartKey]);

  useEffect(() => {
    const tasks = timers.current;
    if (!paused) {
      tasks.forEach(task => {
        if (task.id === null) startTimer(task, tasks);
      });
      return;
    }
    const now = performance.now();
    tasks.forEach(task => {
      if (task.id === null) return;
      clearTimeout(task.id);
      task.remaining = Math.max(0, task.remaining - (now - task.startedAt));
      task.id = null;
    });
  }, [paused]);

  return (callback, delay) => {
    const tasks = timers.current;
    const task = { callback, remaining: delay, id: null, startedAt: 0 };
    tasks.add(task);
    if (!paused) startTimer(task, tasks);
  };
}
