import { BLUR_FRAG, COMPOSITE_FRAG, SCENE_FRAG, VERT } from "@/components/chromagram/shaders";

export const EXPORT_SIZE = 1706;
// The wide master is the square master plus one square of bleed on each side.
export const WIDE_WIDTH = EXPORT_SIZE * 2;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error("Shader compile failed: " + log);
  }
  return shader;
}

export default class SigilRenderer {
  constructor(canvas, { wide = false, fragment = SCENE_FRAG, geometry = null, diffusion = 1, detail = 0, width = null, background = [5 / 255, 1 / 255, 1 / 255] } = {}) {
    this.diffusion = diffusion;
    this.detail = detail;
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) throw new Error("WebGL is not available in this browser.");

    this.gl = gl;
    this.canvas = canvas;
    this.wide = wide;
    this.background = background;
    this.width = width ?? (wide ? WIDE_WIDTH : EXPORT_SIZE);
    this.height = EXPORT_SIZE;
    if (this.width > gl.getParameter(gl.MAX_TEXTURE_SIZE)) {
      throw new Error(`This device cannot render a ${this.width} px wide canvas.`);
    }
    canvas.width = this.width;
    canvas.height = this.height;

    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    this.sceneProg = geometry ? null : this.build(VERT, fragment, ["u_phase", "u_aspect", "u_wide"]);
    this.geometry = geometry ? new geometry(this) : null;
    this.blurProg = this.build(VERT, BLUR_FRAG, ["u_tex", "u_step"]);
    this.compProg = this.build(VERT, COMPOSITE_FRAG, ["u_scene", "u_bloom", "u_glow", "u_texel", "u_bg", "u_diffusion", "u_detail"]);

    this.scene = this.target(this.width, this.height);
    const near = { w: Math.round(this.width / 4), h: Math.round(this.height / 4) };
    const far = { w: Math.round(this.width / 16), h: Math.round(this.height / 16) };
    this.blurA = this.target(near.w, near.h);
    this.blurB = this.target(near.w, near.h);
    this.blurC = this.target(far.w, far.h);
    this.blurD = this.target(far.w, far.h);

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
  }

  build(vertex, fragment, names) {
    const gl = this.gl;
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment));
    gl.bindAttribLocation(program, 0, "a_pos");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error("Program link failed: " + gl.getProgramInfoLog(program));
    }
    const uniforms = {};
    names.forEach((name) => {
      uniforms[name] = gl.getUniformLocation(program, name);
    });
    return { program, uniforms };
  }

  target(w, h) {
    const gl = this.gl;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { texture, framebuffer, w, h };
  }

  pass(prog, target, setup) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.framebuffer : null);
    gl.viewport(0, 0, target ? target.w : this.width, target ? target.h : this.height);
    gl.useProgram(prog.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    if (setup) setup(prog.uniforms);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  blur(from, to, horizontal) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, from.texture);
    this.pass(this.blurProg, to, (u) => {
      if (u.u_tex) gl.uniform1i(u.u_tex, 0);
      if (u.u_step) {
        const step = 1.7 / (horizontal ? to.w : to.h);
        gl.uniform2f(u.u_step, horizontal ? step : 0, horizontal ? 0 : step);
      }
    });
  }

  render(time, duration = 8) {
    const gl = this.gl;
    const span = duration > 0 ? duration : 1;
    // Normalised 0..2π phase: the last frame and the looped first frame
    // evaluate the identical shader state, so the wrap has no seam.
    const phase = ((((time % span) + span) % span) / span) * Math.PI * 2;

    if (this.geometry) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.framebuffer);
      gl.viewport(0, 0, this.width, this.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      this.geometry.render(phase, this.width, this.height);
    } else {
      this.pass(this.sceneProg, this.scene, (u) => {
        if (u.u_phase) gl.uniform1f(u.u_phase, phase);
        if (u.u_aspect) gl.uniform1f(u.u_aspect, this.width / this.height);
        if (u.u_wide) gl.uniform1f(u.u_wide, this.wide ? 1 : 0);
      });
    }

    this.blur(this.scene, this.blurA, true);
    this.blur(this.blurA, this.blurB, false);
    this.blur(this.blurB, this.blurC, true);
    this.blur(this.blurC, this.blurD, false);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.scene.texture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.blurB.texture);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.blurD.texture);

    this.pass(this.compProg, null, (u) => {
      if (u.u_scene) gl.uniform1i(u.u_scene, 0);
      if (u.u_bloom) gl.uniform1i(u.u_bloom, 1);
      if (u.u_glow) gl.uniform1i(u.u_glow, 2);
      if (u.u_texel) gl.uniform2f(u.u_texel, 2.2 / this.width, 2.2 / this.height);
      if (u.u_bg) gl.uniform3f(u.u_bg, this.background[0], this.background[1], this.background[2]);
      if (u.u_diffusion) gl.uniform1f(u.u_diffusion, this.geometry?.diffusion ?? this.diffusion);
      if (u.u_detail) gl.uniform1f(u.u_detail, this.geometry?.detail ?? this.detail);
    });
  }

  dispose() {
    const gl = this.gl;
    [this.scene, this.blurA, this.blurB, this.blurC, this.blurD].forEach((t) => {
      if (!t) return;
      gl.deleteTexture(t.texture);
      gl.deleteFramebuffer(t.framebuffer);
    });
    gl.deleteBuffer(this.buffer);
    this.geometry?.dispose();
    [this.sceneProg, this.blurProg, this.compProg].filter(Boolean).forEach(({ program }) => gl.deleteProgram(program));
  }
}