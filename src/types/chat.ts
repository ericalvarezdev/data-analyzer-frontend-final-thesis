import type { EspecificacionGrafico } from "./grafico";

// la receta que ha entendido la IA, tal cual la guarda el backend (RecetaGrafico en schemas/chat.py)
export interface RecetaChat {
    tipo_grafico: string
    operacion_agregacion: string
    columna_x: string
    columna_y: string | null
    filtros_agregados: {tipo: string, valor: number}[]
    nombre: string
}

// un mensaje del chat, tal cual lo devuelve el backend (MensajeResponse en schemas/chat.py)
export interface MensajeChat {
    id: number
    emisor: "usuario" | "chatbot"
    contenido: string
    fecha_envio: string
    // la receta y el gráfico ya calculado por el backend, solo en los mensajes del chatbot que traen uno (si no, null)
    receta: RecetaChat | null
    especificacion: EspecificacionGrafico | null
}