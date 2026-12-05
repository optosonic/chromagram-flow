import { buildAngularSweep } from "@/components/chromagram/angular-sweep-geometry";
import { SLAT_VERT, SLAT_SCENE_FRAG } from "@/components/chromagram/slat-shaders";

// name, component count, float offset within one vertex
const ATTRIBUTES = [["a_local", 2, 3], ["a_light", 1, 5], ["a_half", 2, 6], ["a_fade", 1, 8]];

export default class AngularSweep {
  constructor(renderer) {
    this.gl = renderer.gl;
    this.program = renderer.build(SLAT_VERT, SLAT_SCENE_FRAG, ["u_aspect", "u_pixel", "u_phase"]);
    this.buffer = this.gl.createBuffer();
    this.attributes = ATTRIBUTES.map(([name, size, offset]) => ({
      location: this.gl.getAttribLocation(this.program.program, name),
      size,
      offset,
    }));
    this.diffusion = 0.12;
    this.detail = 1;
  }

  render(phase, width, height) {
    const gl = this.gl;
    const { vertices, fit, floats } = buildAngularSweep(phase);
    const stride = floats * 4;
    gl.useProgram(this.program.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    this.attributes.forEach(({ location, size, offset }) => {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset * 4);
    });
    gl.uniform1f(this.program.uniforms.u_aspect, width / height);
    gl.uniform1f(this.program.uniforms.u_pixel, 2 / (height * fit));
    gl.uniform1f(this.program.uniforms.u_phase, phase);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / floats);
    gl.disable(gl.BLEND);
    this.attributes.forEach(({ location }) => gl.disableVertexAttribArray(location));
  }

  dispose() {
    this.gl.deleteBuffer(this.buffer);
    this.gl.deleteProgram(this.program.program);
  }
}