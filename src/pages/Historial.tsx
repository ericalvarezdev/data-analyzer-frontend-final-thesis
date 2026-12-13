import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Eye, FolderOpen, Pencil, Trash2 } from "lucide-react";
import api from "../api/client";
import type { InformeResponse } from "../types/informes";


function Historial() {
    const[informes, setInformes] = useState<InformeResponse[]>([])
    const[cargando, setCargando] = useState(true)
    const[error, setError] = useState<string | null>(null)
    const[informeEditandoId, setInformeEditandoId] = useState<number|null>(null)
    const[nombreEditado, setNombreEditado] = useState("")


    function empezarAEditar(informe: InformeResponse) {
        setInformeEditandoId(informe.id)
        setNombreEditado(informe.nombre ?? "")
    }

    async function guardarNombre(informeId: number) {
        try {
            await api.patch(`/informes/${informeId}`, {nombre: nombreEditado})
            setInformes((actuales) =>
                actuales.map((i) => (i.id === informeId ? {...i, nombre: nombreEditado} : i))
            )
            setInformeEditandoId(null)
        } catch {
            alert("No se pudo renombrar el informe")
        }
    }
    useEffect(() => {
        async function cargarInfomes(){
            try {
                // Endpoint que devuelve todos los informes del usuario loggeado
                const respuesta = await api.get("/informes/")
                setInformes(respuesta.data)
            } catch {
                setError("No se pudo cargar el historial")
            } finally {
                setCargando(false)
            }
        }
        cargarInfomes();
    },[]);


    async function manejarBorrarInforme(informeId: number) {
        const confirmado = window.confirm("¿Seguro que quieres borrar este informe? Se borrarán también todos sus gráficos. El archivo original no se verá afectado")

        if(!confirmado) return;

        try {
            await api.delete(`/informes/${informeId}`)
            // recargo la lista de informes excluyendo el informe borrado
            setInformes((actuales) => actuales.filter((i) => i.id !== informeId))
        } catch {
            alert("No se pudo borrar el informe")
        }
    }


    if(cargando) return <p className="texto-suave">Cargando informes...</p>
    if(error) return <p className="mensaje-error">{error}</p>

    return(
        <>
            <div className="pagina-cabecera">
                <div>
                    <h1>Informes</h1>
                    <p>Todos los informes que has creado, con sus gráficos y su chat</p>
                </div>
            </div>

            {/* Antes aquí también pintaba los gráficos de cada informe, pero con varios
            informes grandes la página se quedaba enorme, así que ahora esto es solo la
            lista (en una tabla) y cada informe tiene su propia página en DetalleInforme */}
            {informes.length === 0 ? (
                <div className="vacio">
                    <FolderOpen size={28} />
                    <strong>Todavía no has creado ningún informe</strong>
                    <span>Créalo desde <Link to="/archivos">tus archivos</Link>, a mano o con IA</span>
                </div>
            ) : (
                <div className="tabla-contenedor">
                    <table className="tabla">
                        <thead>
                            <tr>
                                <th>Informe</th>
                                <th>Gráficos</th>
                                <th>Creado</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {informes.map((informe) => (
                                <tr key={informe.id}>
                                    <td>
                                        {/* mientras se renombra, el nombre pasa a ser un input con guardar y cancelar */}
                                        {informeEditandoId === informe.id ? (
                                            <div className="acciones">
                                                <input
                                                    value={nombreEditado}
                                                    onChange={(e) => setNombreEditado(e.target.value)}
                                                    aria-label="Nombre del informe"
                                                    autoFocus
                                                />
                                                <button className="boton-pequeno boton-primario" onClick={() => guardarNombre(informe.id)}>Guardar</button>
                                                <button className="boton-pequeno boton-fantasma" onClick={() => setInformeEditandoId(null)}>Cancelar</button>
                                            </div>
                                        ) : (
                                            <Link className="nombre-informe" to={`/informes/${informe.id}`}>
                                                {informe.nombre ?? `Informe #${informe.id}`}
                                            </Link>
                                        )}
                                    </td>
                                    <td>{informe.graficos.length}</td>
                                    <td>{new Date(informe.fecha_creacion).toLocaleString()}</td>
                                    <td>
                                        <div className="acciones">
                                            <button className="boton-pequeno boton-fantasma" onClick={() => empezarAEditar(informe)}>
                                                <Pencil size={16} /> Renombrar
                                            </button>
                                            <Link className="boton boton-pequeno" to={`/informes/${informe.id}`}>
                                                <Eye size={16} /> Ver informe
                                            </Link>
                                            <button
                                                className="boton-icono boton-fantasma boton-peligro"
                                                onClick={() => manejarBorrarInforme(informe.id)}
                                                title="Borrar informe"
                                                aria-label="Borrar informe"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </>
    );
}


export default Historial;