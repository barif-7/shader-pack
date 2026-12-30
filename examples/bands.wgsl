struct Vertex {
    @builtin(position) position: vec4f,
    @location(0) uv: vec2f,
}

@vertex
fn vs_main(@builtin(vertex_index) index: u32) -> Vertex {
    let corners = array<vec2f, 3>(vec2f(-1, -1), vec2f(3, -1), vec2f(-1, 3));
    let xy = corners[index];
    return Vertex(vec4f(xy, 0, 1), xy * 0.5 + 0.5);
}

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
    let t = uv.x + uv.y;
    let gold = vec3f(1.0, 0.8, 0.4);
    let dusk = mix(vec3f(1.0, 0.29, 0.12), gold, smoothstep(0.0, 1.0, t));
    let sky = mix(dusk, vec3f(0.32, 0.23, 0.72), smoothstep(1.0, 2.0, t));
    let bands = 0.93 + 0.07 * sin(t * 45.0);
    return vec4f(sky * bands, 1.0);
}
