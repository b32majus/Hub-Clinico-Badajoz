// ART-03 · Ilustración de fondo. Las regiones interactivas pertenecen al mapa articular.
window.Art03Cuerpo = (() => {
    const espejo = dibujo => dibujo + '<g transform="translate(300 0) scale(-1 1)">' + dibujo + '</g>';
    const definiciones = `
      <defs>
        <linearGradient id="acuerpoPiel">
          <stop stop-color="#adc4d4"/><stop offset=".19" stop-color="#dce8f0"/>
          <stop offset=".49" stop-color="#eff5f8"/><stop offset=".76" stop-color="#e1ecf3"/>
          <stop offset="1" stop-color="#aac3d4"/>
        </linearGradient>
        <linearGradient id="acuerpoSombra" x2="0" y2="1">
          <stop stop-color="#577f9f" stop-opacity=".46"/><stop offset="1" stop-color="#7197b0" stop-opacity=".02"/>
        </linearGradient>
        <radialGradient id="acuerpoLuz" cx=".46" cy=".29" r=".75">
          <stop stop-color="#fafcfe"/><stop offset=".58" stop-color="#dae7f0"/>
          <stop offset="1" stop-color="#a8c1d2"/>
        </radialGradient>
        <radialGradient id="acuerpoHalo">
          <stop stop-color="#668aa7" stop-opacity=".25"/><stop offset="1" stop-color="#7797af" stop-opacity="0"/>
        </radialGradient>
      </defs>`;
    const brazo = `
      <path fill="url(#acuerpoPiel)" stroke="#7798ae" stroke-width="1.25" d="
        M100 104 Q73 99 63 119 C56 132 58 147 55 161
        Q48 180 47 197 C45 209 38 218 35 230
        C30 249 27 274 22 291 L14 302 Q8 308 6 318
        Q4 324 8 323 Q11 322 15 314 L13 330
        L11 344 Q11 349 15 346 L20 327 L18 350
        Q18 356 22 352 L26 329 L25 349 Q26 354 29 350
        L32 328 L32 342 Q34 346 36 342 L38 320
        Q38 306 38 297 C43 279 58 253 62 235
        Q64 222 68 209 C76 190 85 168 91 146 L105 122"/>
      <path fill="url(#acuerpoSombra)" d="M92 124 Q86 146 79 150 Q68 165 61 199
        L59 215 Q71 192 78 180 Q87 160 92 124"/>
      <path fill="#84a6bd" opacity=".38" d="M43 213 C35 238 35 260 27 287
        Q49 248 43 213 M60 219 Q48 265 34 289 C41 259 49 252 46 226 Z"/>
      <path fill="#fafdff" opacity=".73" d="M60 150 C59 123 67 110 86 108
        Q70 117 67 135 Z M51 204 Q51 176 64 154 Q61 182 51 204 M33 263 Q35 227 44 221 Z"/>
      <path fill="none" stroke="#7999af" stroke-width=".92" opacity=".77" d="
        M61 150 Q75 147 85 132 M57 155 Q64 164 62 174
        M49 207 Q56 204 63 209 M46 219 Q52 222 57 220
        M41 231 C46 244 37 272 33 282 M29 277 L25 290
        M20 298 Q27 301 36 300 M14 314 Q20 303 27 305
        M20 316 Q25 311 34 311 M21 321 Q28 319 34 322"/>`;
    const pierna = `
      <path fill="url(#acuerpoPiel)" stroke="#7798ae" stroke-width="1.25" d="
        M92 269 C84 297 81 324 86 357 C89 381 95 401 94 418
        C92 429 95 438 94 447 C91 458 84 479 90 504
        Q97 537 96 551 C93 557 96 562 95 567
        Q88 579 73 589 Q66 594 70 597
        Q68 601 76 601 Q79 604 85 602 Q88 605 95 603
        Q102 607 108 603 L118 588 Q122 583 120 574
        L119 565 Q121 561 119 553 Q118 530 125 508
        C132 488 133 474 128 451 C127 444 132 439 130 423
        C128 411 141 379 144 353 Q146 332 150 318 L150 295"/>
      <path fill="url(#acuerpoSombra)" d="M92 284 Q104 302 127 323
        C138 357 121 392 123 416 Q141 376 144 340 L150 315 Z"/>
      <path fill="#7fa2ba" opacity=".35" d="M90 305 C90 359 107 385 104 416
        Q93 379 90 370 C85 351 85 325 90 305 M128 411 Q131 386 137 360
        Q135 390 120 417 Z M93 465 Q85 484 99 529 Q104 503 93 465
        M124 452 Q115 472 115 528 C120 509 138 483 124 452"/>
      <path fill="#fafdff" opacity=".74" d="M97 313 C92 357 110 391 111 401
        Q113 365 97 313 M103 418 Q111 412 120 420 L117 432 Q111 437 105 430 Z
        M105 449 Q99 478 106 529 Q112 466 105 449 M106 562 Q107 573 80 592 Q101 583 112 569 Z"/>
      <path fill="none" stroke="#7195ae" stroke-width="1" opacity=".66" d="
        M94 310 C97 339 116 360 112 400 M131 337 C132 362 121 378 120 397
        Q119 409 127 416 M97 417 Q101 408 99 395
        M101 425 Q102 442 111 442 Q120 441 122 428
        M100 446 Q111 451 122 445 M100 458 C99 483 104 506 103 547
        M117 467 Q108 496 112 517 L113 550 M98 557 Q105 560 116 556
        M101 570 L82 591 M109 574 L96 596 M115 572 L107 594
        M75 601 L80 596 M85 602 L88 598 M95 603 L98 597"/>`;
    const torso = `
      <path fill="url(#acuerpoPiel)" stroke="#799aae" stroke-width="1.25" d="
        M132 71 C134 91 123 93 105 100 L90 104
        C79 117 84 141 90 154 C91 181 106 204 102 225
        Q101 242 97 252 L91 272 Q100 295 136 310 Q143 314 150 317 Q157 314 164 310 Q200 295 209 272 L203 252 Q199 242 198 225
        C194 204 209 181 210 154 C216 141 221 117 210 104
        L195 100 C177 93 166 91 168 71 Z"/>
      <path fill="url(#acuerpoSombra)" d="M132 78 L150 108 L168 78 Z"/>
      <path fill="url(#acuerpoSombra)" opacity=".49" d="M97 251 C120 266 180 266 203 251
        Q183 267 150 303 Q117 267 97 251"/>
      <path fill="#87a9bf" opacity=".65" d="M147 232 Q150 229 153 232 Q150 236 147 232"/>
      ${espejo(`
        <path fill="url(#acuerpoSombra)" d="M88 127 Q92 147 103 153 Q125 165 147 154
          Q134 180 130 207 Q125 190 105 195 Z"/>
        <path fill="#88a8bd" opacity=".38" d="M91 139 C101 163 102 180 114 193
          L121 224 L111 204 Q99 181 91 139 M102 231 Q108 253 136 277
          L94 264 Q101 253 102 231"/>
        <path fill="#fff" opacity=".58" d="M96 112 Q124 103 143 114 L146 118
          Q121 111 96 112 M98 140 Q101 126 116 121 Q143 121 146 152 Q131 133 98 140
          M119 186 L142 171 L143 185 L122 192 Z M128 195 L145 191 L146 225 L137 214 Z"/>
        <path fill="none" stroke="#7396b0" stroke-width="1.15" opacity=".71" d="
          M125 94 Q134 98 142 110 M95 107 C113 102 131 107 143 113
          Q145 115 150 115 M86 117 C101 127 99 150 111 159
          Q130 165 146 157 M96 175 Q111 178 114 187 M119 185 L143 171
          M102 208 Q117 222 117 244 M103 258 Q115 264 122 279"/>`)}
      <path fill="none" stroke="#96b1c6" stroke-width="1" d="M150 123 L150 162 M150 180 L150 222"/>`;
    const cabeza = `
      <path fill="url(#acuerpoLuz)" stroke="#7798ae" stroke-width="1.25" d="
        M150 10 C131 10 119 23 122 46 C115 41 117 55 121 60 L125 61
        Q126 72 135 79 Q144 87 150 86 Q156 87 165 79 Q174 72 175 61
        L179 60 C183 55 185 41 178 46 C181 23 169 10 150 10 Z"/>
      ${espejo(`
        <path fill="url(#acuerpoSombra)" opacity=".58" d="M127 44 Q135 40 146 46 L146 54 L137 56 Z"/>
        <path fill="#fafcff" opacity=".67" d="M126 42 Q128 16 149 15 Q133 20 126 42 M130 56 Q135 53 141 58 L135 60 Z"/>
        <path fill="none" stroke="#6b8da6" stroke-width="1.2" d="M129 45 Q136 41 144 46 M131 50 Q137 47 143 50 Q138 53 131 50"/>
        <circle cx="137.5" cy="50" r="1.45" fill="#66879e"/>`)}
      <path fill="none" stroke="#7899b0" stroke-width="1.05" d="M149 49 L146 61 Q150 64 154 61 M142 70 Q150 68 158 70 M146 73 L154 73"/>`;
    return `<g pointer-events="none" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
      ${definiciones}
      <ellipse cx="150" cy="602" rx="117" ry="12" fill="url(#acuerpoHalo)"/>
      ${espejo(pierna)}${espejo(brazo)}${torso}${cabeza}
    </g>`;
})();
