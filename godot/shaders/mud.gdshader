shader_type spatial;
// 펄 구덩이: 땅보다 짙고 젖어 번들거린다. 표면이 아주 천천히 꿈틀거린다. deep이 1이면 삼키는 펄(더 짙고 검다)
uniform float deep = 0.0;
varying vec3 wp;
varying vec3 wn;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz); }
void fragment() {
	float top = step(0.5, wn.y);
	vec2 q = wp.xz * 0.7 + vec2(TIME * 0.04, TIME * 0.025);
	float a = n(q), b = n(q * 1.7 + 7.0) * 0.7 + n(q * 0.5 + 3.0) * 0.3;
	vec3 c = mix(vec3(0.16, 0.12, 0.10), vec3(0.07, 0.065, 0.07), deep) * (0.8 + 0.4 * a);
	float pool = smoothstep(0.52, 0.72, b); // 고인 물
	ALBEDO = mix(c * 0.7, mix(c, vec3(0.05, 0.08, 0.10), pool * 0.7), top);
	ROUGHNESS = mix(0.9, mix(0.34, 0.12, pool), top);
	METALLIC = top * (0.2 + 0.5 * pool);
	NORMAL_MAP = vec3(0.5 + (a - 0.5) * 0.18 * top, 0.5 + (b - 0.5) * 0.18 * top, 1.0);
}
