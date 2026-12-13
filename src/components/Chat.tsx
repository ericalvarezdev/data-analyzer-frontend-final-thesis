import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { BookmarkPlus, Check, MessageSquare, Send } from "lucide-react";
import api from "../api/client";
import GraficoPlotly from "./GraficoPlotly";
import type { MensajeChat, RecetaChat } from "../types/chat";
import type { GraficoGenerado } from "../types/grafico";


interface ChatProps {
    informeId: number
    // se llama cuando el usuario guarda en el informe un gráfico del chat, para que la página
    // del informe lo añada a su lista sin tener que volver a cargarlo todo
    onGraficoGuardado: (grafico: GraficoGenerado) => void
}

const NOMBRES_GRAFICO: Record<string, string> = {barras: "Barras", lineas: "Líneas", tarta: "Tarta"}

const NOMBRES_OPERACION: Record<string, string> = {
    recuento: "Recuento", suma: "Suma", media: "Media", mediana: "Mediana", minimo: "Mínimo",
    maximo: "Máximo", desviacion_estandar: "Desviación estándar", varianza: "Varianza",
    recuento_distintos: "Valores distintos",
}

// paso la receta de la IA a textos cortos para enseñarla como pastillas encima del gráfico,
// así se ve qué ha entendido la IA: "Barras", "Suma de Sales", "Por State", "Las 5 más altas"
function textosReceta(receta: RecetaChat): string[] {
    const operacion = NOMBRES_OPERACION[receta.operacion_agregacion] ?? receta.operacion_agregacion
    const textos = [
        NOMBRES_GRAFICO[receta.tipo_grafico] ?? receta.tipo_grafico,
        receta.columna_y ? `${operacion} de ${receta.columna_y}` : operacion,
        `Por ${receta.columna_x}`,
    ]

    for(const filtro of receta.filtros_agregados) {
        if(filtro.tipo === "mayores") textos.push(`Las ${filtro.valor} más altas`)
        if(filtro.tipo === "menores") textos.push(`Las ${filtro.valor} más bajas`)
        if(filtro.tipo === "porcentaje_minimo") textos.push(`Sin las de menos del ${filtro.valor}%`)
    }
    return textos
}

