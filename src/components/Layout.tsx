import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Building2,
  LayoutDashboard,
  Lightbulb,
  LogIn,
  LogOut,
  Menu,
  Plus,
  Search,
  ShieldCheck,
  Trophy,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react'
import { useTheme } from '@/hooks/useTheme'
import { apiHabilitada } from '@/lib/http'
import { useSesion } from '@/lib/sesion'
import { useNoLeidos } from '@/hooks/useNoLeidos'
import { AvisoMensajes } from '@/components/AvisoMensajes'
import { SelectorTema } from '@/components/SelectorTema'
import { CampanaAvisos } from '@/components/CampanaAvisos'
import { CelebracionNivel } from '@/components/Nivel'
import { useAvisosSinLeer } from '@/hooks/useAvisos'
import { tiene, tienePanel } from '@/lib/permisos'

// `permiso`: el enlace solo aparece si el rol lo tiene.
const NAV = [
  { to: '/', label: 'Panel', icon: LayoutDashboard, end: true },
  { to: '/proyectos', label: 'Proyectos', icon: Lightbulb, end: false },
  { to: '/actores', label: 'Actores', icon: Building2, end: false, permiso: 'actores.ver' },
  { to: '/oportunidades', label: 'Oportunidades', icon: Sparkles, end: false, permiso: 'oportunidades.ver' },
  { to: '/logros', label: 'Logros', icon: Trophy, end: false },
]

export function Layout() {
  const { tema, preferencia, setPreferencia } = useTheme()
  const [abierto, setAbierto] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const navegar = useNavigate()
  const { usuario, salir } = useSesion()
  const noLeidos = useNoLeidos()
  const avisos = useAvisosSinLeer()

  const buscar = (e: React.FormEvent) => {
    e.preventDefault()
    navegar(`/proyectos?q=${encodeURIComponent(busqueda)}`)
    setAbierto(false)
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-slate-200 bg-white transition-transform lg:static lg:w-auto lg:translate-x-0 dark:border-slate-800 dark:bg-slate-900 ${
          abierto ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <span className="flex items-center gap-2">
            <span className="marca h-8 w-8 text-base">P</span>
            <span className="text-lg font-bold text-slate-900 [font-stretch:82%] dark:text-white">Proyecta</span>
          </span>
          <button className="lg:hidden" onClick={() => setAbierto(false)} aria-label="Cerrar menú">
            <X size={18} />
          </button>
        </div>

        <nav className="space-y-1 px-3 py-2">
          {[
            ...NAV.filter((n) => !n.permiso || tiene(usuario, n.permiso)),
            ...(usuario ? [{ to: '/perfil', label: 'Mi perfil', icon: UserRound, end: false }] : []),
            ...(tienePanel(usuario) ? [{ to: '/admin', label: 'Administración', icon: ShieldCheck, end: false }] : []),
          ].map(({ to, label, icon: Icono, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setAbierto(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-50 text-brand-800 shadow-[inset_3px_0_0_var(--color-brand-600)] dark:bg-brand-300/10 dark:text-brand-200 dark:shadow-[inset_3px_0_0_var(--color-brand-300)]'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                }`
              }
            >
              <Icono size={17} aria-hidden />
              {label}
              {to === '/perfil' && noLeidos.total > 0 && (
                <span className="ml-auto rounded-full bg-brand-600 px-1.5 text-xs text-white dark:bg-brand-300 dark:text-brand-950 tabular-nums" title="Mensajes nuevos en tus proyectos">
                  {noLeidos.total}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-4 flex items-center justify-between px-5 sm:hidden">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Apariencia</span>
          <SelectorTema valor={preferencia} onCambio={setPreferencia} />
        </div>

        {/* Solo en modo demostración (sin API): en producción la gente no necesita ver detalles técnicos. */}
        {!apiHabilitada && (
          <div className="mt-4 px-5">
            <div className="rounded-lg border border-dashed border-slate-300 p-3 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
              <p className="font-medium text-slate-700 dark:text-slate-300">Modo demostración</p>
              <p className="mt-1 leading-relaxed">Datos de ejemplo en memoria. Define VITE_API_URL para conectar el backend.</p>
            </div>
          </div>
        )}
      </aside>

      {abierto && (
        <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setAbierto(false)} aria-hidden />
      )}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-slate-200 bg-white/85 px-4 backdrop-blur lg:px-8 dark:border-slate-800 dark:bg-slate-950/80">
          <button className="lg:hidden" onClick={() => setAbierto(true)} aria-label="Abrir menú">
            <Menu size={20} />
          </button>

          <form onSubmit={buscar} className="relative hidden max-w-sm flex-1 sm:block">
            <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              className="input pl-9"
              placeholder="Buscar proyectos, líderes o etiquetas…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              aria-label="Buscar proyectos"
            />
          </form>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <div className="hidden sm:block">
              <SelectorTema valor={preferencia} onCambio={setPreferencia} />
            </div>
            {apiHabilitada &&
              (usuario ? (
                <>
                  <CampanaAvisos total={avisos} />
                  <AvisoMensajes {...noLeidos} />
                  <NavLink to="/perfil" className="btn-ghost" title="Mi perfil">
                    <UserRound size={16} aria-hidden />
                    <span className="hidden max-w-40 truncate md:inline">{usuario.nombre}</span>
                  </NavLink>
                  <button
                    onClick={() => {
                      salir()
                      // Recarga completa: no queda nada del usuario en memoria.
                      window.location.replace(`${import.meta.env.BASE_URL}bienvenida`)
                    }}
                    className="btn-ghost px-2.5" title={`Salir (${usuario.email})`}>
                    <LogOut size={16} aria-label="Salir" />
                  </button>
                </>
              ) : (
                <NavLink to="/ingresar" className="btn-ghost">
                  <LogIn size={16} aria-hidden />
                  <span className="hidden sm:inline">Ingresar</span>
                </NavLink>
              ))}
            {tiene(usuario, 'proyectos.crear') && (
              <NavLink to="/proyectos/nuevo" className="btn-primary">
                <Plus size={16} aria-hidden />
                <span className="hidden sm:inline">Registrar proyecto</span>
              </NavLink>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
          <Outlet context={{ oscuro: tema === 'dark' }} />
          {apiHabilitada && <CelebracionNivel total={avisos} />}
        </main>

        <footer className="border-t border-slate-200 px-4 py-5 text-xs text-slate-400 lg:px-8 dark:border-slate-800">
          Proyecta, plataforma para articular proyectos, actores y oportunidades de apoyo.
        </footer>
      </div>
    </div>
  )
}
