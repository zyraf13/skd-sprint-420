import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface TutorMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  imageDataUrl?: string;
  modelUsed?: string;
  createdAt: string;
}

interface TutorState {
  messages: TutorMessage[];
  selectedModel: string;
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
  setSelectedModel: (m: string) => void;
  addMessage: (msg: Omit<TutorMessage, 'id' | 'createdAt'>) => void;
  clearMessages: () => void;
}

const uid = () => `m-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const useTutorStore = create<TutorState>()(
  persist(
    (set) => ({
      messages: [],
      selectedModel: 'ngodeai/gemini-3.5-flash-lite',
      drawerOpen: false,
      setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
      setSelectedModel: (selectedModel) => set({ selectedModel }),
      addMessage: (msg) =>
        set((s) => ({
          messages: [...s.messages, { ...msg, id: uid(), createdAt: new Date().toISOString() }].slice(-40),
        })),
      clearMessages: () => set({ messages: [] }),
    }),
    {
      name: 'skd-sprint-420:tutor:v1',
      version: 2,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ messages: s.messages, selectedModel: s.selectedModel }),
    },
  ),
);
