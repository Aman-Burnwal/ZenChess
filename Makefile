.PHONY: help install start dev android android-release ios ios-release test lint clean bundle-android bundle-ios

help:
	@echo "ZenChess Makefile Commands:"
	@echo "  make install         - Install npm dependencies"
	@echo "  make start          - Start Metro bundler"
	@echo "  make dev            - Run app in development mode"
	@echo "  make android        - Build and run debug APK"
	@echo "  make android-release - Build release APK"
	@echo "  make ios            - Build and run iOS (macOS only)"
	@echo "  make test           - Run tests"
	@echo "  make lint           - Run ESLint"
	@echo "  make clean          - Clean build artifacts"
	@echo "  make bundle-js      - Bundle JS for Android"

install:
	npm install

start:
	npx react-native log-android & npm start

dev: android

android:
	cd android && ./gradlew clean assembleDebug
	adb install android/app/build/outputs/apk/debug/app-arm64-v8a-debug.apk

android-release:
	cd android && ./gradlew clean assembleRelease

ios:
	cd ios && xcodebuild -workspace ZenChess.xcworkspace -scheme ZenChess -configuration Debug -destination 'platform=iOS Simulator,name=iPhone 15' build

ios-release:
	cd ios && xcodebuild -workspace ZenChess.xcworkspace -scheme ZenChess -configuration Release -destination 'platform=iOS Simulator,name=iPhone 15' build

test:
	npm test

lint:
	npm run lint

clean:
	cd android && ./gradlew clean
	rm -rf android/app/build
	rm -rf ios/build
	rm -rf node_modules/.cache

bundle-js:
	npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res
