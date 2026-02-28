# Copyright (c) Meta Platforms, Inc. and affiliates.
#
# This source code is licensed under the MIT license found in the
# LICENSE file in the root directory of this source tree.

cmake_minimum_required(VERSION 3.13)

project(appmodules)

# Use the standard React Native app setup first.
include(${REACT_ANDROID_DIR}/cmake-utils/ReactNative-application.cmake)

# Fix for libraries whose generated JNI codegen headers + native targets are
# not wired into the autolinking CMake in RN 0.84 New Architecture builds.
get_filename_component(REPO_ROOT_DIR ${PROJECT_ROOT_DIR} DIRECTORY)

# Helper to add a codegen library as a sub-project and link it.
macro(add_codegen_library PKG_PATH TARGET_NAME BUILD_ALIAS)
  set(_DIR ${REPO_ROOT_DIR}/${PKG_PATH})
  if(EXISTS ${_DIR}/CMakeLists.txt AND NOT TARGET ${TARGET_NAME})
    add_subdirectory(${_DIR} ${BUILD_ALIAS})
    target_include_directories(${CMAKE_PROJECT_NAME} PRIVATE ${_DIR})
    target_link_libraries(${CMAKE_PROJECT_NAME} ${TARGET_NAME})
    if(TARGET common_flags)
      target_link_libraries(${TARGET_NAME} common_flags)
    endif()
  elseif(EXISTS ${_DIR})
    # No CMakeLists but has headers — just add the include path
    target_include_directories(${CMAKE_PROJECT_NAME} PRIVATE ${_DIR})
  endif()
endmacro()

add_codegen_library(
  "node_modules/react-native-nitro-modules/android/build/generated/source/codegen/jni"
  react_codegen_NitroModulesSpec nitro_codegen_build)

add_codegen_library(
  "node_modules/@shopify/react-native-skia/android/build/generated/source/codegen/jni"
  react_codegen_rnskia skia_codegen_build)

add_codegen_library(
  "node_modules/react-native-reanimated/android/build/generated/source/codegen/jni"
  react_codegen_rnreanimated reanimated_codegen_build)

add_codegen_library(
  "node_modules/react-native-worklets/android/build/generated/source/codegen/jni"
  react_codegen_rnworklets worklets_codegen_build)

add_codegen_library(
  "node_modules/react-native-gesture-handler/android/build/generated/source/codegen/jni"
  react_codegen_rngesturehandler_codegen gesture_handler_codegen_build)

add_codegen_library(
  "node_modules/react-native-haptic-feedback/android/build/generated/source/codegen/jni"
  react_codegen_RNHapticFeedbackSpec haptic_feedback_codegen_build)

add_codegen_library(
  "node_modules/@react-native-async-storage/async-storage/android/build/generated/source/codegen/jni"
  react_codegen_AsyncStorageSpec async_storage_codegen_build)
