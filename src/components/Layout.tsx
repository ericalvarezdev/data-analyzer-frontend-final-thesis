import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom"
import { FileSpreadsheet, FolderOpen, LogOut, UserRound } from "lucide-react"
import Logo from "./Logo"


function Layout() {
    const navigate = useNavigate();
    const location = useLocation();

    // función para cuando el usuario quiera cerrar sessión
    function manejarLogout() {
        localStorage.removeItem("token")
        navigate("/")
    }

    // NavLink marca solo el enlace de la ruta exacta (/historial), pero "Informes" también
    // tiene que salir marcado dentro de un informe (/informes/5), así que eso lo miro a mano
    const dentroDeUnInforme = location.pathname.startsWith("/informes")

    return (
        <>
            <header className="barra-superior">
                <div className="barra-superior-contenido">
                    <Logo />

                    {/* NavLink es como Link pero le pone la clase "active" al enlace de la página
                        en la que estoy, y en el CSS esa clase lo pinta en azul con la raya de abajo */}
                    <nav className="menu">
                        <NavLink to="/archivos">
                            <FileSpreadsheet size={18} /> Archivos
                        </NavLink>
                        <NavLink to="/historial" className={dentroDeUnInforme ? "active" : ""}>
                            <FolderOpen size={18} /> Informes
                        </NavLink>
                        <NavLink to="/auth/me">
                            <UserRound size={18} /> Mi perfil
                        </NavLink>
                    </nav>

                    <button className="boton-fantasma" onClick={manejarLogout}>
                        <LogOut size={16} /> Cerrar sesión
                    </button>
                </div>
            </header>

            {/* el <Outlet /> es el hueco donde aparece la página hija, y "pagina" le pone
                el ancho máximo y los márgenes, así todas las páginas quedan alineadas */}
            <main className="pagina">
                <Outlet />
            </main>
        </>
    );
}

export default Layout;