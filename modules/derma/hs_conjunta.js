const jobs = [
    'Dermatología',
    'Cirugía General',
    'Cirugía Plástica',
    'Enfermería',
    'Medicina Preventiva',
    'Admisión',
    'Atención Primaria',
    'Otro servicio',
];
const destinos = [
    'Monográfica de HS',
    'Consulta conjunta',
    'Cirugía',
    'Atención Primaria',
    'Otro servicio',
    'Por decidir',
];
const tec = ['Destechamiento', 'Exéresis local', 'Exéresis amplia', 'Drenaje', 'Otra', 'Por decidir'];
const options = [
    'Plan médico',
    'Prueba adicional',
    'Propuesta quirúrgica',
    'Derivación',
    'Nueva revisión',
    'Decisión diferida',
];
const etapas = ['Sesión', 'Historia', 'Valoración', 'Acuerdos', 'Retorno'];
export function inicioConjunta() {
    return { mVersion: '1', mPaso: '0', mPersonas: '2', num: '0', zones: '0', presence: '' };
}
export function validaConjunta(s) {
    if (s.mVersion !== '1' || !['', 'Presente', 'No acudió', 'Comité sin paciente'].includes(s.presence))
        return false;
    return (
        [
            ['mPaso', 0, 4],
            ['mPersonas', 2, 100],
            ['num', 0, 100],
            ['zones', 0, 100],
        ].every(
            ([k, min, max]) =>
                typeof s[k] === 'string' && /^\d{1,3}$/.test(s[k]) && Number(s[k]) >= min && Number(s[k]) <= max,
        ) &&
        (s.presence === 'Presente' || s.mPaso === '0')
    );
}
export function consultaConjunta(
    S,
    {
        referencia,
        conflictoFecha,
        avisoFecha,
        antecedentesReferencia,
        zones,
        esc,
        ic,
        grid,
        f,
        sel,
        dt,
        fold,
        box,
        note,
        but,
        chips,
        fmt,
        get,
        dl,
        show,
        root,
        $,
        set,
        save,
        fechaValida,
    },
) {
    const personas = () => Array.from({ length: Number(S.mPersonas) }, (_, i) => i);
    const tag = (s, c = '') => '<span class="tag7 ' + c + '">' + esc(s) + '</span>',
        tip = (s, c = '') => '<div class="refnote ' + c + '">' + s + '</div>',
        title = (t, i = 'book') => '<h3>' + ic(i) + esc(t) + '</h3>',
        wrap = (x) => '<div class="wrap">' + x + '</div>',
        spread = (t, u) => '<div class="spread">' + t + u + '</div>';
    function session7() {
        const inRoom = S.presence === 'Presente';
        return (
            (S.enlace
                ? tip(
                      '<b>Derivación de HS vinculada</b> · ' +
                          [S.enlace, fmt(S.derFecha), S.derServicio, S.derMotivo, S.derEstado]
                              .map(esc)
                              .join(' · ') +
                          ' · Datos de origen. Confirma la asistencia y la situación actual.',
                  )
                : '') +
            grid(
                f('session', 'N.º de sesión') +
                    note('Fecha de sesión y CIP en la cabecera de la visita.') +
                    sel('presence', 'Asistencia', ['Presente', 'No acudió', 'Comité sin paciente']),
            ) +
            (inRoom
                ? grid(
                      sel('moment', 'Tipo de encuentro', [
                          'Primera conjunta',
                          'Revisión prequirúrgica',
                          'Revisión posquirúrgica',
                          'Otra revisión',
                      ]) +
                          f('centre', 'Centro') +
                          f('prof', 'Responsable clínico') +
                          f('coord', 'Coordinación de sesión'),
                  ) +
                  grid(
                      sel('origin', 'Servicio de origen', jobs) +
                          f('ic', 'Referencia de derivación') +
                          dt('icdate', 'Fecha de derivación') +
                          sel('st', 'Estado documentado', 'Propuesta|Solicitada|Citada|Atendida|Cancelada'),
                  ) +
                  grid(
                      sel(
                          'pattern',
                          'Motivo de presentación',
                          'Valoración conjunta|Recidiva|Complejidad|Retorno posquirúrgico|Otro',
                      ) + f('cause', 'Pregunta que debe resolver el equipo'),
                  ) +
                  spread(title('Profesionales presentes', 'person'), but('+ Participante', 'md:add:mPersonas')) +
                  personas()
                      .map(
                          (p, j) =>
                              '<div class="wrap participant">' +
                              grid(
                                  sel('ps' + j, 'Servicio', jobs) +
                                      f('pa' + j, 'Profesional') +
                                      f('pr' + j, 'Función'),
                              ) +
                              (j >= 2 ? but('Quitar', 'md:person:' + j, 'link') : '') +
                              '</div>',
                      )
                      .join('') +
                  note(
                      'Se registran los asistentes reales de este encuentro. El equipo que opere se documentará en su propio acto.',
                  )
                : !S.presence
                  ? tip(
                        'Confirma la asistencia antes de abrir la consulta. La inasistencia y el comité se registran aparte.',
                    )
                  : S.presence === 'Comité sin paciente'
                    ? tip(
                          'Deliberación independiente. No genera una visita con paciente ni abre cuestionarios.',
                          'warn',
                      ) +
                      grid(
                          f('comm', 'Referencia del comité') +
                              f('debateReason', 'Motivo') +
                              f('who', 'Participantes y funciones'),
                      ) +
                      f('debate', 'Pregunta y resolución', 'area') +
                      grid(
                          f('action', 'Actuación acordada') +
                              f('committeeOwner', 'Responsable') +
                              dt('committeeDue', 'Fecha de revisión'),
                      )
                    : tip(
                          'Registrar la inasistencia fuera de la consulta clínica. No se crea una exploración ni se exige DLQI.',
                          'warn',
                      ) +
                      grid(
                          f('rebook', 'Responsable de contactar') +
                              dt('retry', 'Fecha de comprobación') +
                              f('why', 'Motivo si consta'),
                      ))
        );
    }
    function history7() {
        return (
            (referencia
                ? box(
                      spread(title('Monográfica anterior', 'follow'), tag(fmt(referencia.date) + ' · Solo lectura', 'teal')) +
                          '<div class="stat">' +
                          Object.entries(referencia.indices)
                              .filter(([, valor]) => valor !== '')
                              .map(([indice, valor]) => '<span>' + esc(indice) + ' <b>' + esc(valor) + '</b></span>')
                              .join('') +
                          '</div>' +
                          note(esc(referencia.summary)) +
                          antecedentesReferencia(referencia),
                  )
                : tip(
                      'Sin monográfica previa vinculada. Revisar la derivación y documentar las fuentes disponibles. No se presupone que los datos ausentes sean negativos.',
                  )) +
            grid(
                sel('hist', 'Historia de referencia', 'Revisada|Pendiente de revisar|No disponible') +
                    f('priorRef', 'Referencia externa si consta') +
                    dt('priorDay', 'Fecha de referencia externa'),
            ) +
            fold(
                'Antecedentes, seguridad y analítica',
                grid(
                    sel('oldop', 'Cirugía previa documentada') + f('priorop', 'Zona, fecha, técnica y evolución'),
                ) +
                    grid(
                        sel(
                            'lab',
                            'Analítica de referencia',
                            'Consultada en historia|Pendiente de comprobar|No disponible|Solicitada',
                        ) + f('anal', 'Fuente y fecha si consta'),
                    ) +
                    f('risk', 'Condicionantes, alergias y datos pendientes', 'area'),
            ) +
            title('Medición de esta consulta', 'pulse') +
            note(
                'Revisar el peso, la medicación, la ecografía y el alcance de la exploración. El resumen clínico requiere el DLQI completo de esta visita.',
            )
        );
    }
    function doctor7() {
        const team = personas().map((_, j) => [S['ps' + j], S['pa' + j]]),
            surg = team.some(([s]) => /Cirugía/.test(s)),
            author = (check) =>
                team
                    .filter(([s]) => check.test(s))
                    .map(([, p]) => p)
                    .filter(Boolean)
                    .join(' · ') || 'Sin profesional asignado';
        return (
            box(
                spread(
                    title('Dermatología', 'pulse'),
                    tag(author(/^Dermatología$/) + ' · ' + fmt(get('date')), 'gray'),
                ) +
                    grid(
                        sel(
                            'control',
                            'Control inflamatorio',
                            'Controlado|Control parcial|Brote activo|No valorado',
                        ) +
                            sel('adj', 'Medicación', 'Sin cambios|Ajuste propuesto|Revisión pendiente') +
                            sel('analgesia', 'Analgesia', 'Revisada|Ajuste propuesto|Sin valorar'),
                    ) +
                    (S.adj === 'Ajuste propuesto'
                        ? f('medReview', 'Cambio planteado y motivo') +
                          note(
                              'Revisa las líneas de tratamiento en Historia. La conjunta no genera una solicitud a Farmacia.',
                          )
                        : '') +
                    grid(
                        sel(
                            'img',
                            'Otra prueba de imagen',
                            'Solicitada|Disponible|No solicitada|Pendiente de decisión',
                        ) + f('imgDetail', 'Prueba y referencia'),
                    ) +
                    note('La ecografía se registra en Historia, sin sumar sus hallazgos al IHS4.') +
                    f('der', 'Conclusión dermatológica', 'area'),
            ) +
            box(
                spread(
                    title('Valoración quirúrgica', 'map'),
                    tag(author(/Cirugía/) + ' · ' + fmt(get('date')), 'gray'),
                ) +
                    (surg
                        ? grid(
                              sel('sur', 'Indicación de cirugía', 'Indicada|No indicada|Diferida|No evaluada') +
                                  sel(
                                      'pre',
                                      'Revisión preoperatoria',
                                      'Por confirmar|Documentación revisada|Pruebas pendientes|No procede',
                                  ),
                          ) +
                          f('surg', 'Conclusión y aspectos por resolver', 'area') +
                          note(
                              'La indicación no programa quirófano. En Acuerdos se distinguen las zonas, las técnicas previstas y el destino.',
                          )
                        : tip(
                              'Sin participante de Cirugía. No se le atribuye una valoración. Revisar si corresponde una monográfica u otra consulta.',
                              'warn',
                          )),
            ) +
            team
                .map(([s, p], j) =>
                    s && !/Cirugía|Dermatología/.test(s)
                        ? box(
                              title(s + ' · ' + (p || 'Sin autor'), 'person') +
                                  f('contrib' + j, 'Aportación del servicio', 'area'),
                          )
                        : '',
                )
                .join('') +
            fold(
                'Otras valoraciones y comité vinculado',
                f('other', 'Aportación o referencia externa') +
                    grid(f('commRef', 'Comité de HS · referencia') + dt('commDate', 'Fecha del comité')) +
                    f('commResult', 'Acuerdo previo si consta') +
                    note(
                        'La sesión de comité conserva sus participantes y su propia fecha. Consultarla no genera una segunda visita.',
                    ),
            )
        );
    }
    function region(n) {
        let p = (k, t, a) => sel(k + n, t, a),
            on = S['status' + n] === 'Propuesta';
        return box(
            spread(
                title('Zona ' + n + ' · ' + (S['z' + n] || 'Por especificar'), 'map'),
                tag(S['status' + n] || 'Pendiente', 'gray'),
            ) +
                grid(
                    f('group' + n, 'Referencia de propuesta') +
                        p('z', 'Región y lado', zones) +
                        p('status', 'Decisión sobre esta zona', 'Propuesta|Diferida|Sin intervención'),
                ) +
                (S['z' + n] === zones.at(-1) ? f('otherZone' + n, 'Otra localización') : '') +
                (on
                    ? grid(
                          p('op', 'Técnica prevista', tec) +
                              p('extent', 'Extensión', 'Limitada|Amplia|Por concretar') +
                              p('anest', 'Anestesia prevista', 'Local|Sedación|General|Regional|Por confirmar'),
                      ) +
                      grid(
                          p('team', 'Equipo previsto', [
                              'Equipo conjunto',
                              'Dermatología',
                              'Cirugía General',
                              'Cirugía Plástica',
                              'Otro',
                              'Por confirmar',
                          ]) +
                              p('dest', 'Servicio destinatario', jobs) +
                              p('accept', 'Aceptación de propuesta', 'Aceptada|Rechazada|Pendiente'),
                      ) +
                      fold(
                          'Preparación y observaciones',
                          grid(
                              f('centre' + n, 'Centro de destino') +
                                  f('prio' + n, 'Prioridad si consta') +
                                  f('tests' + n, 'Pruebas preoperatorias y estado'),
                          ) + f('note' + n, 'Técnica, motivo u observaciones'),
                      ) +
                      grid(
                          p('wait', 'Lista de espera', 'No consta|Incluida|No procede|Salida acreditada') +
                              p('prog', 'Programación', 'Sin fecha acreditada|Programada|Reprogramada|Cancelada'),
                      ) +
                      grid(
                          (['Incluida', 'Salida acreditada'].includes(S['wait' + n])
                              ? dt('waitDate' + n, 'Fecha efectiva de lista')
                              : '') +
                              (['Programada', 'Reprogramada'].includes(S['prog' + n])
                                  ? dt('date' + n, 'Fecha prevista')
                                  : '') +
                              (S['prog' + n] === 'Cancelada' ? f('cancel' + n, 'Motivo de cancelación') : ''),
                      ) +
                      note(
                          'La aceptación no acredita consentimiento formal. Ni la inclusión en lista ni una fecha prevista acreditan intervención.',
                      )
                    : f('why' + n, 'Motivo y siguiente paso')),
        );
    }
    function performed7() {
        return box(
            spread(title('Intervención de referencia', 'doc'), tag('Acto independiente', 'gray')) +
                grid(
                    f('opref', 'Referencia del informe o acto') +
                        f('parentRef', 'Propuesta vinculada si consta') +
                        sel('performed', '¿Consta que se realizó?', 'Sí|No|Pendiente|No consta'),
                ) +
                (S.performed === 'Sí'
                    ? grid(
                          dt('dateReal', 'Fecha efectiva') +
                              sel('place', 'Lugar', 'Consulta|Cirugía menor|Quirófano|Externo') +
                              sel(
                                  'actualTeam',
                                  'Equipo que intervino',
                                  'Dermatología|Cirugía General|Equipo conjunto|Otro',
                              ),
                      ) +
                      grid(
                          sel('actualZone', 'Región intervenida', zones) +
                              sel('actualTechnique', 'Técnica realizada', tec.slice(0, -1)),
                      ) +
                      grid(
                          f('otherAct', 'Otras regiones y técnicas del acto') +
                              f('outcome', 'Resultado registrado') +
                              f('healing', 'Evolución y cicatrización') +
                              sel('comp', 'Complicaciones registradas', 'Sí|No|No consta'),
                      ) +
                      (S.comp === 'Sí' ? f('compNote', 'Descripción y fecha') : '') +
                      f('care', 'Curas, responsable y revisión') +
                      grid(
                          sel('discharge', 'Alta quirúrgica', 'Documentada|Pendiente|No consta') +
                              (S.discharge === 'Documentada' ? dt('dischdate', 'Fecha de alta quirúrgica') : ''),
                      ) +
                      note(
                          'Revisa el informe vinculado. El alta quirúrgica no cierra el seguimiento dermatológico.',
                      )
                    : tip('No se activan datos de resultado ni se presupone que se haya operado.', 'warn')),
        );
    }
    const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i + 1)).join('');

    function countNav(k, t, add) {
        return spread(
            title(t, 'map'),
            wrap(
                (Number(S[k]) ? but('Quitar última', 'md:remove:' + k, 'link') : '') +
                    but('+ ' + add, 'md:add:' + k),
            ),
        );
    }
    function surgical() {
        return S.agree_2 && S.sur === 'Indicada' && personas().some((_, j) => /Cirugía/.test(S['ps' + j]));
    }
    function acts7() {
        return (
            (S.moment === 'Revisión posquirúrgica' ? performed7() : '') +
            chips('agree', 'Decisiones consensuadas · selección múltiple', options) +
            f('plan', 'Acuerdo principal y objetivo de la sesión', 'area') +
            (S.agree_5 || S.sur === 'Diferida'
                ? f('reason', 'Qué falta para decidir y cuándo revisarlo', 'area')
                : '') +
            (S.agree_3
                ? grid(sel('refer', 'Destino de derivación', jobs) + f('refCause', 'Motivo y centro'))
                : '') +
            (surgical()
                ? countNav('zones', 'Plan por región', 'Zona') +
                  list(S.zones, region) +
                  note(
                      'Las zonas pueden vincularse a una misma propuesta o a procedimientos sucesivos. Usa la misma referencia si varias zonas pertenecen a la misma propuesta.',
                  )
                : S.agree_2
                  ? tip(
                        'Falta una indicación explícita de Cirugía. La propuesta queda pendiente de aclaración.',
                        'warn',
                    )
                  : '') +
            fold(
                'Qué se registraría por separado',
                note(
                    'La programación de una lista de quirófano y el parte operatorio completo quedan fuera de esta consulta. Un acto puede tratar varias zonas. Aquí se vinculan propuesta, programación e informe sin confundirlos.',
                ),
            )
        );
    }
    function return7() {
        let prev = S.moment === 'Revisión posquirúrgica';
        return (
            (prev
                ? box(
                      title('Comprobar el retorno anterior', 'follow') +
                          grid(
                              dt('priorDate', 'Fecha prevista original') +
                                  sel(
                                      'prev',
                                      'Resultado del retorno',
                                      'Pendiente|Realizado|No acudió|Reprogramado',
                                  ),
                          ) +
                          (S.prev === 'Realizado'
                              ? grid(
                                    dt('prevday', 'Fecha efectiva de retorno') +
                                        f('refAct', 'Visita que acredita la vuelta'),
                                )
                              : tip(
                                    'Queda por resolver el retorno previo. Conservar la fecha original y asignar una acción.',
                                    'warn',
                                )),
                  )
                : '') +
            countNav('num', 'Plan de acción', 'Acción') +
            list(S.num, (n) =>
                box(
                    grid(
                        f('act' + n, 'Acción ' + n) +
                            sel('ref' + n, 'Vinculada a', [
                                'Caso completo',
                                ...(surgical() ? Array.from({ length: S.zones }, (_, j) => 'Zona ' + (j + 1)) : []),
                                'Acto anterior',
                                'Retorno',
                            ]),
                    ) +
                        grid(
                            f('owner' + n, 'Responsable') +
                                dt('due' + n, 'Plazo') +
                                sel('s' + n, 'Estado', 'Pendiente|En curso|Resuelta|Cancelada'),
                        ) +
                        (['Resuelta', 'Cancelada'].includes(S['s' + n])
                            ? grid(dt('end' + n, 'Fecha efectiva') + f('proof' + n, 'Evidencia o motivo'))
                            : ''),
                ),
            ) +
            title('Destino tras esta visita', 'follow') +
            grid(
                sel('exit', 'Consulta conjunta', 'Continúa en conjunta|Alta de la conjunta|Decisión pendiente') +
                    sel('continuity', 'Seguimiento dermatológico', 'Revisión|Derivación|Alta expresa|Pendiente') +
                    sel('dest', 'Próximo destino', destinos),
            ) +
            (S.exit === 'Alta de la conjunta' || S.continuity === 'Alta expresa'
                ? f('criterion', 'Motivo y alcance del alta')
                : '') +
            grid(f('caller', 'Quién tramita la cita') + f('checker', 'Quién comprueba el regreso')) +
            grid(
                f('deadline', 'Plazo clínico acordado') +
                    sel(
                        'appt',
                        'Situación de la próxima cita',
                        'Pendiente de citar|Cita confirmada|Reprogramación solicitada|No procede',
                    ),
            ) +
            (S.appt === 'Cita confirmada'
                ? grid(dt('dateNext', 'Fecha prevista') + f('refNext', 'Referencia de cita')) +
                  tip('La cita está registrada como prevista. El regreso se comprobará en la visita posterior.')
                : S.appt === 'No procede'
                  ? f('noWhy', 'Motivo documentado')
                  : tip(
                        'Retorno pendiente. Identifica quién tramita la cita y quién comprobará el regreso.',
                        'warn',
                    )) +
            fold(
                'Coordinación de la sesión',
                dt('nextSession', 'Próxima sesión del equipo') +
                    f('comments', 'Observaciones de coordinación', 'area') +
                    note('La fecha de reunión del equipo no completa la cita de un paciente.'),
            )
        );
    }

    // El estado de la cita y la asistencia se mantienen separados. Una alerta de
    // coordinación nunca oculta el contenido ya documentado de la visita.
    function revisar() {
        const pendientes = [],
            avisos = [],
            fecha = get('date'),
            clinica = S.presence === 'Presente';
        const falta = (txt, ...campos) => {
            if (campos.some((x) => !String(x ?? '').trim())) pendientes.push(txt);
        };
        const efectiva = (x) => fechaValida(x) && x <= fecha;
        falta('Completa la fecha, la sesión y la asistencia.', fecha, S.session, S.presence);
        if (S.enlace && fecha && S.derFecha > fecha)
            pendientes.push('La sesión es anterior a la visita de procedencia.');
        if (!clinica) {
            if (S.presence === 'No acudió') falta('Registra quién contacta y cuándo.', S.rebook, S.retry);
            if (S.presence === 'Comité sin paciente')
                falta(
                    'Completa participantes, resolución y actuación con responsable y fecha.',
                    S.comm,
                    S.who,
                    S.debate,
                    S.action,
                    S.committeeOwner,
                    S.committeeDue,
                );
            return { pendientes, avisos };
        }
        falta('Revisa la identidad y situación diagnóstica.', S.cip, get('HI03'));
        if (conflictoFecha()) pendientes.push(avisoFecha);
        if (get('birth') && get('birth') > fecha) pendientes.push('Revisa la fecha de nacimiento.');
        falta(
            'Sesión · completa el tipo, centro, coordinación, procedencia y motivo.',
            S.moment,
            S.centre,
            S.prof,
            S.coord,
            S.origin,
            S.pattern,
            S.cause,
            S.st,
        );
        if (S.st && S.st !== 'Atendida')
            pendientes.push('La situación acreditada de la derivación no coincide con la asistencia.');
        if (S.icdate && S.icdate > fecha) pendientes.push('Revisa la fecha de derivación.');
        const servicios = personas().map((i) => S['ps' + i]);
        if (!servicios.includes('Dermatología') || !servicios.some((x) => /Cirugía/.test(x)))
            pendientes.push('Confirma los profesionales de Dermatología y Cirugía para la conjunta.');
        for (const j of personas())
            falta(
                'Participante ' + (j + 1) + ' · completa servicio, profesional y función.',
                S['ps' + j],
                S['pa' + j],
                S['pr' + j],
            );
        falta(
            'Historia · revisa la referencia, el peso, la medicación, la exploración y la ecografía.',
            S.hist,
            Number(S.HA11) > 0 ? 'ok' : '',
            S.TX01,
            S.EX01,
            S.EC01,
        );
        if (S.history && S.prior >= fecha)
            pendientes.push('La fecha debe ser posterior a la monográfica de referencia.');
        if (S.hist === 'Pendiente de revisar' || (S.priorDay && S.priorDay > fecha))
            avisos.push('Revisar la referencia clínica.');
        if (S.EX01 === 'Completa' && S.score == null)
            pendientes.push('Confirma el recuento regional y la cobertura antes de informar un IHS4 global.');
        if (S.EX02 && S.EX02 > fecha) pendientes.push('Revisa la fecha de exploración.');
        if (S.EX01 === 'No realizada' && Object.keys(S).some((k) => k.startsWith('zona_') && S[k] !== ''))
            pendientes.push('Hay recuentos en una exploración marcada como no realizada. Revisa los datos.');
        if (dl().answered !== 10 || !fechaValida(fecha))
            pendientes.push('DLQI · se requieren 10/10 respuestas válidas y la fecha de visita para el resumen clínico.');
        if (
            S.tx.some(
                (i) =>
                    !S[i + 'verified'] ||
                    !S[i + 'drug']?.trim() ||
                    !S[i + 'state'] ||
                    (S[i + 'end'] && S[i + 'start'] > S[i + 'end']),
            )
        )
            pendientes.push('Revisa los medicamentos y confirma cada línea.');
        falta('Completa las valoraciones de los dos servicios.', S.der, S.surg, S.sur);
        falta('Registra los acuerdos y el plan.', S.plan, options.some((_, i) => S['agree_' + i]) ? 'ok' : '');
        if (S.agree_3) falta('Identifica la derivación adicional.', S.refer, S.refCause);
        if (S.agree_5 || S.sur === 'Diferida') falta('Identifica el motivo de la decisión diferida.', S.reason);
        if (S.sur === 'Indicada' && !S.agree_2 && !S.agree_5)
            avisos.push('Revisar el acuerdo final ante una indicación quirúrgica.');
        if (S.agree_2 && !surgical()) pendientes.push('No consta una indicación quirúrgica con Cirugía presente.');
        if (surgical()) {
            let propuestas = 0;
            for (let j = 1; j <= Number(S.zones); j++) {
                const z = 'Zona ' + j + ' · ',
                    v = (k) => S[k + j];
                falta(z + 'identifica la región y decisión.', v('z'), v('status'));
                if (v('z') === zones.at(-1)) falta(z + 'indica la localización.', v('otherZone'));
                if (v('status') !== 'Propuesta') {
                    falta(z + 'documenta el motivo.', v('why'));
                    continue;
                }
                propuestas++;
                falta(
                    z + 'revisa referencia, técnica prevista, equipo y aceptación.',
                    v('group'),
                    v('op'),
                    v('team'),
                    v('accept'),
                );
                if (['Incluida', 'Salida acreditada'].includes(v('wait')) && !efectiva(v('waitDate')))
                    pendientes.push(z + 'falta fecha efectiva de lista válida.');
                if (['Programada', 'Reprogramada'].includes(v('prog'))) {
                    if (!v('date')) pendientes.push(z + 'falta la fecha prevista.');
                    if (v('accept') === 'Rechazada')
                        pendientes.push(z + 'comprueba la programación tras el rechazo.');
                    if (v('date') < fecha)
                        avisos.push(z + 'fecha prevista vencida. Comprueba el acto sin darlo por realizado.');
                }
                if (v('prog') === 'Cancelada') falta(z + 'falta la razón de cancelación.', v('cancel'));
            }
            if (!propuestas) pendientes.push('Falta una región con propuesta quirúrgica.');
        }
        if (S.moment === 'Revisión posquirúrgica') {
            if (S.performed !== 'Sí' || !efectiva(S.dateReal))
                pendientes.push('La revisión posquirúrgica precisa un acto previo acreditado con fecha real.');
            falta(
                'Identifica el informe, el equipo real, la zona y la técnica.',
                S.opref,
                S.actualTeam,
                S.actualZone,
                S.actualTechnique,
            );
            if (S.discharge === 'Documentada' && (!efectiva(S.dischdate) || S.dischdate < S.dateReal))
                pendientes.push('Revisa la fecha de alta quirúrgica.');
            if (S.comp === 'Sí') falta('Describe la complicación.', S.compNote);
            if (S.prev === 'Realizado') {
                if (!efectiva(S.prevday) || S.prevday < S.dateReal || !S.refAct?.trim())
                    pendientes.push('El retorno anterior requiere fecha efectiva y visita de referencia.');
            } else avisos.push('El regreso anterior sigue sin acreditarse.');
        }
        for (let j = 1; j <= Number(S.num); j++) {
            const t = 'Acción ' + j + ' · ',
                v = (k) => S[k + j];
            falta(
                t + 'comprueba la vinculación, responsable, plazo y estado.',
                v('act'),
                v('ref'),
                v('owner'),
                v('due'),
                v('s'),
            );
            if (/^Zona /.test(v('ref')) && (!surgical() || Number(v('ref').slice(5)) > Number(S.zones)))
                pendientes.push(t + 'la región vinculada ya no está en el acuerdo.');
            if (['Resuelta', 'Cancelada'].includes(v('s')) && (!efectiva(v('end')) || !v('proof')?.trim()))
                pendientes.push(t + 'falta evidencia con fecha.');
        }
        falta('Indica destino, continuidad y estado de la cita.', S.exit, S.continuity, S.dest, S.appt);
        if (S.exit === 'Alta de la conjunta' && S.dest === 'Consulta conjunta')
            pendientes.push('Revisa el destino tras el alta de la conjunta.');
        if (S.exit === 'Alta de la conjunta' || S.continuity === 'Alta expresa')
            falta('Identifica el motivo y el alcance del alta.', S.criterion);
        if (S.appt === 'No procede') {
            falta('Documenta el motivo por el que no procede citar.', S.noWhy);
            if (S.continuity === 'Revisión') pendientes.push('Revisa la continuidad sin próxima cita.');
        } else {
            falta('Asigna quién cita, quién comprueba y el plazo.', S.caller, S.checker, S.deadline);
            if (S.appt === 'Cita confirmada') {
                if (!S.refNext?.trim() || !S.dateNext || S.dateNext < fecha)
                    pendientes.push('Revisa la fecha prevista y la referencia de cita.');
            } else avisos.push('Retorno pendiente de citar. Mantener abierta la coordinación.');
        }
        if (
            !Number(S.num) &&
            (S.agree_5 ||
                S.agree_1 ||
                S.agree_2 ||
                S.agree_3 ||
                (S.appt !== 'Cita confirmada' && S.appt !== 'No procede'))
        )
            avisos.push('Hay actuaciones pendientes sin tarea asignada.');
        return { pendientes, avisos };
    }
    const linea = (a, ...items) =>
        '<div class="rline"><b>' +
        esc(a) +
        '</b><div>' +
        (items
            .filter((x) => x != null && String(x).trim())
            .map(esc)
            .join(' · ') || 'Sin dato') +
        '</div></div>';
    function registro() {
        const l = linea;
        let html = l('Sesión', S.session, fmt(get('date')), S.presence, S.cip, S.acto);
        if (S.enlace)
            html += l('Derivación vinculada', S.enlace, fmt(S.derFecha), S.derServicio, S.derMotivo, S.derEstado);
        if (S.presence === 'No acudió') return html + l('Contacto', S.rebook, fmt(S.retry), S.why);
        if (S.presence === 'Comité sin paciente')
            return (
                html +
                l('Comité', S.comm, S.debateReason, S.who, S.debate) +
                l('Acción', S.action, S.committeeOwner, fmt(S.committeeDue))
            );
        const fecha = fmt(get('date'));
        html +=
            l('Derivación', S.origin, S.ic, S.cause, S.pattern) +
            l('Consulta', S.moment, S.centre, S.prof, 'Coordinación: ' + S.coord) +
            l('Diagnóstico', 'HS', get('HI03'), document.getElementById('secondaryDx').value) +
            list(S.mPersonas, (n) =>
                l(
                    'Participante ' + n,
                    S['ps' + (n - 1)],
                    S['pa' + (n - 1)],
                    S['pr' + (n - 1)],
                    S['contrib' + (n - 1)],
                ),
            ) +
            l(
                'Referencia',
                referencia ? referencia.summary + ' · ' + fmt(referencia.date) : 'Sin monográfica local',
                referencia?.indices.IHS4 ? 'IHS4 previo ' + referencia.indices.IHS4 : '',
                S.priorRef,
                S.priorDay && fmt(S.priorDay),
            ) +
            l(
                'Exploración',
                S.EX01,
                S.score == null ? 'Sin IHS4 global de hoy' : 'IHS4 ' + S.score + ' · ' + fmt(S.EX02 || get('date')),
                S.EX01 === 'Focal' ? S.spot : '',
            ) +
            l('DLQI', dl().total + '/30', fmt(get('date'))) +
            l('Ecografía', S.EC01) +
            l(
                'Medicación',
                S.TX01,
                ...S.tx.map((i) => [S[i + 'state'], S[i + 'drug'], S[i + 'dec']].filter(Boolean).join(' / ')),
            ) +
            l(
                'Dermatología',
                fecha,
                S.control,
                S.der,
                S.adj,
                S.adj === 'Ajuste propuesto' ? S.medReview : '',
                S.analgesia,
                S.img,
                S.imgDetail,
            ) +
            l('Cirugía', fecha, S.sur, S.surg, S.pre) +
            l(
                'Acuerdos',
                ...options.filter((_, i) => S['agree_' + i]),
                S.plan,
                S.agree_5 || S.sur === 'Diferida' ? S.reason : '',
                S.agree_3 ? S.refer : '',
                S.agree_3 ? S.refCause : '',
            );
        if (surgical())
            html += list(S.zones, (j) => {
                const v = (k) => S[k + j],
                    plan = v('status') === 'Propuesta';
                return l(
                    'Zona ' + j,
                    v('z'),
                    v('z') === zones.at(-1) ? v('otherZone') : '',
                    v('status'),
                    ...(plan
                        ? [
                              v('group'),
                              v('op'),
                              v('extent'),
                              v('anest'),
                              v('team'),
                              v('dest'),
                              v('accept'),
                              'Lista: ' + (v('wait') || 'sin dato'),
                              ['Incluida', 'Salida acreditada'].includes(v('wait')) ? fmt(v('waitDate')) : '',
                              v('prog'),
                              ['Programada', 'Reprogramada'].includes(v('prog')) ? fmt(v('date')) : '',
                              v('prog') === 'Cancelada' ? v('cancel') : '',
                              'Propuesta sin acreditar acto',
                          ]
                        : [v('why')]),
                );
            });
        if (S.moment === 'Revisión posquirúrgica')
            html +=
                l(
                    'Intervención acreditada',
                    S.opref,
                    S.parentRef,
                    fmt(S.dateReal),
                    S.place,
                    S.actualZone,
                    S.actualTechnique,
                    S.actualTeam,
                    S.otherAct,
                ) +
                l(
                    'Evolución',
                    S.outcome,
                    S.healing,
                    S.comp && 'Complicaciones: ' + S.comp,
                    S.comp === 'Sí' ? S.compNote : '',
                    S.care,
                    S.discharge && 'Alta quirúrgica: ' + S.discharge,
                    S.discharge === 'Documentada' ? fmt(S.dischdate) : '',
                ) +
                l(
                    'Retorno anterior',
                    S.priorDate && fmt(S.priorDate),
                    S.prev,
                    S.prev === 'Realizado' ? fmt(S.prevday) : '',
                    S.prev === 'Realizado' ? S.refAct : '',
                );
        html +=
            list(S.num, (j) =>
                l(
                    'Acción ' + j,
                    S['act' + j],
                    S['ref' + j],
                    S['owner' + j],
                    fmt(S['due' + j]),
                    S['s' + j],
                    ...(['Resuelta', 'Cancelada'].includes(S['s' + j]) ? [S['proof' + j], fmt(S['end' + j])] : []),
                ),
            ) +
            l(
                'Continuidad',
                S.exit,
                'Dermatología: ' + S.continuity,
                S.dest,
                S.exit === 'Alta de la conjunta' || S.continuity === 'Alta expresa' ? S.criterion : '',
            ) +
            l(
                'Próxima cita',
                S.appt,
                ...(S.appt === 'No procede'
                    ? [S.noWhy]
                    : [
                          S.deadline,
                          'Cita: ' + S.caller,
                          'Comprueba: ' + S.checker,
                          ...(S.appt === 'Cita confirmada'
                              ? [fmt(S.dateNext), S.refNext, 'Asistencia por verificar']
                              : []),
                      ]),
            );
        return html;
    }
    function inicio(bloques) {
        return (
            '<div class="md"><div class="spread"><b id="mdTitle">Sesión y procedencia</b><span class="sub">Borrador de esta pestaña · ' +
            esc(S.acto) +
            '</span></div><nav id="mdSteps" class="road" aria-label="Pasos de la consulta">' +
            etapas.map((t, i) => but('<span>' + (i + 1) + '</span>' + t, 'md:page:' + i, 'step')).join('') +
            '</nav>' +
            etapas
                .map(
                    (_, i) =>
                        '<section id="mp' +
                        i +
                        '" class="sheet" hidden><div id="mc' +
                        i +
                        '" class="stack"></div>' +
                        (i === 1 ? bloques : '') +
                        '</section>',
                )
                .join('') +
            '<div class="foot"><b id="mdProgress" aria-live="polite"></b><div class="actions nx-acciones">' +
            but('Anterior', 'md:prev') +
            but('Siguiente', 'md:next', 'btn primary') +
            but('Revisar resumen', 'md:summary') +
            '</div></div></div>'
        );
    }
    function pagina(subir = false) {
        const n = Number(S.mPaso),
            presente = S.presence === 'Presente';
        $('mdSteps').hidden = !presente;
        const tabs = $('mdSteps').querySelectorAll('button');
        etapas.forEach((t, i) => {
            $('mp' + i).hidden = i !== n;
            tabs[i].classList.toggle('active', i === n);
            if (i === n) tabs[i].setAttribute('aria-current', 'step');
            else tabs[i].removeAttribute('aria-current');
        });
        $('mdTitle').textContent = [
            'Sesión y procedencia',
            'Historia y valoración de hoy',
            'Valoración por especialidad',
            'Acuerdos de la sesión',
            'Acciones y continuidad',
        ][n];
        root.querySelector('[data-action="md:prev"]').hidden = !presente || !n;
        root.querySelector('[data-action="md:next"]').hidden = !presente || n === 4;
        if (subir) $('mdSteps').scrollIntoView({ block: 'start' });
    }
    function repintar() {
        [session7, history7, doctor7, acts7, return7].forEach((fn, i) => {
            let target = $('mc' + i);
            const opened = [...target.querySelectorAll('details[open] summary')].map((e) => e.textContent);
            target.innerHTML = fn();
            target.querySelectorAll('details').forEach((el) => {
                el.open = opened.includes(el.querySelector('summary').textContent);
            });
        });
        pagina();
        estado();
    }
    function estado() {
        const { pendientes, avisos } = revisar();
        $('mdProgress').textContent =
            (S.presence === 'Presente' ? 'DLQI ' + dl().answered + '/10 · ' : '') +
            (pendientes.length ? 'Borrador · ' + pendientes.length + ' pendientes' : 'Para revisión') +
            (avisos.length ? ' · ' + avisos.length + ' avisos' : '');
    }
    function actualizar(el) {
        if (el.type === 'checkbox' || el.tagName === 'SELECT') {
            const id = el.id;
            repintar();
            $(id)?.focus({ preventScroll: true });
        }
    }
    function accion(k, i) {
        if (k === 'summary') {
            const { pendientes, avisos } = revisar(),
                clinical = S.presence === 'Presente';
            const lista = (items) => '<ul>' + items.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>';
            show(
                pendientes.length
                    ? 'Revisión pendiente'
                    : clinical
                      ? 'Resumen de la conjunta'
                      : 'Registro independiente',
                (pendientes.length
                    ? tip('Completa estos datos antes de generar el resumen.' + lista(pendientes), 'warn')
                    : '') +
                    (avisos.length ? tip('Coordinación pendiente' + lista(avisos), 'warn') : '') +
                    (!pendientes.length ? '<div class="md doc7">' + registro() + '</div>' : '') +
                    note('Demostración sintética. Borrador sin firma, exportación ni envío.'),
            );
            return;
        }
        if (['page', 'next', 'prev'].includes(k) && S.presence === 'Presente') {
            const n = k === 'page' ? Number(i) : Number(S.mPaso) + (k === 'next' ? 1 : -1);
            if (n >= 0 && n <= 4) {
                S.mPaso = String(n);
                if (n === 2) repintar();
                pagina(true);
                save();
            }
            return;
        }
        if (k === 'add' && ['num', 'zones', 'mPersonas'].includes(i)) {
            if (Number(S[i]) >= 100) {
                show('Límite del borrador', note('Revisa las entradas de la demostración.'));
                return;
            }
            S[i] = String(Number(S[i]) + 1);
        } else if (k === 'remove' && ['zones', 'num'].includes(i) && Number(S[i])) {
            if (!confirm('¿Quitar la última entrada del borrador?')) return;
            const n = Number(S[i]);
            const claves =
                i === 'num'
                    ? ['act', 'owner', 'due', 'ref', 's', 'end', 'proof']
                    : [
                          'group',
                          'z',
                          'status',
                          'otherZone',
                          'why',
                          'op',
                          'extent',
                          'anest',
                          'team',
                          'dest',
                          'accept',
                          'wait',
                          'waitDate',
                          'prog',
                          'date',
                          'cancel',
                          'centre',
                          'prio',
                          'tests',
                          'note',
                      ];
            for (const key of claves) delete S[key + n];
            if (i === 'zones')
                for (let j = 1; j <= Number(S.num); j++) if (S['ref' + j] === 'Zona ' + n) delete S['ref' + j];
            S[i] = String(n - 1);
        } else if (k === 'person' && Number(i) >= 2 && Number(i) < Number(S.mPersonas)) {
            if (!confirm('¿Quitar este participante y su aportación?')) return;
            const fin = Number(S.mPersonas) - 1;
            for (const t of ['pa', 'ps', 'pr', 'contrib']) {
                for (let j = Number(i); j < fin; j++) S[t + j] = S[t + (j + 1)] || '';
                delete S[t + fin];
            }
            S.mPersonas = String(fin);
        } else return;
        repintar();
        save();
    }
    function cambiarReferencia(nueva) {
        referencia = nueva;
        repintar();
    }
    return { inicio, repintar, actualizar, estado, accion, cambiarReferencia };
}
