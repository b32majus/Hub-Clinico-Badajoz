// Adaptador ESM de Dermatología. Sin textos ni reglas de puntuación propios.
import '../cuestionarios.js';
export const {
    DLQI_WARNING, DLQI_QUESTIONS, DLQI_OPTIONS_FULL,
    DLQI_OPTIONS_NO_RELATION, DLQI_Q7_MAIN_OPTIONS, DLQI_Q7_DETAIL_OPTIONS,
    dlqiKey, dlqiOptionsFor, dlqiScoreValue,
    dlqiQ7Composite, dlqiQ7Label, dlqiAnswerLabel,
    dlqiResult, dlqiResultText
} = globalThis.NexusCuestionarios.dlqi;
