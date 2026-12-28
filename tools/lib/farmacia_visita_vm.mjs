// Cargar las dependencias reales sin sustituir el contexto de paciente de cada prueba.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

export function loadVisitDependencies(sandbox) {
    const source = name => readFileSync(new URL('../../scripts/farmacia_' + name + '.js', import.meta.url), 'utf8');
    const fixture = { window: {}, document: {readyState: "loading", addEventListener() {}, getElementById() { return null; }, querySelectorAll() { return []; }}, console, setTimeout, clearTimeout };
    vm.createContext(fixture);
    for (const name of ['common', 'tratamiento_common', 'pautas_catalog']) {
        vm.runInContext(source(name), fixture);
    }
    fixture.document = sandbox.document;
    const {FarmaciaDemo, FarmaciaTratamiento, FarmaciaPautasCatalog} = fixture.window;
    const target = sandbox.window;
    for (const name of ['visibleVisitChoice','restoreVisitChoice','populateSelect','indicacionesVisita']) {
        target.FarmaciaDemo[name] = FarmaciaDemo[name];
    }
    target.FarmaciaTratamiento ??= {};
    target.FarmaciaTratamiento.resolveDeclaredPauta = FarmaciaTratamiento.resolveDeclaredPauta;
    target.FarmaciaPautasCatalog ??= FarmaciaPautasCatalog;
    return FarmaciaDemo.indicacionesVisita;
}
