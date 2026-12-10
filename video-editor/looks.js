// The looks, drawn by the app itself: for browsers that can't paint the SVG looks on a video.
//
// Chrome paints the looks (the SVG filters near the top of index.html) straight onto the playing video
// and onto the canvas each frame of the new video is drawn on. Safari doesn't: it leaves SVG filters off
// a playing video (WebKit bug 184601, still open in December 2026) and has no filters on a canvas. So
// here the same looks are worked out pixel by pixel on the graphics chip (WebGL). The numbers aren't
// written twice: this file reads them from the same SVG filters in index.html, so a look that changes
// there changes here too. The saved checks compare the two ways, color by color (section N).
//
// It knows the filter steps the looks use, and nothing else:
//   feComponentTransfer (gamma, linear, table), feColorMatrix (matrix, saturate), and the soft glow's
//   ending: feGaussianBlur of a named result, a linear feComponentTransfer, then feBlend "screen".
// A look built from anything else makes readLook() say so, in words, rather than draw it wrong.
//
// Used by app.js: OwnLooks.make(canvas) gives a painter; painter.draw(picture, width, height, look)
// draws "picture" (a video or a canvas) on the canvas with the look. "look" is what app.js's
// lookSettings() gives: { filter: 'milky', css: 'url(#look-milky)', brightness: 0, contrast: 0 }.
(function () {
  'use strict';

  // ---------- Reading a look from its SVG filter ----------

  const number = (node, name, fallback) => {
    const value = node.getAttribute(name);
    return value === null || value === '' ? fallback : Number(value);
  };
  const numbers = (words) => words.trim().split(/[\s,]+/).map(Number);

  // One color channel's step, as a little piece of shader code working on "c" (0 to 1)
  function channelCode(func) {
    const type = func ? func.getAttribute('type') : 'identity';
    if (!func || type === 'identity') return 'c';
    if (type === 'gamma') {
      return glsl(number(func, 'amplitude', 1)) + ' * pow(c, ' + glsl(number(func, 'exponent', 1)) + ') + ' + glsl(number(func, 'offset', 0));
    }
    if (type === 'linear') return glsl(number(func, 'slope', 1)) + ' * c + ' + glsl(number(func, 'intercept', 0));
    if (type === 'table') {
      // Straight lines between the listed values, spread evenly from 0 to 1
      const values = numbers(func.getAttribute('tableValues') || '');
      if (values.length < 2) throw new Error('A table step needs at least two values.');
      const n = values.length - 1;
      let code = glsl(values[n]);
      for (let k = n - 1; k >= 0; k -= 1) {
        const along = '(c - ' + glsl(k / n) + ') * ' + glsl(n);
        code = '(c < ' + glsl((k + 1) / n) + ' ? mix(' + glsl(values[k]) + ', ' + glsl(values[k + 1]) + ', ' + along + ') : ' + code + ')';
      }
      return code;
    }
    throw new Error('A color step of the kind "' + type + '" isn\'t one this app can draw.');
  }

  // A number as shader code: always with a decimal point
  function glsl(value) {
    if (!Number.isFinite(value)) throw new Error('A look has a number that isn\'t a number.');
    const words = String(Math.round(value * 1e6) / 1e6);
    return /[.e]/.test(words) ? words : words + '.0';
  }

  // A feColorMatrix as three rows of four, and the three added numbers
  function matrixOf(node) {
    const type = node.getAttribute('type') || 'matrix';
    if (type === 'saturate') {
      const s = number(node, 'values', 1);
      return {
        rows: [
          [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s],
          [0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s],
          [0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s],
        ],
        add: [0, 0, 0],
      };
    }
    if (type === 'matrix') {
      const v = numbers(node.getAttribute('values') || '');
      if (v.length !== 20) throw new Error('A color matrix needs 20 numbers.');
      // The fourth column is for see-through pictures: a video has none, so it counts as 1 and joins the added numbers
      if (v[15] !== 0 || v[16] !== 0 || v[17] !== 0 || v[18] !== 1 || v[19] !== 0) {
        throw new Error('A color matrix that changes how see-through the picture is isn\'t one this app can draw.');
      }
      return {
        rows: [[v[0], v[1], v[2]], [v[5], v[6], v[7]], [v[10], v[11], v[12]]],
        add: [v[3] + v[4], v[8] + v[9], v[13] + v[14]],
      };
    }
    throw new Error('A color matrix of the kind "' + type + '" isn\'t one this app can draw.');
  }

  function matrixCode(matrix) {
    const row = (i) => 'dot(color, vec3(' + matrix.rows[i].map(glsl).join(', ') + ')) + ' + glsl(matrix.add[i]);
    return '  color = clamp(vec3(' + row(0) + ', ' + row(1) + ', ' + row(2) + '), 0.0, 1.0);\n';
  }

  function transferCode(node) {
    const func = (channel) => node.querySelector('feFunc' + channel);
    let code = '';
    ['R', 'G', 'B'].forEach((channel, i) => {
      const part = 'rgb'[i];
      code += '  c = color.' + part + '; color.' + part + ' = clamp(' + channelCode(func(channel)) + ', 0.0, 1.0);\n';
    });
    return code;
  }

  // Reads one look: the shader code for its color steps, and its glow (if it has one)
  function readLook(filterNode) {
    let code = '';
    let glow = null;
    const steps = [...filterNode.children];
    for (let i = 0; i < steps.length; i += 1) {
      const node = steps[i];
      const kind = node.localName;
      if (kind === 'feComponentTransfer') code += transferCode(node);
      else if (kind === 'feColorMatrix') code += matrixCode(matrixOf(node));
      else if (kind === 'feGaussianBlur') {
        // The soft glow's ending: a blurred copy of the picture so far, made dimmer, then laid over the
        // picture so far the way two slide projectors add light on one screen ("screen")
        const base = steps[i - 1] && steps[i - 1].getAttribute('result');
        const dim = steps[i + 1];
        const blend = steps[i + 2];
        const fits = base && node.getAttribute('in') === base && i + 3 === steps.length &&
          dim && dim.localName === 'feComponentTransfer' && dim.getAttribute('result') &&
          blend && blend.localName === 'feBlend' && blend.getAttribute('mode') === 'screen' &&
          blend.getAttribute('in') === base && blend.getAttribute('in2') === dim.getAttribute('result');
        if (!fits) throw new Error('A blur that isn\'t the soft glow\'s ending isn\'t one this app can draw.');
        const strength = ['R', 'G', 'B'].map((channel) => {
          const func = dim.querySelector('feFunc' + channel);
          if (!func || func.getAttribute('type') !== 'linear' || number(func, 'intercept', 0) !== 0) {
            throw new Error('The glow\'s dimming step must be a plain "linear" one.');
          }
          return number(func, 'slope', 1);
        });
        // data-glow is the blur's size as a share of the picture's width (app.js, setGlowFor)
        const share = number(node, 'data-glow', NaN);
        if (!Number.isFinite(share)) throw new Error('The glow\'s blur needs its data-glow number.');
        glow = { share, strength };
        break;
      } else throw new Error('A filter step of the kind "' + kind + '" isn\'t one this app can draw.');
    }
    return { code, glow };
  }

  // The steps of a whole look, from app.js's settings: the SVG look (or black and white), then the lighting
  function planFor(look) {
    let code = '';
    let glow = null;
    const reference = /^url\(["']?#([^"')]+)["']?\)$/.exec(look.css || '');
    if (reference) {
      const node = document.getElementById(reference[1]);
      if (!node) throw new Error('The look "' + reference[1] + '" isn\'t in the page.');
      ({ code, glow } = readLook(node));
    } else if (look.css === 'grayscale(1)') {
      // The CSS filter's own numbers (the Filter Effects spec)
      const gray = [0.2126, 0.7152, 0.0722];
      code = matrixCode({ rows: [gray, gray, gray], add: [0, 0, 0] });
    } else if (look.css) {
      throw new Error('The look "' + look.css + '" isn\'t one this app can draw.');
    }
    // The lighting, as the CSS filters brightness() and contrast() do it
    let after = '';
    if (look.brightness) after += '  color = clamp(color * ' + glsl(1 + look.brightness / 100) + ', 0.0, 1.0);\n';
    if (look.contrast) {
      const amount = 1 + look.contrast / 100;
      after += '  color = clamp(color * ' + glsl(amount) + ' + ' + glsl(0.5 - 0.5 * amount) + ', 0.0, 1.0);\n';
    }
    return { code, glow, after };
  }

  // ---------- Drawing ----------

  const CORNERS = 'attribute vec2 corner;\nvarying vec2 where;\nvoid main() {\n  where = corner * 0.5 + 0.5;\n  gl_Position = vec4(corner, 0.0, 1.0);\n}\n';
  const HEAD = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
    'varying vec2 where;\nuniform sampler2D picture;\n';

  // The picture with its color steps (and the lighting, when there's no glow to add first)
  const colorShader = (steps) => HEAD + 'void main() {\n  vec3 color = texture2D(picture, where).rgb;\n  float c;\n' + steps +
    '  gl_FragColor = vec4(color, 1.0);\n}\n';

  // One pass of the blur, across or down: a bell curve 3 sizes wide each way. Past the picture's edge
  // there is nothing (as in the SVG filter), so the glow fades toward the edges.
  const TAPS = 30;
  const blurShader = HEAD + 'uniform vec2 stride;\nuniform float size;\nvoid main() {\n  vec3 sum = vec3(0.0);\n  float total = 0.0;\n' +
    '  for (int i = -' + TAPS + '; i <= ' + TAPS + '; i++) {\n    float away = float(i);\n    vec2 at = where + stride * away;\n' +
    '    float weight = exp(-0.5 * away * away / (size * size));\n    total += weight;\n' +
    '    if (at.x >= 0.0 && at.x <= 1.0 && at.y >= 0.0 && at.y <= 1.0) sum += texture2D(picture, at).rgb * weight;\n  }\n' +
    '  gl_FragColor = vec4(sum / total, 1.0);\n}\n';

  // The glow laid over the picture ("screen"), then the lighting
  const glowShader = (strength, after) => HEAD + 'uniform sampler2D blurred;\nvoid main() {\n' +
    '  vec3 color = texture2D(picture, where).rgb;\n  vec3 glow = texture2D(blurred, where).rgb * vec3(' + strength.map(glsl).join(', ') + ');\n' +
    '  color = clamp(color + glow - color * glow, 0.0, 1.0);\n' + after + '  gl_FragColor = vec4(color, 1.0);\n}\n';

  function make(canvas) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false });
    if (!gl) return null;

    const square = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, square);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const programs = new Map(); // shader code → its program, so each look is built once
    function program(code) {
      if (programs.has(code)) return programs.get(code);
      const build = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error('A look didn\'t build: ' + gl.getShaderInfoLog(shader));
        return shader;
      };
      const made = gl.createProgram();
      gl.attachShader(made, build(gl.VERTEX_SHADER, CORNERS));
      gl.attachShader(made, build(gl.FRAGMENT_SHADER, code));
      gl.bindAttribLocation(made, 0, 'corner');
      gl.linkProgram(made);
      if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error('A look didn\'t build: ' + gl.getProgramInfoLog(made));
      programs.set(code, made);
      return made;
    }

    const texture = () => {
      const made = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, made);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return made;
    };
    const source = texture();

    // Three spare pictures the size of the canvas, for the glow: the picture so far, its blur across,
    // and its blur across and down
    const spare = [0, 1, 2].map(() => ({ texture: texture(), frame: gl.createFramebuffer(), width: 0, height: 0 }));
    function into(target, width, height) {
      if (!target) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); return; }
      gl.bindTexture(gl.TEXTURE_2D, target.texture);
      if (target.width !== width || target.height !== height) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        target.width = width;
        target.height = height;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
    }

    function pass(code, textures, numbersFor) {
      const made = program(code);
      gl.useProgram(made);
      textures.forEach(([name, what], unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, what);
        gl.uniform1i(gl.getUniformLocation(made, name), unit);
      });
      if (numbersFor) numbersFor(made);
      gl.bindBuffer(gl.ARRAY_BUFFER, square);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    let copy = null; // a plain canvas, only for a picture the graphics chip won't take as it is
    // Draws "picture" (a video or a canvas) on the canvas, "width" by "height" pixels, with the look
    function draw(picture, width, height, look) {
      const plan = planFor(look);
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, source);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); // pictures start at the top, the graphics chip at the bottom
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      } catch (error) {
        // A kind of picture this browser's graphics chip won't take as it is: copy it onto a plain canvas first
        if (!copy) copy = document.createElement('canvas');
        copy.width = width;
        copy.height = height;
        copy.getContext('2d').drawImage(picture, 0, 0, width, height);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, copy);
      }
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      if (!plan.glow) {
        into(null);
        pass(colorShader(plan.code + plan.after), [['picture', source]]);
        return;
      }
      // The soft glow: the picture so far, its blur across, its blur down, then the two together
      const size = Math.max(0.5, plan.glow.share * width); // the blur's size in pixels, as setGlowFor() has it
      const reach = Math.max(1, (3 * size) / TAPS);        // pixels between two samples of the blur
      into(spare[0], width, height);
      pass(colorShader(plan.code), [['picture', source]]);
      const blur = (from, stride) => pass(blurShader, [['picture', from]], (made) => {
        gl.uniform2f(gl.getUniformLocation(made, 'stride'), stride[0], stride[1]);
        gl.uniform1f(gl.getUniformLocation(made, 'size'), size / reach);
      });
      into(spare[1], width, height);
      blur(spare[0].texture, [reach / width, 0]);
      into(spare[2], width, height);
      blur(spare[1].texture, [0, reach / height]);
      into(null);
      pass(glowShader(plan.glow.strength, plan.after), [['picture', spare[0].texture], ['blurred', spare[2].texture]]);
    }

    return { draw, lost: () => gl.isContextLost() };
  }

  // Whether this browser needs the looks drawn this way: Safari (and every browser on an iPhone, which
  // are all Safari inside), or any browser without filters on a canvas
  function needed() {
    const apple = /apple/i.test(navigator.vendor || '');
    const canvasFilters = typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype;
    return apple || !canvasFilters;
  }

  window.OwnLooks = { make, needed, planFor };
})();
