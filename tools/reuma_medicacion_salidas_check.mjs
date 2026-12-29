/** REU-09. El TXT y la copia a FH tienen destinatarios y selecciones distintas. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const copias = [];
const mensajes = [];
const manual = [];
const ctx = vm.createContext({
    HubTools: {
        export: {},
        utils: { mostrarNotificacion: msg => mensajes.push(msg) },
        form: { mostrarModalTexto: texto => manual.push(texto) }
    },
    navigator: { clipboard: { writeText: async texto => { copias.push(texto); } } }
});
ctx.window = ctx;
for (const fichero of ['modules/exportManager.js', 'scripts/farmacia_pautas_catalog.js', 'modules/pharmacyRequest.js']) {
    vm.runInContext(readFileSync(new URL('../' + fichero, import.meta.url), 'utf8'), ctx, { filename: fichero });
}
const { generarNotaClinica: nota } = ctx.HubTools.export;
const { generateRequestText: solicitud, copyRequestToClipboard: copiar } = ctx.HubTools.pharmacy;
const prev = { farmaco: 'DEMO-A', dosis: '2 mg', via: 'SC', pauta: 'SEMANAL' };
const visita = {
    tipoVisita: 'seguimiento', diagnosticoPrimario: 'ar', idPaciente: 'FICTICIO-01',
    fechaVisita: '2026-12-29',
    tratamientoActual: 'ANTIGUO', decisionTerapeutica: 'continuar',
    planSistemicosEntries: [{ farmaco: 'ANTIGUO' }],
    medicacion: { lineas: [{ anterior: prev, actual: prev, decision: '', fh: '' }] }
};
assert.doesNotMatch(nota(visita), /ANTIGUO|DEMO-A|[Mm]antener|[Cc]ontinuar/);
assert.equal(solicitud(visita), '');
assert.equal(await copiar(visita), false);
assert.equal(copias.length + manual.length, 0);
assert.match(mensajes.at(-1), /Inicio.*Switch.*Notificar a FH/);
const [a] = visita.medicacion.lineas;
const b = { decision: 'Ajustar', anterior: { ...prev, farmaco: 'DEMO-B' },
    actual: { ...prev, farmaco: 'DEMO-B', pauta: 'OTRO', pautaOtro: 'Pauta de prueba' }, fh: 'Switch' };
const c = { decision: 'Discontinuar', anterior: { farmaco: 'DEMO-C' }, actual: null,
    motivo: 'Efectos adversos', efectos: 'Sí', detalle: 'Reacción ficticia', fh: '' };
const d = { decision: 'Prescribir', anterior: null, actual: { farmaco: 'DEMO-D', induccion: 'NO' }, fh: 'Inicio' };
Object.assign(a, { decision: 'Mantener', adherencia: 'Buena' });
visita.medicacion.lineas.push(b, c, d);
visita.medicacion.observaciones = 'Comentario clínico de prueba';
const txt = nota(visita);
assert.match(txt, /Mantener.*DEMO-A.*Adherencia: Buena/);
assert.match(txt, /Ajustar.*DEMO-B.*Semanal.*DEMO-B.*Pauta de prueba.*Motivo: No consta/);
assert.match(txt, /Discontinuar.*DEMO-C.*Efectos adversos.*Reacción ficticia/);
assert.match(txt, /Prescri.*DEMO-D.*Inducción: No/);
assert.match(txt, /Comentario clínico de prueba/);
assert.doesNotMatch(txt, /ANTIGUO|[Ii]niciado|[Nn]otificad[oa]/);
const fh = solicitud(visita);
assert.match(fh, /Switch.*DEMO-B.*Pauta de prueba/);
assert.match(fh, /Inicio.*DEMO-D/);
assert.doesNotMatch(fh, /ANTIGUO|DEMO-A|DEMO-C|Comentario clínico|Semanal|Reacción ficticia/);
c.fh = 'Discontinuación';
assert.equal(await copiar(visita), true);
assert.equal(copias.at(-1), solicitud(visita));
assert.match(copias.at(-1), /DISCONTINUACIÓN[\s\S]+interrumpir la dispensación[\s\S]+DEMO-C/i);
assert.doesNotMatch(copias.at(-1), /[Nn]otificad[oa]|[Ee]nviad[oa]|[Vv]alidad[oa]/);
assert.match(mensajes.at(-1), /no se ha enviado/i);
b.fh = d.fh = '';
ctx.navigator.clipboard = undefined;
assert.equal(await copiar(visita), false);
assert.equal(manual.at(-1), solicitud(visita));
assert.doesNotMatch(manual.at(-1), /DEMO-[ABD]|INICIO|SWITCH|SOLICITUD/);
c.fh = 'Inicio';
assert.equal(solicitud(visita), '');
c.fh = '';
assert.equal(solicitud(visita), '');
d.fh = 'Inicio';
const primera = { ...visita, tipoVisita: 'primera', previoFamesEntries: [{ farmaco: 'PREVIO-DEMO' }], medicacion: { lineas: [d] } };
assert.match(nota(primera), /PREVIO-DEMO/);
assert.match(solicitud(primera), /Inicio.*DEMO-D/);
assert.doesNotMatch(solicitud(primera), /PREVIO-DEMO|ANTIGUO/);
delete primera.medicacion;
assert.match(solicitud(primera), /ANTIGUO/);
console.log('REU-09 · TXT, selección FH, discontinuación, retirada y copia manual correctos.');
