import { createContext, useContext, useState, type ReactNode } from 'react'

interface TeacherClassValue {
  classId: string
  setClassId: (id: string) => void
}

const TeacherClassContext = createContext<TeacherClassValue | null>(null)

export function TeacherClassProvider({ children }: { children: ReactNode }) {
  const [classId, setClassId] = useState('c1')
  return (
    <TeacherClassContext.Provider value={{ classId, setClassId }}>
      {children}
    </TeacherClassContext.Provider>
  )
}

export function useTeacherClass() {
  const ctx = useContext(TeacherClassContext)
  if (!ctx) throw new Error('useTeacherClass must be used inside TeacherClassProvider')
  return ctx
}
