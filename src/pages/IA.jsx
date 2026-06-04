import { useState, useRef, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import Layout from '../components/Layout'
import ReactMarkdown from 'react-markdown'
import { useAuth } from '../context/AuthContext'
import { tieneAcceso } from '../lib/permisos'

// Configuración de la API de Groq
const GROQ_MODEL = 'llama-3.3-70b-versatile';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MAX_RETRIES = 3;

async function llamarIA({ system, messages }) {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY.trim();

  const body = {
    model: GROQ_MODEL,
    messages: [
      ...(system ? [{ role: 'system', content: system }] : []),
      ...messages.map(m => ({ role: m.role, content: m.content })),
    ],
    temperature: 0.7,
    max_tokens: 1024,
  };

  for (let intento = 0; intento < MAX_RETRIES; intento++) {
    try {
      const resp = await fetch(GROQ_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
      });

      const data = await resp.json();

      if (resp.status === 429) {
        // Rate limit: esperar y reintentar
        const espera = Math.min((intento + 1) * 5, 15);
        console.warn(`Rate limit, reintentando en ${espera}s... (${intento + 1}/${MAX_RETRIES})`);
        await new Promise(r => setTimeout(r, espera * 1000));
        continue;
      }

      if (!resp.ok) {
        console.error("Respuesta de error de Groq:", data);
        throw new Error(data?.error?.message || `Error ${resp.status}`);
      }

      return data.choices[0].message.content;
    } catch (error) {
      if (intento === MAX_RETRIES - 1) {
        console.error("Fallo en fetch:", error);
        throw error;
      }
    }
  }
  throw new Error('Se agotaron los reintentos con Groq.');
}
async function obtenerDatosAlumnos() {
  // Optimización: limitar registros y solo traer campos necesarios
  const [alumnosRes, calRes, asistenciaRes] = await Promise.all([
    supabase.from('alumno').select('id_alumno, nombre, apellido, grupo(nombre_grupo)').limit(200),
    supabase.from('calificacion').select('id_alumno, calificacion').limit(2000),
    supabase.from('asistencia').select('id_alumno, presente').limit(2000),
  ])

  const alumnos = alumnosRes.data || []
  const cals = calRes.data || []
  const asistencias = asistenciaRes.data || []

  // Agrupar calificaciones y asistencias por alumno para evitar O(n*m)
  const calsPorAlumno = {}
  cals.forEach(c => {
    if (!calsPorAlumno[c.id_alumno]) calsPorAlumno[c.id_alumno] = []
    calsPorAlumno[c.id_alumno].push(c)
  })

  const asistPorAlumno = {}
  asistencias.forEach(a => {
    if (!asistPorAlumno[a.id_alumno]) asistPorAlumno[a.id_alumno] = { total: 0, presentes: 0 }
    asistPorAlumno[a.id_alumno].total++
    if (a.presente) asistPorAlumno[a.id_alumno].presentes++
  })

  return alumnos.map(a => {
    const misCalifs = calsPorAlumno[a.id_alumno] || []
    const asistData = asistPorAlumno[a.id_alumno]
    const promedio = misCalifs.length > 0
      ? Number((misCalifs.reduce((s, c) => s + Number(c.calificacion), 0) / misCalifs.length).toFixed(1))
      : null
    const asistencia_pct = asistData
      ? Number(((asistData.presentes / asistData.total) * 100).toFixed(0))
      : null
    return {
      id: a.id_alumno,
      nombre: `${a.nombre} ${a.apellido}`,
      grupo: a.grupo?.nombre_grupo || 'Sin grupo',
      promedio,
      asistencia_pct,
      total_registros_asistencia: asistData?.total || 0,
      total_calificaciones: misCalifs.length,
    }
  })
}

const nivelColor = (nivel) => {
  if (nivel === 'Alto')  return { bg: '#fef2f2', border: '#fecaca', text: '#dc2626' }
  if (nivel === 'Medio') return { bg: '#fff7ed', border: '#fed7aa', text: '#ea580c' }
  return                   { bg: '#fefce8', border: '#fef08a', text: '#ca8a04' }
}

