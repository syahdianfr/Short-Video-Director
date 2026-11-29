// Camera motion blur with a real shutter (180 deg at 30 fps = the frame's middle half), as one deterministic gather.
// Each pixel is put back into the world from the depth buffer, projected with the camera at the shutter's open and
// close times, and the frame is averaged along that screen path in linear light (before tone mapping). Holds give a
// zero path and the pass returns the input untouched, so a settled camera repeats its frame exactly.
// The method follows the operator notes in the onetake skill (shutter blur sized by how far the frame travels);
// the code is written here for this project. Moving character cards get no extra blur of their own.
import { Effect, EffectAttribute, BlendFunction } from "postprocessing";
import { Matrix4, Uniform } from "three";

const frag = /* glsl */ `
uniform mat4 uInvProj;   // current camera: clip -> view
uniform mat4 uCamWorld;  // current camera: view -> world
uniform mat4 uVP0;       // camera at shutter open: world -> clip
uniform mat4 uVP1;       // camera at shutter close
uniform float uMaxPx;    // longest blur, px at 1080x1920
uniform float uOn;

vec2 toUv(mat4 vp, vec3 w) { vec4 c = vp * vec4(w, 1.0); return c.xy / max(c.w, 1e-4) * 0.5 + 0.5; }

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  if (uOn < 0.5) { outputColor = inputColor; return; }
  vec4 ndc = vec4(uv * 2.0 - 1.0, min(depth, 0.99999) * 2.0 - 1.0, 1.0);
  vec4 v = uInvProj * ndc; v /= v.w;
  vec3 w = (uCamWorld * v).xyz;
  vec2 d = toUv(uVP1, w) - toUv(uVP0, w);                      // the path this point draws while the shutter is open
  float s = resolution.y / 1920.0;
  vec2 px = d * resolution;
  float len = length(px), cap = uMaxPx * s;
  if (len > cap) { d *= cap / len; len = cap; }
  if (len < 0.75) { outputColor = inputColor; return; }
  vec3 acc = vec3(0.0); float n = 0.0;
  for (int i = 0; i < TAPS; i++) {
    float k = (float(i) + 0.5) / float(TAPS) - 0.5;            // -0.5 .. 0.5 across the open shutter
    acc += texture2D(inputBuffer, uv + d * k).rgb; n += 1.0;
  }
  outputColor = vec4(acc / n, inputColor.a);
}`;

export class CameraMotionBlur extends Effect {
  constructor({ taps = 16, maxPx = 90 }: { taps?: number; maxPx?: number } = {}) {
    super("CameraMotionBlur", frag, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.DEPTH | EffectAttribute.CONVOLUTION,
      defines: new Map([["TAPS", String(taps)]]),
      uniforms: new Map<string, Uniform>([
        ["uInvProj", new Uniform(new Matrix4())], ["uCamWorld", new Uniform(new Matrix4())],
        ["uVP0", new Uniform(new Matrix4())], ["uVP1", new Uniform(new Matrix4())],
        ["uMaxPx", new Uniform(maxPx)], ["uOn", new Uniform(0)],
      ]),
    });
  }
  set(on: boolean, invProj?: Matrix4, camWorld?: Matrix4, vp0?: Matrix4, vp1?: Matrix4) {
    const u = this.uniforms;
    u.get("uOn")!.value = on ? 1 : 0;
    if (!on) return;
    (u.get("uInvProj")!.value as Matrix4).copy(invProj!); (u.get("uCamWorld")!.value as Matrix4).copy(camWorld!);
    (u.get("uVP0")!.value as Matrix4).copy(vp0!); (u.get("uVP1")!.value as Matrix4).copy(vp1!);
  }
}
