struct PS_INPUT {
    float4 pos : SV_POSITION;
    float4 col : COLOR0;
    float2 uv : TEXCOORD0;
};
SamplerState sampler0 : register(s0);
Texture2D texture0 : register(t0);
float4 main(PS_INPUT input) : SV_Target {
    float4 original = input.col * texture0.Sample(sampler0, input.uv);
    bool limb = input.uv.x < -130.0;
    float u = input.uv.x + (limb ? 132.0 : 128.0);
    if (abs(u) > 1.001) return original;
    float h = dot(round(input.col.gb * 255.0), float2(1.0/256.0, 1.0));
    float x = u * (h + 1.7);
    // Reduce taper smoothly for end-on bones. Keep the joint end full.
    float along = clamp(x / max(h, 0.65), -1.0, 1.0);
    float shape = limb ? smoothstep(0.0, 0.95, h) : 0.0;
    float radius = 1.0 + shape * (0.055 - 0.155 * along - 0.085 * along * along);
    float d = length(float2(max(abs(x) - h, 0.0), input.uv.y)) / radius;
    float body = 1.0 - smoothstep(0.51, 1.35, d);
    float diffusion = 1.0 - smoothstep(0.61, 1.50, d);
    float falloff = 0.23 * smoothstep(0.16, 1.30, d) + shape * 0.065 * (along + 1.0);
    float t = lerp(input.col.r, 0.5, falloff);
    return float4(t,t,t,input.col.a * (0.89 * body + 0.11 * diffusion));
}
