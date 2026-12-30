struct PS_INPUT {
    float4 pos : SV_POSITION;
    float4 col : COLOR0;
    float2 uv : TEXCOORD0;
};
SamplerState sampler0 : register(s0);
Texture2D texture0 : register(t0);
float4 main(PS_INPUT input) : SV_Target {
    float4 original = input.col * texture0.Sample(sampler0, input.uv);
    if (abs(input.uv.x + 128.0) > 1.001) return original;
    float h = dot(round(input.col.gb * 255.0), float2(1.0/256.0, 1.0));
    float x = abs(input.uv.x + 128.0) * (h + 1.7);
    float d = length(float2(max(x - h, 0.0), input.uv.y));
    float core = 1.0 - smoothstep(0.62, 1.31, d);
    float glow = 1.0 - smoothstep(0.82, 1.7, d);
    float t = lerp(input.col.r, 0.5, 0.18 * smoothstep(0.32, 1.32, d));
    return float4(t,t,t,input.col.a * (0.94 * core + 0.06 * glow));
}
