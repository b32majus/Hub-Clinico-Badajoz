# Work Order Template — Hub Clínico Badajoz

**WO-ID:** `WO-NNN`
**Título:** Descriptivo y corto
**Fecha:** YYYY-MM-DD
**Autor:** Sil / Cora
**Riesgo:** 🟢 Verde / 🟡 Amarillo / 🔴 Rojo

---

## Objetivo

Una frase clara que describa qué se va a hacer.

Si afecta a Reuma, consignar lectura de la [continuidad de ReumaNEXus](../reuma/CONTINUIDAD_REUMANEXUS.md), ficha, ID, evidencia reutilizada, decisiones protegidas, alcance residual y prueba mínima. Repetir la referencia en cada delegación.

## Contexto

Máximo 5 líneas. Por qué es necesario, qué lo motiva. Sin historia ni arquitectura.

## Rama base

```
<rama base verificada> @ <SHA comprobado>
```

## Rama de trabajo

```
work/hermes/<paquete>-<descripcion-corta>
```

## Documentos obligatorios

Instrucciones vigentes del entorno y del repositorio, índice, estado de WO y contrato del módulo. Comprobar la vigencia de cualquier base histórica antes de usarla.

## Alcance

Qué incluye esta tarea. Lista concreta y acotada.

## Fuera de alcance

Qué NO incluye esta tarea. Importante para evitar expansión silenciosa.

## Archivos permitidos

Rutas y patrones de archivos que se pueden modificar o crear.

## Archivos prohibidos

Rutas que no se deben tocar bajo ningún concepto.

## Criterios de aceptación

Checklist verificable. Todo debe poder comprobarse con comandos o lectura directa.

- [ ] Criterio 1
- [ ] Criterio 2
- [ ] ...

## Pruebas esperadas

Si aplica, describir qué pruebas deben pasar antes de dar la tarea por completada.

## Política de commit/push

- Formato del mensaje de commit
- ¿Push automático o no?
- ¿Crear PR?

## Condiciones de parada

Situaciones en las que Hermes debe detenerse y escalar a Sil/Cora sin intentar resolver.

## Reporte final esperado

Estructura del reporte que Hermes debe devolver tras la ejecución.

Cierre de Reuma, si aplica · objetivo anterior, clasificación, evidencia, resto, destino y responsable. Revisar la sección 7 de continuidad.

## Notas adicionales

Cualquier información útil que no encaje en las secciones anteriores.
