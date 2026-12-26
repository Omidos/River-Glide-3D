shader_type spatial;
render_mode cull_disabled;
varying vec3 world_pos;
uniform vec3 deep_color : source_color = vec3(0.028,0.19,0.27);
uniform vec3 shallow_color : source_color = vec3(0.13,0.43,0.48);
void vertex() { world_pos = (MODEL_MATRIX * vec4(VERTEX,1.0)).xyz; }
void fragment() {
 vec2 p = world_pos.xz;
 float t = TIME*0.9;
 float w1 = sin(p.x*0.23 + p.y*0.11 + t);
 float w2 = sin(p.x*0.41 - p.y*0.31 - t*1.3);
 float w3 = sin(p.x*0.92 + p.y*0.51 + t*1.7);
 vec3 n = normalize(vec3(0.12*w1+0.07*w3,1.0,0.13*w2+0.04*w3));
 NORMAL = normalize((VIEW_MATRIX * vec4(n,0.0)).xyz);
 float fresnel=pow(1.0-clamp(dot(normalize(VIEW),NORMAL),0.0,1.0),3.0);
 ALBEDO=mix(mix(deep_color,shallow_color,0.34+0.14*w1+0.09*w2),vec3(0.52,0.68,0.78),fresnel*0.74);
 ROUGHNESS=0.24; METALLIC=0.33;
}
