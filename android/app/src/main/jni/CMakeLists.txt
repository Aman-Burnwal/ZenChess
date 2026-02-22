# Copyright (c) Meta Platforms, Inc. and affiliates.
#
# This source code is licensed under the MIT license found in the
# LICENSE file in the root directory of this source tree.

cmake_minimum_required(VERSION 3.13)

project(appmodules)

# Use the standard React Native app setup first.
include(${REACT_ANDROID_DIR}/cmake-utils/ReactNative-application.cmake)

# Ensure Nitro Modules' codegen is part of the native build when present.
# The autolinking cmake currently doesn't include it, which causes the
# NitroModulesSpec.h include to fail in autolinking.cpp.
get_filename_component(REPO_ROOT_DIR ${PROJECT_ROOT_DIR} DIRECTORY)
set(NITRO_CODEGEN_DIR ${REPO_ROOT_DIR}/node_modules/react-native-nitro-modules/android/build/generated/source/codegen/jni)

if(EXISTS ${NITRO_CODEGEN_DIR}/CMakeLists.txt AND NOT TARGET react_codegen_NitroModulesSpec)
  add_subdirectory(${NITRO_CODEGEN_DIR} nitro_codegen_build)
  target_link_libraries(${CMAKE_PROJECT_NAME} react_codegen_NitroModulesSpec)
  target_link_libraries(react_codegen_NitroModulesSpec common_flags)
endif()