async function obtenerDatosHijos(idsAlumnos) {
  const [alumnosRes, calRes, asistRes] = await Promise.all([
    supabase.from('alumno').select('id_alumno, nombre, apellido, grupo(nombre_grupo)').in('id_alumno', idsAlumnos),
    supabase.from('calificacion').select('id_alumno, calificacion, materia(nombre_materia)').in('id_alumno', idsAlumnos),
    supabase.from('asistencia').select('id_alumno, fecha, presente').in('id_alumno', idsAlumnos).order('fecha', { ascending: false }).limit(500),
  ])

  const alumnos = alumnosRes.data || []
  const cals = calRes.data || []
  const asistencias = asistRes.data || []

  return alumnos.map(a => {
    const misCalifs = cals.filter(c => c.id_alumno === a.id_alumno)
    const misAsist = asistencias.filter(r => r.id_alumno === a.id_alumno)
    const promedio = misCalifs.length > 0
      ? Number((misCalifs.reduce((s, c) => s + Number(c.calificacion), 0) / misCalifs.length).toFixed(1))
      : null
    const totalAsist = misAsist.length
    const presentes = misAsist.filter(r => r.presente).length
    const faltas = totalAsist - presentes
    const pctAsist = totalAsist > 0 ? Math.round((presentes / totalAsist) * 100) : null
    const materias = [...new Set(misCalifs.map(c => c.materia?.nombre_materia).filter(Boolean))]
    const califsPorMateria = materias.map(m => {
      const cs = misCalifs.filter(c => c.materia?.nombre_materia === m)
      const prom = cs.length > 0 ? Number((cs.reduce((s, c) => s + Number(c.calificacion), 0) / cs.length).toFixed(1)) : null
      return `${m}: ${prom}`
    })
    return {
      nombre: `${a.nombre} ${a.apellido}`,
      grupo: a.grupo?.nombre_grupo || 'Sin grupo',
      promedio,
      asistencia_pct: pctAsist,
      faltas,
      total_clases: totalAsist,
      calificaciones_por_materia: califsPorMateria.join(', '),
    }
  })
}

