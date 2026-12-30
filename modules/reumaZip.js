// REU-18F · ZIP clásico de un XLSX. El llamante conserva la ruta compatible para otros formatos.
(function (root) {
    'use strict';
    function exigir(valido) {
        if (!valido) throw new Error('ZIP incompatible o incompleto.');
    }

    const utf8 = new TextDecoder('utf-8', { fatal: true });
    const vista = async blob => new DataView(await blob.arrayBuffer());
    const u16 = (v, p) => v.getUint16(p, true);
    const u32 = (v, p) => v.getUint32(p, true);

    // CRC-32 ZIP por bloques de ocho bytes. No crear copias de la hoja para comprobarla.
    const tabla = new Uint32Array(8 * 256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) c = (c >>> 1) ^ ((c & 1) ? 0xedb88320 : 0);
        tabla[i] = c;
    }
    for (let i = 256; i < tabla.length; i++) {
        const c = tabla[i - 256];
        tabla[i] = (c >>> 8) ^ tabla[c & 255];
    }
    function crc32(bytes) {
        const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        let c = -1, p = 0;
        for (; p + 8 <= bytes.length; p += 8) {
            const a = c ^ v.getUint32(p, true);
            const b = v.getUint32(p + 4, true);
            c = tabla[1792 + (a & 255)] ^ tabla[1536 + ((a >>> 8) & 255)] ^
                tabla[1280 + ((a >>> 16) & 255)] ^ tabla[1024 + (a >>> 24)] ^
                tabla[768 + (b & 255)] ^ tabla[512 + ((b >>> 8) & 255)] ^
                tabla[256 + ((b >>> 16) & 255)] ^ tabla[b >>> 24];
        }
        for (; p < bytes.length; p++) c = (c >>> 8) ^ tabla[(c ^ bytes[p]) & 255];
        return (~c) >>> 0;
    }

    root.abrirZipR17 = async function (file) {
        // Directorio central y cabeceras locales únicamente. Los Blob se comparten entre workers.
        const base = Math.max(0, file.size - 22 - 65535);
        const fin = await vista(file.slice(base));
        let p = fin.byteLength - 22;
        while (p >= 0 && (u32(fin, p) !== 0x06054b50 || p + 22 + u16(fin, p + 20) !== fin.byteLength)) p--;
        exigir(p >= 0 && u32(fin, p + 4) === 0);
        const n = u16(fin, p + 10);
        const tam = u32(fin, p + 12), inicio = u32(fin, p + 16);
        exigir(n > 0 && n < 65535 && u16(fin, p + 8) === n && inicio + tam === base + p);
        const dir = await vista(file.slice(inicio, inicio + tam));
        const rutas = Object.create(null);
        let pos = 0;
        for (let i = 0; i < n; i++) {
            exigir(u32(dir, pos) === 0x02014b50 && u16(dir, pos + 34) === 0);
            const flags = u16(dir, pos + 8), method = u16(dir, pos + 10);
            const crc = u32(dir, pos + 16), comprimido = u32(dir, pos + 20), size = u32(dir, pos + 24);
            const largo = u16(dir, pos + 28), local = u32(dir, pos + 42);
            exigir((flags & ~0x080e) === 0 && (method === 8 || (method === 0 && comprimido === size)));
            exigir(size !== 0xffffffff && local + 30 + largo <= inicio && largo > 0);
            const nombre = utf8.decode(new Uint8Array(dir.buffer, pos + 46, largo));
            exigir(!rutas[nombre]);
            pos += 46 + largo + u16(dir, pos + 30) + u16(dir, pos + 32);
            const cab = await vista(file.slice(local, local + 30 + largo));
            exigir(u32(cab, 0) === 0x04034b50 && u16(cab, 6) === flags && u16(cab, 8) === method);
            exigir(u16(cab, 26) === largo && utf8.decode(new Uint8Array(cab.buffer, 30)) === nombre);
            const desde = local + 30 + largo + u16(cab, 28);
            exigir(desde + comprimido <= inicio);
            rutas[nombre] = { blob: file.slice(desde, desde + comprimido), method, size, crc };
        }
        exigir(pos === tam);
        return rutas;
    };

    root.textoZipR17 = async function ({ blob, method, size, crc }) {
        let bytes;
        if (method === 0) {
            exigir(blob.size === size);
            bytes = new Uint8Array(await blob.arrayBuffer());
        } else {
            exigir(method === 8);
            bytes = new Uint8Array(size);
            let usados = 0;
            const lector = blob.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
            try {
                for (;;) {
                    const { done, value } = await lector.read();
                    if (done) break;
                    exigir(usados + value.length <= size);
                    bytes.set(value, usados);
                    usados += value.length;
                }
            } finally {
                await lector.cancel();
            }
            exigir(usados === size);
        }
        exigir(crc32(bytes) === crc);
        return utf8.decode(bytes);
    };
})(globalThis);
