/* =====================================================
   LICHT UND NEBEL: ZEICHNET DAS INTRO MIT WEBGL
   Zwei echte Fotos (Schädel und Gestalt), davor Nebel, der vom Licht angestrahlt wird.
   Gerechnet wird alles auf der Grafikkarte, js/modules/intro.js sagt nur, wo das Licht gerade steht.
===================================================== */

const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

const FRAGMENT = `
precision highp float;
uniform vec2 uRes;      // Fenster in CSS-Pixeln
uniform float uScale;   // Zeichenpunkte je CSS-Pixel
uniform float uTime;
uniform sampler2D uNoise, uSkull, uFigure;
uniform vec4 uSkullBox, uFigureBox; // links, oben, Breite, Höhe
uniform vec2 uSpot;     // Mitte des Lichtkegels
uniform float uRadius, uTorch, uRed, uSwell;

vec3 photo(sampler2D tex, vec4 box, vec2 p) {
    vec2 uv = (p - box.xy) / box.zw;
    vec2 inside = step(vec2(0.), uv) * step(uv, vec2(1.));
    return texture2D(tex, uv).rgb * inside.x * inside.y;
}

void main() {
    vec2 p = vec2(gl_FragCoord.x, uRes.y * uScale - gl_FragCoord.y) / uScale;
    float unit = 1. / 900.;

    // Nebel aus drei Schichten, die sich gegeneinander verschieben
    vec2 q = p * unit;
    float warp = texture2D(uNoise, q * .45 + vec2(uTime * .010, -uTime * .006)).r;
    float a = texture2D(uNoise, q * .8 + vec2(uTime * .028, uTime * .008) + warp * .28).r;
    float b = texture2D(uNoise, q * 1.9 + vec2(-uTime * .035, uTime * .021) + warp * .5).r;
    float fog = smoothstep(.22, .9, a * .68 + b * .32);

    // Lichtkegel: heller Kern, weicher Hof und der Strahl von unten her
    vec2 away = p - uSpot;
    float edge = length(away) / uRadius + (b - .5) * .18;
    float core = 1. - smoothstep(.35, 1.05, edge);
    float halo = exp(-edge * edge * .55);
    vec2 from = vec2(uRes.x * .5 + (uRes.x * .5 - uSpot.x) * .35, uRes.y * 1.12);
    vec2 axis = uSpot - from;
    float along = clamp(dot(p - from, axis) / dot(axis, axis), 0., 1.);
    float wide = mix(uRadius * .22, uRadius * .95, along);
    float beam = exp(-pow(length(p - from - axis * along) / wide, 2.) * 1.6) * (1. - along * .35);
    vec3 warm = vec3(1., .88, .70);

    vec3 color = photo(uSkull, uSkullBox, p) * (core * 1.12 + halo * .10) * (1. - fog * .30);
    color += warm * (fog * (halo * .20 + core * .05) + beam * (.03 + fog * .16));
    color *= uTorch;

    // Rotes Licht hinter der Gestalt: erst ein Schein, dann das ganze Bild
    vec3 figure = photo(uFigure, uFigureBox, p);
    vec2 lamp = uFigureBox.xy + uFigureBox.zw * vec2(.605, .41);
    float reach = uFigureBox.w * mix(.12, 2.1, uSwell);
    float lit = 1. - smoothstep(reach * mix(0., .4, uSwell), reach, length(p - lamp) + (a - .5) * uFigureBox.w * .35 * (1. - uSwell));
    float haze = 1. - uRed * uSwell;
    color += figure * uRed * lit * (1. - fog * .75 * haze);
    color += vec3(.62, .045, .04) * fog * lit * uRed * haze * .55;

    // Feines Korn gegen Farbstufen im Dunkeln
    float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uTime) * 43758.5453) - .5;
    color += grain * .014;
    gl_FragColor = vec4(max(color, vec3(.0275, .0235, .0235)), 1.);
}`;

// Weiches, nahtlos wiederholbares Rauschen: mehrere Raster übereinander, grob bis fein
function makeNoise(size) {
    const sum = new Float32Array(size * size);
    let weight = 1;
    for (let cells = 4; cells <= 64; cells *= 2) {
        const grid = Float32Array.from({ length: cells * cells }, Math.random);
        for (let y = 0; y < size; y++) {
            const gy = (y / size) * cells;
            const y0 = Math.floor(gy);
            const fy = (gy - y0) * (gy - y0) * (3 - 2 * (gy - y0));
            const row0 = y0 * cells;
            const row1 = ((y0 + 1) % cells) * cells;
            for (let x = 0; x < size; x++) {
                const gx = (x / size) * cells;
                const x0 = Math.floor(gx);
                const fx = (gx - x0) * (gx - x0) * (3 - 2 * (gx - x0));
                const x1 = (x0 + 1) % cells;
                const top = grid[row0 + x0] * (1 - fx) + grid[row0 + x1] * fx;
                const low = grid[row1 + x0] * (1 - fx) + grid[row1 + x1] * fx;
                sum[y * size + x] += (top * (1 - fy) + low * fy) * weight;
            }
        }
        weight *= 0.5;
    }
    let min = Infinity;
    let max = -Infinity;
    sum.forEach((v) => {
        min = Math.min(min, v);
        max = Math.max(max, v);
    });
    return Uint8Array.from(sum, (v) => ((v - min) / (max - min)) * 255);
}

// Liefert null, wenn das Gerät kein WebGL kann: dann entfällt das Intro
export function createFog(canvas, skull, figure) {
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
    if (!gl) return null;

    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(([type, source]) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
    });
    gl.bindAttribLocation(program, 0, "p");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const place = (name) => gl.getUniformLocation(program, name);
    const NOISE = 256;
    [["uNoise", null], ["uSkull", skull], ["uFigure", figure]].forEach(([name, image], unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        const wrap = image ? gl.CLAMP_TO_EDGE : gl.REPEAT;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        if (image) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, NOISE, NOISE, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, makeNoise(NOISE));
        gl.uniform1i(place(name), unit);
    });

    const uniforms = Object.fromEntries(
        ["uRes", "uScale", "uTime", "uSkullBox", "uFigureBox", "uSpot", "uRadius", "uTorch", "uRed", "uSwell"].map((name) => [name, place(name)])
    );

    return {
        resize(width, height, scale) {
            canvas.width = Math.round(width * scale);
            canvas.height = Math.round(height * scale);
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.uniform2f(uniforms.uRes, canvas.width / scale, canvas.height / scale);
            gl.uniform1f(uniforms.uScale, scale);
        },
        draw(v) {
            gl.uniform1f(uniforms.uTime, v.time);
            gl.uniform4fv(uniforms.uSkullBox, v.skullBox);
            gl.uniform4fv(uniforms.uFigureBox, v.figureBox);
            gl.uniform2fv(uniforms.uSpot, v.spot);
            gl.uniform1f(uniforms.uRadius, v.radius);
            gl.uniform1f(uniforms.uTorch, v.torch);
            gl.uniform1f(uniforms.uRed, v.red);
            gl.uniform1f(uniforms.uSwell, v.swell);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        release() {
            const lose = gl.getExtension("WEBGL_lose_context");
            if (lose) lose.loseContext();
        }
    };
}