export default function IA() {
  const { rol, esPadre, idsAlumnosVinculados } = useAuth()

  const [tab, setTab] = useState(esPadre ? 'asistente' : 'prediccion')
  const apiKeyOk = !!import.meta.env.VITE_GROQ_API_KEY

  const [analizando, setAnalizando]   = useState(false)
  const [resultados, setResultados]   = useState(null)
  const [errorAnal, setErrorAnal]     = useState('')

  const [mensajes, setMensajes] = useState([])
  const [input, setInput]       = useState('')
  const [enviando, setEnviando] = useState(false)
  const [datosCtx, setDatosCtx] = useState(null)
  const chatRef = useRef(null)

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight
  }, [mensajes, enviando])

  // Defensa en profundidad (después de hooks)
  if (!tieneAcceso(rol, 'ia')) {
    return (
      <Layout>
        <div style={{ padding: '4rem', textAlign: 'center' }}>
          <p style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔒</p>
          <h2 style={{ color: '#1e293b', fontWeight: 900, marginBottom: '0.5rem' }}>Sin acceso</h2>
          <p style={{ color: '#94a3b8' }}>No tienes permiso para acceder a este módulo.</p>
        </div>
      </Layout>
    )
  }

  const ejecutarAnalisis = async () => {
    setAnalizando(true); setErrorAnal(''); setResultados(null)
    try {
      const datos = await obtenerDatosAlumnos()
      setDatosCtx(datos)

      // Pre-filtrar: solo enviar alumnos con riesgo (promedio < 8 o asistencia < 90%)
      const enRiesgo = datos.filter(a =>
        (a.promedio !== null && a.promedio < 8) || (a.asistencia_pct !== null && a.asistencia_pct < 90)
      )
      // Limitar a 30 alumnos m��ximo para no exceder tokens y evitar respuestas cortadas
      const muestra = enRiesgo.slice(0, 30)

      const texto = await llamarIA({
        system: "Eres un experto en análisis escolar. Responde ÚNICAMENTE con JSON válido. No uses markdown, no uses ```json, solo el objeto JSON puro.",
        messages: [{
          role: 'user',
          content: `Analiza estos alumnos en riesgo. Responde SOLO con este formato JSON exacto (sin texto antes ni después):
{"resumen":"texto breve","alumnos_riesgo":[{"id":"..","nombre":"..","nivel_riesgo":"Alto|Medio|Bajo","motivo":"..","recomendacion":".."}],"estadisticas":{"total_analizados":${datos.length},"alto_riesgo":0,"medio_riesgo":0,"bajo_riesgo":0}}

Criterios: Alto(prom<6 o asis<65%), Medio(6-7 o asis 65-79%), Bajo(7-8 o asis 80-89%). Excluye alumnos sin riesgo. Máximo 15 alumnos en la respuesta.

Datos: ${JSON.stringify(muestra.map(a => ({ i: a.id, n: a.nombre, p: a.promedio, a: a.asistencia_pct })))}`,
        }],
      })

      // Limpieza robusta: busca el primer '{' y el último '}' para extraer el JSON
      const inicio = texto.indexOf('{')
      const fin = texto.lastIndexOf('}') + 1
      const jsonLimpio = texto.substring(inicio, fin)

      try {
        setResultados(JSON.parse(jsonLimpio))
      } catch (parseErr) {
        console.warn('JSON mal formado de Groq, reintentando limpieza...', jsonLimpio.substring(0, 200))
        // Intentar arreglar JSON truncado: cerrar arrays/objetos abiertos
        let fixed = jsonLimpio
        const openBrackets = (fixed.match(/\[/g) || []).length - (fixed.match(/\]/g) || []).length
        const openBraces = (fixed.match(/\{/g) || []).length - (fixed.match(/\}/g) || []).length
        // Truncar hasta la última entrada completa
        const lastComplete = fixed.lastIndexOf('}')
        if (lastComplete > 0) {
          fixed = fixed.substring(0, lastComplete + 1)
          for (let i = 0; i < openBrackets; i++) fixed += ']'
          for (let i = 0; i < openBraces - 1; i++) fixed += '}'
          if (!fixed.endsWith('}')) fixed += '}'
        }
        setResultados(JSON.parse(fixed))
      }
    } catch (err) {
      console.error(err)
      setErrorAnal('Error al procesar el análisis. Verifica la consola y tu API Key.')
    }
    setAnalizando(false)
  }

  const enviarMensaje = async (e) => {
    e.preventDefault()
    if (!input.trim() || enviando) return

    const userMsg = { role: 'user', content: input.trim() }
    const hist = [...mensajes, userMsg]
    setMensajes(hist); setInput(''); setEnviando(true)

    try {
      let ctx = datosCtx
      if (!ctx) {
        ctx = esPadre && idsAlumnosVinculados.length > 0
          ? await obtenerDatosHijos(idsAlumnosVinculados)
          : await obtenerDatosAlumnos()
        setDatosCtx(ctx)
      }

      const histReciente = hist.slice(-6)

      let systemPrompt
      if (esPadre) {
        const ctxHijos = ctx.map(a =>
          `${a.nombre}|${a.grupo}|promedio:${a.promedio}|asistencia:${a.asistencia_pct}%|faltas:${a.faltas}|clases:${a.total_clases}|materias:[${a.calificaciones_por_materia}]`
        ).join('; ')
        systemPrompt = `Eres un asistente escolar de la Secundaria Técnica No. 34. Un padre/tutor te consulta sobre su(s) hijo(s). Responde de forma clara, amable y detallada. Si preguntan por calificaciones, faltas, asistencia o rendimiento, usa estos datos de sus hijos: ${ctxHijos}`
      } else {
        const ctxResumido = ctx.slice(0, 50).map(a => `${a.nombre}|${a.grupo}|p:${a.promedio}|a:${a.asistencia_pct}%`).join('; ')
        systemPrompt = `Eres un asistente de la Secundaria Técnica No. 34. Responde claro y breve. Datos: ${ctxResumido}`
      }

      const texto = await llamarIA({
        system: systemPrompt,
        messages: histReciente,
      })

      setMensajes([...hist, { role: 'assistant', content: texto }])
    } catch (err) {
      setMensajes([...hist, { role: 'assistant', content: '⚠️ Error al conectar con Groq.' }])
    }
    setEnviando(false)
  }

  return (
    <Layout>
      <div style={{ padding: '2rem', maxWidth: 1100, margin: '0 auto' }}>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24 }}>
          <div style={{ width: 44, height: 44, borderRadius: 14, background: '#1b4332', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="22" height="22" fill="none" stroke="white" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          </div>
          <div>
            <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.75rem', fontWeight: 700, color: '#1b4332', margin: 0 }}>
              {esPadre ? 'Asistente para Padres - Secundaria 34' : 'Módulo de IA - Secundaria 34'}
            </h1>
          </div>
        </div>

        {!apiKeyOk && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 14, padding: '14px', marginBottom: 22 }}>
            <p style={{ color: '#dc2626', margin: 0, fontWeight: 700 }}>⚠️ Variable VITE_GROQ_API_KEY no detectada en .env</p>
          </div>
        )}

        {esPadre ? (
          <div style={{ display: 'inline-flex', gap: 4, background: 'white', padding: 4, borderRadius: 14, border: '1px solid #f0ece4', marginBottom: 24 }}>
            <button style={{
              padding: '9px 20px', borderRadius: 10, border: 'none', cursor: 'pointer',
              fontWeight: 700, background: '#1b4332', color: 'white',
            }}>
              Consultas sobre mi hijo/a
            </button>
          </div>
        ) : (
          <div style={{ display: 'inline-flex', gap: 4, background: 'white', padding: 4, borderRadius: 14, border: '1px solid #f0ece4', marginBottom: 24 }}>
            {['prediccion', 'asistente'].map(t => (
              <button key={t} onClick={() => setTab(t)} style={{
                padding: '9px 20px', borderRadius: 10, border: 'none', cursor: 'pointer',
                fontWeight: tab === t ? 700 : 500,
                background: tab === t ? '#1b4332' : 'transparent',
                color: tab === t ? 'white' : '#6b6560',
                transition: '0.2s'
              }}>
                {t === 'prediccion' ? 'Análisis Predictivo' : 'Asistente de Consultas'}
              </button>
            ))}
          </div>
        )}

        {tab === 'prediccion' && !esPadre && (
          <div style={{ background: 'white', borderRadius: 20, border: '1px solid #f0ece4', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
               <div>
                <h2 style={{ margin: 0, color: '#1b4332' }}>Riesgo Académico</h2>
                <p style={{ color: '#9e9589', fontSize: '0.8rem' }}>Detección de alumnos basada en promedio y asistencia.</p>
               </div>
               <button onClick={ejecutarAnalisis} disabled={analizando || !apiKeyOk} style={{
                padding: '10px 22px', borderRadius: 12, border: 'none',
                background: analizando ? '#e8e2d8' : '#1b4332', color: 'white', fontWeight: 700, cursor: 'pointer'
              }}>
                {analizando ? 'Analizando...' : 'Ejecutar Análisis'}
              </button>
            </div>

            {errorAnal && <p style={{ color: 'red', fontSize: '0.9rem' }}>{errorAnal}</p>}

            {resultados && (
              <>
                <div style={{ background: '#f0f4f2', padding: '15px', borderRadius: 12, marginBottom: 20, borderLeft: '4px solid #1b4332' }}>
                  <strong>Resumen de la IA:</strong> {resultados.resumen}
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 24 }}>
                  <StatCard label="Analizados" val={resultados.estadisticas.total_analizados} color="#2563eb" />
                  <StatCard label="Riesgo Alto" val={resultados.estadisticas.alto_riesgo} color="#dc2626" />
                  <StatCard label="Riesgo Medio" val={resultados.estadisticas.medio_riesgo} color="#ea580c" />
                  <StatCard label="Riesgo Bajo" val={resultados.estadisticas.bajo_riesgo} color="#ca8a04" />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {resultados.alumnos_riesgo.map((a, i) => {
                    const c = nivelColor(a.nivel_riesgo)
                    return (
                      <div key={i} style={{ padding: '16px', background: c.bg, border: `1px solid ${c.border}`, borderRadius: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong style={{ fontSize: '1rem' }}>{a.nombre}</strong>
                          <span style={{ 
                            background: c.text, color: 'white', padding: '2px 10px', 
                            borderRadius: 20, fontSize: '0.7rem', fontWeight: 700 
                          }}>{a.nivel_riesgo}</span>
                        </div>
                        <p style={{ fontSize: '0.85rem', margin: '8px 0', color: '#2a2520' }}>{a.motivo}</p>
                        <p style={{ fontSize: '0.8rem', color: '#5c5650', borderTop: '1px solid rgba(0,0,0,0.05)', paddingTop: '8px' }}>
                          <strong>Sugerencia:</strong> {a.recomendacion}
                        </p>
                      </div>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'asistente' && (
          <div style={{ background: 'white', borderRadius: 20, border: '1px solid #f0ece4', height: 550, display: 'flex', flexDirection: 'column' }}>
            <div ref={chatRef} style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {mensajes.length === 0 && (
                <p style={{ textAlign: 'center', color: '#999', marginTop: '20%' }}>
                  {esPadre
                    ? 'Pregunta sobre las calificaciones, asistencia o rendimiento de tu hijo/a.'
                    : 'Escribe una consulta sobre el estado de los alumnos.'}
                </p>
              )}
              {mensajes.map((m, i) => (
                <div key={i} style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  background: m.role === 'user' ? '#1b4332' : '#f5f3ef',
                  color: m.role === 'user' ? 'white' : '#2a2520',
                  padding: '12px 16px',
                  borderRadius: m.role === 'user' ? '18px 18px 2px 18px' : '18px 18px 18px 2px',
                  maxWidth: '85%', fontSize: '0.875rem', lineHeight: 1.6,
                }}>
                  {m.role === 'user' ? m.content : (
                    <div className="md-msg">
                      <ReactMarkdown>{m.content}</ReactMarkdown>
                    </div>
                  )}
                </div>
              ))}
              {enviando && (
                <div style={{ alignSelf: 'flex-start', background: '#f5f3ef', padding: '10px 18px', borderRadius: 15, display: 'flex', gap: 5, alignItems: 'center' }}>
                  {[0,1,2].map(j => (
                    <span key={j} style={{ width: 7, height: 7, borderRadius: '50%', background: '#c0b8ae', display: 'inline-block', animation: `bounce 1.2s ${j*0.2}s infinite ease-in-out` }} />
                  ))}
                </div>
              )}
            </div>
            <form onSubmit={enviarMensaje} style={{ padding: '15px', borderTop: '1px solid #f0ece4', display: 'flex', gap: 10 }}>
              <input 
                style={{ flex: 1, padding: '12px', borderRadius: 10, border: '1px solid #ddd', outline: 'none' }}
                value={input} onChange={e => setInput(e.target.value)}
                placeholder={esPadre ? 'Ej: ¿Cómo va mi hijo en matemáticas?' : 'Ej: ¿Quién tiene el promedio más alto?'}
              />
              <button type="submit" disabled={!input.trim() || enviando} style={{ 
                padding: '0 20px', borderRadius: 10, background: '#1b4332', color: 'white', 
                border: 'none', cursor: 'pointer', opacity: (enviando || !input.trim()) ? 0.6 : 1 
              }}>
                Enviar
              </button>
            </form>
          </div>
        )}
      </div>

      <style>{`
        @keyframes bounce { 0%,80%,100%{transform:translateY(0);opacity:.4} 40%{transform:translateY(-5px);opacity:1} }
        .md-msg p { margin: 0 0 8px; }
        .md-msg p:last-child { margin-bottom: 0; }
        .md-msg strong { font-weight: 700; color: var(--verde-oscuro); }
        .md-msg em { font-style: italic; }
        .md-msg ul, .md-msg ol { margin: 6px 0 8px 16px; padding: 0; }
        .md-msg li { margin-bottom: 4px; }
        .md-msg h3, .md-msg h4 { font-family: 'Lato', sans-serif; font-weight: 700; color: var(--verde-oscuro); margin: 10px 0 4px; font-size: 0.9rem; }
      `}</style>
    </Layout>
  )
}

function StatCard({ label, val, color }) {
  return (
    <div style={{ textAlign: 'center', padding: '15px', background: '#fafaf8', borderRadius: 14, border: '1px solid #f0ece4' }}>
      <div style={{ fontSize: '1.5rem', fontWeight: 900, color }}>{val || 0}</div>
      <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#8a8078', textTransform: 'uppercase', marginTop: 4 }}>{label}</div>
    </div>
  )
}