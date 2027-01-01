const DIAGNOSTICOS = new Map([
  ['pso', 'Psoriasis'],
  ['hs', 'Hidradenitis supurativa']
]);
const VISITAS = new Map([
  ['primera', 'Primera visita'],
  ['seguimiento', 'Seguimiento']
]);

function elemento(tipo, clase, texto) {
  const nodo = document.createElement(tipo);
  if (clase) nodo.className = clase;
  if (texto) nodo.textContent = texto;
  return nodo;
}

function leerInforme(leer) {
  try {
    const datos = leer();
    if (!datos || typeof datos.clave !== 'string' || !datos.clave ||
        !DIAGNOSTICOS.has(datos.patologia) || !VISITAS.has(datos.visita) ||
        typeof datos.fecha !== 'string' || !Array.isArray(datos.apartados)) return null;

    const fechaISO = datos.fecha.trim();
    const fecha = fechaISO.slice(0, 10);
    if (fechaISO && (!/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(fechaISO) ||
        !Number.isFinite(Date.parse(fechaISO)) || new Date(fecha).toISOString().slice(0, 10) !== fecha)) return null;

    const apartados = datos.apartados.map(({ titulo, filas }) => {
      if (typeof titulo !== 'string' || !Array.isArray(filas)) throw new TypeError();
      return {
        titulo: titulo.trim(),
        filas: filas.map(({ etiqueta, valor }) => {
          if (typeof etiqueta !== 'string' || typeof valor !== 'string') throw new TypeError();
          return { etiqueta: etiqueta.trim(), valor: valor.trim() };
        })
      };
    });
    return { clave: datos.clave, patologia: datos.patologia, visita: datos.visita, fecha, apartados };
  } catch {
    return null;
  }
}

function papelInforme(datos) {
  const papel = elemento('article', 'nx-informe-paciente__papel');
  papel.id = 'dermaInformePapel';
  const cabecera = elemento('header', 'nx-informe-paciente__portada');
  const fechaVisible = datos.fecha ? datos.fecha.split('-').reverse().join('/') : 'Pendiente de consignar';
  cabecera.append(
    elemento('p', 'nx-informe-paciente__demostracion', 'Demostración · Datos sintéticos'),
    elemento('h2', '', 'Informe para paciente'),
    elemento('p', '', `Dermatología · ${VISITAS.get(datos.visita)} · Fecha de visita: ${fechaVisible}`)
  );
  papel.append(cabecera, elemento('p', 'nx-informe-paciente__diagnostico', 'Motivo de consulta · ' + DIAGNOSTICOS.get(datos.patologia)));

  if (!datos.apartados.some(({ filas }) => filas.some(({ valor }) => valor))) {
    papel.append(elemento('p', '', 'Aún no se han consignado el plan ni los datos de seguimiento.'));
  }

  for (const { titulo, filas } of datos.apartados) {
    const apartado = elemento('section', 'nx-informe-paciente__apartado');
    apartado.append(elemento('h3', '', titulo));
    if (filas.length) {
      const lista = elemento('dl', 'nx-informe-paciente__filas');
      for (const { etiqueta, valor } of filas) {
        const fila = elemento('div');
        fila.append(elemento('dt', '', etiqueta), elemento('dd', '', valor || 'Pendiente de consignar'));
        lista.append(fila);
      }
      apartado.append(lista);
    } else {
      apartado.append(elemento('p', '', 'Pendiente de consignar.'));
    }
    papel.append(apartado);
  }

  const pie = elemento('footer', 'nx-informe-paciente__pie');
  pie.append(elemento('p', '', 'Documento de demostración. No sustituye a la receta ni a las indicaciones del equipo asistencial.'));
  papel.append(pie);
  return papel;
}

function boton(id, texto, variante) {
  const nodo = elemento('button', `nx-boton nx-boton--${variante}`, texto);
  nodo.id = id;
  nodo.type = 'button';
  return nodo;
}

