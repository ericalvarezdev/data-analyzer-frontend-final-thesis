import {useState, useEffect} from "react"
import axios from "axios"
import api from "../api/client"
import type { Archivo } from "../types/archivo"
import { useNavigate } from "react-router-dom"
import { Eye, FileSpreadsheet, Plus, Sparkles, Trash2, Upload } from "lucide-react"


// el tamaño llega del backend en bytes, lo paso a KB o MB para que se entienda
function formatearTamaño(bytes: number): string {
    if(bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`
}

// el estado del archivo como una pastilla de color: verde si está listo,
// rojo si ha fallado y amarillo mientras se procesa
function EstadoArchivo({estado}: {estado: string}) {
    if(estado === "completado") return <span className="insignia insignia-ok">Listo</span>
    if(estado === "error") return <span className="insignia insignia-error">Error</span>
    return <span className="insignia insignia-aviso">Procesando</span>
}


function Archivos() {
    const[archivos, setArchivos] = useState<Archivo[]>([])
    const[cargandoLista, setCargandoLista] = useState(true)
    const[errorLista,setErrorLista] = useState<string | null>(null)

    // nombre del archivo que se está subiendo (null si no se está subiendo nada)
    const[subiendo, setSubiendo] = useState<string | null>(null)
    const[errorSubida, setErrorSubida] = useState<string | null>(null)

    // true mientras el usuario tiene un archivo arrastrado encima de la zona de subida
    const[arrastrando, setArrastrando] = useState(false)

    // guardo el id del archivo que está generando el informe con IA en ese momento,
    // así solo se desactiva y pone "Generando..." el botón de esa fila, no todos
    const[generandoInformeIA, setGenerandoInformeIA] = useState<number | null>(null)

    const navigate = useNavigate();



    // Función para poder llamarla también después de subir un archivo,
    // así refresco la lista sin tener que recargar la página
    async function cargar_archivos(){
        setCargandoLista(true)
        try {
            const respuesta = await api.get<Archivo[]>("/archivos/")
            setArchivos(respuesta.data)

        } catch {
            setErrorLista("No se pudieron cargar los archivos")
        } finally {
            setCargandoLista(false)
        }
    }
    // ejecuta cargar_archivos cuando se monta el componente Archivos
    // para cargar automáticamente la lista.
    // el [] hace que se ejecute solo una vez y evita que se ejecute en cada render
    // por ejemplo: cambio de estado -> nuevo render -> el useEffect NO vuelve a ejecutarse.
    useEffect(() => {
        cargar_archivos();
    },[])


    // SUBE UN ARCHIVO. La uso tanto al elegirlo con el explorador como al soltarlo encima
    // de la zona de subida, y ya no hace falta darle a un botón de "Subir"
    // 1 - compruebo que el formato sea .csv o .xlsx, si no muestro error y no lo subo
    // 2 - lo preparo en un FormData y lo envío al endpoint /archivos/
    // 3 - si se sube bien refresco la lista para que salga el archivo nuevo
    async function subirArchivo(archivo: File) {
        // Separa el nombre por "." y coge la última parte con pop(), que es la extensión.
        // El ? evita un error si pop() no encuentra ningún elemento.
        const extension = archivo.name.split(".").pop()?.toLocaleLowerCase()
        if(!extension || !["csv","xlsx"].includes(extension)) {
            setErrorSubida("Formato no permitido (solo .csv o .xlsx)")
            return;
        }

        setSubiendo(archivo.name)
        setErrorSubida(null) // por si había un error de antes

        try {
            const formData = new FormData();
            formData.append("file", archivo)
            await api.post("/archivos/", formData, {
                headers: {"Content-Type": "multipart/form-data"}
            })
            await cargar_archivos(); // refresca la lista con el nuevo archivo incluido
        } catch (e) {
            // si el backend explica qué pasa (por ejemplo que pasa del tamaño máximo) enseño su mensaje
            if(axios.isAxiosError(e) && typeof e.response?.data?.detail === "string") {
                setErrorSubida(e.response.data.detail)
            } else {
                setErrorSubida("Error al subir el archivo")
            }
        } finally {
            setSubiendo(null)
        }
    }

    // cuando se elige un archivo con el explorador de archivos
    function manejarCambioArchivo(e: React.ChangeEvent<HTMLInputElement>) {
        // Coge el primer archivo seleccionado por el usuario.
        // files es una lista de archivos y [0] obtiene el primero
        const archivo = e.target.files?.[0]
        if (!archivo) return;
        subirArchivo(archivo)
        // vacío el input, si no al elegir otra vez el mismo archivo no salta el onChange
        e.target.value = ""
    }

    // cuando se suelta un archivo encima de la zona de subida
    function manejarSoltar(e: React.DragEvent<HTMLLabelElement>) {
        // sin preventDefault el navegador abriría el archivo en la pestaña en vez de dármelo a mí
        e.preventDefault()
        setArrastrando(false)

        const archivo = e.dataTransfer.files[0]
        if(archivo && !subiendo) {
            subirArchivo(archivo)
        }
    }

    // se encarga de crear un informe a partir de un archivo
    async function manejarCrearInforme(archivoId: number) {
        try {
            const respuesta = await api.post(`/archivos/${archivoId}/informes/`,{})
            navigate(`/archivos/${archivoId}/informes/${respuesta.data.id}/nuevo-grafico`)
        } catch {
            alert("No se pudo crear el informe")
        }
    }

    // se encarga de crear un informe entero de golpe con gráficos propuestos por la
    // IA. a diferencia de manejarCrearInforme, este informe ya viene con gráficos de
    // verdad dentro, así que navego directamente a su detalle y no a nuevo-grafico
    async function manejarCrearInformeConIA(archivoId: number) {
        setGenerandoInformeIA(archivoId)
        try {
            const respuesta = await api.post(`/archivos/${archivoId}/informes/ia`,{})
            navigate(`/informes/${respuesta.data.id}`)
        } catch {
            alert("No se pudo generar el informe con IA")
        } finally {
            setGenerandoInformeIA(null)
        }
    }


    // se encarga de borrar un archivo, el on delete cascade hará que se borren sus informes,
    // gráficos y columnas, por lo tanto mejor ponerlo con confirmación para evitar que el
    // usuario borre muchos datos que no quería borrar sin querer
    async function manejarBorrarArchivo(archivoId: number) {
        // confirm muestra un popup con "Aceptar/Cancelar" y bloquea la ejecución hasta que el usuario responde
        const confirmado = window.confirm("¿Seguro que quieres borrar este archivo? También se borrarán sus informes y gráficos")
        // si el usuario le da a cancelar no borro el archivo
        if(!confirmado) return;

        try {
            await api.delete(`/archivos/${archivoId}`)
            // refresco la lista para que el archivo borrado desaparezca de la lista
            await cargar_archivos();
        } catch {
            alert("No se pudo eliminar el archivo")
        }
    }

    return (
        <>
            <div className="pagina-cabecera">
                <div>
                    <h1>Archivos</h1>
                    <p>Sube un Excel o un CSV y crea informes con gráficos a partir de sus datos</p>
                </div>
            </div>

            {/* La zona de subida es un <label>: al hacer clic abre el explorador de archivos por el
                input de dentro, y además se le puede soltar un archivo encima arrastrándolo.
                onDragOver necesita el preventDefault, si no el navegador no deja soltar nada */}
            <label
                className={arrastrando ? "zona-subida arrastrando" : "zona-subida"}
                onDragOver={(e: React.DragEvent<HTMLLabelElement>) => { e.preventDefault(); setArrastrando(true) }}
                onDragLeave={() => setArrastrando(false)}
                onDrop={manejarSoltar}
            >
                <input type="file" accept=".csv,.xlsx" onChange={manejarCambioArchivo} disabled={subiendo !== null} />
                {subiendo ? (
                    <>
                        <span className="spinner" />
                        <strong>Subiendo {subiendo}...</strong>
                    </>
                ) : (
                    <>
                        <Upload size={28} />
                        <strong>Arrastra aquí tu archivo o haz clic para elegirlo</strong>
                        <span>Excel (.xlsx) o CSV. Se sube nada más elegirlo</span>
                    </>
                )}
            </label>
            {errorSubida && <p className="mensaje-error separado-arriba">{errorSubida}</p>}

            <h2 className="titulo-seccion">Tus archivos</h2>

            {cargandoLista && <p className="texto-suave">Cargando archivos...</p>}
            {errorLista && <p className="mensaje-error">{errorLista}</p>}

            {/* Si no hay errores y la lista está vacía, en vez de un texto suelto invito a subir uno */}
            {!cargandoLista && !errorLista && archivos.length === 0 && (
                <div className="vacio">
                    <FileSpreadsheet size={28} />
                    <strong>Todavía no has subido ningún archivo</strong>
                    <span>Sube un Excel o un CSV aquí arriba para empezar</span>
                </div>
            )}

            {archivos.length > 0 && (
                <div className="tabla-contenedor">
                    <table className="tabla">
                        <thead>
                            <tr>
                                <th>Archivo</th>
                                <th>Estado</th>
                                <th>Datos</th>
                                <th>Subido</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {archivos.map((archivo) => {
                                const listoParaUsar = archivo.estado_procesamiento === "completado"
                                return (
                                    <tr key={archivo.id}>
                                        <td>
                                            <span className="nombre-archivo">
                                                <FileSpreadsheet size={20} /> {archivo.nombre_archivo}
                                            </span>
                                            <div className="texto-suave">
                                                {archivo.formato.replace(".", "").toUpperCase()}, {formatearTamaño(archivo.tamaño)}
                                            </div>
                                            {archivo.estado_procesamiento === "error" && archivo.mensaje_error && (
                                                <div className="texto-error">{archivo.mensaje_error}</div>
                                            )}
                                        </td>
                                        <td><EstadoArchivo estado={archivo.estado_procesamiento} /></td>
                                        <td>
                                            {listoParaUsar && archivo.numero_filas !== null
                                                ? `${archivo.numero_filas.toLocaleString()} filas, ${archivo.numero_columnas} columnas`
                                                : "-"}
                                        </td>
                                        <td>{new Date(archivo.fecha_subida).toLocaleDateString()}</td>
                                        <td>
                                            <div className="acciones">
                                                <button
                                                    className="boton-pequeno boton-fantasma"
                                                    onClick={() => navigate(`/archivos/${archivo.id}/preview`)}
                                                    disabled={!listoParaUsar}
                                                >
                                                    <Eye size={16} /> Ver datos
                                                </button>

                                                <button
                                                    className="boton-pequeno"
                                                    onClick={() => manejarCrearInforme(archivo.id)}
                                                    disabled={!listoParaUsar}
                                                >
                                                    <Plus size={16} /> Nuevo informe
                                                </button>

                                                <button
                                                    className="boton-pequeno boton-primario"
                                                    onClick={() => manejarCrearInformeConIA(archivo.id)}
                                                    disabled={!listoParaUsar || generandoInformeIA === archivo.id}
                                                >
                                                    {generandoInformeIA === archivo.id ? <span className="spinner" /> : <Sparkles size={16} />}
                                                    {generandoInformeIA === archivo.id ? "Generando..." : "Informe con IA"}
                                                </button>

                                                <button
                                                    className="boton-icono boton-fantasma boton-peligro"
                                                    onClick={() => manejarBorrarArchivo(archivo.id)}
                                                    title="Borrar archivo"
                                                    aria-label="Borrar archivo"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </>
    )
}

export default Archivos;