import { buildAngularSweep } from "@/components/chromagram/angular-sweep-geometry";
import { SLAT_VERT, SLAT_SCENE_FRAG } from "@/components/chromagram/slat-shaders";

export default class AngularSweep {
  constructor(renderer) {
    this.gl = renderer.gl;
    this.program = renderer.build(SLAT_VERT, SLAT_SCENE_FRAG, ["u_aspect", "u_pixel", "u_phase"]);
    this.buffer = this.gl.createBuffer();
    this.local = this.gl.getAttribLocation(this.program.program, "a_local");
    this.light = this.gl.getAttribLocation(this.program.program, "a_light");
    this.diffusion = 0.12;
    this.detail = 1;
  }

  render(phase, width, height) {
    const gl = this.gl;
    const { vertices, fit } = buildAngularSweep(phase);
    gl.useProgram(this.program.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(this.local);
    gl.vertexAttribPointer(this.local, 2, gl.FLOAT, false, 24, 12);
    gl.enableVertexAttribArray(this.light);
    gl.vertexAttribPointer(this.light, 1, gl.FLOAT, false, 24, 20);
    gl.uniform1f(this.program.uniforms.u_aspect, width / height);
    gl.uniform1f(this.program.uniforms.u_pixel, 2 / (height * fit));
    gl.uniform1f(this.program.uniforms.u_phase, phase);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 6);
    gl.disable(gl.BLEND);
    gl.disableVertexAttribArray(this.local);
    gl.disableVertexAttribArray(this.light);
  }

  dispose() {
    this.gl.deleteBuffer(this.buffer);
    this.gl.deleteProgram(this.program.program);
  }
}