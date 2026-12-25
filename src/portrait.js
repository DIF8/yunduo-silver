const YunduoPortrait = (() => {
  const W = 1440, H = 810, X = 940, Y = 184, EW = 424, EH = 268;
  const bytes = W * H * 4, patch = EW * EH * 4, size = 4 + bytes + 14 * patch;
  async function unpack(blob) {
    const stream = blob.stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const reader = stream.getReader();
    const data = new Uint8Array(size);
    let used = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (used + value.length > size) {
        await reader.cancel();
        throw Error('Oversized Yunduo.dat');
      }
      data.set(value, used);
      used += value.length;
    }
    if (used !== size || new DataView(data.buffer).getUint32(0, true) !== 0x59444f31)
      throw Error('Invalid Yunduo.dat');
    const base = data.subarray(4, 4 + bytes);
    const open = new Uint8Array(patch);
    for (let y = 0; y < EH; y++) {
      const p = 4 * ((Y + y) * W + X);
      open.set(base.subarray(p, p + EW * 4), y * EW * 4);
    }
    const poses = [open];
    for (let i = 0; i < 14; i++)
      poses.push(data.subarray(4 + bytes + i * patch, 4 + bytes + (i + 1) * patch));
    return { base, poses };
  }

  function canvas() {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    return c;
  }

  // Software fallback retains the painted blink frames, without continuous resampling.
  function flat({ base, poses }) {
    const node = canvas(), ctx = node.getContext('2d');
    function convert(buf, w, h) {
      const im = ctx.createImageData(w, h);
      for (let i = 0; i < buf.length; i += 4) {
        const a = buf[i+3];
        if (!a) continue;
        im.data[i] = buf[i+2] * 255 / a;
        im.data[i+1] = buf[i+1] * 255 / a;
        im.data[i+2] = buf[i] * 255 / a;
        im.data[i+3] = a;
      }
      return im;
    }
    ctx.putImageData(convert(base, W, H), 0, 0);
    const eyes = poses.map(p => convert(p, EW, EH));
    let last = 0;
    return { node, draw(age) {
      const next = YunduoMotion.eyelid(age);
      if (last !== next) ctx.putImageData(eyes[next], X, Y);
      last = next;
    }, dispose() { node.width = 0; } };
  }

  function animated({ base, poses }) {
    const node = canvas();
    const gl = node.getContext('webgl2', {
      antialias: false, depth: false, premultipliedAlpha: true, preserveDrawingBuffer: true
    });
    if (!gl) throw Error('WebGL2 unavailable');
    const program = gl.createProgram();
    function shader(type, source) {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
      gl.deleteShader(s);
    }
    shader(gl.VERTEX_SHADER, [
      '#version 300 es',
      'layout(location=0) in vec4 wind;',
      'uniform float t, strength;',
      'out vec2 uv;',
      'void main() {',
      '  vec2 xy = vec2(gl_VertexID % 91, gl_VertexID / 91) * 16.;',
      '  vec2 size = vec2(1440., 810.);',
      '  gl_Position = vec4((xy/size*2.-1.)*vec2(1.,-1.), 0., 1.);',
      '  float p = wind.z;',
      '  float breath = .70*sin(2.*t-p)+.29*sin(3.*t-.74*p+.57)+.13*sin(5.*t-1.93*p);',
      '  float flutter = sin(4.*t-p*2.25+.3);',
      '  vec2 shift = vec2(wind.x*breath+wind.w*flutter, wind.y*(.82*cos(2.*t-p*1.25)+.29*flutter));',
      '  uv = (xy + strength*shift)/size;',
      '}'
    ].join('\n'));
    shader(gl.FRAGMENT_SHADER, [
      '#version 300 es',
      'precision highp float;',
      'uniform sampler2D painting;',
      'in vec2 uv;',
      'out vec4 color;',
      'void main() { color = texture(painting, uv).bgra; }'
    ].join('\n'));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const time = gl.getUniformLocation(program, 't');
    const strength = gl.getUniformLocation(program, 'strength');
    const vertices = [], indices = [];
    for (let y = 0; y <= 51; y++) for (let x = 0; x <= 90; x++) {
      vertices.push(...YunduoMotion.wind(x*16/1.44, y*16/1.44));
      if (x < 90 && y < 51) {
        const i = y * 91 + x;
        indices.push(i, i+1, i+91, i+91, i+1, i+92);
      }
    }
    const grid = gl.createBuffer(), triangles = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, grid);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangles);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, base);
    let last = 0;
    return { node, draw(age) {
      if (gl.isContextLost()) throw Error('Context lost');
      const next = YunduoMotion.eyelid(age);
      if (next !== last) {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, X, Y, EW, EH, gl.RGBA, gl.UNSIGNED_BYTE, poses[next]);
        last = next;
      }
      gl.uniform1f(time, 2 * Math.PI * (age % 12) / 12);
      gl.uniform1f(strength, YunduoMotion.ease(0, 1.1, age));
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    }, dispose() {
      gl.deleteTexture(texture);
      gl.deleteBuffer(grid);
      gl.deleteBuffer(triangles);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } };
  }

  async function create(blob, still) {
    const data = await unpack(blob);
    if (!still) {
      try { return animated(data); } catch { /* Fall back on low-power devices. */ }
    }
    return flat(data);
  }
  return { create, unpack };
})();
