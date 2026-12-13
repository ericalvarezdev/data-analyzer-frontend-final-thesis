import {useState, useEffect} from "react"
import { useParams, useNavigate } from "react-router-dom"
import { ArrowLeft } from "lucide-react"

import api from "../api/client"
import type { PreviewArchivo } from "../types/preview"


function PreviewArchivoPage(){

    // lo guardo como string porque los parámetros de la URL llegan como texto
    // la URL es /archivos/:{archivoId}/preview, leo la id de ahí con useParams
    const {archivoId} = useParams<{archivoId: string}>()
    const navigate = useNavigate();

    const[preview, setPreview] = useState<PreviewArchivo|null>(null)
    const[cargando, setCargando] = useState<boolean>(true)
    const[error, setError] = useState<string|null>(null)

    useEffect(() => {
        // función que se encarga de cargar los datos de la previsualización
        async function cargarPreview(){
            setCargando(true)
            setError(null)

            try {
                const respuesta = await api.get<PreviewArchivo>(`/archivos/${archivoId}/preview`)
                setPreview(respuesta.data)
            } catch {
                setError("No se pudo cargar la previsualización")
            } finally {
                setCargando(false)
            }
        }
        // dentro de useEffect, fuera de la función llamo a la función solo si existe archivoId
        if(archivoId) {
            cargarPreview();
        }
    }, [archivoId]) // si cambia el id de la URL vuelve a cargar


    if(cargando) return <p className="texto-suave">Cargando previsualización...</p>
    if(error) return <p className="mensaje-error">{error}</p>
    // si una vez termina de cargar y no hay preview no muestra nada (por protección)
    if(!preview) return null

    return(
        <>
            <button className="boton-pequeno boton-fantasma volver" onClick={() => navigate("/archivos")}>
                <ArrowLeft size={16} /> Volver a archivos
            </button>

            <div className="pagina-cabecera">
                <div>
                    <h1>Previsualización del archivo</h1>
                    <p>Las primeras {preview.filas.length} filas, tal y como se han leído del archivo</p>
                </div>
            </div>

            {/* la tabla la pinto como una hoja de cálculo: con cuadrícula, la cabecera fija
                al bajar y el número de fila a la izquierda */}
            <div className="hoja">
                <table className="tabla-hoja">
                    <thead>
                        <tr>
                            <th className="numero-fila"></th>
                            {preview.columnas.map((nombreColumna) => (
                                <th key={nombreColumna} title={nombreColumna}>{nombreColumna}</th>
                            ))}
                        </tr>
                    </thead>

                    <tbody>
                        {/*hago bucle anidado para encontrar el valor de cada fila[columna]*/}
                        {preview.filas.map((fila, indiceFila) => (
                            <tr key={indiceFila}>
                                <td className="numero-fila">{indiceFila + 1}</td>
                                {/* el title enseña el valor entero al pasar el ratón, por si la celda lo corta */}
                                {preview.columnas.map((nombreColumna) => (
                                    <td key={nombreColumna} title={String(fila[nombreColumna] ?? "")}>{fila[nombreColumna]}</td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    )
}

export default PreviewArchivoPage