// Mediciones explícitas para la plantilla de 168 columnas. Solo pruebas.
export function eva(instrument, value, date) {
    return {instrument, value, ...(date ? {date} : {}), complete:true, answeredCount:1, answers:null};
}
export function dlqi(total, date) {
    const complete = total !== null;
    const answers = Array.from({length:complete ? 10 : 1}, (_,i) => {
        const score = i < total ? 1 : 0;
        return {item:i+1, score, response:score ? 'Un poco' : 'Nada'};
    });
    return {instrument:'DLQI', value:total, ...(date ? {date} : {}), complete, answeredCount:answers.length, answers};
}
