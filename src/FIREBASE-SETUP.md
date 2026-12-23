# 계정·진척 공유 기능 설정 (Firebase 무료 요금제)

앱은 **설정을 채우기 전에도 지금처럼 정상 동작**합니다. 아래 순서는 관리자(1명)가 한 번만 하면 됩니다.

## 1. 프로젝트 만들기
1. https://console.firebase.google.com 에서 Google 계정으로 로그인 → **프로젝트 추가** (이름 예: `cn-study`, Analytics는 꺼도 됨)

## 2. 로그인 방식 켜기
**빌드 → Authentication → 시작하기 → 로그인 방법 → 이메일/비밀번호 → 사용 설정 → 저장**

## 3. 데이터베이스 만들기
**빌드 → Firestore Database → 데이터베이스 만들기 → 프로덕션 모드로 시작 → 위치(asia-northeast3 서울) → 사용 설정**

## 4. 승인된 도메인 추가
**Authentication → 설정 → 승인된 도메인 → 도메인 추가** → `아이디.github.io` (GitHub Pages 주소의 앞부분만)

## 5. 보안 규칙 붙여넣기 (중요)
**Firestore Database → 규칙** 탭에 아래를 통째로 붙여넣고 **게시**합니다. `관리자@이메일` 자리에 관리자 이메일을 넣으세요(소문자).

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }
    function isAdmin() { return signedIn() && request.auth.token.email.lower() in ['관리자@이메일']; }

    // 전체 순위용 간단한 진척: 로그인한 사람은 모두 읽기, 본인만 쓰기
    match /public/{uid} {
      allow read: if signedIn();
      allow write: if signedIn() && request.auth.uid == uid;
      allow delete: if isAdmin();
    }
    // 과목별 순위(한국사 ko · 일본어 ja): 로그인한 사람은 모두 읽기, 본인만 쓰기. (중국어는 위의 public)
    match /subjrank/{subj}/members/{uid} {
      allow read: if signedIn();
      allow write: if signedIn() && request.auth.uid == uid && subj in ['ko', 'ja', 'tp'];
      allow delete: if isAdmin();
    }
    // 한국사 문제별 같은 수준 풀이 시간 통계: 로그인한 사람은 읽기, 로그인한 사람이 한 번에 1명분(n+1)만 더할 수 있음
    match /qstats/{qid} {
      allow read: if signedIn();
      allow create: if signedIn() && request.resource.data.keys().hasOnly(['a_n','a_sum','a_min','b_n','b_sum','b_min'])
        && request.resource.data.get('a_n', 0) + request.resource.data.get('b_n', 0) == 1;
      allow update: if signedIn() && request.resource.data.keys().hasOnly(['a_n','a_sum','a_min','b_n','b_sum','b_min'])
        && request.resource.data.get('a_n', 0) + request.resource.data.get('b_n', 0) == resource.data.get('a_n', 0) + resource.data.get('b_n', 0) + 1
        && request.resource.data.get('a_sum', 0) + request.resource.data.get('b_sum', 0) - resource.data.get('a_sum', 0) - resource.data.get('b_sum', 0) <= 600
        && request.resource.data.get('a_sum', 0) + request.resource.data.get('b_sum', 0) - resource.data.get('a_sum', 0) - resource.data.get('b_sum', 0) >= 1;
    }
    // 문장 게임 기록·순위: 로그인한 사람은 모두 읽기, 본인 기록만 쓰기 (문서 id = 주차별 게임 키, 아래 members/{uid})
    match /gamerank/{key}/members/{uid} {
      allow read: if signedIn();
      allow write: if signedIn() && request.auth.uid == uid;
    }
    // 상세 정보: 본인·관리자만 읽기, 본인만 쓰기(관리자는 아래 네 항목만 수정)
    match /private/{uid} {
      allow read: if signedIn() && (request.auth.uid == uid || isAdmin());
      allow write: if signedIn() && request.auth.uid == uid;
      // 관리자는 과목·기본값 정리, 이용 중단/재개(status), 휴대폰 번호(phone) 고치기에 필요한 항목만 고칠 수 있고, 사용자 제거(보관 후 삭제)를 할 수 있음
      allow update: if isAdmin() && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['subjects', 'bam', 'bamTotal', 'birthYear', 'status', 'phone']);
      allow delete: if isAdmin();
      match /events/{id} {
        allow read: if signedIn() && (request.auth.uid == uid || isAdmin());
        allow create: if signedIn() && request.auth.uid == uid;
        allow delete: if isAdmin();
      }
      match /rooms/{code} {
        allow read, write: if signedIn() && request.auth.uid == uid;
      }
    }
    // 모임방 초대(2026-12-23): 같은 과목 사용자 목록(이름·사진만, 본인만 쓰기)과 받은 초대(받는 사람만 읽고 지우기, 보내는 사람은 그 방 멤버여야 함)
    match /dir/{subj}/members/{uid} {
      allow read: if signedIn();
      allow write: if signedIn() && request.auth.uid == uid;
    }
    match /invites/{uid}/items/{code} {
      allow read, delete: if signedIn() && request.auth.uid == uid;
      allow create: if signedIn() && request.resource.data.from == request.auth.uid
        && exists(/databases/$(database)/documents/rooms/$(code)/members/$(request.auth.uid))
        && request.resource.data.keys().hasOnly(['from', 'fromName', 'room', 'subject', 'at'])
        && request.resource.data.fromName is string && request.resource.data.fromName.size() <= 40
        && request.resource.data.room is string && request.resource.data.room.size() <= 40;
    }
    // 제거한 사용자의 보관 기록: 관리자만 읽고 쓰기
    match /removed/{uid} {
      allow read, write: if isAdmin();
      match /events/{id} { allow read, write: if isAdmin(); }
    }
    // 방: 코드를 아는 사람만 방 이름을 확인(get)할 수 있고, 목록(list)은 볼 수 없음
    match /rooms/{code} {
      allow get: if signedIn();
      allow create: if signedIn() && request.resource.data.owner == request.auth.uid;
      // 방 멤버끼리만 서로의 점수·진척을 읽을 수 있음 (관리자도 방 내용은 못 봄)
      match /members/{uid} {
        allow read: if signedIn() && exists(/databases/$(database)/documents/rooms/$(code)/members/$(request.auth.uid));
        allow create, update, delete: if signedIn() && request.auth.uid == uid;
      }
      // 모임방 대화(2026-12-22): 방 멤버만 읽고 쓰기, 내 글만 지우기, 글자 수 500자까지
      match /msgs/{id} {
        allow read: if signedIn() && exists(/databases/$(database)/documents/rooms/$(code)/members/$(request.auth.uid));
        allow create: if signedIn() && exists(/databases/$(database)/documents/rooms/$(code)/members/$(request.auth.uid))
          && request.resource.data.keys().hasOnly(['uid', 'name', 'text', 'at'])
          && request.resource.data.uid == request.auth.uid
          && request.resource.data.name is string && request.resource.data.name.size() <= 40
          && request.resource.data.text is string && request.resource.data.text.size() > 0 && request.resource.data.text.size() <= 500
          && request.resource.data.at == request.time;
        allow delete: if signedIn() && resource.data.uid == request.auth.uid;
      }
    }
  }
}
```

## 6. 설정 값 복사 → 저에게 전달
**프로젝트 설정(톱니바퀴) → 일반 → 내 앱 → 웹 앱(</>) 추가** 후 나오는 `firebaseConfig` 의 apiKey, authDomain, projectId, appId 값과 관리자 이메일을 알려 주세요. `config.js` 에 넣어 파일을 다시 만들어 드립니다.
(apiKey는 비밀번호가 아니라 공개되어도 되는 식별값이며, 접근은 5번 규칙이 막습니다.)

## 저장되는 정보
- 모두에게 보임(과목별 전체·레벨 순위): 이름(닉네임), 레벨, 진척률, 완료 일차, 평균 성적, 연속 학습일, 최근 학습일
- 같은 방 사람에게만 보임: 위 정보 + 주차별 점검 점수
- 본인·관리자만: 이메일, 주간 점검 점수, 학습 이력(언제 몇 주차 몇 일차를 끝냈는지), 새 기기 복원용 진도 요약
- 저장하지 않음: 녹음 파일, 복습 카드 상태

## 참고
- 무료 요금제(Spark)로 소규모 사용에 충분합니다. 카드 등록이 필요 없습니다.
- 회사 네트워크가 gstatic.com / googleapis.com / firebaseio.com 을 막으면 이 기능만 연결되지 않습니다.

## 규칙을 바꾼 뒤
이미 5번 규칙을 게시했다면, 위 규칙으로 **다시 덮어쓰고 게시**해야 '방' 기능이 동작합니다.

## 과목별 페이지·순위·방 (한국사·일본어 추가 시)
- 중국어 순위는 예전 그대로 `public/{uid}`, 한국사·일본어 순위는 `subjrank/ko|ja/members/{uid}` 입니다. 위 규칙을 **다시 게시**해야 한국사 순위가 저장됩니다.
- 방은 한 과목에 속합니다(`rooms/{코드}.subject`). 이 기능 이전에 만든 방은 과목 표시가 없으면 자동으로 중국어 방으로 봅니다.
- 올릴 파일: index.html, ko.html, ja.html, admin.html, sw.js (+ 기존 manifest·아이콘·images·questions).

## 한국사 새 문제 푸시 알림 (2026-12-22)

1. **웹 푸시 공개 키**: Firebase 콘솔 → ⚙ 프로젝트 설정 → 「클라우드 메시징」 탭 → 맨 아래 「웹 구성 · 웹 푸시 인증서」 → 「키 쌍 생성」. 나온 긴 문자열(공개 키)을 `src/config.js` 의 `vapidKey` 에 넣고 다시 빌드한다. 공개돼도 되는 값이다. 비어 있으면 앱에 「알림 받기」 버튼이 보이지 않는다.
2. **서비스 계정 키(비밀값)**: 프로젝트 설정 → 「서비스 계정」 탭 → 「새 비공개 키 생성」 → JSON 파일이 내려받아진다. GitHub 저장소 → Settings → Secrets and variables → Actions → 「New repository secret」, 이름 `FIREBASE_SERVICE_ACCOUNT`, 값에 JSON 파일 내용 전체를 붙여 넣는다. 이 파일·내용은 저장소나 채팅에 올리지 않는다. 내려받은 파일은 붙여 넣은 뒤 지운다.
3. 보안 규칙은 바꿀 것이 없다. 토큰은 사용자가 자기 `private/{uid}` 의 `pushKo` 배열에 넣고, 보내기는 서비스 계정(규칙을 거치지 않음)이 한다.
4. 보내기: `src/ko-data.js` 가 바뀐 커밋이 main 에 올라오면 `.github/workflows/ko-push.yml` 이 새 문제 수를 세어 자동으로 보낸다. 손으로 보내려면 GitHub → Actions → 「한국사 새 문제 알림」 → Run workflow(문구 입력, 「시험만」을 켜면 받을 기기 수만 확인).
5. 공부 알림(중국어·한국사·성경): `.github/workflows/study-remind.yml` 이 매일 한국 시간 낮 12시·저녁 8시·아침 7시 무렵 같은 비밀값(`FIREBASE_SERVICE_ACCOUNT`)으로 보낸다. 사용자는 과목마다 「알림 받기」를 켠다(`pushZh`·`pushKo`·`pushBi`).

## 모임방 대화 (2026-12-22)

위 5번 규칙의 `match /rooms/{code} { ... }` 안, `match /members/{uid} { ... }` 바로 아래에 `match /msgs/{id} { ... }` 덩어리를 넣고 **게시**한다(다른 줄은 그대로). 규칙을 넣기 전에는 대화 화면에 「보안 규칙에 모임방 대화를 추가해야 해요」가 뜬다.

## 모임방 초대 (2026-12-23)

위 5번 규칙에서 `match /removed/{uid}` 바로 위에 `match /dir/...` 와 `match /invites/...` 두 덩어리를 넣고 **게시**한다. 넣기 전에는 「초대」 목록이 비어 있고 초대 보내기가 실패한다.

## 모임방 알림 (2026-12-23, Blaze 요금제 · Cloud Functions)

앱이 꺼져 있어도 모임방 새 글·초대가 휴대폰 알림으로 온다. 서버 코드는 `functions/index.js`(서울 리전, 1세대), 배포는 GitHub Actions `알림 서버 배포`(`.github/workflows/functions.yml`).

1. **Blaze 요금제**: Firebase 콘솔 왼쪽 아래 요금제 「Spark」 → 「업그레이드」 → Blaze, 결제 계정(카드) 연결. 모임방 규모면 무료 한도(함수 호출 월 200만 회) 안이다.
   예산 알림을 걸어 둔다: Google Cloud 콘솔 → 결제 → 「예산 및 알림」 → 예산 만들기(예: 월 5,000원, 50·90·100% 메일).
2. **서비스 계정 권한**: Google Cloud 콘솔(console.cloud.google.com, 프로젝트 cn-study-4e619) → 「IAM 및 관리자」 → 「IAM」 →
   GitHub 비밀값 `FIREBASE_SERVICE_ACCOUNT` JSON 의 `client_email`(보통 `firebase-adminsdk-…@cn-study-4e619.iam.gserviceaccount.com`) 줄의 연필 → 「다른 역할 추가」로 아래 4개:
   - Firebase 관리자 (Firebase Admin)
   - Cloud Functions 관리자 (Cloud Functions Admin)
   - 서비스 계정 사용자 (Service Account User)
   - Cloud Datastore 사용자 (Cloud Datastore User) ← 한국사 새 문제·공부 알림의 「권한 없음」 실패도 이것으로 풀린다
3. main 에 `functions/` 가 올라오면 자동 배포. 다시 배포할 때는 Actions → 「알림 서버 배포」 → Run workflow.
4. 보안 규칙은 바꿀 것이 없다(함수는 서비스 계정으로 읽는다). 알림을 받으려면 각 사용자가 매일 성경에서 「알림 받기」를 켜야 한다(`private/{uid}.pushBi`).
   방마다 대화방 오른쪽 위 🔔/🔕 로 끄고 켠다(`private/{uid}.chatMute[코드]`).
