# REU-14E · Efectos adversos en Eventos clínicos

[Estado de entrega y autorizaciones · #1230](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1230). Base promueve/nexus-v4 4e474ee4 comprobada en GitHub, Pages y VPS. Rama feat/reu-14e-privada. Candidato validado por Sil. PR en borrador, integración tras CI, conservar rama y verificar publicación automática. Reversión mediante PR inversa.

El panel usa R17Historia.actos y el adaptador de la hoja. Solo «Sí» explícito genera un evento por acto, episodio y línea. Mostrar medicamento y detalle literal si consta. La fecha del acto no acredita inicio de síntomas. Sin inferencias de causalidad o gravedad. Las decisiones permanecen en Historial de tratamientos. Se conservan el perfil anterior, los formularios, Farmacia y el contrato Excel.

Prueba de eventos 9/9 y fechas correctas. En Chromium se exportó un ajuste sintético desde seguimiento APs tras TXT. Pegado simulado de 802 celdas mediante SheetJS y recarga por selector. Dos actos con el mismo fármaco, uno sin detalle y otro con texto literal, sin duplicados. Validación de demo, pendiente Office de escritorio y revisión clínica.
