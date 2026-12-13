import { useState } from "react";
import { useNavigate,Link } from "react-router-dom";
import axios from "axios";
import api from "../api/client";
import type { UsuarioCreateRequest, UsuarioResponse } from "../types/auth";
import Logo from "../components/Logo";

const LONGITUD_MINIMA_CONTRASEÑA = 8


function Registro () {
    const[nombre, setNombre] = useState("")
    const[email, setEmail] = useState("")
    const[contraseña, setContraseña] = useState("")
    const[confirmarContraseña, setConfirmarContraseña] = useState("")
    const[error, setError] = useState<string|null>(null)
    const[cargando, setCargando] = useState(false)

    const navigate = useNavigate();

    // Función que hace la llamada a la api con el registro
    async function manejarEnvio(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError(null)

        if(contraseña.length < LONGITUD_MINIMA_CONTRASEÑA) {
            setError(`La contraseña debe tener al menos ${LONGITUD_MINIMA_CONTRASEÑA} caracteres`)
            return;
        }

        if(contraseña !== confirmarContraseña) {
            setError("Las contraseñas no coinciden")
            return;
        }

        setCargando(true)

        const datos: UsuarioCreateRequest = {nombre,email,contraseña}
        try {
            await api.post<UsuarioResponse>("/auth/registro", datos)
            // Tras registrarse con éxito voy al loggin para iniciar sesión con el usuario creado
            navigate("/")
        } catch(err) {
            // igual que en el login: sin respuesta es que el backend no contesta, y el backend
            // solo devuelve 400 en el registro cuando el email ya está registrado
            if(axios.isAxiosError(err) && !err.response) {
                setError("No se puede conectar con el servidor. Comprueba que el backend está arrancado")
            } else if(axios.isAxiosError(err) && err.response?.status === 400) {
                setError("Ya hay una cuenta con este email")
            } else {
                setError("No se pudo completar el registro")
            }
        } finally {
            setCargando(false)
        }
    }

    return (
        <div className="pantalla-acceso">
            <form className="panel panel-acceso" onSubmit={manejarEnvio}>
                <Logo />
                <div>
                    <h1>Crea tu cuenta</h1>
                    <p className="texto-suave">Solo necesitas un nombre, un email y una contraseña</p>
                </div>

                <label className="campo">
                    Nombre
                    <input
                        value={nombre}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNombre(e.target.value)}
                        autoComplete="name"
                        required
                    />
                </label>

                <label className="campo">
                    Email
                    <input
                        type="email"
                        value={email}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                        placeholder="tu@email.com"
                        autoComplete="email"
                        required
                    />
                </label>

                <label className="campo">
                    Contraseña
                    <input
                        type="password"
                        value={contraseña}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setContraseña(e.target.value)}
                        autoComplete="new-password"
                        required
                    />
                    <span className="texto-suave">Mínimo {LONGITUD_MINIMA_CONTRASEÑA} caracteres</span>
                </label>

                <label className="campo">
                    Repite la contraseña
                    <input
                        type="password"
                        value={confirmarContraseña}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConfirmarContraseña(e.target.value)}
                        autoComplete="new-password"
                        required
                    />
                </label>

                {error && <p className="mensaje-error">{error}</p>}

                <button type="submit" className="boton-primario" disabled={cargando}>
                    {cargando && <span className="spinner" />}
                    {cargando ? "Creando cuenta..." : "Crear cuenta"}
                </button>

                <p className="texto-suave">
                    {/* El link crea un enlace Inicia sesión que va a "/" para iniciar sesión */}
                    ¿Ya tienes cuenta? <Link to="/">Inicia sesión</Link>
                </p>
            </form>
        </div>
    );
}

export default Registro;