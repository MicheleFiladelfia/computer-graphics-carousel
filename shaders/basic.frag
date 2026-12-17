#version 330 core

const int MAX_LAMPS = 32;
const int MAX_HEADLIGHTS = 32;
const int MAX_LOCAL_SHADOWS = MAX_LAMPS + MAX_HEADLIGHTS / 2;
const int MAPS_PER_ROW = 8;
const float AMBIENT_STRENGTH = 0.15;
const float SHININESS = 64.0;
const vec3 LAMP_COLOR = vec3(1.0, 0.85, 0.55);
const vec3 HEADLIGHT_COLOR = vec3(1.0, 0.95, 0.80);

in vec3 vColor;
in vec3 vViewPos;
in vec3 vNormal;
in vec2 vTexCoord;
in vec3 vSunShadowCoord;

out vec4 color;

uniform vec3 uColor;
uniform vec3 uSunDirView;      // direction towards the sun, in view space
uniform float uSunIntensity;
uniform float uSpecularStrength;
uniform int uLightingEnabled;  // 0 = no lighting (lines/debug)
uniform sampler2D uTexture;
uniform int uUseTexture;
uniform vec3 uEmissive;
uniform sampler2DShadow uSunShadowMap;

// Street lamps
uniform int uNumLamps;
uniform vec3 uLampPosView[MAX_LAMPS];
uniform float uLampRadiusView;

// Car headlights (spotlights)
uniform int uNumHeadlights;
uniform vec3 uHeadlightPosView[MAX_HEADLIGHTS];
uniform vec3 uHeadlightDirView[MAX_HEADLIGHTS];
uniform float uHeadlightRadiusView;

// Lamp and headlight shadows: map i belongs to light i (lamps first, then cars).
// The matrices go from view space to the light's clip space
uniform sampler2DShadow uLocalShadowMap;
uniform mat4 uLocalShadowMat[MAX_LOCAL_SHADOWS];

vec3 resolveBaseColor() {
    if (uUseTexture == 1) {
        vec4 tex = texture(uTexture, vTexCoord);
        if (tex.a < 0.5)
            discard;
        return tex.rgb;
    }
    return (uColor.x < 0.0) ? vColor : uColor;
}

// false if the vertex normal is degenerate and can't be used
bool computeViewNormal(out vec3 normal) {
    if (dot(vNormal, vNormal) > 0.001) {
        normal = normalize(vNormal);
        return true;
    }
    vec3 faceCross = cross(dFdx(vViewPos), dFdy(vViewPos));
    if (dot(faceCross, faceCross) == 0.0)
        return false;
    normal = normalize(faceCross);
    return true;
}

vec3 computeSunLight(vec3 N, vec3 V, vec3 baseColor) {
    vec3 L = normalize(uSunDirView);
    float diff = max(dot(N, L), 0.0);

    float spec = 0.0;
    if (diff > 0.0 && uSpecularStrength > 0.001) {
        vec3 H = normalize(L + V);
        spec = pow(max(dot(N, H), 0.0), SHININESS);
    }

    float visibility = 1.0;
    if (uSunIntensity > 0.0 && diff > 0.0 && vSunShadowCoord.z <= 1.0) {
        float bias = max(0.005 * (1.0 - diff), 0.0005);
        visibility = min(texture(uSunShadowMap, vec3(vSunShadowCoord.xy, vSunShadowCoord.z - bias)) + 0.3, 1.0);
    }
    vec3 diffuse = baseColor * (AMBIENT_STRENGTH + visibility * diff * uSunIntensity * (1.0 - AMBIENT_STRENGTH));
    vec3 specular = vec3(1.0) * visibility * spec * uSpecularStrength * uSunIntensity;
    return diffuse + specular;
}

// 1 = lit, 0 = in shadow (smoothed in between)
float localVisibility(int i, float diff) {
    vec4 p = uLocalShadowMat[i] * vec4(vViewPos, 1.0);
    vec3 c = p.xyz / p.w * 0.5 + 0.5;
    if (p.w <= 0.0 || c != clamp(c, 0.0, 1.0))
        return 1.0; // outside the light's view, so not shadowed
    vec2 uv = (vec2(i % MAPS_PER_ROW, i / MAPS_PER_ROW) + c.xy) / float(MAPS_PER_ROW);
    float bias = clamp(0.005 * tan(acos(diff)), 0.00001, 0.01);
    return texture(uLocalShadowMap, vec3(uv, c.z - bias));
}

vec3 computeLampLights(vec3 N, vec3 baseColor, bool lightsOn) {
    if (!lightsOn || uLampRadiusView <= 0.0)
        return vec3(0.0);

    vec3 total = vec3(0.0);
    int count = min(uNumLamps, MAX_LAMPS);
    for (int i = 0; i < count; ++i) {
        vec3 toLight = uLampPosView[i] - vViewPos;
        float dist = length(toLight);
        float d = dist / uLampRadiusView;
        if (d < 1.0 && dist > 0.0001) {
            float atten = 1.0 - d * d;
            float diff = max(dot(N, toLight / dist), 0.0);
            total += baseColor * LAMP_COLOR * diff * atten * 0.56 * localVisibility(i, diff);
        }
    }
    return total;
}

vec3 computeHeadlights(vec3 N, vec3 baseColor, bool lightsOn) {
    if (!lightsOn || uHeadlightRadiusView <= 0.0)
        return vec3(0.0);

    vec3 total = vec3(0.0);
    int count = min(uNumHeadlights, MAX_HEADLIGHTS);
    for (int i = 0; i < count; ++i) {
        vec3 toLight = uHeadlightPosView[i] - vViewPos;
        float dist = length(toLight);
        float d = dist / uHeadlightRadiusView;
        if (d < 1.0 && dist > 0.0001) {
            vec3 L = toLight / dist;
            float theta = dot(-L, normalize(uHeadlightDirView[i]));
            float spot = pow(max(theta, 0.0), 16.0);
            float atten = (1.0 - d * d) * spot;
            float diff = max(dot(N, L), 0.0);
            total += baseColor * HEADLIGHT_COLOR * diff * atten * 1.4
                   * localVisibility(uNumLamps + i / 2, diff);
        }
    }
    return total;
}

void main(void) {
    vec3 baseColor = resolveBaseColor();
    vec3 normal;

    if (uLightingEnabled == 0 || !computeViewNormal(normal)) {
        color = vec4(baseColor, 1.0);
        return;
    }

    vec3 viewDir = normalize(-vViewPos); // the camera is at the origin in view space
    bool lightsOn = (uSunIntensity < 0.35);
    vec3 totalLight = computeSunLight(normal, viewDir, baseColor)
                    + computeLampLights(normal, baseColor, lightsOn)
                    + computeHeadlights(normal, baseColor, lightsOn)
                    + (lightsOn ? uEmissive : vec3(0.0));

    color = vec4(totalLight, 1.0);
}
