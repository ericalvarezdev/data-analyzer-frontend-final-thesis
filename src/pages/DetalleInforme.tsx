import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Download, Plus, Sparkles, Trash2 } from "lucide-react";
import api from "../api/client";
import type { InformeResponse } from "../types/informes";
import GraficoPlotly from "../components/GraficoPlotly";
import Chat from "../components/Chat";
import type { GraficoGenerado } from "../types/grafico";


// 1 - Leo el informeId de la URL
// 2 - Cargo el informe (ya viene con los gráficos calculados) al entrar a la página
// 3 - Pinto cada gráfico con GraficoPlotly, con sus filtros debajo del título
// 4 - Botón para añadir más gráficos al informe, descargar el informe entero en PDF
//     y generar (o regenerar) el resumen en lenguaje natural con IA
// 5 - Botón para borrar cada gráfico, por si alguno se ha creado mal
// 6 - Chat con la IA al lado de los gráficos, para pedir gráficos en lenguaje natural y guardarlos en el informe
function DetalleInforme(){

    const {informeId} = useParams<{informeId: string}>()
    const navigate = useNavigate();

    const[informe, setInforme] = useState<InformeResponse|null>(null)
    const[cargando, setCargando] = useState(true)
    const[error, setError] = useState<string|null>(null)
    const[generandoResumen, setGenerandoResumen] = useState(false)
    // el PDF tarda unos segundos en generarse, así enseño que se está preparando
    const[descargando, setDescargando] = useState(false)

    useEffect(() => {
        async function cargarInforme(){
            try {
                const respuesta = await api.get<InformeResponse>(`/informes/${informeId}`)
                setInforme(respuesta.data)
            } catch {
                setError("No se pudo cargar el informe")
            } finally {
                setCargando(false)
            }
        }

        if(informeId) {
            cargarInforme();
        }
    },[informeId])

    async function manejarDescargarPdf() {
        setDescargando(true)
        try {
            // responseType blob porque la respuesta no es JSON, es el PDF en bruto
            const respuesta = await api.get(`/informes/${informeId}/pdf`, {responseType: "blob"})

            // creo una url temporal para el blob del pdf y simulo un click en un
            // link para que el navegador lo descargue como archivo, sin esto
            // el navegador no sabe que tiene que guardar la respuesta como fichero
            const url = window.URL.createObjectURL(new Blob([respuesta.data]))
            const link = document.createElement("a")
            link.href = url
            link.download = `${informe?.nombre ?? "informe"}.pdf`
            link.click()
            window.URL.revokeObjectURL(url)
        } catch {
            alert("No se pudo descargar el PDF")
        } finally {
            setDescargando(false)
        }
    }

    // el backend genera el resumen, lo guarda y devuelve el informe entero ya
    // actualizado, así que solo tengo que reemplazar el informe que tenía por este
    async function manejarGenerarResumen() {
        setGenerandoResumen(true)

        try {
            const respuesta = await api.post<InformeResponse>(`/informes/${informeId}/resumen`)
            setInforme(respuesta.data)
        } catch {
            alert("No se pudo generar el resumen con IA")
        } finally {
            setGenerandoResumen(false)
        }
    }

    // borra un gráfico del informe. Pido confirmación porque no se puede deshacer, y si el
    // backend lo borra bien lo quito también de los gráficos que ya tengo cargados, así no
    // hace falta volver a pedir el informe entero
    async function manejarBorrarGrafico(graficoId: number) {
        const confirmado = window.confirm("¿Seguro que quieres borrar este gráfico?")

        if(!confirmado) return;

        try {
            await api.delete(`/informes/${informeId}/graficos/${graficoId}`)
            setInforme((actual) => actual && {
                ...actual,
                graficos: actual.graficos.filter((g) => g.id !== graficoId)
            })
        } catch {
            alert("No se pudo borrar el gráfico")
        }
    }

    // cuando se guarda en el informe un gráfico del chat lo añado al final de los gráficos que
    // ya tengo cargados, igual que al borrar: así no hace falta volver a pedir el informe entero
    function manejarGraficoGuardado(grafico: GraficoGenerado) {
        setInforme((actual) => actual && {
            ...actual,
            graficos: [...actual.graficos, grafico]
        })
    }

    if(cargando) return <p className="texto-suave">Cargando informe...</p>
    if(error) return <p className="mensaje-error">{error}</p>
    if(!informe) return null

    const numeroGraficos = informe.graficos.length

    return(
        <>
            <button className="boton-pequeno boton-fantasma volver" onClick={() => navigate("/historial")}>
                <ArrowLeft size={16} /> Volver a informes
            </button>

            <div className="pagina-cabecera">
                <div>
                    <h1>{informe.nombre ?? `Informe #${informe.id}`}</h1>
                    <p>
                        Creado el {new Date(informe.fecha_creacion).toLocaleString()}, con {numeroGraficos} {numeroGraficos === 1 ? "gráfico" : "gráficos"}
                    </p>
                </div>

                {/* 4 */}
                <div className="acciones">
                    <Link className="boton" to={`/archivos/${informe.archivo_id}/informes/${informe.id}/nuevo-grafico`}>
                        <Plus size={16} /> Añadir gráfico
                    </Link>
                    <button onClick={manejarDescargarPdf} disabled={numeroGraficos === 0 || descargando}>
                        {descargando ? <span className="spinner" /> : <Download size={16} />}
                        {descargando ? "Preparando PDF..." : "Descargar PDF"}
                    </button>
                </div>
            </div>

            {/* los gráficos a la izquierda y el chat a la derecha (en pantallas pequeñas el chat baja) */}
            <div className="informe-con-chat">
                <div className="lista-graficos">
                    {/* el resumen con IA: si ya hay resumen lo enseño con el botón de regenerar, si no
                        explico lo que hace. La raya azul de la izquierda lo distingue de los gráficos */}
                    <section className="panel resumen-ia">
                        <div className="panel-cabecera">
                            <h3 className="titulo-con-icono"><Sparkles size={18} /> Resumen con IA</h3>
                            <button className="boton-pequeno" onClick={manejarGenerarResumen} disabled={numeroGraficos === 0 || generandoResumen}>
                                {generandoResumen && <span className="spinner" />}
                                {generandoResumen ? "Generando..." : informe.resumen_ia ? "Regenerar" : "Generar resumen"}
                            </button>
                        </div>
                        {informe.resumen_ia ? (
                            <p>{informe.resumen_ia}</p>
                        ) : (
                            <p className="texto-suave">
                                {numeroGraficos === 0
                                    ? "Añade algún gráfico para poder generar el resumen"
                                    : "La IA lee los gráficos del informe y explica en pocas frases lo más importante"}
                            </p>
                        )}
                    </section>

                    {/* 3 y 5 */}
                    {numeroGraficos === 0 ? (
                        <div className="vacio">
                            <strong>Este informe todavía no tiene gráficos</strong>
                            <span>Añade uno a mano o pídeselo a la IA en el chat</span>
                        </div>
                    ) : (
                        informe.graficos.map((grafico) => (
                            <section key={grafico.id} className="panel">
                                <div className="panel-cabecera">
                                    <div>
                                        <h3>{grafico.nombre ?? `Gráfico #${grafico.id}`}</h3>
                                        {/* los filtros que se aplicaron, con el mismo texto que sale en el PDF */}
                                        {grafico.filtros_texto && (
                                            <p className="filtros-texto">Filtros: {grafico.filtros_texto}</p>
                                        )}
                                    </div>
                                    <button
                                        className="boton-icono boton-fantasma boton-peligro"
                                        onClick={() => manejarBorrarGrafico(grafico.id)}
                                        title="Borrar gráfico"
                                        aria-label="Borrar gráfico"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                                <GraficoPlotly especificacion={grafico.especificacion}/>
                            </section>
                        ))
                    )}
                </div>

                {/* 6 */}
                <aside>
                    <Chat informeId={informe.id} onGraficoGuardado={manejarGraficoGuardado}/>
                </aside>
            </div>
        </>
    );
}

export default DetalleInforme;