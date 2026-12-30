/* REU-22D · PNG de un gráfico agregado. Se vuelve a dibujar desde el resultado
 * (no es una captura) a 3x, con título, contexto y cifras. Sin datos individuales. */
(function (root) {
    'use strict';

    const ANCHO = 1000, ALTO = 460, ESCALA = 3, MARGEN = 24;

    function partir(ctx, texto, ancho) {
        const lineas = [''];
        for (const palabra of String(texto).split(' ')) {
            const prueba = lineas[lineas.length - 1] ? lineas[lineas.length - 1] + ' ' + palabra : palabra;
            if (ctx.measureText(prueba).width > ancho && lineas[lineas.length - 1]) lineas.push(palabra);
            else lineas[lineas.length - 1] = prueba;
        }
        return lineas;
    }

    function color(nombre, defecto) {
        return getComputedStyle(document.documentElement).getPropertyValue('--nx-color-' + nombre).trim() || defecto;
    }

    function dibujarGrafico(o) {
        const lienzo = document.createElement('canvas');
        lienzo.width = ANCHO;
        lienzo.height = ALTO;
        const circular = o.tipo === 'doughnut';
        const cifras = {
            id: 'nxCifras',
            afterDatasetsDraw(chart) {
                if (circular) return;
                const ctx = chart.ctx;
                ctx.save();
                ctx.font = '12px Inter, sans-serif';
                ctx.fillStyle = color('texto', '#222');
                ctx.textAlign = 'center';
                chart.getDatasetMeta(0).data.forEach((punto, i) => {
                    if (o.valores[i] === null) return;
                    // Alternar la altura evita que las cifras vecinas se pisen.
                    ctx.fillText(o.textos[i], punto.x, punto.y - (o.tipo === 'line' && i % 2 ? 24 : 9));
                });
                ctx.restore();
            }
        };
        const grafico = new root.Chart(lienzo.getContext('2d'), {
            type: o.tipo,
            data: { labels: o.etiquetas, datasets: [{
                data: o.valores,
                backgroundColor: o.tipo === 'line' ? o.colores[0] : o.colores,
                borderColor: o.tipo === 'line' ? o.colores[0] : color('superficie', '#fff'),
                borderWidth: o.tipo === 'bar' ? 0 : 3,
                spanGaps: false,
                pointRadius: 4
            }] },
            options: {
                responsive: false,
                animation: false,
                devicePixelRatio: ESCALA,
                layout: { padding: { top: 34, left: 34, right: 34 } },
                plugins: { legend: { display: false }, tooltip: { enabled: false } },
                scales: circular ? {} : { y: { beginAtZero: true } },
                ...(circular ? { cutout: '72%' } : {})
            },
            plugins: [cifras]
        });
        return { lienzo, grafico };
    }

    function componer(o) {
        const { lienzo, grafico } = dibujarGrafico(o);
        const salida = document.createElement('canvas');
        const ctx = salida.getContext('2d');
        const ancho = ANCHO - MARGEN * 2;
        ctx.font = '14px Inter, sans-serif';
        const lineas = o.lineas.flatMap(l => partir(ctx, l, ancho));
        const leyenda = o.tipo === 'doughnut' ? o.etiquetas.map((e, i) => ({ color: o.colores[i], texto: e + ': ' + o.textos[i] })) : [];
        const alto = MARGEN * 2 + 30 + lineas.length * 20 + 8 + ALTO + 0;
        salida.width = ANCHO * ESCALA;
        salida.height = alto * ESCALA;
        ctx.scale(ESCALA, ESCALA);
        ctx.fillStyle = color('superficie', '#fff');
        ctx.fillRect(0, 0, ANCHO, alto);
        ctx.textBaseline = 'top';
        ctx.fillStyle = color('texto', '#222');
        ctx.font = '700 24px Inter, sans-serif';
        ctx.fillText(o.titulo, MARGEN, MARGEN);
        ctx.font = '14px Inter, sans-serif';
        let y = MARGEN + 36;
        for (const linea of lineas) { ctx.fillText(linea, MARGEN, y); y += 20; }
        y += 8;
        if(leyenda.length){
            const dy=y+ALTO/2, dx=ANCHO/4;
            ctx.drawImage(lienzo,dx-ANCHO*.40,dy-ALTO*.40,ANCHO*.8,ALTO*.8);
            ctx.textAlign='center';ctx.textBaseline='middle';
            ctx.fillStyle=color('principal','');ctx.font='700 42px Inter, sans-serif';
            ctx.fillText(String(o.valores.reduce((a,b)=>a+b,0)),dx,dy-8);
            ctx.font='16px Inter, sans-serif';ctx.fillStyle=color('texto-suave','');ctx.fillText('evaluados',dx,dy+28);
            let cy=dy-(leyenda.length-1)*31;
            for(const [i,item] of leyenda.entries()){
              ctx.fillStyle=item.color;ctx.beginPath();ctx.arc(492,cy,7,0,Math.PI*2);ctx.fill();
              ctx.fillStyle=color('texto','');ctx.textAlign='left';ctx.font='18px Inter, sans-serif';ctx.fillText(o.etiquetas[i],515,cy,240);
              ctx.textAlign='right';ctx.font='600 20px Inter, sans-serif';ctx.fillText(o.textos[i],950,cy);
              ctx.fillStyle=color('borde','');ctx.fillRect(480,cy+29,470,1);cy+=62;
            }
            grafico.destroy();return salida;
        }
        ctx.drawImage(lienzo, 0, y, ANCHO, ALTO);
        y += ALTO;
        for (const item of leyenda) {
            ctx.fillStyle = item.color;
            ctx.fillRect(MARGEN, y + 2, 12, 12);
            ctx.fillStyle = color('texto', '#222');
            ctx.fillText(item.texto, MARGEN + 20, y);
            y += 22;
        }
        grafico.destroy();
        return salida;
    }

    function descargar(o) {
        componer(o).toBlob(blob => {
            const enlace = document.createElement('a');
            enlace.href = URL.createObjectURL(blob);
            enlace.download = o.nombre + '.png';
            document.body.appendChild(enlace);
            enlace.click();
            enlace.remove();
            setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
        }, 'image/png');
    }

    const api = Object.freeze({ descargar, componer });
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (root) root.ReumaGraficoPng = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
