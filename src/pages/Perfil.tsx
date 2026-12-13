import { useState, useEffect } from "react"
import api from "../api/client"
import type { UsuarioResponse } from "../types/auth"

function Perfil () {
    const[usuario, setUsuario] = useState<UsuarioResponse|null>(null)
    const[error, setError] = useState<string|null>(null)

    useEffect(() => {
        async function cargarUsuario(){
            setError(null)

            try{
                const respuesta = await api.get("/auth/me")
                setUsuario(respuesta.data)
            } catch {
                setError("No se pudo cargar tu perfil")
            }
        }
        cargarUsuario();
    },[])

    if(error) return <p className="mensaje-error">{error}</p>
    // Mientras el usuario no se haya cargado muestro Cargando...
    if(!usuario) return <p className="texto-suave">Cargando...</p>

    return(
        <>
            <div className="pagina-cabecera">
                <div>
                    <h1>Mi perfil</h1>
                    <p>Los datos de tu cuenta</p>
                </div>
            </div>

            {/* dl es una lista de "nombre del dato" (dt) y "valor" (dd), justo lo que es esto */}
            <section className="panel panel-estrecho">
                <dl className="datos">
                    <dt>Nombre</dt>
                    <dd>{usuario.nombre}</dd>
                    <dt>Email</dt>
                    <dd>{usuario.email}</dd>
                    <dt>Registrado el</dt>
                    <dd>{new Date(usuario.fecha_registro).toLocaleDateString()}</dd>
                </dl>
            </section>
        </>
    );
}

export default Perfil;