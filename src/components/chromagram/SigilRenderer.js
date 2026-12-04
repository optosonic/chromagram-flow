import { BLUR_FRAG, COMPOSITE_FRAG, VERT } from "@/components/chromagram/shaders";
import { FIELD_VERT, FIELD_FRAG } from "@/components/chromagram/field-shaders";
import { buildSigilGeometry } from "@/components/chromagram/sigil-geometry";
import FlowParticles from "@/components/chromagram/FlowParticles";

export const EXPORT_SIZE = 1706;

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
  constructor(canvas) {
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
    this.size = EXPORT_SIZE;
    canvas.width = EXPORT_SIZE;
    canvas.height = EXPORT_SIZE;

    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    this.fieldProg = this.build(FIELD_VERT, FIELD_FRAG, ["u_phase", "u_resolution"]);
    const geometry = buildSigilGeometry();
    this.fieldCount = geometry.length / 11;
    this.fieldBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fieldBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, geometry, gl.STATIC_DRAW);
    this.fieldAttributes = [
      ["a_pos", 2, 0], ["a_normal", 2, 2], ["a_side", 1, 4],
      ["a_width", 1, 5], ["a_color", 3, 6], ["a_seed", 1, 9], ["a_along", 1, 10],
    ].map(([name, count, offset]) => ({ location: gl.getAttribLocation(this.fieldProg.program, name), count, offset }));
    this.blurProg = this.build(VERT, BLUR_FRAG, ["u_tex", "u_step"]);
    this.compProg = this.build(VERT, COMPOSITE_FRAG, ["u_scene", "u_bloom", "u_glow"]);
    this.flow = new FlowParticles(gl, this.build.bind(this));

    this.scene = this.target(EXPORT_SIZE);
    const near = Math.round(EXPORT_SIZE / 2);
    const far = Math.round(EXPORT_SIZE / 8);
    this.blurA = this.target(near);
    this.blurB = this.target(near);
    this.blurC = this.target(far);
    this.blurD = this.target(far);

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

  target(size) {
    const gl = this.gl;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { texture, framebuffer, size };
  }

  pass(prog, target, setup) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.framebuffer : null);
    gl.viewport(0, 0, target ? target.size : this.size, target ? target.size : this.size);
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
        const step = 1.6 / to.size;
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

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.framebuffer);
    gl.viewport(0, 0, this.size, this.size);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.fieldProg.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fieldBuffer);
    this.fieldAttributes.forEach(({ location, count, offset }) => {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, count, gl.FLOAT, false, 44, offset * 4);
    });
    gl.uniform1f(this.fieldProg.uniforms.u_phase, phase);
    gl.uniform1f(this.fieldProg.uniforms.u_resolution, this.size);
    gl.enable(gl.BLEND);
    // Coverage is premultiplied; source-over prevents overlapping reds bleaching white.
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, this.fieldCount);
    this.fieldAttributes.forEach(({ location }) => gl.disableVertexAttribArray(location));
    this.flow.render(phase, this.size);
    gl.disable(gl.BLEND);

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
    });
  }

  dispose() {
    const gl = this.gl;
    [this.scene, this.blurA, this.blurB, this.blurC, this.blurD].forEach((t) => {
      if (!t) return;
      gl.deleteTexture(t.texture);
      gl.deleteFramebuffer(t.framebuffer);
    });
    this.flow.dispose();
    gl.deleteBuffer(this.buffer);
    gl.deleteBuffer(this.fieldBuffer);
    [this.fieldProg, this.blurProg, this.compProg].forEach(({ program }) => gl.deleteProgram(program));
  }
}