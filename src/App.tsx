import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { AttendancePage } from './pages/Attendance'
import { ClassPage } from './pages/Class'
import { LessonsPage } from './pages/Lessons'
import { LogsPage } from './pages/Logs'
import { NoticesPage } from './pages/Notices'
import { ProfilePage } from './pages/Profile'
import { TodayPage } from './pages/Today'
import { AppStoreProvider } from './store/AppStore'
import { TeacherClassProvider } from './store/ClassContext'
import { ThemeProvider } from './store/ThemeContext'
import { ToastProvider } from './store/ToastContext'

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AppStoreProvider>
          <TeacherClassProvider>
            <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
              <Routes>
                <Route element={<AppShell />}>
                  <Route index element={<TodayPage />} />
                  <Route path="attendance" element={<AttendancePage />} />
                  <Route path="logs" element={<LogsPage />} />
                  <Route path="class" element={<ClassPage />} />
                  <Route path="lessons" element={<LessonsPage />} />
                  <Route path="notices" element={<NoticesPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </TeacherClassProvider>
        </AppStoreProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}
