// #1181. Interacción pública de Derma sobre datos sintéticos, sin modificar el DOM.
import assert from 'node:assert/strict';
import { abrirPruebaDerma, prepararD19, copiarD19 } from './derma_hs_servidor.mjs';
const { browser, server, base } = await abrirPruebaDerma();
const url = base + 'previews/derma/index.html';
const errors = [];
try {
    for (const modo of ['primera', 'seguimiento']) {
        const follow = modo === 'seguimiento';
        const page = await browser.newPage({ permissions:['clipboard-read','clipboard-write'], viewport: { width: follow ? 390 : 1420, height: 940 } });
        page.setDefaultTimeout(4600);
        const $ = (s) => page.locator(s),
            h = (s) => $('#hsVisit').locator(s),
            click = (s) => $(s).click();
        const go = async (id) => {
            const block = h('#b' + id);
            if (await block.getAttribute('open') === null) await block.locator('summary').first().click();
        };
        const btn = (label) => $('#hsVisit').getByRole('button', { name: label, exact: true }).first().click();
        const count = (i, j) => h('#zona_' + i + '_' + j);
        const select = (k, v) => h('#' + k).selectOption({ label: v });
        const confirm = (name) =>
            $('dialog.nx-dialogo[open]').getByRole('button', { name, exact: true }).click();
        const enterCip = async (id) => {
            await $('#patientCip').fill(id);
            await $('#patientCip').press('Tab');
        };
        const reloadDraft = async () => {
            await page.reload({ waitUntil: 'networkidle' });
            await confirm('Continuar visita');
        };
        const patientCip = follow ? 'DEMO-HS-001' : 'DEMO-HS-QA-001';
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
        await enterCip(patientCip);
        if (follow) {
            await click('#patientNav');
            await click('#dashboardSeguimiento');
        } else {
            await $('#patientName').fill('Paciente sintético HS');
            await $('#pathology').selectOption('hs');
        }
        await h('#bHI').waitFor({ state: 'visible' });
        assert.equal(await h('#jump,#precision,#ID03,#HS01,#HS03,#DL02').count(), 0);
        assert.match(await $('#dxCode').innerText(), /L73\.2/);
        assert.equal(await $('#patientName').isEditable(), !follow);
        assert.ok(await $('#secondaryDx').isHidden());
        await $('#secondaryChoice').selectOption('otro');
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
            await go('TX');
            await h('#rx11').getByRole('button',{name:'Mantener',exact:true}).click();
            await prepararD19(page,h('#rx11'));
            await go('EX');
            await h('#AC07').selectOption({ index: 1 });
            assert.match(await h('#response').innerText(),/No evaluable/);
            await h('#AC08').check();
            assert.match(await h('#response').innerText(), /55 %/);
        }
        await reloadDraft();
        assert.equal(await $('#secondaryChoice').inputValue(), 'otro');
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
        for (let i = 0; i < 10; i++) await h('#q' + i).selectOption({ label: i === 6 ? 'No' : '0 · Nada' });
        assert.match(await h('#dlresult').innerText(), /9.10/);
        await select('qExtra', '0 · Nada');
        assert.match(await h('#dlresult').innerText(), /0.30/);
        await go('PL');
        await select('PL06', 'Revisión');
        if (follow) {
            await go('TX');
            assert.equal(await h('#rx11').getByLabel('Otra pauta',{exact:true}).last().inputValue(),'Pauta sintética HS');
        }
        await click('#hsTxt');
        const txt = await h('dialog textarea').inputValue();
        assert.match(txt, /IHS4 · 9/);
        assert.match(txt, /DLQI de prueba · 0\/30 · 27\/12\/2026/);
        if (follow) assert.ok(txt.includes('Pauta sintética HS'));
        assert.match(txt, /Diagnóstico sintético secundario/);
        await btn('Cerrar ×');
        await click('#hsReview');
        assert.match(await h('#modalTitle').innerText(), /Revisión de la visita/);
        await btn('Cerrar ×');
        if(!follow){await go('TX');await prepararD19(page,h('#rx11'));}
        const request=await copiarD19(page);
        assert.ok(request.includes(patientCip)&&request.includes('SES_HS'));
        assert.match(request,/• IHS4: 9/);
        assert.doesNotMatch(request,/Paciente sintético HS|Diagnóstico sintético secundario|DLQI/);
        await $('#patientCip').fill('DEMO-HS-002');
        assert.ok(await $('#reviewFH').isDisabled());
        assert.ok(await $('#hsTxt').isDisabled());
        assert.ok(await $('#hsReview').isDisabled());
        assert.ok(await $('#hsVisit').evaluate((el) => el.inert));
        await click('#d02CipCancel');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        await $('#pathology').selectOption('pso');
        assert.ok(await $('#visitForm').isVisible());
        assert.ok(await $('#hsVisit').isHidden());
        assert.equal(await $('#secondaryChoice').inputValue(), '');
        assert.ok(await $('#secondaryDx').isHidden());
        await $('#secondaryChoice').selectOption('otro');
        await $('#secondaryDx').fill('Secundario PsO');
        await reloadDraft();
        assert.equal(await $('#secondaryChoice').inputValue(), 'otro');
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
        await click('#hsTxt');
        assert.match(await h('#modalTitle').innerText(), /DLQI pendiente/);
        await btn('Cerrar ×');
        await click('#newPatientBtn');
        await confirm('Nuevo Paciente');
        await $('#hsVisit').waitFor({ state: 'hidden' });
        assert.equal(await $('#patientCip').inputValue(), '');
        await page.reload({ waitUntil: 'networkidle' });
        assert.ok(await $('#hsVisit').isHidden());
        assert.ok(await $('#d02Bar').isVisible());
        assert.equal(await $('dialog.nx-dialogo[open]').count(), 0);
        assert.deepEqual(errors, []);
        await page.close();
        console.log(modo, 'HS · OK');
    }
} finally {
    await browser.close();
    server.close();
}
