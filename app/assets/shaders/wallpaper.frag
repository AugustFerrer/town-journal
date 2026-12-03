#version 440

// Bake with qsb --glsl "100 es,120,150" -o wallpaper.frag.qsb wallpaper.frag.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    vec4 tint;
    vec2 coverSize;
    vec2 tileSize;
    vec2 offset;
};
layout(binding = 1) uniform sampler2D patternMask;

void main() {
    vec2 tile = fract((qt_TexCoord0 * coverSize + offset) / tileSize);
    float alpha = texture(patternMask, tile).a * qt_Opacity * 0.23;
    fragColor = vec4(tint.rgb * alpha, alpha);
}
