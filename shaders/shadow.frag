#version 330 core

in vec2 vTexCoord;
uniform sampler2D uTexture;
uniform int uUseTexture;

void main(void) {
    // transparent parts of the leaves cast no shadow
    if (uUseTexture == 1 && texture(uTexture, vTexCoord).a < 0.5)
        discard;
}
