// #1181. Interacción pública de Derma sobre datos sintéticos, sin modificar el DOM.
import assert from 'node:assert/strict';
import { abrirPruebaDerma } from './derma_hs_servidor.mjs';
const { browser, server, base } = await abrirPruebaDerma();
const url = base + 'previews/derma/index.html';
const errors = [];
try {
    for (const modo of ['primera', 'seguimiento']) {
        const follow = modo === 'seguimiento';
        const page = await browser.newPage({ viewport: { width: follow ? 390 : 1420, height: 940 } });
        page.setDefaultTimeout(4600);
        const $ = (s) => page.locator(s),
            h = (s) => $('#hsVisit').locator(s),
            click = (s) => $(s).click();
        const go = (id) => h('#jump').selectOption(id);
        const btn = (label) => $('#hsVisit').getByRole('button', { name: label, exact: true }).first().click();
        const count = (i, j) => h('#zona_' + i + '_' + j);
        const select = (k, v) => h('#' + k).selectOption({ label: v });
        page.on('console', (m) => {
            if (m.type() === 'error') console.log(m.text(), m.location());
        });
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
        await page.goto(url, { waitUntil: 'networkidle' });
        await $('#d02Pro').selectOption({ index: 1 });
        await $('#d02Book').selectOption({ index: 1 });
        await click('#d02Start');
        await click(follow ? '#btnSeguimientoHome' : '#btnNuevaVisita');
        await $('#patientCip').fill('DEMO-HS-001');
        await click('#lookupCip');
        await $('#pathology').selectOption('hs');
        await h('#jump').waitFor({ state: 'visible' });
        assert.match(await $('#dxCode').innerText(), /L73\.2/);
        assert.equal(await $('#patientName').isEditable(), !follow);
        await $('#secondaryDx').fill('Diagnóstico sintético secundario');
        await $('#dxStatus').selectOption('Confirmada');
        await $('#visitDate').fill('2026-12-27');
        await go('EX');
        assert.equal(await h('tbody tr').count(), 18);
        assert.equal(await h('.count').count(), 72);
        await select('EX01', 'Completa');
        await count(0, 0).fill('1');
        await count(0, 1).fill('2');
        await count(3, 3).fill('1');
        await count(3, 2).fill('5');
        assert.match(await h('#matrixSummary').innerText(), /provisional · 9/);
        await btn('Sin lesiones en toda la exploración');
        assert.equal(await count(0, 0).inputValue(), '1');
        await btn('Cerrar ×');
        await h('#EX05').check();
        assert.match(await h('#ih').innerText(), /Sin IHS4/);
        await btn('Confirmar ceros en zonas iniciadas');
        assert.equal(await count(4, 0).inputValue(), '');
        await h('#distintas').check();
        await h('#EX05').check();
        assert.match(await h('#ih').innerText(), /IHS4 · 9/);
        await count(13, 1).click();
        const cabecera = await h(follow ? '#matrixSummary' : 'thead th:last-child').boundingBox();
        const campo = await count(13, 1).boundingBox();
        assert.ok(cabecera && cabecera.y >= -1 && cabecera.y + cabecera.height <= campo.y, 'La cabecera regional debe seguir visible');
        assert.equal(await count(13, 1).inputValue(), '');
        await count(3, 2).fill('7');
        assert.match(await h('#matrixSummary').innerText(), /provisional · 9/);
        await h('#distintas').check();
        await h('#EX05').check();
        if (follow) {
            assert.match(await h('#ih').innerText(), /25 %/);
            await h('#AC07').selectOption({ index: 1 });
            await h('#AC08').check();
            assert.match(await h('#response').innerText(), /55 %/);
        }
        await page.reload({ waitUntil: 'networkidle' });
        assert.equal(await $('#secondaryDx').inputValue(), 'Diagnóstico sintético secundario');
        await go('EX');
        assert.equal(await count(3, 2).inputValue(), '7');
        assert.match(await h('#ih').innerText(), /IHS4 · 9/);
        await count(0, 1).fill('-1');
        assert.match(await h('#ih').innerText(), /Sin IHS4/);
        await count(0, 1).fill('2');
        await h('#EX05').check();
        await h('#distintas').check();
        await go('DL');
        await h('#DL02').fill('2026-12-27');
        for (let i = 0; i < 10; i++) await h('#q' + i).selectOption({ label: i === 6 ? 'No' : '0 · Nada' });
        assert.match(await h('#dlresult').innerText(), /9.10/);
        await select('qExtra', '0 · Nada');
        assert.match(await h('#dlresult').innerText(), /0.30/);
        await go('PL');
        await select('PL06', 'Revisión');
        if (follow) {
            await go('TX');
            await h('#L1verified').check();
        }
        await btn('Resumen TXT');
        const txt = await h('dialog textarea').inputValue();
        assert.match(txt, /IHS4 · 9/);
        assert.match(txt, /Diagnóstico sintético secundario/);
        await btn('Cerrar ×');
        await click('#reviewFH');
        await select('FH01', 'Sí');
        await btn('Revisar contenido de la solicitud');
        const request = await h('#dialogbody').innerText();
        assert.match(request, /Pendiente/);
        assert.match(request, /DEMO-HS-001/);
        assert.match(request, /IHS4\s*9/);
        assert.doesNotMatch(request, /Paciente sintético HS|Diagnóstico sintético secundario|DLQI/);
        await btn('Cerrar ×');
        await $('#patientCip').fill('DEMO-HS-002');
        assert.ok(await $('#reviewFH').isDisabled());
        assert.ok(await $('#hsVisit').evaluate((el) => el.inert));
        await click('#d02CipCancel');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        await $('#pathology').selectOption('pso');
        assert.ok(await $('#visitForm').isVisible());
        assert.ok(await $('#hsVisit').isHidden());
        assert.equal(await $('#secondaryDx').inputValue(), '');
        await $('#secondaryDx').fill('Secundario PsO');
        await page.reload({ waitUntil: 'networkidle' });
        assert.equal(await $('#secondaryDx').inputValue(), 'Secundario PsO');
        await $('#pathology').selectOption('hs');
        await go('EX');
        assert.equal(await count(3, 2).inputValue(), '');
        await select('EX01', 'Focal');
        await btn('Sin lesiones en toda la exploración');
        await btn('Cerrar ×');
        assert.equal(await count(0, 0).inputValue(), '');
        await select('EX01', 'Completa');
        await btn('Sin lesiones en toda la exploración');
        await h('#EX05').check();
        assert.match(await h('#ih').innerText(), /IHS4 · 0/);
        await select('EX01', 'Focal');
        assert.match(await h('#ih').innerText(), /Sin IHS4/);
        await btn('Resumen TXT');
        assert.match(await h('#modalTitle').innerText(), /DLQI pendiente/);
        await btn('Cerrar ×');
        await click('#d02New');
        await page.reload({ waitUntil: 'networkidle' });
        assert.ok(await $('#hsVisit').isHidden());
        assert.ok(await $('#homeView').isVisible());
        assert.deepEqual(errors, []);
        await page.close();
        console.log(modo, 'HS · OK');
    }
} finally {
    await browser.close();
    server.close();
}
