import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import api from "../api/client";
import type{ TokenResponse } from "../types/auth";
import Logo from "../components/Logo";


function Login(){
    const[email, setEmail] = useState("")
    const[contraseña, setContraseña] = useState("")
    const[error, setError] = useState<string|null>(null)
    const[cargando, setCargando] = useState(false)


    const navigate = useNavigate();


    async function manejarEnvio(e: React.FormEvent<HTMLFormElement>){

        e.preventDefault();
        setCargando(true)
        setError(null)

        // Creo un formulario para enviar los datos en formato URL-encoded,
        // porque OAuth2PasswordRequestForm de FastAPI no espera JSON.
        const datos = new URLSearchParams();

        // FastAPI espera el campo "username", pero le paso el email del usuario.
        datos.append("username", email);
        datos.append("password", contraseña);

        try {

            // la respuesta será del tipo TokenResponse y le envío datos para hacer el login
            const respuesta = await api.post<TokenResponse>("/auth/login", datos,
                                            {
                                                // Indico que los datos se envían como formulario URL-encoded
                                                // para que OAuth2PasswordRequestForm pueda leerlos correctamente
                                                headers: {
                                                    "Content-Type": "application/x-www-form-urlencoded"
                                                }
                                            }
            )

            // guardo el token para poder usarlo en las siguientes peticiones
            // lo guardo en localStorage para que sobreviva a un refresco de página
            localStorage.setItem("token", respuesta.data.access_token)

            // redirige tras el login correcto
            navigate("/archivos")
        } catch(err) {
            // si no hay respuesta es que el backend no ha contestado (no está arrancado, o la web no
            // está en localhost:5173 y el CORS la bloquea). Antes salía siempre "Email o contraseña
            // incorrectos" y no se sabía qué pasaba de verdad
            if(axios.isAxiosError(err) && !err.response) {
                setError("No se puede conectar con el servidor. Comprueba que el backend está arrancado")
            } else {
                setError("Email o contraseña incorrectos")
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
                    <h1>Inicia sesión</h1>
                    <p className="texto-suave">Entra para ver tus archivos e informes</p>
                </div>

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
                        autoComplete="current-password"
                        required
                    />
                </label>

                {/* Si error tiene algún valor, muestra este */}
                {error && <p className="mensaje-error">{error}</p>}

                <button type="submit" className="boton-primario" disabled={cargando}>
                    {cargando && <span className="spinner" />}
                    {cargando ? "Entrando..." : "Entrar"}
                </button>

                <p className="texto-suave">
                    ¿No tienes cuenta? <Link to="/registro">Crea una</Link>
                </p>
            </form>
        </div>
    );
}

export default Login