// El chat con la IA de un informe. El usuario escribe lo que quiere ver ("los 5 estados con
// más ventas") y el backend devuelve su mensaje y la respuesta del chatbot, que puede traer un
// gráfico ya calculado. La IA no calcula nada, solo traduce la frase a una receta: el gráfico
// lo calcula el backend con pandas, igual que uno hecho a mano
// 1 - Al abrir el informe cargo los mensajes que ya había
// 2 - Al enviar, añado los dos mensajes nuevos (el del usuario y la respuesta) a la lista
// 3 - Si la respuesta trae gráfico lo pinto con GraficoPlotly, con la receta encima y el botón de guardarlo
function Chat({informeId, onGraficoGuardado}: ChatProps) {

    const[mensajes, setMensajes] = useState<MensajeChat[]>([])
    const[texto, setTexto] = useState("")
    const[cargando, setCargando] = useState(true)
    const[enviando, setEnviando] = useState(false)
    const[error, setError] = useState<string|null>(null)

    // ids de los mensajes cuyo gráfico ya se ha guardado, para no guardarlo dos veces
    const[guardados, setGuardados] = useState<number[]>([])

    // referencia al div de los mensajes, para poder bajar su scroll hasta el último mensaje
    const refMensajes = useRef<HTMLDivElement>(null)

    // 1
    useEffect(() => {
        async function cargarMensajes(){
            try {
                const respuesta = await api.get<MensajeChat[]>(`/informes/${informeId}/chat/`)
                setMensajes(respuesta.data)
            } catch {
                setError("No se pudieron cargar los mensajes del chat")
            } finally {
                setCargando(false)
            }
        }

        cargarMensajes();
    },[informeId])

    // cada vez que llega un mensaje nuevo (o la IA se pone a pensar) bajo el scroll del chat
    // hasta abajo del todo, como en cualquier app de mensajes
    useEffect(() => {
        const contenedor = refMensajes.current
        if(contenedor) {
            contenedor.scrollTop = contenedor.scrollHeight
        }
    },[mensajes, enviando])

    // 2
    async function manejarEnviar(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()

        if(!texto.trim()) return;

        setEnviando(true)
        setError(null)

        try {
            // el backend devuelve los dos mensajes nuevos: el del usuario y la respuesta del chatbot
            const respuesta = await api.post<MensajeChat[]>(`/informes/${informeId}/chat/`, {mensaje: texto})
            setMensajes((actuales) => [...actuales, ...respuesta.data])
            setTexto("")
        } catch (e) {
            // si el backend explica qué ha pasado (por ejemplo una columna que no existe) enseño su mensaje
            if(axios.isAxiosError(e) && typeof e.response?.data?.detail === "string") {
                setError(e.response.data.detail)
            } else {
                setError("No se pudo enviar el mensaje")
            }
        } finally {
            setEnviando(false)
        }
    }

    // 3 - guarda en el informe el gráfico de un mensaje del chatbot
    async function manejarGuardar(mensajeId: number) {
        setError(null)

        try {
            const respuesta = await api.post<GraficoGenerado>(`/informes/${informeId}/chat/${mensajeId}/guardar`)
            setGuardados((actuales) => [...actuales, mensajeId])
            onGraficoGuardado(respuesta.data)
        } catch (e) {
            if(axios.isAxiosError(e) && typeof e.response?.data?.detail === "string") {
                setError(e.response.data.detail)
            } else {
                setError("No se pudo guardar el gráfico en el informe")
            }
        }
    }

    return(
        <section className="panel chat">
            <div className="chat-cabecera">
                <h3 className="titulo-con-icono"><MessageSquare size={18} /> Pregunta a la IA</h3>
                <p className="texto-suave">
                    Pide un gráfico con tus palabras, por ejemplo "los 5 estados con más ventas"
                    o "sin las categorías de menos del 1% del total"
                </p>
            </div>

            <div className="chat-mensajes" ref={refMensajes}>
                {cargando && <p className="texto-suave">Cargando mensajes...</p>}

                {mensajes.map((mensaje) => (
                    // con la clase mensaje-usuario o mensaje-chatbot el CSS pone los del usuario a la
                    // derecha en azul y los del chatbot a la izquierda en gris, como en cualquier chat
                    <div key={mensaje.id} className={`mensaje mensaje-${mensaje.emisor}`}>
                        <p className="burbuja">{mensaje.contenido}</p>

                        {mensaje.especificacion && (
                            <div className="chat-grafico">
                                {mensaje.receta && (
                                    <div className="receta">
                                        {textosReceta(mensaje.receta).map((textoReceta, indice) => (
                                            <span key={indice}>{textoReceta}</span>
                                        ))}
                                    </div>
                                )}

                                <GraficoPlotly especificacion={mensaje.especificacion} alto={280}/>

                                <button
                                    className="boton-pequeno"
                                    onClick={() => manejarGuardar(mensaje.id)}
                                    disabled={guardados.includes(mensaje.id)}
                                >
                                    {guardados.includes(mensaje.id) ? <Check size={16} /> : <BookmarkPlus size={16} />}
                                    {guardados.includes(mensaje.id) ? "Guardado en el informe" : "Guardar en el informe"}
                                </button>
                            </div>
                        )}
                    </div>
                ))}

                {/* mientras espera la respuesta enseño ya el mensaje del usuario (todavía está en
                    "texto") y una burbuja de "Pensando...", así se ve que se ha enviado */}
                {enviando && (
                    <>
                        <div className="mensaje mensaje-usuario">
                            <p className="burbuja">{texto}</p>
                        </div>
                        <div className="mensaje mensaje-chatbot">
                            <p className="burbuja pensando"><span className="spinner" /> Pensando...</p>
                        </div>
                    </>
                )}

                {error && <p className="mensaje-error">{error}</p>}
            </div>

            <form className="chat-formulario" onSubmit={manejarEnviar}>
                <input
                    type="text"
                    value={texto}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTexto(e.target.value)}
                    placeholder="Escribe qué quieres ver..."
                    aria-label="Mensaje para la IA"
                    disabled={enviando}
                />
                <button type="submit" className="boton-primario" disabled={enviando || !texto.trim()}>
                    <Send size={16} /> Enviar
                </button>
            </form>
        </section>
    );
}

export default Chat;