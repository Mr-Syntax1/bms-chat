import { useEffect, useMemo, useRef } from 'react';
import { useUploadStore } from '../stores/uploadStore';
import UploadingMessage from './UploadingMessage';

export default function PendingUploads({ roomName, onAdded }) {
  const tasks = useUploadStore((s) => s.tasks);
  const prevCountRef = useRef(0);

  const list = useMemo(() => {
    if (!roomName) return [];
    return Object.values(tasks)
      .filter((task) => task && task.room === roomName)
      .sort((a, b) => a.createdAt - b.createdAt);
  }, [tasks, roomName]);

  useEffect(() => {
    if (list.length > prevCountRef.current) onAdded?.();
    prevCountRef.current = list.length;
  }, [list.length, onAdded]);

  if (!list.length) return null;

  return (
    <>
      {list.map((task) => (
        <UploadingMessage key={task.id} task={task} />
      ))}
    </>
  );
}
