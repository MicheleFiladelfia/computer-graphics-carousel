cmake_minimum_required(VERSION 3.20)
project(progetto_computer_grafica LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

add_compile_definitions(GL_SILENCE_DEPRECATION GLM_ENABLE_EXPERIMENTAL)
if(MSVC)
    # sorgenti in UTF-8 (commenti con accenti); niente avvisi su fopen & co.
    add_compile_options(/utf-8)
    add_compile_definitions(_CRT_SECURE_NO_WARNINGS)
endif()

find_package(OpenGL REQUIRED)

# -------------------------------------------------
# Dipendenze: si usano quelle installate se ci sono
# (es. Homebrew su macOS), altrimenti CMake le scarica.
# Con -DFETCH_DEPS=ON si scaricano sempre.
# -------------------------------------------------
option(FETCH_DEPS "Scarica sempre GLFW e GLM invece di cercarle nel sistema" OFF)
include(FetchContent)

# GLFW
if(NOT FETCH_DEPS)
    find_package(glfw3 3.3 QUIET)
endif()
if(NOT TARGET glfw)
    set(GLFW_BUILD_EXAMPLES OFF CACHE BOOL "" FORCE)
    set(GLFW_BUILD_TESTS    OFF CACHE BOOL "" FORCE)
    set(GLFW_BUILD_DOCS     OFF CACHE BOOL "" FORCE)
    set(GLFW_INSTALL        OFF CACHE BOOL "" FORCE)
    FetchContent_Declare(glfw
        URL https://github.com/glfw/glfw/releases/download/3.4/glfw-3.4.zip
        DOWNLOAD_EXTRACT_TIMESTAMP TRUE)
    FetchContent_MakeAvailable(glfw)
endif()

# GLM (solo header)
if(NOT FETCH_DEPS)
    find_package(glm QUIET)
endif()
add_library(glm_headers INTERFACE)
if(TARGET glm::glm-header-only)
    target_link_libraries(glm_headers INTERFACE glm::glm-header-only)
elseif(TARGET glm::glm)
    target_link_libraries(glm_headers INTERFACE glm::glm)
else()
    # SOURCE_SUBDIR inesistente: scarica GLM ma non compila la sua libreria
    FetchContent_Declare(glm
        URL https://github.com/g-truc/glm/archive/refs/tags/1.0.1.zip
        DOWNLOAD_EXTRACT_TIMESTAMP TRUE
        SOURCE_SUBDIR do_not_build)
    FetchContent_MakeAvailable(glm)
    target_include_directories(glm_headers INTERFACE ${glm_SOURCE_DIR})
endif()

# GLAD (stessi sorgenti del repo del corso). Su macOS non serve:
# le funzioni OpenGL arrivano da <OpenGL/gl3.h>.
if(NOT APPLE)
    add_library(glad STATIC ${CMAKE_CURRENT_SOURCE_DIR}/3dparty/glad/src/glad.c)
    target_include_directories(glad PUBLIC ${CMAKE_CURRENT_SOURCE_DIR}/3dparty/glad/include)
    target_link_libraries(glad PUBLIC ${CMAKE_DL_LIBS})
endif()

# -------------------------------------------------
# Programma
# -------------------------------------------------
file(GLOB_RECURSE COMMON_FILES
    ${CMAKE_CURRENT_SOURCE_DIR}/common/*
)

file(GLOB SHADER_FILES
    ${CMAKE_CURRENT_SOURCE_DIR}/shaders/*
)

add_executable(progetto_computer_grafica
    main_carousel.cpp
)

target_sources(progetto_computer_grafica PRIVATE
    ${COMMON_FILES}
    ${SHADER_FILES}
)

target_include_directories(progetto_computer_grafica PRIVATE
    ${CMAKE_CURRENT_SOURCE_DIR}
    ${CMAKE_CURRENT_SOURCE_DIR}/common
    ${CMAKE_CURRENT_SOURCE_DIR}/3dparty
)

# modelli, texture e shader si caricano con percorsi relativi alla radice del progetto
set_property(TARGET progetto_computer_grafica PROPERTY VS_DEBUGGER_WORKING_DIRECTORY "${CMAKE_SOURCE_DIR}")
set_property(DIRECTORY ${CMAKE_CURRENT_SOURCE_DIR} PROPERTY VS_STARTUP_PROJECT progetto_computer_grafica)

target_link_libraries(progetto_computer_grafica
    PRIVATE
        glfw
        glm_headers
        OpenGL::GL
)
if(NOT APPLE)
    target_link_libraries(progetto_computer_grafica PRIVATE glad)
endif()

source_group(TREE ${CMAKE_CURRENT_SOURCE_DIR}/common PREFIX "common" FILES ${COMMON_FILES})
source_group("shaders" FILES ${SHADER_FILES})
