#!/usr/bin/env node
// REU-01–05. Lectura de datos sintéticos sin modificar el original.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';

const contexto = { HubTools: { normalizer: {}, scores: {} } };
for (const fichero of ['fieldNormalizer','scoreCalculators']) {
    runInNewContext(readFileSync(new URL('../modules/'+fichero+'.js', import.meta.url),'utf8'),contexto);
}
const { normalizer: n, scores: s } = contexto.HubTools;
for (const [indice, campo, columna, calcular] of [
    ['SDI','sliccSdi','SLICC_SDI',s.calcularSLICCSDI],
    ['ESSDAI','essdaiResult','ESSDAI_Result',s.calcularESSDAI]
]) {
    const ids = runInNewContext('DOMINIOS_'+indice, contexto).map(([id])=>id);
    assert.equal(ids.length,12);
    const ceros = Object.fromEntries(ids.map(id=>[id,'0']));
    assert.equal(calcular(ceros),0);
    assert.equal(n.cohortScore({...ceros,[columna]:0},campo),0);
    assert.equal(n.cohortScore({...ceros,[columna]:9},campo),null);
    const previo = Object.freeze({[columna]:2});
    assert.equal(n.cohortScore(previo,campo),2);
    assert.match(s.textoIndiceRegistrado(previo,campo,2),/histórico sin desglose/);
    for (const id of ids) {
        for (const invalido of [undefined,null,'','ND','NA',' ',false,'-1',0.5,20]) {
            const incompleto = Object.freeze({...ceros,[id]:invalido,[columna]:1});
            assert.equal(calcular(incompleto),'');
            assert.equal(n.cohortScore(incompleto,campo),null);
            assert.equal(s.textoIndiceRegistrado(incompleto,campo,1),'');
        }
    }
    if (indice === 'ESSDAI') {
        for (const id of ['Constitutional','Glandular','Biological','CentralNervousSystem']) {
            const invalido = Object.freeze({...ceros,['essdai'+id]:id.startsWith('Central')?1:3,[columna]:9});
            assert.equal(calcular(invalido),'');
            assert.equal(n.cohortScore(invalido,campo),null);
        }
        assert.equal(calcular({...ceros,essdaiCentralNervousSystem:'2'}),10);
    }
    console.log('PASS',indice,'cobertura, nivel, totales inconsistentes, cero e histórico');
}
for (const patologia of ['les','sjogren']) {
    const sufijo = patologia === 'les'?'Les':'Sjogren';
    const datos = {pcr:'2',['pcr'+sufijo]:'20',ana:'negativo',['ana'+sufijo]:'1/160',evaDolor:0,fr:'positivo'};
    const medir = d=>n.medidasSistemicas(Object.freeze(d),patologia);
    assert.match(medir(datos).analitica.join(' '),/unidad no indicada.*20 mg\/L.*sin comparación/);
    assert.doesNotMatch(medir({...datos,pcrUnit:'mg/dL'}).analitica.join(' '),/Revisar/);
    assert.match(medir(datos).inmuno.join(' '),/negativo.*1\/160.*Revisar ANA/);
    assert.match(medir(datos).pro.join(' '),/EVA dolor general 0/);
    if (patologia === 'sjogren') assert.match(medir({...datos,frSjogren:'negativo'}).inmuno.join(' '),/FR general positivo.*FR Sjögren negativo.*Revisar FR/);
    console.log('PASS',patologia,'unidades, discordancias, cero e inmunología');
}
