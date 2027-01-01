// #1186 · Navegación real de Dermatología. Datos sintéticos.
import assert from 'node:assert/strict';
import { abrirPruebaDerma } from './derma_hs_servidor.mjs';
const { browser, server, base } = await abrirPruebaDerma();
const url = base + 'previews/derma/index.html';
const errors = [];
try {
    for (const width of [1440, 390]) {
        const page = await browser.newPage({ viewport: { width, height: 930 } });
        page.setDefaultTimeout(4500);
        page.on('pageerror', (e) => {
            errors.push(e.message);
            console.error(e.message);
        });
        page.on('console', (m) => {
            if (m.type() === 'error') errors.push(m.text());
        });
        page.on('dialog', (d) => d.accept());
        page.on('request', (r) => {
            if (new URL(r.url()).origin !== new URL(url).origin) errors.push('Origen inesperado');
        });
        const $ = (s) => page.locator(s),
            click = (s) => $(s).click(),
            el = (k) => $('#hsVisit').locator('#' + k);
        const action = (k) => click('[data-action="md:' + k + '"]'),
            step = (k) => action('page:' + k);
        const fill = async (o) => {
            for (const [k, v] of Object.entries(o)) await el(k).fill(v);
        };
        const choose = async (o) => {
            for (const [k, v] of Object.entries(o)) await el(k).selectOption({ label: v });
        };
        const open = async (key) => {
            const box = el('b' + key);
            if ((await box.getAttribute('open')) === null) await box.locator('summary').first().click();
        };
        const summary = async () => {
            await action('summary');
            const x = await el('dialogbody').innerText();
            await click('#hsVisit [data-action="close"]');
            return x;
        };
        const enterCip = async (cip) => {
            await $('#patientCip').fill(cip);
            await $('#patientCip').press('Tab');
        };
        const confirm = (name, target = page) =>
            target.locator('dialog.nx-dialogo[open]').getByRole('button', { name, exact: true }).click();
        const reload = async (target = page) => {
            await target.reload({ waitUntil: 'networkidle' });
            await confirm('Continuar visita', target);
        };
        const newPatient = async () => {
            await click('#newPatientBtn');
            await confirm('Nuevo Paciente');
            await $('#hsVisit').waitFor({ state: 'hidden' });
            assert.equal(await $('#patientCip').inputValue(), '');
        };
        const size = async () =>
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'ancho');
        await page.goto(url, { waitUntil: 'networkidle' });
        await $('#d02Pro').selectOption({ index: 1 });
        await $('#d02Book').selectOption({ index: 1 });
        await click('#d02Start');
        await click(width === 1440 ? '[data-visit="multidisciplinar"]' : '#btnMultiHS');
        assert.ok(await $('#reviewFH').isHidden());
        await enterCip('DEMO-HS-001');
        await el('session').waitFor({ state: 'visible' });
        assert.equal(await $('#pathology').inputValue(), 'hs');
        assert.ok(await $('#pathology').isDisabled());
        assert.equal(await $('#hsVisit [data-action="fh"]').count(), 0);
        await $('#visitDate').fill('2026-12-27');
        await $('#dxStatus').selectOption('Confirmada');
        await fill({ session: 'MD-01' });
        await choose({ presence: 'Presente' });
        await choose({
            moment: 'Primera conjunta',
            origin: 'Dermatología',
            st: 'Atendida',
            pattern: 'Recidiva',
            ps0: 'Dermatología',
            ps1: 'Cirugía General',
        });
        await fill({
            centre: 'Centro demo',
            prof: 'DER',
            coord: 'DER',
            cause: 'Dos regiones',
            pa0: 'DER',
            pr0: 'Evaluación',
            pa1: 'CIR',
            pr1: 'Valoración',
        });
        await size();
        await step(1);
        await choose({ hist: 'Revisada' });
        await open('CO');
        await fill({ HA11: '70' });
        await open('TX');
        await choose({ TX01: 'Revisada' });
        const treatments = el('listtx');
        assert.equal(await treatments.getByLabel('Medicamento', { exact: true }).count(), 0);
        await $('#hsVisit').getByRole('button', { name: 'Añadir medicamento', exact: true }).click();
        await treatments.getByLabel('Situación', { exact: true }).selectOption({ label: 'Actual' });
        await treatments.getByLabel('Medicamento', { exact: true }).fill('Biológico A · demo');
        await treatments.getByLabel('Inicio efectivo', { exact: true }).fill('2026-09-02');
        await treatments.getByLabel('He revisado el medicamento y los datos de esta línea').check();
        await open('EC');
        await choose({ EC01: 'No indicada' });
        await open('EX');
        await choose({ EX01: 'Completa' });
        await fill({ zona_0_0: '1', zona_0_1: '2', zona_0_2: '7', zona_0_3: '1' });
        await el('distintas').check();
        await el('EX05').check();
        assert.match(await el('ih').innerText(), /IHS4 · 9/);
        await open('DL');
        assert.equal(await el('DL02').count(), 0);
        for (let i = 0; i < 10; i++) await choose({ ['q' + i]: i === 6 ? 'No' : '0 · Nada' });
        assert.match(await summary(), /DLQI · se requieren/);
        await choose({ qExtra: '0 · Nada' });
        await size();
        await step(2);
        await choose({ sur: 'Indicada' });
        await fill({ der: 'Revisión de prueba', surg: 'Por zonas' });
        await step(3);
        await $('#hsVisit').getByText('Propuesta quirúrgica', { exact: true }).click();
        await action('add:zones');
        await action('add:zones');
        await choose({
            z1: 'Axila · Derecha',
            status1: 'Propuesta',
            op1: 'Destechamiento',
            team1: 'Equipo conjunto',
            accept1: 'Pendiente',
            wait1: 'Incluida',
            prog1: 'Programada',
            z2: 'Ingle · Izquierda',
            status2: 'Diferida',
        });
        await fill({ group1: 'PROP-1', plan: 'Revisar imagen', why2: 'Imagen pendiente' });
        assert.match(await summary(), /fecha efectiva de lista/);
        await fill({ waitDate1: '2026-12-27', date1: '2027-01-19' });
        await size();
        await reload();
        assert.ok(await el('mc3').isVisible());
        assert.equal(await el('why2').inputValue(), 'Imagen pendiente');
        await step(4);
        await action('add:num');
        await fill({
            act1: 'Imagen',
            owner1: 'DER',
            due1: '2027-01-08',
            caller: 'Citas',
            checker: 'Equipo HS',
            deadline: '1 mes',
        });
        await choose({
            ref1: 'Zona 2',
            s1: 'Pendiente',
            exit: 'Continúa en conjunta',
            continuity: 'Revisión',
            dest: 'Consulta conjunta',
            appt: 'Pendiente de citar',
        });
        let t = await summary();
        assert.match(t, /Retorno pendiente/);
        assert.match(t, /IHS4 9/);
        assert.match(t, /Imagen pendiente/);
        assert.doesNotMatch(t, /Intervención acreditada/);
        await choose({ s1: 'Resuelta' });
        assert.match(await summary(), /falta evidencia con fecha/);
        await fill({ proof1: 'Informe sintético', end1: '2026-12-27' });
        await choose({ appt: 'Cita confirmada' });
        assert.match(await summary(), /referencia de cita/);
        await fill({ dateNext: '2027-01-27', refNext: 'CITA-1' });
        assert.match(await summary(), /Asistencia por verificar/);
        await size();
        await step(0);
        await choose({ moment: 'Revisión prequirúrgica' });
        assert.match(await summary(), /Revisión prequirúrgica/);
        await choose({ moment: 'Revisión posquirúrgica' });
        await step(3);
        assert.match(await summary(), /acto previo acreditado/);
        await choose({
            performed: 'Sí',
            actualTeam: 'Dermatología',
            actualZone: 'Axila · Derecha',
            actualTechnique: 'Exéresis local',
            discharge: 'Documentada',
        });
        await fill({ dateReal: '2026-12-03', opref: 'QX-1', dischdate: '2026-12-18' });
        await step(4);
        await choose({ prev: 'Realizado' });
        assert.match(await summary(), /fecha efectiva y visita/);
        await fill({ prevday: '2026-12-27', refAct: 'REG-27' });
        t = await summary();
        assert.match(t, /Intervención acreditada/);
        assert.match(t, /Dermatología: Revisión/);
        await step(1);
        await open('EX');
        await choose({ EX01: 'Focal' });
        await fill({ spot: 'Área derecha' });
        t = await summary();
        assert.match(t, /Sin IHS4 global/);
        assert.match(t, /Área derecha/);
        await $('#patientCip').fill('DEMO-HS-002');
        assert.ok(await $('#hsVisit').evaluate((el) => el.inert));
        await click('#d02CipCancel');
        await step(0);
        await choose({ presence: 'No acudió' });
        await fill({ retry: '2026-12-28', rebook: 'Admisión' });
        t = await summary();
        assert.match(t, /Contacto/);
        assert.doesNotMatch(t, /IHS4|DLQI|Imagen pendiente/);
        assert.ok(await el('mdSteps').isHidden());
        await choose({ presence: 'Comité sin paciente' });
        await fill({
            comm: 'COM-1',
            who: 'Equipo demo',
            debate: 'Consultar',
            action: 'Revisar',
            committeeOwner: 'DER',
            committeeDue: '2027-01-01',
        });
        await reload();
        t = await summary();
        assert.match(t, /COM-1/);
        assert.doesNotMatch(t, /DLQI|Contacto|QX-1/);
        await newPatient();
        assert.ok(await $('#visitView').isVisible());
        await enterCip('DEMO-HS-002');
        await el('session').waitFor({ state: 'visible' });
        assert.equal(await el('session').inputValue(), '');
        await choose({ presence: 'Presente' });
        await step(1);
        assert.match(await el('mc1').innerText(), /Sin monográfica previa/);
        assert.equal(await el('zona_0_0').inputValue(), '');
        assert.equal(await el('q0').inputValue(), '');
        await $('#patientName').fill('Caso sintético');
        await step(0);
        await $('#visitDate').fill('2026-12-27');
        await $('#dxStatus').selectOption('Confirmada');
        await fill({ session: 'MD-01' });
        await choose({
            moment: 'Primera conjunta',
            origin: 'Dermatología',
            st: 'Atendida',
            pattern: 'Recidiva',
            ps0: 'Dermatología',
            ps1: 'Cirugía General',
        });
        await fill({
            centre: 'Centro demo',
            prof: 'DER',
            coord: 'DER',
            cause: 'Dos regiones',
            pa0: 'DER',
            pr0: 'Evaluación',
            pa1: 'CIR',
            pr1: 'Valoración',
        });
        await size();
        await step(1);
        await choose({ hist: 'Revisada' });
        await open('CO');
        await fill({ HA11: '70' });
        await open('TX');
        await choose({ TX01: 'Revisada' });
        await open('EC');
        await choose({ EC01: 'No indicada' });
        await open('EX');
        await choose({ EX01: 'Focal' });
        await fill({ spot: 'Zona cervical' });
        await open('DL');
        assert.equal(await el('DL02').count(), 0);
        for (let i = 0; i < 10; i++) await choose({ ['q' + i]: i === 6 ? 'No' : '0 · Nada' });
        assert.match(await summary(), /DLQI · se requieren/);
        await choose({ qExtra: '0 · Nada' });
        await step(2);
        await choose({ sur: 'No indicada' });
        await fill({ der: 'Revisar', surg: 'Sin propuesta' });
        await step(3);
        await $('#hsVisit').getByText('Plan médico', { exact: true }).click();
        await fill({ plan: 'Seguimiento médico' });
        await step(4);
        await choose({
            exit: 'Alta de la conjunta',
            continuity: 'Revisión',
            dest: 'Monográfica de HS',
            appt: 'Pendiente de citar',
        });
        await fill({
            criterion: 'Revisión en monográfica',
            caller: 'Citas',
            checker: 'Equipo HS',
            deadline: '1 mes',
        });
        t = await summary();
        assert.match(t, /Seguimiento médico/);
        assert.match(t, /Sin monográfica local/);
        assert.doesNotMatch(t, /IHS4 previo|PROP-1|QX-1/);
        await newPatient();
        await page.getByRole('button', { name: 'Inicio', exact: true }).click();
        assert.ok(await $('#homeView').isVisible());
        for (const mode of ['primera', 'seguimiento']) {
            await click(mode === 'primera' ? '#btnNuevaVisita' : '#btnSeguimientoHome');
            await enterCip('DEMO-HS-001');
            await $('#pathology').selectOption('hs');
            await $('#visitDate').fill('2026-12-27');
            await open('CX');
            await $('#hsVisit').getByText('Proponer valoración conjunta', { exact: true }).click();
            await choose({ MD01: 'Complejidad', MD03: 'Cancelada' });
            await fill({ MD02: 'Derma demo' });
            await click('[data-action="derivar"]');
            assert.match(await el('dialogbody').innerText(), /solicitada o citada/);
            await click('#hsVisit [data-action="close"]');
            await choose({ MD03: 'Citada' });
            const [linked] = await Promise.all([page.waitForEvent('popup'), click('[data-action="derivar"]')]);
            linked.setDefaultTimeout(5500);
            linked.on('pageerror', (e) => errors.push(e.message));
            const here = (k) => linked.locator('#hsVisit #' + k);
            await here('presence').waitFor({ state: 'visible' });
            assert.equal(new URL(linked.url()).search, '');
            assert.equal(await linked.locator('#patientCip').inputValue(), 'DEMO-HS-001');
            assert.equal(await linked.locator('#visitDate').inputValue(), '');
            assert.equal(await here('presence').inputValue(), '');
            assert.match(await here('mc0').innerText(), /Derma demo · Complejidad · Citada/);
            await here('presence').selectOption({ label: 'Presente' });
            assert.equal(await here('st').inputValue(), '');
            assert.equal(await here('q0').inputValue(), '');
            await reload(linked);
            assert.match(await here('mc0').innerText(), /Derma demo/);
            await linked.close();
            await reload();
            assert.equal(await el('MD03').inputValue(), 'Citada');
            await newPatient();
            await page.getByRole('button', { name: 'Inicio', exact: true }).click();
        }
        assert.deepEqual(errors, []);
        await page.close();
        console.log(width, '· conjunta HS OK');
    }
} finally {
    await browser.close();
    server.close();
}
