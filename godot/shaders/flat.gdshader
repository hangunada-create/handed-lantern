shader_type spatial;
// 물 빠진 갯벌: 젖은 회갈색 펄에 물결 자국, 군데군데 젖어 번들거리는 자리
uniform vec3 dry : source_color = vec3(0.30, 0.25, 0.21);
uniform vec3 wet : source_color = vec3(0.17, 0.16, 0.16);
uniform vec3 cut : source_color = vec3(0.07, 0.06, 0.06);
varying vec3 wp;
varying vec3 wn;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz); }
void fragment() {
	float top = step(0.5, wn.y);
	float patch = smoothstep(0.42, 0.62, n(wp.xz * 0.35) * 0.65 + n(wp.xz * 1.3) * 0.35);
	float ripple = sin(wp.z * 9.0 + n(wp.xz * 0.8) * 5.0 + wp.x * 1.2) * 0.5 + 0.5;
	vec3 c = mix(dry, wet, patch) * (0.86 + 0.14 * ripple) * (0.9 + 0.2 * n(wp.xz * 6.0));
	// 앞면(단면)은 켜켜이 쌓인 뻘
	float layer = 0.75 + 0.25 * n(vec2(wp.x * 0.6, wp.y * 7.0));
	ALBEDO = mix(cut * layer, c, top);
	ROUGHNESS = mix(1.0, mix(0.88, 0.36, patch), top);
	METALLIC = top * patch * 0.25;
	NORMAL_MAP = vec3(0.5 + (ripple - 0.5) * 0.10 * top, 0.5, 1.0);
}
