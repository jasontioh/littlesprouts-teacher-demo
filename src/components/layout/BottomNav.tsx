import { motion } from 'motion/react'
import { NavLink } from 'react-router-dom'
import { cn } from '../../lib/utils'
import { springSoft } from '../../lib/motion'
import { BOTTOM_NAV } from './nav'

export function BottomNav() {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md rounded-[26px] border border-line bg-surface/95 px-1.5 py-1.5 shadow-pop backdrop-blur-xl lg:hidden"
    >
      <div className="flex items-center">
        {BOTTOM_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className="relative flex flex-1 flex-col items-center justify-center gap-1 rounded-[20px] py-2 text-[10.5px] font-extrabold transition-colors"
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="teacher-bottom-active"
                    transition={springSoft}
                    className="absolute inset-0 rounded-[20px] bg-brand-soft"
                  />
                )}
                <item.icon
                  strokeWidth={2.3}
                  className={cn(
                    'relative z-10 size-[21px] transition-transform duration-200',
                    isActive ? 'text-brand-ink' : 'text-ink-3',
                  )}
                />
                <span className={cn('relative z-10', isActive ? 'text-brand-ink' : 'text-ink-3')}>
                  {item.shortLabel ?? item.label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
