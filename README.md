# 🎄 크리스마스 트리 꾸미기 (Android)

3D 크리스마스 트리를 꾸미는 안드로이드 앱입니다. 3D는 Three.js로 그리고, 앱(WebView) 안에서 실행됩니다.

![screenshot](docs/screenshot.png)

## 설치
[`release/ChristmasTree.apk`](release/ChristmasTree.apk)를 휴대폰에 받아 설치하세요. Android 8.0 이상이 필요하고, 디버그 서명이라 "출처를 알 수 없는 앱 설치 허용"을 켜야 합니다.

## 기능
- **실사풍 3D 트리**: 바늘잎 가지 수백 개로 만든 전나무, 가지 위에 쌓인 눈, 그림자, 실사풍 숲 배경
- **꾸미기**: 볼(5색), 종, 사탕, 별, 리본, 선물상자, 🐱 고양이, 🐶 강아지를 트리나 바닥을 탭해서 배치 (자동 저장)
- **화면 조작**: 드래그로 회전, 두 손가락으로 확대·축소
- **사진 찍기**: 문구와 날짜를 넣어 갤러리(`Pictures/ChristmasTree`)에 저장하거나 공유
- **전구 점등 패턴 9종**: 반짝반짝, 항상 켜짐, 교차 점멸, 따라가기, 차곡차곡, 무지개, 숨쉬기, 별빛, 따뜻한 전구
- **밤/낮 전환**
- **캐롤 배경음악 4곡**: 징글벨, We Wish You a Merry Christmas, 고요한 밤 거룩한 밤, Deck the Halls (Web Audio로 직접 연주)
- **이스터에그 🎁**: 12월 25일에 트리 아래 선물상자가 생기고, 열면 "휴대폰 사용시간 1시간 연장권(1회)" 쿠폰이 나와요
  - 미리보기: 꼭대기 별을 2.5초 안에 5번 탭

## 빌드
```bash
./gradlew assembleDebug
# 결과: app/build/outputs/apk/debug/app-debug.apk
```
Android SDK(platform 34)가 필요합니다. `local.properties`에 `sdk.dir`를 지정하세요. 최소 지원 버전은 Android 8.0(API 26)입니다.

## 구조
- `app/src/main/assets/web/` — 3D 장면(`app.js`), 캐롤 연주(`music.js`), UI
- `app/src/main/java/com/xmas/tree/MainActivity.java` — WebView, 사진 저장·공유
