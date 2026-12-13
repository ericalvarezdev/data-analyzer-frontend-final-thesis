import { Link } from "react-router-dom"


// el logo de la app: tres barras de un gráfico con los tres primeros colores de la paleta
// (los mismos que uso en los gráficos) y el nombre al lado. Lleva a la página de archivos
function Logo() {
    return (
        <Link to="/archivos" className="marca">
            <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
                <rect x="1" y="9" width="5" height="12" rx="1" fill="#0072B2" />
                <rect x="8.5" y="3" width="5" height="18" rx="1" fill="#E69F00" />
                <rect x="16" y="12" width="5" height="9" rx="1" fill="#009E73" />
            </svg>
            Data Analyzer
        </Link>
    );
}

export default Logo;