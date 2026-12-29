# REU-INT5 · Continuidad de SDI y ESSDAI en el Panel

Integrar la quinta tanda validada por Sil, sobre promueve/nexus-v4 en 246a935a. Contrastar HEAD, worktree aislado, reservas y PR abiertas. Sin tocar Estadísticas de servicio, datos clínicos, Excel, CSV, reglas clínicas ni otras áreas.

## Alcance

En dashboard_paciente.html y scripts/script_dashboard.js mantener la visita sin total como hueco de la serie de SDI en LES y ESSDAI en Sjögren. Conservar ceros registrados y distinguir agregados históricos sin desglose verificable en tabla, marcador y ayuda del punto. Reutilizar revisarIndiceRegistrado sin recalcular el histórico. El acto seleccionado sigue gobernando la tarjeta. En la prueba nocturna de notas TXT adaptar los ejemplos de AR de primera y seguimiento a la interfaz de analítica y medicación por línea.

## Aceptación y reversión

Recorridos con datos ficticios en Chromium. Tres actos por patología con cero, hueco e histórico, incluyendo comparación y último acto sin total. CSV preservado. Casos dirigidos de TXT de AR por separado. Sin afirmar que se probó toda la batería nocturna ni Excel de escritorio. Contrastar la entrega con la vista validada, verificar versiones y control rápido antes de subir. Issue aprobada y Kanban, commits separados, push y PR en borrador. Fusionar con controles correctos, conservar la rama y comprobar el contenido de Pages. Revertir por PR inversa si procede. Alcance de demo, sin autorización para piloto.
