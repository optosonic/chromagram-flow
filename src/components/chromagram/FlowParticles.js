import { SIGIL_RINGS } from "@/components/chromagram/sigil-geometry";
import { REFERENCE_BANDS, SIGIL_COLORS } from "@/components/chromagram/reference-palette";
import { FLOW_VERT, FLOW_FRAG } from "@/components/chromagram/flow-particle-shaders";

const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

export default class FlowParticles {
  constructor(gl, build) {
    this.gl = gl;
    this.prog = build(FLOW_VERT, FLOW_FRAG, ["u_phase", "u_resolution"]);
    const vertices = [];
    const trail = (radius, seed, offset, direction, color) => {
      for (let i = 23; i >= 0; i--) vertices.push(radius, seed, offset, direction, i / 24, ...color);
    };
    SIGIL_RINGS.forEach(([radius], i) => {
      const heads = radius > 0.43 ? 2 : 1;
      for (let head = 0; head < heads; head++) {
        trail(radius, i + 3, hash(i + 71) + head / heads, i % 2 ? -1 : 1,
          REFERENCE_BANDS[i % REFERENCE_BANDS.length]);
      }
    });
    for (let j = 0; j < 19; j++) {
      const color = j % 6 === 0 ? SIGIL_COLORS.white
        : j % 3 === 0 ? SIGIL_COLORS.cream : SIGIL_COLORS.deepRed;
      trail(0.365 + j * 0.003, 60 + j, hash(j + 111), j % 2 ? -1 : 1, color);
    }
    this.count = vertices.length / 8;
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    this.attributes = [["a_route", 4, 0], ["a_tail", 1, 4], ["a_color", 3, 5]]
      .map(([name, count, offset]) => ({ location: gl.getAttribLocation(this.prog.program, name), count, offset }));
  }

  render(phase, resolution) {
    const gl = this.gl;
    gl.useProgram(this.prog.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    this.attributes.forEach(({ location, count, offset }) => {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, count, gl.FLOAT, false, 32, offset * 4);
    });
    gl.uniform1f(this.prog.uniforms.u_phase, phase);
    gl.uniform1f(this.prog.uniforms.u_resolution, resolution);
    gl.drawArrays(gl.POINTS, 0, this.count);
    this.attributes.forEach(({ location }) => gl.disableVertexAttribArray(location));
  }

  dispose() {
    this.gl.deleteBuffer(this.buffer);
    this.gl.deleteProgram(this.prog.program);
  }
}