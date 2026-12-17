import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { useLocation, useOutlet } from 'react-router-dom'
import { pageVariants } from '../../lib/motion'
import { BottomNav } from './BottomNav'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

export function AppShell() {
  const location = useLocation()
  const outlet = useOutlet()

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [location.pathname])

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 p-4 pr-0 lg:block">
        <Sidebar />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-14 lg:pt-7">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="min-h-full"
            >
              {outlet}
            </motion.div>
          </AnimatePresence>
        </main>
        <footer className="hidden border-t border-line/70 px-8 py-5 text-center text-xs text-ink-3 lg:block">
          Little Sprouts Teacher Studio · Demo classroom with sample data
        </footer>
      </div>

      <BottomNav />
    </div>
  )
}
