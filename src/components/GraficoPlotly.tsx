import Plot from "react-plotly.js";
import type { EspecificacionGrafico } from "../types/grafico";


interface GraficoPlotlyProps {
    especificacion: EspecificacionGrafico
    // alto del gráfico en px, en el chat lo pongo más bajito porque hay menos sitio
    alto?: number
}

// TEMA DE LOS GRÁFICOS: los colores de la paleta Okabe-Ito (los mismos que en index.css)
// y la letra de la app. Se lo paso a Plotly como "template": son valores por defecto que
// solo se usan si la especificación del backend no dice otra cosa, así no piso nada de lo que
// calcula el backend. En el PDF uso el mismo tema (TEMA_PDF en services/pdf.py del backend)
const TEMA_GRAFICOS = {
    layout: {
        colorway: ["#0072B2", "#E69F00", "#009E73", "#D55E00", "#CC79A7", "#56B4E9", "#F0E442"],
        font: {family: "Archivo, Segoe UI, sans-serif", size: 13, color: "#3b4858"},
        // fondo transparente, así se ve el blanco del panel donde está el gráfico
        paper_bgcolor: "rgba(0,0,0,0)",
        plot_bgcolor: "rgba(0,0,0,0)",
        // arriba casi sin margen porque el título ya está fuera del gráfico, en el panel
        margin: {t: 16, r: 16, b: 56, l: 64},
        xaxis: {gridcolor: "#e3e9ef", linecolor: "#c9d3dd", zeroline: false, automargin: true},
        yaxis: {gridcolor: "#e3e9ef", linecolor: "#c9d3dd", zeroline: false, automargin: true},
        hoverlabel: {font: {family: "Archivo, Segoe UI, sans-serif"}},
    }
}

// El backend ya me manda el gráfico calculado entero (data + layout de Plotly),
// este componente solo se lo pasa a la librería tal cual para que lo dibuje.
// Antes tenía GraficoBarras que las dibujaba a mano, pero con tarta/caja/histograma
// ya no me vale, necesito una librería de gráficos de verdad
function GraficoPlotly({especificacion, alto = 400} : GraficoPlotlyProps) {

    return (
        <Plot
            data={especificacion.data}
            layout={{...especificacion.layout, template: TEMA_GRAFICOS, autosize: true}}
            // displaylogo: false quita el logo de Plotly de la barra de herramientas del gráfico
            config={{displaylogo: false}}
            style={{width: "100%", height: `${alto}px`}}
            useResizeHandler
        />
    );
}

export default GraficoPlotly;