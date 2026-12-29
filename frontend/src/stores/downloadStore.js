import { create } from 'zustand';

export const useDownloadStore = create((set) => ({
  tasks: {},

  setTask: (id, task) => set((state) => ({
    tasks: { ...state.tasks, [id]: task },
  })),

  updateTask: (id, patch) => set((state) => {
    const current = state.tasks[id];
    if (!current) return state;
    const next = typeof patch === 'function'
      ? patch(current)
      : { ...current, ...patch };
    if (!next || next === current) return state;
    return { tasks: { ...state.tasks, [id]: next } };
  }),

  removeTask: (id) => set((state) => {
    if (!state.tasks[id]) return state;
    const tasks = { ...state.tasks };
    delete tasks[id];
    return { tasks };
  }),
}));
