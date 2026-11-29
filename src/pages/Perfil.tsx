import { HistorialPersonal } from '@/components/HistorialPersonal'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Bell, Check, Handshake, Loader2, MessageCircle, MessageSquare, Pencil, RotateCcw, Send, Sparkles, UserRound, X } from 'lucide-react'
import {
  actualizarPerfil,
  listaATexto,
  obtenerPerfil,
  cancelarSolicitud,
  sugerenciasParaMi,
  textoALista,
} from '@/lib/colaboracion'
import { apiHabilitada } from '@/lib/http'
import { useSesion } from '@/lib/sesion'
import type { Perfil as DatosPerfil, EstadoSolicitud, PreferenciasCorreo, Solicitud, SugerenciasParaMi } from '@/lib/types'
import { Badge, EmptyState, EstadoBadge, SectionTitle, Skeleton } from '@/components/ui'
import { ListaSugerencias, NotaMetodo } from '@/components/Sugerencias'
import { formatDate } from '@/lib/format'
import { useNoLeidos } from '@/hooks/useNoLeidos'
import { ChatSolicitud } from '@/components/ChatSolicitud'
import { DecidirSolicitud } from '@/components/DecidirSolicitud'
import { FichaRecomendacion } from '@/components/FichaRecomendacion'
import { useConfirmar } from '@/components/Confirmar'
import { guardarPreferencias, leerPreferencias } from '@/lib/notificaciones'
import { MisLogros } from '@/components/MisLogros'
import { InsigniasDe, NivelDe, NombrePersona } from '@/components/Insignia'
import { MiNivel } from '@/components/Nivel'
import { Evidencias } from '@/components/Evidencias'
import { usePuede } from '@/lib/permisos'
import { useAreas } from '@/lib/parametros'
import { guardarPerfilAliado, miPerfilAliado, type AliadoPropio } from '@/lib/aliados'
import { ODS } from '@/lib/types'