export function abrirInforme(leer) {
  if (document.getElementById('dermaInformePaciente')) return;

  const dialogo = elemento('dialog', 'nx-informe-paciente');
  dialogo.id = 'dermaInformePaciente';
  dialogo.setAttribute('aria-labelledby', 'dermaInformeTitulo');
  const cabecera = elemento('header', 'nx-informe-paciente__cabecera');
  const titulo = elemento('h2', '', 'Vista previa del informe');
  titulo.id = 'dermaInformeTitulo';
  titulo.tabIndex = -1;
  cabecera.append(titulo);

  const vista = elemento('div', 'nx-informe-paciente__vista');
  const controles = elemento('div', 'nx-informe-paciente__controles');
  const estado = elemento('p', 'nx-informe-paciente__estado');
  estado.id = 'dermaInformeEstado';
  estado.setAttribute('role', 'status');
  const revision = elemento('label', 'nx-informe-paciente__revision');
  const revisado = elemento('input');
  revisado.id = 'dermaInformeRevisado';
  revisado.type = 'checkbox';
  revision.append(revisado, elemento('span', '', 'He revisado este borrador.'));
  const acciones = elemento('div', 'nx-informe-paciente__acciones');
  const imprimir = boton('dermaInformeImprimir', 'Imprimir o guardar como PDF', 'principal');
  const volver = boton('dermaInformeVolver', 'Volver a la visita', 'secundario');
  acciones.append(volver, imprimir);
  controles.append(estado, revision, acciones);
  dialogo.append(cabecera, vista, controles);

  let actual = leerInforme(leer);
  let marco = null;
  let hojaLista = false;
  let imprimiendo = false;

  function actualizarControles() {
    revision.hidden = !actual;
    imprimir.disabled = !actual || !revisado.checked || imprimiendo || !hojaLista;
  }

  function pintar(aviso) {
    estado.textContent = aviso;
    revisado.checked = false;
    vista.replaceChildren(...(actual ? [papelInforme(actual)] : []));
    vista.hidden = !actual;
    actualizarControles();
  }

  function comprobarVigencia() {
    const vigente = leerInforme(leer);
    if (!vigente || vigente.clave !== actual.clave || vigente.patologia !== actual.patologia || vigente.visita !== actual.visita) {
      actual = null;
      pintar('La visita activa ha cambiado o ya no está disponible. Vuelve a la visita y abre el informe de nuevo.');
      return false;
    }
    if (JSON.stringify(vigente) !== JSON.stringify(actual)) {
      actual = vigente;
      pintar('Los datos de la visita han cambiado. Revisa de nuevo el informe actualizado.');
      return false;
    }
    return true;
  }

  function terminarImpresion() {
    marco?.contentDocument?.body.replaceChildren();
    imprimiendo = false;
    actualizarControles();
  }

  imprimir.addEventListener('click', () => {
    if (!dialogo.open || imprimir.disabled || !comprobarVigencia()) return;
    const documento = marco.contentDocument;
    documento.body.replaceChildren(documento.importNode(vista.firstElementChild, true));
    imprimiendo = true;
    actualizarControles();
    try {
      marco.contentWindow.print();
    } catch {
      terminarImpresion();
      estado.textContent = 'No se pudo abrir la impresión del informe.';
    }
  });
  revisado.addEventListener('change', actualizarControles);
  volver.addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('close', () => {
    marco?.remove();
    dialogo.remove();
  }, { once: true });

  pintar(actual
    ? 'Comprueba el contenido y los textos libres antes de imprimir. No incluyas datos personales.'
    : 'No se puede preparar el informe sin una visita activa válida.');
  document.body.append(dialogo);
  dialogo.showModal();
  titulo.focus({ preventScroll: true });

  if (!actual) return;
  marco = elemento('iframe', 'nx-informe-paciente__impresion');
  marco.title = 'Impresión del informe';
  marco.tabIndex = -1;
  marco.setAttribute('aria-hidden', 'true');
  document.body.append(marco);
  const documento = marco.contentDocument;
  documento.documentElement.lang = 'es';
  documento.title = 'Informe para paciente';
  documento.body.className = 'nx-informe-paciente-pagina';
  const hoja = documento.createElement('link');
  hoja.rel = 'stylesheet';
  hoja.href = new URL('./informe_paciente.css', import.meta.url).href;
  hoja.addEventListener('load', () => {
    hojaLista = true;
    actualizarControles();
  }, { once: true });
  hoja.addEventListener('error', () => {
    estado.textContent = 'No se pudo preparar la impresión. Vuelve a la visita y abre el informe de nuevo.';
  }, { once: true });
  documento.head.append(hoja);
  marco.contentWindow.addEventListener('afterprint', terminarImpresion);
}
