import { Link } from "react-router-dom";
import Logo from "../components/Logo";

// página para cualquier ruta que no existe (la ruta "*" de App.tsx). No está dentro del
// Layout, así que la pongo centrada como el login
function NoEncontrado() {
    return(
        <div className="pantalla-acceso">
            <div className="panel panel-acceso">
                <Logo />
                <h1>Esta página no existe</h1>
                <p className="texto-suave">Puede que el enlace esté mal escrito o que lo que buscabas se haya borrado</p>
                <Link className="boton boton-primario" to="/archivos">Ir a mis archivos</Link>
            </div>
        </div>
    );
}

export default NoEncontrado;