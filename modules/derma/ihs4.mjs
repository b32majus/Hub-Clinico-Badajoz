// IHS4 clínico. Zouboulis et al., DOI 10.1111/bjd.15748.
// Recibe recuentos totales confirmados de una exploración, nunca históricos.
// El recuento no drenante se conserva fuera del índice. null = no evaluable.
export function calcularIHS4(recuentos) {
    if (!recuentos) return null;
    const { nodulos, abscesos, drenantes } = recuentos;
    const validos = [nodulos, abscesos, drenantes].every(
        valor => Number.isSafeInteger(valor) && valor >= 0
    );
    if (!validos) return null;

    const total = nodulos + 2 * abscesos + 4 * drenantes;
    return Number.isSafeInteger(total) ? total : null;
}
