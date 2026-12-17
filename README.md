# Carousel - Computer Graphics Project

Project made for the university course "Computer Graphics".

![Day Preview](docs/day.png)
![Night Preview](docs/night.png)

## Build

Requires CMake 3.20+ and a C++17 compiler. GLFW and GLM are taken from the system if installed (e.g. Homebrew), otherwise CMake downloads them; GLAD is bundled in `3dparty/glad` (not used on macOS).

```sh
cmake -B build -S . -DCMAKE_BUILD_TYPE=Release
cmake --build build --config Release
```

Run the program from the project root, since models, textures and shaders are loaded with relative paths (`./run.sh` builds and runs on macOS/Linux). With Visual Studio, the working directory is already set to the project root.

## Controls

| Input | Action |
| --- | --- |
| Left drag | Rotate the view (trackball) |
| Scroll | Zoom toward the trackball center |
| Ctrl + left click | Make the point under the mouse the trackball center |
| R | Back to the initial view |
| C | Cycle views: free view, then each cameraman |
| N | Night on/off (lamps and headlights are lit only at night) |

## Credits & Attributions

- **Camera Drone**: ["Camera Drone"](https://sketchfab.com/3d-models/camera-drone-e3d09646675943dc80dba0dd9afe6f9f) by [tv man (Fungler)](https://sketchfab.com/Fungler) is licensed under [Creative Commons Attribution 4.0 (CC BY 4.0)](http://creativecommons.org/licenses/by/4.0/).




