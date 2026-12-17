#version 330 core

layout (location = 0) in vec3 aPosition;
layout (location = 4) in vec2 aTexCoord;
out vec2 vTexCoord;

uniform mat4 uLightSpaceMatrix;
uniform mat4 uModel;

void main(void) {
    vTexCoord = aTexCoord;
    gl_Position = uLightSpaceMatrix * uModel * vec4(aPosition, 1.0);
}

