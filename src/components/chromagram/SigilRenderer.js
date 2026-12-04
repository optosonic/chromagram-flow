import { COMPOSITE_FRAG, VERT } from "@/components/chromagram/shaders";
import { FIELD_VERT, FIELD_FRAG } from "@/components/chromagram/field-shaders";
import { buildSigilGeometry } from "@/components/chromagram/sigil-geometry";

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
      ["a_width", 1, 5], ["a_color", 3, 6], ["a_seed", 1, 9],
    ].map(([name, count, offset]) => ({ location: gl.getAttribLocation(this.fieldProg.program, name), count, offset }));
    this.compProg = this.build(VERT, COMPOSITE_FRAG, ["u_scene"]);
    this.scene = this.target(EXPORT_SIZE);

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
    gl.disable(gl.BLEND);
    this.fieldAttributes.forEach(({ location }) => gl.disableVertexAttribArray(location));

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.scene.texture);
    this.pass(this.compProg, null, (u) => {
      if (u.u_scene) gl.uniform1i(u.u_scene, 0);
    });
  }

  dispose() {
    const gl = this.gl;
    [this.scene].forEach((t) => {
      if (!t) return;
      gl.deleteTexture(t.texture);
      gl.deleteFramebuffer(t.framebuffer);
    });
    gl.deleteBuffer(this.buffer);
    gl.deleteBuffer(this.fieldBuffer);
    [this.fieldProg, this.compProg].forEach(({ program }) => gl.deleteProgram(program));
  }
}