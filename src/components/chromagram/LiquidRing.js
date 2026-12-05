import { buildLiquidRingMesh } from "@/components/chromagram/liquid-ring-geometry";
import { RING_VERT, RING_SCENE_FRAG } from "@/components/chromagram/ring-shaders";

export default class LiquidRing {
  constructor(renderer) {
    const gl = renderer.gl;
    this.gl = gl;
    this.program = renderer.build(RING_VERT, RING_SCENE_FRAG, ["u_phase", "u_aspect"]);
    const { vertices, indices } = buildLiquidRingMesh();
    this.vertices = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertices);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    this.indices = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    this.count = indices.length;
    this.diffusion = 0.18;
    this.detail = 1;
  }

  render(phase, width, height) {
    const gl = this.gl;
    gl.useProgram(this.program.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertices);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indices);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(this.program.uniforms.u_phase, phase);
    gl.uniform1f(this.program.uniforms.u_aspect, width / height);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    gl.disable(gl.BLEND);
  }

  dispose() {
    this.gl.deleteBuffer(this.vertices);
    this.gl.deleteBuffer(this.indices);
    this.gl.deleteProgram(this.program.program);
  }
}