/** Estado de una alianza con el nombre de negocio (la API usa aceptada/cancelada). Orden = orden del filtro. */
const ESTADO_ALIANZA: Record<EstadoSolicitud, { etiqueta: string; clase: string }> = {
  aceptada: { etiqueta: 'Activa', clase: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' },
  pendiente: { etiqueta: 'Pendiente', clase: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' },
  rechazada: { etiqueta: 'Rechazada', clase: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300' },
  cancelada: { etiqueta: 'Cancelada', clase: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400' },
  anulada: { etiqueta: 'Anulada', clase: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400' },
}

export function Perfil() {
  const [perfil, setPerfil] = useState<DatosPerfil | null>(null)
  const [error, setError] = useState('')
  const { porProyecto: noLeidos, porSolicitud } = useNoLeidos()
  const puede = usePuede()

  const cargar = useCallback(() => {
    obtenerPerfil().then(setPerfil).catch((e: Error) => setError(e.message))
  }, [])

  useEffect(() => {
    if (apiHabilitada) cargar()
  }, [cargar])

  if (!apiHabilitada) {
    return (
      <EmptyState
        titulo="Tu perfil necesita la API"
        detalle="En modo demostración no hay cuentas. Conecta el backend (VITE_API_URL) e ingresa con tu correo para ver tus proyectos, alianzas y sugerencias."
      />
    )
  }
  if (error) return <EmptyState titulo="No se pudo cargar tu perfil" detalle={error} />
  if (!perfil) return <Skeleton className="h-96" />

  const { usuario, resumen } = perfil
  const iniciales = usuario.nombre.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase()

  return (
    <div className="space-y-6">
      <header className="card flex flex-wrap items-center gap-4 p-4 sm:gap-5 sm:p-6">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full sm:h-14 sm:w-14 bg-brand-600 text-lg font-semibold text-white dark:bg-brand-300 dark:text-brand-950">
          {iniciales}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold tracking-tight break-words text-slate-900 sm:text-2xl dark:text-white">{usuario.nombre}</h1>
          <p className="flex flex-wrap items-center gap-x-1 text-sm text-slate-500 dark:text-slate-400">
            {usuario.rol_nombre}
            {usuario.programa && ` · ${usuario.programa}`} · <span className="min-w-0 normal-case break-all">{usuario.email}</span>
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-2">
            <a href="#nivel" aria-label="Ver mi nivel"><NivelDe usuarioId={usuario.id} /></a>
            <a href="#logros"><InsigniasDe usuarioId={usuario.id} max={10} /></a>
          </p>
        </div>
        <dl className="grid w-full grid-cols-2 gap-x-6 gap-y-3 border-t border-slate-200 pt-4 text-sm sm:grid-cols-4 lg:w-auto lg:border-0 lg:pt-0 dark:border-slate-800">
          <Dato titulo="Proyectos" valor={resumen.proyectos} />
          <Dato titulo="Colaboraciones" valor={resumen.colaboraciones} />
          <Dato titulo="Alianzas activas" valor={resumen.alianzas_activas} />
          <Dato titulo="Por responder" valor={resumen.por_responder} resaltar={resumen.por_responder > 0} />
        </dl>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <section>
            <SectionTitle extra={<Link to="/proyectos/nuevo" className="text-sm text-brand-700 hover:underline dark:text-brand-300">Registrar otro</Link>}>
              Mis proyectos
            </SectionTitle>
            {perfil.proyectos.length === 0 ? (
              <EmptyState
                titulo="Aún no participas en proyectos"
                detalle="Registra uno o solicita unirte a un proyecto que te interese."
              />
            ) : (
              <ul className="card divide-y divide-slate-200 dark:divide-slate-800">
                {perfil.proyectos.map(({ proyecto, mi_rol }) => (
                  <li key={proyecto.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                    <div className="min-w-0 flex-1">
                      <Link to={`/proyectos/${proyecto.id}`} className="font-medium text-slate-900 hover:text-brand-700 dark:text-white dark:hover:text-brand-300">
                        {proyecto.titulo}
                      </Link>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{proyecto.area} · avance {proyecto.avance}%</p>
                    </div>
                    {noLeidos[proyecto.id] > 0 && (
                      <Link to={`/proyectos/${proyecto.id}#chat`} className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline dark:text-brand-300">
                        <MessageSquare size={13} aria-hidden /> {noLeidos[proyecto.id]} {noLeidos[proyecto.id] === 1 ? 'mensaje nuevo' : 'mensajes nuevos'}
                      </Link>
                    )}
                    <EstadoBadge estado={proyecto.estado} />
                    <Badge className={mi_rol === 'responsable'
                      ? 'bg-brand-100 text-brand-800 dark:bg-brand-500/15 dark:text-brand-300'
                      : 'bg-accent-100 text-accent-800 dark:bg-accent-500/15 dark:text-accent-300'}>
                      {mi_rol === 'responsable' ? 'Responsable' : 'Colaborador'}
                    </Badge>
                    {mi_rol === 'responsable' && (
                      <Link to={`/proyectos/${proyecto.id}/editar`} className="btn-ghost px-2.5 py-1 text-xs"
                        aria-label={`Editar «${proyecto.titulo}»`}>
                        <Pencil size={13} aria-hidden /> Editar
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <MiNivel version={perfil} />
          <MisLogros version={perfil} />
          <Alianzas alianzas={perfil.alianzas} alCambiar={cargar} noLeidos={porSolicitud} />
          <Evidencias puedeSubir={puede('evidencias.subir')} proyectos={perfil.proyectos.map(({ proyecto }) => proyecto)} />
          <HistorialPersonal />
        </div>

        <div className="min-w-0 space-y-6">
          <EditarPerfil perfil={perfil} alGuardar={cargar} />
          {perfil.usuario.rol === 'aliado' && <EditarAliado />}
          <PreferenciasNotificaciones />
          {puede('ia.usar') && <ParaMi version={usuario} />}
        </div>
      </div>
    </div>
  )
}

function Dato({ titulo, valor, resaltar = false }: { titulo: string; valor: number; resaltar?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-slate-500 dark:text-slate-400">{titulo}</dt>
      <dd className={`text-xl font-semibold tabular-nums ${resaltar ? 'text-accent-600 dark:text-accent-400' : 'text-slate-900 dark:text-white'}`}>
        {valor}
      </dd>
    </div>
  )
}

function Alianzas({ alianzas, alCambiar, noLeidos }: { alianzas: Solicitud[]; alCambiar: () => void; noLeidos: Record<string, number> }) {
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [conversando, setConversando] = useState<Set<string>>(new Set())
  const [decidiendo, setDecidiendo] = useState<{ s: Solicitud; accion: 'aceptar' | 'rechazar' } | null>(null)
  const [detalle, setDetalle] = useState<Set<string>>(new Set())
  const { confirmar, ventana } = useConfirmar()
  const { hash } = useLocation()

  // Un aviso de mensajes lleva a /perfil#solicitud-<id>: abrir esa conversación.
  useEffect(() => {
    const id = hash.startsWith('#solicitud-') ? hash.slice('#solicitud-'.length) : ''
    if (!id) return
    setConversando((xs) => new Set(xs).add(id))
    // Desde un aviso de solicitud nueva: llevar la vista a esa tarjeta.
    requestAnimationFrame(() => document.getElementById(`alianza-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }, [hash])

  const alternarConversacion = (id: string) =>
    setConversando((xs) => {
      const nuevo = new Set(xs)
      if (!nuevo.delete(id)) nuevo.add(id)
      return nuevo
    })

  const botonConversar = (s: Solicitud) => (
    <button className="btn-ghost text-xs" onClick={() => alternarConversacion(s.id)} aria-expanded={conversando.has(s.id)}>
      <MessageCircle size={14} aria-hidden />
      {conversando.has(s.id) ? 'Ocultar conversación' : s.estado === 'pendiente' ? 'Conversar' : 'Ver conversación'}
      {noLeidos[s.id] > 0 && (
        <span className="rounded-full bg-rose-600 px-1.5 text-[11px] font-semibold text-white tabular-nums">{noLeidos[s.id]}</span>
      )}
    </button>
  )
  const [filtroEstado, setFiltroEstado] = useState<EstadoSolicitud | ''>('')
  const [filtroProyecto, setFiltroProyecto] = useState('')
  // Solo los proyectos que aparecen en las alianzas de esta persona, en orden alfabético.
  const proyectos = useMemo(
    () => [...new Map(alianzas.map((a) => [a.proyecto_id, a.proyecto_titulo])).entries()]
      .sort((a, b) => a[1].localeCompare(b[1], 'es')),
    [alianzas],
  )
  const filtradas = alianzas.filter((a) =>
    (!filtroEstado || a.estado === filtroEstado) && (!filtroProyecto || a.proyecto_id === filtroProyecto))
  const hayFiltros = Boolean(filtroEstado || filtroProyecto)
  const limpiar = () => {
    setFiltroEstado('')
    setFiltroProyecto('')
  }
  const porResponder = filtradas.filter((a) => a.por_responder)
  const resto = filtradas.filter((a) => !a.por_responder)

  const alternarDetalle = (id: string) =>
    setDetalle((xs) => {
      const nuevo = new Set(xs)
      if (!nuevo.delete(id)) nuevo.add(id)
      return nuevo
    })

  const cancelar = async (s: Solicitud) => {
    const si = await confirmar({
      titulo: `¿Retirar la ${s.tipo === 'solicitud' ? 'solicitud' : 'invitación'}?`,
      detalle: `«${s.proyecto_titulo}». Le avisaremos a la otra persona.`,
      aceptar: 'Retirar',
      peligro: true,
    })
    if (!si) return
    setOcupado(s.id)
    setError('')
    try {
      await cancelarSolicitud(s.id)
      alCambiar()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setOcupado(null)
    }
  }

  return (
    <section>
      {ventana}
      {decidiendo && (
        <DecidirSolicitud
          solicitud={decidiendo.s}
          accion={decidiendo.accion}
          alCerrar={() => setDecidiendo(null)}
          alDecidir={() => {
            setDecidiendo(null)
            alCambiar()
          }}
        />
      )}
      <SectionTitle>Alianzas</SectionTitle>
      {error && <p className="mb-2 text-sm text-rose-600">{error}</p>}
      {alianzas.length === 0 ? (
        <EmptyState
          titulo="Sin alianzas todavía"
          detalle="Cuando pidas unirte a un proyecto, invites a alguien o te inviten, aparecerá aquí con su estado."
        />
      ) : (
        <div className="space-y-4">
          <div className="card flex flex-wrap items-end gap-3 p-4">
            <div className="w-44">
              <label className="label" htmlFor="alianzas-estado">Estado</label>
              <select id="alianzas-estado" className="input" value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value as EstadoSolicitud | '')}>
                <option value="">Todos</option>
                {(Object.keys(ESTADO_ALIANZA) as EstadoSolicitud[]).map((e) => (
                  <option key={e} value={e}>{ESTADO_ALIANZA[e].etiqueta}</option>
                ))}
              </select>
            </div>
            <div className="min-w-56 flex-1">
              <label className="label" htmlFor="alianzas-proyecto">Proyecto</label>
              <select id="alianzas-proyecto" className="input" value={filtroProyecto} onChange={(e) => setFiltroProyecto(e.target.value)}>
                <option value="">Todos</option>
                {proyectos.map(([id, titulo]) => <option key={id} value={id}>{titulo}</option>)}
              </select>
            </div>
            {hayFiltros && (
              <button type="button" className="btn-ghost h-10 text-sm" onClick={limpiar}>
                <RotateCcw size={14} aria-hidden /> Limpiar filtros
              </button>
            )}
            <p className="basis-full text-xs text-slate-500 dark:text-slate-400" role="status">
              {hayFiltros ? `${filtradas.length} de ${alianzas.length} alianzas` : `${alianzas.length} ${alianzas.length === 1 ? 'alianza' : 'alianzas'}`}
            </p>
          </div>

          {filtradas.length === 0 && (
            <EmptyState
              titulo="Ninguna alianza coincide"
              detalle="No hay alianzas con ese estado en el proyecto elegido."
              accion={<button className="btn-primary mt-2" onClick={limpiar}>Limpiar filtros</button>}
            />
          )}

          {porResponder.length > 0 && (
            <ul className="space-y-2">
              {porResponder.map((s) => (
                <li key={s.id} id={`alianza-${s.id}`} className="card scroll-mt-24 border-accent-300 p-4 dark:border-accent-500/40">
                  <p className="text-sm text-slate-800 dark:text-slate-200">
                    <Handshake size={15} className="mr-1.5 inline text-accent-600" aria-hidden />
                    {s.tipo === 'solicitud' ? (
                      <><b><NombrePersona id={s.usuario_id} nombre={s.usuario_nombre} /></b> quiere unirse a <Link className="font-medium hover:underline" to={`/proyectos/${s.proyecto_id}`}>{s.proyecto_titulo}</Link></>
                    ) : (
                      <>Te invitaron a <Link className="font-medium hover:underline" to={`/proyectos/${s.proyecto_id}`}>{s.proyecto_titulo}</Link></>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{formatDate(s.creado_en)}</p>
                  <div className="mt-3"><FichaRecomendacion solicitud={s} /></div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button className="btn bg-emerald-600 text-white hover:bg-emerald-700" disabled={ocupado === s.id} onClick={() => setDecidiendo({ s, accion: 'aceptar' })}>
                      <Check size={15} aria-hidden /> Aprobar
                    </button>
                    <button className="btn-ghost text-rose-700 dark:text-rose-400" disabled={ocupado === s.id} onClick={() => setDecidiendo({ s, accion: 'rechazar' })}>
                      <X size={15} aria-hidden /> Rechazar
                    </button>
                    {botonConversar(s)}
                  </div>
                  {conversando.has(s.id) && (
                    <div className="mt-3">
                      <ChatSolicitud solicitud={s} conFicha={false} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {resto.length > 0 && (
            <ul className="card divide-y divide-slate-200 dark:divide-slate-800">
              {resto.map((s) => (
                <li key={s.id} id={`alianza-${s.id}`} className="flex scroll-mt-24 flex-wrap items-center gap-3 px-5 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="text-slate-800 dark:text-slate-200">
                      {s.tipo === 'solicitud' ? `Solicitud de ${s.usuario_nombre}` : `Invitación a ${s.usuario_nombre}`} ·{' '}
                      <Link className="font-medium hover:underline" to={`/proyectos/${s.proyecto_id}`}>{s.proyecto_titulo}</Link>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatDate(s.creado_en)}
                      {s.rol_propuesto && ` · ${s.rol_propuesto}`}
                      {s.motivo_nombre && <> · <span className="font-medium">Motivo:</span> {s.motivo_nombre}</>}
                      {s.respuesta && ` · «${s.respuesta}»`}
                    </p>
                  </div>
                  <Badge className={ESTADO_ALIANZA[s.estado].clase}>{ESTADO_ALIANZA[s.estado].etiqueta}</Badge>
                  <button className="btn-ghost text-xs" onClick={() => alternarDetalle(s.id)} aria-expanded={detalle.has(s.id)}>
                    {detalle.has(s.id) ? 'Ocultar detalle' : 'Detalle'}
                  </button>
                  {botonConversar(s)}
                  {s.estado === 'pendiente' && (
                    <button className="btn-ghost text-xs" disabled={ocupado === s.id} onClick={() => cancelar(s)}>
                      Retirar
                    </button>
                  )}
                  {detalle.has(s.id) && (
                    <div className="basis-full"><FichaRecomendacion solicitud={s} /></div>
                  )}
                  {conversando.has(s.id) && (
                    <div className="basis-full">
                      <ChatSolicitud solicitud={s} conFicha={!detalle.has(s.id)} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}

function EditarPerfil({ perfil, alGuardar }: { perfil: DatosPerfil; alGuardar: () => void }) {
  const { refrescar } = useSesion()
  const u = perfil.usuario
  const [programa, setPrograma] = useState(u.programa ?? '')
  const [bio, setBio] = useState(u.bio ?? '')
  const [habilidades, setHabilidades] = useState(listaATexto(u.habilidades))
  const [intereses, setIntereses] = useState<string[]>(u.intereses)
  const areas = useAreas()
  const opcionesOds = ODS.map((o) => `ODS ${o.id}: ${o.nombre}`)
  // Intereses guardados antes como texto libre: se conservan hasta que la persona los quite.
  const otros = intereses.filter((i) => !areas.includes(i) && !opcionesOds.includes(i))
  const alternar = (valor: string) =>
    setIntereses((xs) => (xs.includes(valor) ? xs.filter((x) => x !== valor) : [...xs, valor]))
  const [estado, setEstado] = useState<'' | 'guardando' | 'guardado' | string>('')

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    setEstado('guardando')
    try {
      const nuevo = await actualizarPerfil({
        programa: programa.trim() || null,
        bio: bio.trim() || null,
        habilidades: textoALista(habilidades),
        intereses,
      })
      refrescar(nuevo)
      alGuardar()
      setEstado('guardado')
    } catch (err) {
      setEstado((err as Error).message)
    }
  }

  return (
    <form onSubmit={guardar} className="card space-y-3 p-5">
      <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
        <UserRound size={16} aria-hidden /> Mi perfil
      </h2>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        La IA compara tus habilidades e intereses con lo que necesitan los proyectos.
      </p>
      <label className="block">
        <span className="label">Programa o dependencia</span>
        <input className="input" value={programa} onChange={(e) => setPrograma(e.target.value)} />
      </label>
      <label className="block">
        <span className="label">Habilidades (separadas por coma)</span>
        <input className="input" placeholder="Python, diseño de encuestas, SIG" value={habilidades} onChange={(e) => setHabilidades(e.target.value)} />
      </label>
      <fieldset>
        <legend className="label">Áreas de interés</legend>
        <div className="flex flex-wrap gap-1.5">
          {[...areas, ...otros].map((a) => (
            <button key={a} type="button" onClick={() => alternar(a)} aria-pressed={intereses.includes(a)}
              className={`rounded-full border px-2.5 py-1 text-xs ${intereses.includes(a)
                ? 'border-brand-600 bg-brand-50 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200'
                : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'}`}>
              {a}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">ODS de interés</legend>
        <div className="flex flex-wrap gap-1.5">
          {opcionesOds.map((o) => (
            <button key={o} type="button" onClick={() => alternar(o)} aria-pressed={intereses.includes(o)}
              className={`rounded-full border px-2.5 py-1 text-xs ${intereses.includes(o)
                ? 'border-brand-600 bg-brand-50 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200'
                : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'}`}>
              {o}
            </button>
          ))}
        </div>
      </fieldset>
      {(u.codigo || u.cedula) && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Código {u.codigo ?? '—'} · Cédula {u.cedula ?? '—'}. Estos datos solo los puede cambiar un administrador.
        </p>
      )}
      <label className="block">
        <span className="label">Sobre mí</span>
        <textarea className="input min-h-20" value={bio} onChange={(e) => setBio(e.target.value)} />
      </label>
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={estado === 'guardando'}>
          {estado === 'guardando' && <Loader2 size={15} className="animate-spin" aria-hidden />} Guardar
        </button>
        {estado === 'guardado' && <span className="text-sm text-emerald-600">Guardado</span>}
        {estado && !['guardando', 'guardado'].includes(estado) && <span className="text-sm text-rose-600">{estado}</span>}
      </div>
    </form>
  )
}

/** Datos de la organización del aliado (Ep4-Hu13). El NIT o la cédula solo los cambia un administrador. */
function EditarAliado() {
  const [datos, setDatos] = useState<AliadoPropio | null>(null)
  const [estado, setEstado] = useState('')
  useEffect(() => {
    miPerfilAliado().then(setDatos).catch(() => setDatos(null))
  }, [])
  if (!datos) return null
  const set = (clave: 'telefono' | 'sector' | 'sitio_web' | 'descripcion' | 'razon_social', valor: string) =>
    setDatos((d) => (d ? { ...d, [clave]: valor } : d))
  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    setEstado('guardando')
    try {
      const { telefono, sector, sitio_web, descripcion, razon_social } = datos
      setDatos(await guardarPerfilAliado({ telefono, sector, sitio_web, descripcion, razon_social }))
      setEstado('guardado')
    } catch (err) {
      setEstado((err as Error).message)
    }
  }
  return (
    <form onSubmit={guardar} className="card space-y-3 p-5">
      <h2 className="font-semibold text-slate-900 dark:text-white">Mi organización</h2>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {datos.tipo} · NIT o cédula {datos.documento || '—'} (para cambiarlo, escribe a un administrador).
      </p>
      <label className="block"><span className="label">Razón social</span>
        <input className="input" maxLength={200} value={datos.razon_social} onChange={(e) => set('razon_social', e.target.value)} /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block"><span className="label">Teléfono</span>
          <input className="input" required minLength={7} maxLength={30} value={datos.telefono} onChange={(e) => set('telefono', e.target.value)} /></label>
        <label className="block"><span className="label">Sector</span>
          <input className="input" required minLength={2} maxLength={120} value={datos.sector} onChange={(e) => set('sector', e.target.value)} /></label>
      </div>
      <label className="block"><span className="label">Sitio web</span>
        <input className="input" type="url" placeholder="https://" value={datos.sitio_web} onChange={(e) => set('sitio_web', e.target.value)} /></label>
      <label className="block"><span className="label">Descripción</span>
        <textarea className="input min-h-20" value={datos.descripcion} onChange={(e) => set('descripcion', e.target.value)} /></label>
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={estado === 'guardando'}>
          {estado === 'guardando' && <Loader2 size={15} className="animate-spin" aria-hidden />} Guardar
        </button>
        {estado === 'guardado' && <span className="text-sm text-emerald-600">Guardado</span>}
        {estado && !['guardando', 'guardado'].includes(estado) && <span className="text-sm text-rose-600">{estado}</span>}
      </div>
    </form>
  )
}

const PREFERENCIAS: { clave: keyof PreferenciasCorreo; titulo: string; detalle: string }[] = [
  { clave: 'solicitudes', titulo: 'Solicitudes e invitaciones nuevas', detalle: 'Cuando alguien pide unirse a tu proyecto, te invitan o (si revisas) llega algo por revisar.' },
  { clave: 'respuestas', titulo: 'Respuestas', detalle: 'Cuando responden una solicitud tuya, revisan tus evidencias o deciden una postulación.' },
  { clave: 'mensajes', titulo: 'Mensajes sin leer', detalle: 'Un resumen si te escribieron y no lo has leído en un rato.' },
  { clave: 'logros', titulo: 'Insignias y niveles', detalle: 'Cuando ganas una insignia, te otorgan un reconocimiento o subes de nivel.' },
]

/** Qué avisos llegan también al correo. Los de la campana llegan siempre. */
function PreferenciasNotificaciones() {
  const [prefs, setPrefs] = useState<PreferenciasCorreo | null>(null)
  const [estado, setEstado] = useState('')

  useEffect(() => {
    leerPreferencias().then(setPrefs).catch((e: Error) => setEstado(e.message))
  }, [])

  const cambiar = async (clave: keyof PreferenciasCorreo, valor: boolean) => {
    if (!prefs) return
    const anterior = prefs
    const nuevo = { ...prefs, [clave]: valor }
    setPrefs(nuevo)
    setEstado('')
    try {
      setPrefs(await guardarPreferencias(nuevo))
      setEstado('Guardado')
    } catch (e) {
      setPrefs(anterior)
      setEstado((e as Error).message)
    }
  }

  return (
    <section className="card space-y-3 p-5" id="notificaciones">
      <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
        <Bell size={16} aria-hidden /> Notificaciones por correo
      </h2>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Los avisos siempre aparecen en la campana. Elige cuáles quieres recibir también en tu correo.
      </p>
      {!prefs ? (
        <Skeleton className="h-24" />
      ) : (
        <ul className="space-y-2">
          {PREFERENCIAS.map((p) => (
            <li key={p.clave}>
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" className="mt-1 h-4 w-4 accent-brand-600" checked={prefs[p.clave]}
                  onChange={(e) => cambiar(p.clave, e.target.checked)} />
                <span className="text-sm">
                  <span className="font-medium text-slate-800 dark:text-slate-200">{p.titulo}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">{p.detalle}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {estado && <p className={`text-xs ${estado === 'Guardado' ? 'text-emerald-600' : 'text-rose-600'}`}>{estado}</p>}
    </section>
  )
}

/** `version` cambia al guardar el perfil, para volver a calcular las sugerencias. */
function ParaMi({ version }: { version: unknown }) {
  const [datos, setDatos] = useState<SugerenciasParaMi | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setDatos(null)
    sugerenciasParaMi().then(setDatos).catch((e: Error) => setError(e.message))
  }, [version])

  return (
    <section className="card p-5">
      <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
        <Sparkles size={16} className="text-brand-600 dark:text-brand-400" aria-hidden /> Sugerencias para ti
      </h2>
      {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
      {!datos && !error && <Skeleton className="mt-3 h-32" />}
      {datos && (
        <div className="mt-3 space-y-4">
          {!datos.perfil_completo && (
            <p className="rounded-lg bg-brand-50 p-3 text-xs text-brand-800 dark:bg-brand-500/12 dark:text-brand-200">
              <Send size={12} className="mr-1 inline" aria-hidden />
              Completa tus habilidades e intereses para recibir mejores sugerencias.
            </p>
          )}
          <div>
            <p className="label">Proyectos que buscan un perfil como el tuyo</p>
            <ListaSugerencias items={datos.proyectos} vacio="Sin coincidencias por ahora." />
          </div>
          <div>
            <p className="label">Oportunidades para tus proyectos</p>
            <ListaSugerencias items={datos.oportunidades} vacio="Cuando participes en proyectos verás convocatorias afines." />
          </div>
          <NotaMetodo metodo={datos.metodo} />
        </div>
      )}
    </section>
  )
}
