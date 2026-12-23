/* ============ 매일 성경: 오늘의 묵상 · 그때 세계는 (2026-12-22 1단계) ============
 * 오늘의 묵상: 읽기 확인을 누른 뒤 그 일차 본문 아래에 한 구절(본문에서 그대로 가져옴) + 생각해 볼 물음 + 한 줄 기도.
 *   BI_MED[일차] = [책, 장, 절, 물음, 기도]. 구절 글은 그날 본문 파일(bible/dNNN.json)에서 읽으므로 따로 적지 않는다.
 *   모두 Claude 초안(검수 전). 1단계는 1~52일. 나머지는 52일씩 이어서 만든다.
 * 그때 세계는: 성경을 읽는 순서대로 시대 구간을 나누고(BI_ERAS, at = 그 시대가 시작되는 [책, 장]),
 *   그 장을 읽는 날 읽기 확인 뒤에 「새 시대」 카드를 한 번 띄운다. 홈에는 「지금 읽는 시대」 한 줄.
 *   연대는 대략(「~경」)이고 학자마다 다른 곳은 그렇게 적는다. 퀴즈를 처음 맞히면 밤부 3. */
const BI_MED = {
  1: [1, 1, 31, '하나님이 「심히 좋다」 하신 세상과 나 자신을, 나는 오늘 어떤 눈으로 보고 있나요?', '저를 지으시고 좋다 하신 하나님, 오늘 만나는 사람과 세상을 주님의 눈으로 보게 하소서.'],
  2: [1, 6, 9, '모두가 다른 길로 갈 때 하나님과 「동행」한다는 것은 내 하루에서 어떤 모습일까요?', '세상의 흐름보다 주님의 걸음에 발을 맞추며 오늘을 걷게 하소서.'],
  3: [1, 12, 2, '내가 받은 복은 나에게서 멈춰 있나요, 다른 사람에게 흘러가고 있나요?', '받은 복을 움켜쥐지 않고 흘려보내는 복의 통로가 되게 하소서.'],
  4: [1, 15, 6, '아직 보이지 않는 약속을 믿는다는 것은 지금 나에게 무엇을 뜻할까요?', '눈에 보이는 형편보다 약속하신 말씀을 더 믿게 하소서.'],
  5: [1, 21, 1, '오래 기다리던 일이 이루어졌을 때, 나는 그 일 뒤에 계신 분을 기억하나요?', '더딘 시간 속에서도 말씀대로 행하시는 주님의 신실하심을 신뢰하게 하소서.'],
  6: [1, 22, 14, '내가 끝까지 붙잡고 내려놓지 못하는 것은 무엇인가요?', '가장 아끼는 것까지 주께 맡기며, 미리 준비하시는 하나님을 바라보게 하소서.'],
  7: [1, 25, 34, '당장의 배고픔 때문에 가볍게 여기고 있는 소중한 것은 없나요?', '눈앞의 것보다 오래도록 귀한 것을 소중히 여기는 마음을 주소서.'],
  8: [1, 28, 16, '외롭고 막막하다고 느꼈던 자리에도 하나님이 계셨던 순간이 있었나요?', '도망치는 길 위에서도 함께하시는 주님을 알아보는 눈을 주소서.'],
  9: [1, 32, 28, '하나님 앞에 끝까지 붙들고 씨름해야 할 나의 문제는 무엇인가요?', '복 주시기까지 주님을 놓지 않는 간절함을 주소서.'],
  10: [1, 33, 4, '두려워 미루고 있는 화해가 있나요? 먼저 내밀 수 있는 손은 무엇일까요?', '두려움을 넘어 먼저 다가가는 용기와 화해의 은혜를 주소서.'],
  11: [1, 39, 2, '억울하고 낯선 자리에서도 성실할 수 있는 힘은 어디에서 올까요?', '형편이 아니라 주님이 함께하심으로 형통한 사람이 되게 하소서.'],
  12: [1, 41, 16, '내 재능과 성과 앞에서 나는 공을 누구에게 돌리고 있나요?', '높아지는 순간에도 제가 아니라 주님을 드러내는 겸손을 주소서.'],
  13: [1, 45, 5, '지난날의 아픔을 하나님의 더 큰 그림 안에서 다시 볼 수 있을까요?', '상처를 원망이 아니라 주님의 섭리로 읽어 내는 눈을 주소서.'],
  14: [1, 48, 15, '지난 삶을 돌아볼 때 「나를 기르신 하나님」의 흔적은 어디에 있나요?', '지난날을 감사로 돌아보고, 남은 날을 믿음으로 맡기게 하소서.'],
  15: [1, 50, 20, '악을 선으로 바꾸시는 하나님을 믿는다면, 내가 용서해야 할 사람은 누구인가요?', '해를 선으로 바꾸시는 주님을 믿고 용서의 길을 걷게 하소서.'],
  16: [2, 3, 14, '「나는 못 합니다」라고 말하고 싶은 부르심 앞에서, 하나님은 어떤 분이신가요?', '제 부족함보다 스스로 계신 주님을 바라보며 순종하게 하소서.'],
  17: [2, 9, 16, '내 삶을 통해 드러나야 할 것은 내 이름인가요, 하나님의 이름인가요?', '굳어진 마음을 부드럽게 하시고, 제 삶이 주님의 이름을 드러내게 하소서.'],
  18: [2, 12, 13, '나를 지켜 준 「문설주의 피」 같은 은혜를 오늘 기억하고 있나요?', '값없이 받은 구원의 은혜를 날마다 잊지 않게 하소서.'],
  19: [2, 14, 14, '내가 애써 해결하려다 지친 문제를 주님께 맡길 수 있을까요?', '앞은 바다, 뒤는 적일 때에도 잠잠히 주님의 구원을 보게 하소서.'],
  20: [2, 16, 4, '내일을 걱정하며 오늘의 만나를 쌓아 두려 하지는 않나요?', '오늘 필요한 양식을 주시는 주님을 날마다 신뢰하게 하소서.'],
  21: [2, 20, 3, '하나님보다 먼저 내 마음의 첫 자리를 차지한 것은 무엇인가요?', '제 마음의 첫 자리를 오직 주님께 드리게 하소서.'],
  22: [2, 25, 8, '하나님이 머무실 자리를 내 하루 안에 마련하고 있나요?', '제 마음과 하루가 주님이 머무시는 성소가 되게 하소서.'],
  23: [2, 29, 45, '예배와 섬김의 목적이 「함께 계심」이라면, 나의 예배는 무엇을 향하고 있나요?', '형식보다 주님과의 만남을 구하는 예배자가 되게 하소서.'],
  24: [2, 33, 14, '무엇을 얻는 것보다 하나님이 「친히 함께 가시는 것」을 더 구하고 있나요?', '주님이 함께 가지 않으시면 한 걸음도 떼지 않는 마음을 주소서.'],
  25: [2, 34, 6, '실패한 뒤에도 다시 시작하게 하시는 하나님의 성품 가운데 오늘 내게 필요한 것은 무엇인가요?', '노하기를 더디 하시는 주님처럼 저도 이웃을 오래 참게 하소서.'],
  26: [2, 40, 34, '말씀대로 하나하나 순종한 끝에 영광이 임했어요. 나는 작은 순종을 어떻게 여기고 있나요?', '작은 일에 충성하며 주님의 영광을 기다리게 하소서.'],
  27: [3, 1, 4, '나 대신 드려진 제물을 생각하면 어떤 마음이 드나요?', '저를 위해 대신 값을 치르신 은혜를 감사로 기억하게 하소서.'],
  28: [3, 6, 13, '내 안의 믿음의 불이 꺼지지 않도록 날마다 지키는 일은 무엇인가요?', '제 마음의 제단에 불이 꺼지지 않게 하소서.'],
  29: [3, 11, 45, '거룩함은 내 식탁과 일상의 습관에서 어떤 모습이어야 할까요?', '일상의 작은 선택까지 주님께 구별된 삶이 되게 하소서.'],
  30: [3, 13, 46, '공동체 밖으로 밀려난 사람을 나는 어떻게 대하고 있나요?', '진 밖에 홀로 있는 이들에게 먼저 다가가는 마음을 주소서.'],
  31: [3, 16, 30, '깨끗하게 하신 은혜를 믿는다면, 오늘 내려놓아야 할 죄책감은 무엇인가요?', '정결하게 하신 은혜를 믿고 자유롭게 살게 하소서.'],
  32: [3, 19, 18, '오늘 「이웃」이 된 한 사람에게 구체적으로 할 수 있는 일은 무엇인가요?', '말이 아니라 행동으로 이웃을 내 몸처럼 사랑하게 하소서.'],
  33: [3, 23, 3, '나의 일주일에서 하나님과 함께 쉬는 시간은 어디에 있나요?', '쉼도 주님의 선물임을 알고, 일을 멈추고 안식을 누리게 하소서.'],
  34: [3, 25, 23, '내 것이라 여기던 것들이 사실 맡겨진 것이라면, 무엇이 달라질까요?', '소유한 사람이 아니라 맡은 청지기로 살게 하소서.'],
  35: [4, 2, 2, '내 계획과 관계의 한가운데에는 무엇이 있나요?', '모든 일의 한가운데 주님을 모시고 살게 하소서.'],
  36: [4, 5, 7, '사과로 끝내지 않고 바로잡아야 할 잘못이 있나요?', '잘못을 인정하고 끝까지 바로잡는 정직함을 주소서.'],
  37: [4, 6, 26, '오늘 축복의 말을 건넬 사람은 누구인가요?', '주님의 얼굴빛 아래 평강을 누리고, 그 복을 이웃에게 전하게 하소서.'],
  38: [4, 11, 23, '「이건 하나님도 어쩔 수 없다」고 단정해 버린 문제가 있나요?', '제 계산보다 크신 주님의 손을 신뢰하게 하소서.'],
  39: [4, 14, 24, '다수가 두려워할 때, 나는 어떤 보고를 하는 사람인가요?', '갈렙처럼 다른 마음으로 주님을 온전히 따르게 하소서.'],
  40: [4, 17, 8, '하나님이 세우신 자리를 내 힘으로 증명하려 애쓰고 있지는 않나요?', '마른 지팡이에도 꽃을 피우시는 주님께 제 자리를 맡기게 하소서.'],
  41: [4, 20, 12, '화가 날 때 나의 말과 행동은 하나님을 어떻게 드러내고 있나요?', '분노보다 순종으로 주님의 거룩함을 드러내게 하소서.'],
  42: [4, 23, 19, '사람의 말은 바뀌어도 바뀌지 않는 하나님의 약속 가운데 지금 붙잡을 것은 무엇인가요?', '변하지 않는 주님의 말씀 위에 제 삶을 세우게 하소서.'],
  43: [4, 26, 65, '한 세대가 지나도 끝까지 남는 믿음은 어떤 믿음일까요?', '끝까지 신실하게 남는 믿음을 주소서.'],
  44: [4, 27, 17, '내 뒤를 이을 사람을 위해 기도하고 준비하고 있나요?', '다음 세대를 세우고 길러 내는 일에 마음을 쏟게 하소서.'],
  45: [4, 32, 23, '미뤄 둔 약속이나 덮어 둔 잘못이 있나요?', '한 약속을 끝까지 지키는 정직한 사람이 되게 하소서.'],
  46: [4, 35, 11, '실수한 사람에게 내가 피할 곳이 되어 줄 수 있을까요?', '정의와 함께 긍휼을 베푸는 피난처 같은 사람이 되게 하소서.'],
  47: [5, 1, 31, '광야 같던 시간에 나를 안고 오신 흔적을 찾아볼 수 있나요?', '광야에서도 안아 주신 주님을 기억하며 오늘을 걷게 하소서.'],
  48: [5, 4, 9, '내가 경험한 하나님의 일을 누구에게 들려주고 있나요?', '받은 은혜를 잊지 않고 다음 세대에 전하게 하소서.'],
  49: [5, 6, 5, '오늘 하나님을 「힘을 다해」 사랑한다는 것은 어떤 행동일까요?', '마음과 성품과 힘을 다해 주님을 사랑하게 하소서.'],
  50: [5, 10, 12, '하나님이 내게 바라시는 것을 한 문장으로 말한다면 무엇일까요?', '경외와 사랑으로 주님의 길을 걷게 하소서.'],
  51: [5, 12, 7, '수고의 열매를 누구와 함께 기뻐하고 있나요?', '주신 복을 가족과 이웃과 함께 기뻐하게 하소서.'],
  52: [5, 15, 11, '내가 손을 펴야 할 이웃은 누구인가요?', '움켜쥔 손을 펴서 어려운 이웃과 나누게 하소서.'],
};

// 시대 구간: 읽는 순서대로. at = [책 번호, 장] 그 장을 읽는 날부터 이 시대
const BI_ERAS = [
  { id: 'origin', at: [1, 1], icon: '🌅', name: '태초와 원역사', years: '창세기 1~11장',
    world: ['메소포타미아(지금의 이라크)에서 우루크 같은 첫 도시들이 생겨났어요.', '기원전 3200년경 쐐기 문자가 발명되어 사람들이 기록을 남기기 시작했어요.', '이집트에서는 기원전 2560년경 기자의 대피라미드가 세워졌어요.'],
    trace: '메소포타미아의 「길가메시 서사시」에도 큰 홍수와 배를 만든 사람 이야기가 나와요. 같은 기억을 서로 다른 신앙으로 풀어낸 셈이에요.',
    same: ['한반도는 빗살무늬 토기를 쓰던 신석기 시대였어요.'],
    quiz: { q: '메소포타미아에서 발명되어 처음 기록을 남기게 한 문자는?', c: ['쐐기 문자', '한자', '알파벳', '상형 문자'], a: 0 } },
  { id: 'patri', at: [1, 12], icon: '🐪', name: '족장 시대', years: '기원전 2000~1700년경 (여러 견해)',
    world: ['아브라함이 떠난 우르와 하란은 메소포타미아의 번성한 도시였어요.', '바빌론의 함무라비 왕(기원전 1750년경)이 법전을 만들었어요.', '이집트는 중왕국 시대로, 기근 때 사람들이 곡식을 구하러 내려가곤 했어요.'],
    trace: '마리·누지 같은 도시에서 나온 점토판에는 양자 입양, 장자권 거래처럼 족장들의 이야기와 닮은 관습이 적혀 있어요.',
    same: ['중국에서는 상나라가 일어날 무렵이에요(기원전 1600년경).', '한반도에는 청동기 문화가 퍼지기 시작했어요.'],
    quiz: { q: '기원전 1750년경 법전을 만든 바빌론의 왕은?', c: ['람세스', '함무라비', '느부갓네살', '고레스'], a: 1 } },
  { id: 'joseph', at: [1, 37], icon: '🌾', name: '요셉과 이집트', years: '기원전 1700~1550년경 (여러 견해)',
    world: ['이집트는 나일강의 홍수로 농사를 지어, 흉년이 들면 온 지역이 이집트로 몰려왔어요.', '한동안 셈족 계열의 「힉소스」가 이집트 북부를 다스렸어요(기원전 1650~1550년경).', '바로(파라오)는 꿈과 징조를 매우 중요하게 여겼어요.'],
    trace: '이집트 무덤 벽화에는 가나안 사람들이 무리를 지어 이집트로 들어오는 모습이 그려진 것이 있어요(베니 하산 벽화).',
    same: ['지중해 크레타섬에서는 미노아 문명이 번성했어요.'],
    quiz: { q: '나일강 덕분에 곡식이 풍부해 흉년 때 사람들이 몰려간 나라는?', c: ['바빌론', '이집트', '앗시리아', '페르시아'], a: 1 } },
  { id: 'exodus', at: [2, 1], icon: '🔥', name: '출애굽과 광야', years: '기원전 1446년경 또는 1260년경 (두 견해)',
    world: ['이집트 신왕국은 가장 강한 때로, 큰 신전과 도시를 짓느라 많은 노동력이 필요했어요.', '출애굽의 연대는 투트모세 3세 무렵과 람세스 2세 무렵, 두 견해가 있어요.', '광야는 시나이반도의 메마른 땅으로, 오아시스를 따라 이동해야 했어요.'],
    trace: '이집트 왕 메르넵타의 비석(기원전 1208년경)에 「이스라엘」이라는 이름이 나와요. 성경 밖에서 이스라엘을 부른 가장 오래된 기록이에요.',
    same: ['중국 상나라에서는 거북 등딱지에 점친 글(갑골문)을 새겼어요(기원전 1250년경).', '그리스에서는 트로이 전쟁 이야기가 전해지는 무렵이에요.'],
    quiz: { q: '「이스라엘」이라는 이름이 나오는 가장 오래된 성경 밖 기록은?', c: ['로제타석', '메르넵타 비석', '함무라비 법전', '고레스 원통'], a: 1 } },
  { id: 'canaan', at: [6, 1], icon: '🏞️', name: '가나안 정착', years: '기원전 1400~1200년경 (여러 견해)',
    world: ['가나안은 성벽을 두른 작은 도시 국가들로 나뉘어 있었어요.', '가나안 사람들은 비와 풍요의 신 바알을 섬겼어요.', '이집트는 이 지역을 다스리려 했지만 점점 힘이 약해졌어요.'],
    trace: '이집트의 「아마르나 편지」에는 가나안의 왕들이 「하비루」라는 떠돌이 무리 때문에 곤란하다고 호소하는 내용이 있어요.',
    same: ['시리아 해안의 우가리트에서는 알파벳 쐐기 문자로 바알 신화를 적었어요.'],
    quiz: { q: '가나안 사람들이 섬긴 비와 풍요의 신은?', c: ['바알', '제우스', '마르둑', '아몬'], a: 0 } },
  { id: 'judges', at: [7, 1], icon: '⚔️', name: '사사 시대', years: '기원전 1200~1050년경',
    world: ['기원전 1200년경 지중해 주변의 큰 나라들이 한꺼번에 흔들렸어요(청동기 문명의 붕괴).', '바다에서 온 「해양 민족」 가운데 한 무리가 해안에 자리 잡았는데, 이들이 블레셋 사람이에요.', '쇠(철)를 다루는 기술이 퍼지기 시작했고, 블레셋이 그 기술을 쥐고 있었어요(삼상 13:19).'],
    trace: '이집트 람세스 3세의 신전 벽(메디넷 하부)에 해양 민족과 싸운 장면이 새겨져 있고, 그 가운데 「펠레셋」(블레셋)이 나와요.',
    same: ['중국에서는 주나라가 상나라를 무너뜨렸어요(기원전 1046년경).', '그리스는 문자가 끊긴 「암흑기」로 들어갔어요.'],
    quiz: { q: '사사 시대에 해안에 자리 잡고 철 기술을 쥐었던 민족은?', c: ['블레셋', '페르시아', '로마', '모압'], a: 0 } },
  { id: 'kingdom', at: [9, 1], icon: '👑', name: '통일 왕국: 사울과 다윗', years: '기원전 1050~970년경',
    world: ['이집트와 앗시리아가 모두 약해진 「힘의 빈자리」 덕분에 작은 나라들이 자랄 수 있었어요.', '해안의 페니키아(두로·시돈)는 바다 무역으로 부유했어요.', '페니키아 사람들이 쓰던 글자가 뒷날 그리스·라틴 알파벳의 뿌리가 되었어요.'],
    trace: '텔 단에서 나온 비석(기원전 9세기)에 「다윗의 집」이라는 말이 새겨져 있어요. 다윗 왕조를 가리키는 성경 밖 기록이에요.',
    same: ['중국 주나라는 초기의 안정된 시대였어요.'],
    quiz: { q: '「다윗의 집」이라는 말이 새겨진 비석이 나온 곳은?', c: ['텔 단', '바빌론', '아테네', '로마'], a: 0 } },
  { id: 'solomon', at: [11, 1], icon: '🏛️', name: '솔로몬과 왕국의 분열', years: '기원전 970~900년경',
    world: ['솔로몬은 두로 왕 히람과 손잡고 레바논의 백향목으로 성전을 지었어요.', '남아라비아의 「스바」는 향료 무역으로 이름난 나라였어요.', '솔로몬이 죽은 뒤 나라는 북쪽 이스라엘과 남쪽 유다로 나뉘었어요.'],
    trace: '이집트 왕 시삭(쇼셴크 1세)이 유다를 친 일(왕상 14:25)은 이집트 카르나크 신전 벽에도 원정 기록으로 남아 있어요.',
    same: ['페니키아 사람들이 지중해 곳곳에 식민 도시를 세우기 시작했어요.'],
    quiz: { q: '솔로몬과 함께 성전 재료를 마련한 두로의 왕은?', c: ['히람', '바로', '고레스', '헤롯'], a: 0 } },
  { id: 'omri', at: [11, 16], icon: '🗿', name: '오므리와 아합의 시대', years: '기원전 885~840년경',
    world: ['북이스라엘의 오므리 왕조는 사마리아를 도읍으로 삼고 주변에 이름을 떨쳤어요.', '북쪽에서는 앗시리아가 서쪽으로 세력을 넓혀 오기 시작했어요.', '아합은 페니키아 공주 이세벨과 혼인해 바알 숭배가 퍼졌어요.'],
    trace: '모압 왕 메사의 비석에 「이스라엘 왕 오므리」가 나오고(왕하 3장과 같은 사건), 앗시리아 기록에는 아합이 전차 2,000대를 이끌고 싸웠다고 적혀 있어요(카르카르 전투, 기원전 853년).',
    same: ['앗시리아의 「검은 오벨리스크」에는 예후 왕이 조공을 바치는 모습이 새겨져 있어요(기원전 841년경).'],
    quiz: { q: '「이스라엘 왕 오므리」가 새겨진 모압 왕의 비석은?', c: ['메사 비석', '로제타석', '텔 단 비석', '실로암 비문'], a: 0 } },
  { id: 'assyria', at: [12, 15], icon: '🏹', name: '앗시리아의 팽창과 북이스라엘의 멸망', years: '기원전 750~720년경',
    world: ['앗시리아 왕 디글랏 빌레셀 3세가 주변 나라들을 차례로 정복했어요.', '정복한 땅의 사람들을 다른 곳으로 옮겨 살게 하는 정책을 썼어요.', '기원전 722년경 사마리아가 무너지고 북이스라엘은 사라졌어요.'],
    trace: '앗시리아 왕 사르곤 2세의 기록에 「사마리아를 점령하고 2만 7천여 명을 끌고 갔다」는 내용이 있어요.',
    same: ['그리스에서 첫 올림픽이 열렸어요(기원전 776년).', '로마가 세워졌다고 전해지는 해예요(기원전 753년).'],
    quiz: { q: '북이스라엘의 도읍 사마리아를 무너뜨린 나라는?', c: ['앗시리아', '이집트', '페르시아', '그리스'], a: 0 } },
  { id: 'hezekiah', at: [12, 18], icon: '🛡️', name: '히스기야와 산헤립', years: '기원전 715~690년경',
    world: ['앗시리아 왕 산헤립이 유다의 성읍들을 휩쓸고 예루살렘을 에워쌌어요(기원전 701년).', '히스기야는 성 밖의 샘물을 성 안으로 끌어들이는 수로를 팠어요(왕하 20:20).', '유다의 큰 성읍 라기스가 함락되었어요.'],
    trace: '산헤립의 기록(각기둥)에 「유다 사람 히스기야를 새장 속의 새처럼 예루살렘에 가두었다」고 적혀 있어요. 점령했다는 말은 없어요.',
    same: ['예루살렘의 실로암 수로에서 공사 끝에 양쪽이 만난 순간을 적은 비문이 발견되었어요.'],
    quiz: { q: '산헤립이 히스기야를 「새장 속의 새」 같다고 적은 곳은?', c: ['예루살렘', '바빌론', '니느웨', '사마리아'], a: 0 } },
  { id: 'babylon', at: [12, 22], icon: '🏚️', name: '바빌론과 유다의 멸망', years: '기원전 640~560년경',
    world: ['기원전 612년 앗시리아의 도읍 니느웨가 무너졌어요.', '바빌론의 느부갓네살이 이집트를 이기고(갈그미스 전투, 605년) 이 지역의 주인이 되었어요.', '기원전 586년경 예루살렘과 성전이 무너지고 많은 사람이 바빌론으로 끌려갔어요.'],
    trace: '바빌론에서 나온 배급 점토판에 「유다 왕 여호야긴」에게 기름을 나눠 준 기록이 있어요(왕하 25:29-30과 이어짐).',
    same: ['아테네에서는 솔론이 개혁을 했어요(기원전 594년경).'],
    quiz: { q: '예루살렘 성전을 무너뜨린 바빌론의 왕은?', c: ['느부갓네살', '산헤립', '고레스', '알렉산더'], a: 0 } },
  { id: 'chron', at: [13, 1], icon: '📚', name: '역대기: 다시 읽는 왕국 역사', years: '포로 귀환 뒤에 정리',
    world: ['역대기는 포로에서 돌아온 사람들의 눈으로 왕국의 역사를 다시 정리한 책이에요.', '그래서 족보와 성전, 예배 이야기가 많이 나와요.', '이때 이 지역은 페르시아 제국의 한 지방이었어요.'],
    trace: '열왕기와 역대기를 나란히 읽으면 같은 사건을 다른 관점에서 볼 수 있어요. 역대기는 성전 재건을 앞둔 공동체에 「하나님이 다윗과 맺은 약속」을 다시 일깨워요.',
    same: ['같은 사건이 사무엘·열왕기와 어떻게 다르게 적혔는지 비교해 보면 새로워요.'],
    quiz: { q: '역대기를 정리한 사람들은 어느 시대 사람들일까요?', c: ['포로에서 돌아온 뒤', '출애굽 무렵', '사사 시대', '로마 시대'], a: 0 } },
  { id: 'return', at: [15, 1], icon: '🧱', name: '포로 귀환과 성전 재건', years: '기원전 538~515년경',
    world: ['페르시아의 고레스가 바빌론을 무너뜨리고(기원전 539년) 끌려온 민족들을 고향으로 돌려보냈어요.', '돌아온 사람들은 우여곡절 끝에 성전을 다시 지었어요(기원전 515년경).', '페르시아는 인도에서 이집트까지 이른 큰 제국이었어요.'],
    trace: '「고레스 원통」에는 고레스가 여러 민족과 신상들을 제자리로 돌려보냈다는 내용이 적혀 있어요(스 1장과 같은 정책).',
    same: ['중국에서는 공자(기원전 551~479년)가, 인도에서는 석가모니가 살던 시대예요.', '로마는 왕을 몰아내고 공화정을 시작했어요(기원전 509년).'],
    quiz: { q: '포로들을 고향으로 돌려보낸 페르시아의 왕은?', c: ['고레스', '느부갓네살', '바로', '알렉산더'], a: 0 } },
  { id: 'nehemiah', at: [16, 1], icon: '🏗️', name: '느헤미야와 성벽 재건', years: '기원전 445년경',
    world: ['느헤미야는 페르시아 왕 아닥사스다 1세의 술 맡은 신하였어요.', '52일 만에 예루살렘 성벽을 다시 쌓았어요(느 6:15).', '주변의 사마리아 총독 산발랏 등이 공사를 방해했어요.'],
    trace: '이집트 엘레판티네섬에서 나온 파피루스(기원전 407년)에 「사마리아 총독 산발랏의 아들들」이 나와요.',
    same: ['그리스 아테네에서 파르테논 신전 공사가 시작되었어요(기원전 447년).', '그리스가 페르시아와 싸운 마라톤 전투(기원전 490년)가 조금 앞선 일이에요.'],
    quiz: { q: '느헤미야가 예루살렘 성벽을 다시 쌓는 데 걸린 날은?', c: ['52일', '7일', '40일', '3년'], a: 0 } },
  { id: 'esther', at: [17, 1], icon: '👸', name: '에스더와 페르시아 궁전', years: '기원전 480년경',
    world: ['아하수에로 왕은 페르시아의 크세르크세스 1세(기원전 486~465년)로 보는 견해가 많아요.', '이야기의 무대 수산은 페르시아 왕들의 겨울 궁전이 있던 곳이에요.', '페르시아 제국 곳곳에 유대 사람들이 흩어져 살았어요.'],
    trace: '수산에서는 페르시아 왕궁의 큰 기둥 홀 터가 발굴되었어요. 에스더서에 나오는 왕궁의 화려한 묘사와 잘 어울려요.',
    same: ['크세르크세스는 그리스를 쳤다가 살라미스 해전(기원전 480년)에서 졌어요.'],
    quiz: { q: '에스더 이야기의 무대인 페르시아 궁전이 있던 곳은?', c: ['수산', '바빌론', '예루살렘', '아테네'], a: 0 } },
  { id: 'wisdom', at: [18, 1], icon: '🤔', name: '욥기와 고대의 지혜', years: '시대를 특정하기 어려움',
    world: ['욥기는 「의로운 사람이 왜 고난을 받는가」를 묻는 책이에요.', '고대 근동에는 고난 받는 의인을 다룬 바빌론의 시도 있었어요.', '욥이 산 「우스 땅」은 에돔이나 아라비아 쪽으로 보는 견해가 많아요.'],
    trace: '욥기는 언제 일어난 일인지 밝히지 않아요. 그래서 오히려 어느 시대 사람이든 자기 이야기로 읽을 수 있어요.',
    same: ['고대 이집트와 바빌론에도 지혜 문학이 많았어요. 성경의 지혜는 「여호와를 경외함」에서 출발한다는 점이 달라요.'],
    quiz: { q: '욥기가 깊이 다루는 물음은?', c: ['의인이 왜 고난을 받는가', '성전을 어떻게 짓는가', '왕을 어떻게 뽑는가', '절기를 언제 지키는가'], a: 0 } },
  { id: 'psalms', at: [19, 1], icon: '🎵', name: '시편: 이스라엘의 노래', years: '다윗 시대~포로 이후 (약 500년)',
    world: ['시편은 다윗 시대부터 포로 이후까지 여러 사람이 지은 노래 모음이에요.', '수금·비파·소고 같은 악기에 맞춰 성전에서 불렀어요.', '같은 뜻을 두 줄로 겹쳐 말하는 「평행법」이 히브리 시의 특징이에요.'],
    trace: '이웃 우가리트의 옛 시에도 평행법이 쓰였어요. 시편 29편은 가나안의 폭풍 신 노래를 떠올리게 하면서 그 영광을 여호와께 돌려요.',
    same: ['비슷한 시기 중국에서는 민요와 노래를 모은 「시경」이 만들어졌어요.'],
    quiz: { q: '같은 뜻을 두 줄로 겹쳐 말하는 히브리 시의 특징은?', c: ['평행법', '각운', '오언절구', '소네트'], a: 0 } },
  { id: 'proverbs', at: [20, 1], icon: '💡', name: '잠언·전도서·아가', years: '솔로몬 시대부터 모음',
    world: ['잠언은 솔로몬과 여러 현자들의 가르침을 모은 책이에요.', '왕궁에서 젊은 관리를 가르치던 교훈 문학의 형식을 닮았어요.', '전도서는 「해 아래」 삶의 허무를, 아가는 사랑의 아름다움을 노래해요.'],
    trace: '이집트의 「아메네모페의 교훈」은 잠언 22:17~24:22와 표현이 많이 닮았어요. 이웃 나라의 지혜도 받아들여 하나님을 경외하는 틀 안에 담은 거예요.',
    same: ['중국에서도 공자의 말을 모은 「논어」처럼 짧은 가르침을 모은 책이 나왔어요(시대는 더 뒤).'],
    quiz: { q: '잠언의 일부와 표현이 닮은 이집트의 지혜 문서는?', c: ['아메네모페의 교훈', '사자의 서', '길가메시 서사시', '함무라비 법전'], a: 0 } },
  { id: 'isaiah', at: [23, 1], icon: '📜', name: '이사야와 앗시리아의 그늘', years: '기원전 740~700년경',
    world: ['이사야는 웃시야 왕이 죽던 해(기원전 740년경)에 부름을 받았어요.', '앗시리아가 북이스라엘을 무너뜨리고 유다까지 위협하던 때예요.', '이사야는 강대국보다 하나님을 의지하라고 외쳤어요.'],
    trace: '1947년 사해 근처 동굴에서 기원전 2세기의 이사야서 두루마리가 통째로 발견되었어요. 지금 성경과 거의 같아서 큰 화제가 되었어요.',
    same: ['로마가 세워졌다고 전해지는 때(기원전 753년)와 가까워요.'],
    quiz: { q: '1947년 사해 근처에서 통째로 발견된 두루마리는?', c: ['이사야서', '창세기', '요한계시록', '욥기'], a: 0 } },
  { id: 'jeremiah', at: [24, 1], icon: '😢', name: '예레미야와 무너지는 예루살렘', years: '기원전 627~580년경',
    world: ['앗시리아가 지고 바빌론이 떠오르는 큰 변화의 시대였어요.', '유다는 이집트와 바빌론 사이에서 흔들렸어요.', '예레미야는 바빌론에 항복하라고 외쳐 미움을 받았어요.'],
    trace: '라기스에서 나온 질그릇 편지(기원전 588년경)에는 「아세가의 봉화가 보이지 않는다」는 글이 있어요. 예레미야 34:7의 상황과 이어져요.',
    same: ['그리스에서는 철학자 탈레스가 활동했어요.'],
    quiz: { q: '바빌론 침공 직전의 다급한 상황을 적은 질그릇 편지가 나온 곳은?', c: ['라기스', '아테네', '로마', '니느웨'], a: 0 } },
  { id: 'exile', at: [26, 1], icon: '🦁', name: '바빌론 포로기: 에스겔과 다니엘', years: '기원전 597~539년경',
    world: ['에스겔은 바빌론의 그발 강가에서 포로들과 함께 지내며 예언했어요.', '느부갓네살은 바빌론을 크고 화려한 도시로 꾸몄어요.', '다니엘은 바빌론에서 페르시아로 바뀌는 시대를 모두 겪었어요.'],
    trace: '바빌론 마지막 왕 나보니두스의 원통에 그 아들 「벨사살」의 이름이 나와요(단 5장). 한때 실존하지 않은 인물로 여겨졌던 이름이에요.',
    same: ['바빌론의 이슈타르 문(지금 베를린 박물관)이 이때 세워졌어요.', '그리스에서는 피타고라스가 활동했어요.'],
    quiz: { q: '다니엘 5장의 벨사살 이름이 나오는 기록은?', c: ['나보니두스 원통', '고레스 원통', '메사 비석', '로제타석'], a: 0 } },
  { id: 'minor', at: [28, 1], icon: '📯', name: '소선지서: 열두 예언자', years: '기원전 760~430년경',
    world: ['호세아·아모스는 북이스라엘이 번영하던 때(기원전 760년경) 정의를 외쳤어요.', '요나는 앗시리아의 도읍 니느웨로 보내졌어요.', '학개·스가랴는 포로 귀환 뒤 성전 재건을 격려했어요(기원전 520년).'],
    trace: '니느웨는 지금 이라크 모술 근처예요. 발굴된 앗시리아 궁전 벽에는 정복과 형벌 장면이 가득해, 요나가 그곳에 가기를 두려워한 까닭을 짐작하게 해요.',
    same: ['학개와 스가랴가 성전 재건을 외치던 때, 중국에서는 공자가 가르치고 있었어요.'],
    quiz: { q: '요나가 가라는 명령을 받은 앗시리아의 도읍은?', c: ['니느웨', '바빌론', '다메섹', '두로'], a: 0 } },
  { id: 'between', at: [39, 4], icon: '🕯️', name: '말라기와 마태 사이 400년', years: '기원전 430년경~기원전 4년경',
    world: ['알렉산더 대왕이 페르시아를 무너뜨리며(기원전 333년) 그리스 문화가 퍼졌어요.', '이집트 알렉산드리아에서 구약이 그리스어로 번역되었어요(70인역).', '셀레우코스 왕조의 박해에 맞서 마카비 가문이 성전을 되찾았어요(기원전 164년, 하누카의 유래).'],
    trace: '성경에 기록되지 않은 이 시대에 회당, 바리새파·사두개파, 그리스어 성경이 생겨나 신약의 무대가 마련되었어요. 기원전 63년에는 로마가 예루살렘에 들어왔어요.',
    same: ['중국에서는 진시황이 처음으로 천하를 통일했어요(기원전 221년).', '한반도에서는 위만 조선이 들어섰다가(기원전 194년경) 한 무제에게 무너졌어요(기원전 108년).'],
    quiz: { q: '성전을 되찾은 일을 기념하는 유대 명절은?', c: ['하누카', '유월절', '초막절', '부림절'], a: 0 } },
  { id: 'gospels', at: [40, 1], icon: '✝️', name: '예수님 시대: 로마의 평화', years: '기원전 4년경~기원후 30년경',
    world: ['로마의 첫 황제 아우구스투스가 지중해 세계를 다스렸어요(「로마의 평화」).', '유대는 헤롯 대왕과 그 아들들, 그리고 로마 총독이 다스렸어요.', '헤롯은 예루살렘 성전을 크고 웅장하게 다시 지었어요.'],
    trace: '1961년 가이사랴에서 「본디오 빌라도」의 이름이 새겨진 돌이 발견되었어요. 예루살렘에서는 대제사장 가야바 가문의 것으로 보이는 유골함도 나왔어요.',
    same: ['한반도에서는 신라(기원전 57년)·고구려(기원전 37년)·백제(기원전 18년)가 세워졌다고 전해져요.', '중국에서는 한나라가 잠시 끊겼다가 후한이 다시 섰어요(기원후 25년).'],
    quiz: { q: '예수님이 태어날 무렵 로마의 황제는?', c: ['아우구스투스', '네로', '알렉산더', '고레스'], a: 0 } },
  { id: 'acts', at: [44, 1], icon: '🛤️', name: '사도행전: 로마의 길 위로', years: '기원후 30~62년경',
    world: ['로마가 닦은 길과 안전한 바닷길 덕분에 복음이 빠르게 퍼졌어요.', '그리스어가 지중해 세계의 공통어여서 어디서나 말이 통했어요.', '글라우디오 황제는 유대인을 로마에서 내보냈어요(기원후 49년경, 행 18:2).'],
    trace: '그리스 델포이에서 나온 비문에 고린도 총독 「갈리오」의 이름이 있어요. 덕분에 바울이 고린도에 있던 때를 기원후 51~52년으로 잡을 수 있어요(행 18:12).',
    same: ['중국에 불교가 전해졌다고 전하는 때예요(기원후 67년경).'],
    quiz: { q: '바울의 고린도 체류 연대를 알려 준 비문에 나오는 총독은?', c: ['갈리오', '빌라도', '벨릭스', '헤롯'], a: 0 } },
  { id: 'paul', at: [45, 1], icon: '✉️', name: '바울 서신과 로마 세계의 도시', years: '기원후 50~67년경',
    world: ['로마·고린도·에베소는 수십만 명이 사는 큰 국제 도시였어요.', '에베소의 아르데미 신전은 세계 7대 불가사의로 꼽혔어요.', '기원후 64년 로마 대화재 뒤 네로 황제가 그리스도인을 박해했어요.'],
    trace: '바울은 편지를 대필자에게 받아 적게 하고 끝에 직접 인사를 썼어요(살후 3:17). 당시 편지 형식(보내는 이 → 받는 이 → 인사 → 감사)을 그대로 따랐어요.',
    same: ['한반도에서는 고구려·신라·백제가 나라의 틀을 갖춰 가던 때예요.'],
    quiz: { q: '세계 7대 불가사의로 꼽힌 신전이 있던 도시는?', c: ['에베소', '예루살렘', '로마', '빌립보'], a: 0 } },
  { id: 'general', at: [58, 1], icon: '🔥', name: '공동 서신: 박해 속의 교회', years: '기원후 60~90년경',
    world: ['기원후 70년 로마 장군 티투스가 예루살렘과 성전을 무너뜨렸어요.', '교회는 유대 사회와 로마 사회 양쪽에서 압박을 받았어요.', '히브리서·베드로전서는 고난 속에서 끝까지 견디라고 격려해요.'],
    trace: '로마의 「티투스 개선문」에는 군인들이 예루살렘 성전의 일곱 등잔대(메노라)를 메고 가는 장면이 새겨져 있어요.',
    same: ['마사다 요새의 마지막 항전이 끝났어요(기원후 73년경).'],
    quiz: { q: '로마 티투스 개선문에 새겨진 성전 기구는?', c: ['일곱 등잔대', '언약궤', '놋뱀', '돌판'], a: 0 } },
  { id: 'revelation', at: [66, 1], icon: '🌈', name: '요한계시록: 소아시아의 일곱 교회', years: '기원후 95년경',
    world: ['도미티아누스 황제(기원후 81~96년)는 자신을 「주이며 신」으로 부르게 했어요.', '소아시아(지금의 튀르키예 서부) 도시들에서는 황제 숭배가 활발했어요.', '요한은 밧모섬에 갇혀 일곱 교회에 편지를 보냈어요.'],
    trace: '일곱 교회가 있던 에베소·서머나·버가모·두아디라·사데·빌라델비아·라오디게아는 실제로 한 바퀴 도는 우편 길 순서대로 놓여 있어요.',
    same: ['중국 후한에서는 채륜이 종이 만드는 법을 개량했어요(기원후 105년).'],
    quiz: { q: '요한이 계시를 받을 때 갇혀 있던 섬은?', c: ['밧모섬', '크레타섬', '구브로섬', '몰타섬'], a: 0 } },
];

// 정답 위치를 고르게: 보기를 시대 순서대로 돌려 놓는다
BI_ERAS.forEach((E, i) => { const Q = E.quiz, r = (i * 3 + 1) % Q.c.length, ans = Q.c[Q.a]; Q.c = Q.c.slice(r).concat(Q.c.slice(0, r)); Q.a = Q.c.indexOf(ans); });

// 각 시대가 시작되는 일차(그 장을 읽는 날). 같은 날 두 시대가 겹치면 뒤의 것을 다음 날로 미룬다.
const BI_ERA_DAY = (() => {
  const key = (b, c) => b * 1000 + c, out = {};
  let last = 0;
  for (const E of BI_ERAS) {
    const k = key(E.at[0], E.at[1]);
    let d = BI_PLAN.findIndex((p) => key(p[0], p[1]) <= k && k <= key(p[2], p[3])) + 1;
    if (d <= last) d = last + 1;
    out[E.id] = d; last = d;
  }
  return out;
})();
const biEraOfDay = (n) => { let cur = BI_ERAS[0]; for (const E of BI_ERAS) if (BI_ERA_DAY[E.id] <= n) cur = E; return cur; };
const biEraStartingOn = (n) => BI_ERAS.find((E) => BI_ERA_DAY[E.id] === n) || null;
const biEraById = (id) => BI_ERAS.find((E) => E.id === id);
const biEraOpen = (E) => BI_ERA_DAY[E.id] <= Math.min(BI_DAYS, biSummary().cursor);   // 지금 읽는 곳까지 열린 시대
const biEq = () => { const s = biS(); return (s.eq = s.eq || {}); };   // 시대 퀴즈에서 고른 답

// 읽기를 마친 일차 본문 아래: 오늘의 묵상 + (새 시대면) 시대 카드 안내
function biMedHTML(n, D) {
  const M = BI_MED[n]; if (!M) return '';
  const [b, c, v, q, pr] = M;
  const part = D && D.parts.find((p) => p.b === b && p.c === c), text = part && part.v[v - 1];
  if (!text) return '';
  return `<div class="bi-med"><h4>🌿 오늘의 묵상</h4>
    <button type="button" class="bi-med-v" data-bix="goto:${b}.${c}.${v}"><span>“${esc(text)}”</span><cite>${esc(BI_BOOKS[b - 1])} ${c}:${v}</cite></button>
    <p class="bi-med-q"><b>💭</b><span>${esc(q)}</span></p>
    <p class="bi-med-p"><b>🙏</b><span>${esc(pr)}</span></p>
    <div class="bi-med-ft"><button type="button" data-bix="medsave:${n}">✍️ 내 한 줄 남기기</button><span class="muted small">묵상 글은 초안이에요</span></div></div>`;
}
function biEraTeaserHTML(n) {
  const E = biEraStartingOn(n); if (!E) return '';
  return `<button type="button" class="bi-era-teaser" data-bix="era:${E.id}"><span>${E.icon}</span><div><small>새 시대에 들어왔어요 · 그때 세계는?</small><b>${esc(E.name)}</b></div><i>›</i></button>`;
}
function biEraLineHTML() {
  const cur = Math.min(BI_DAYS, biSummary().cursor), E = biEraOfDay(cur);
  return `<button type="button" class="bi-eraline" data-bix="era:${E.id}"><span>🗺️ 지금 읽는 시대</span><b>${E.icon} ${esc(E.name)}</b><small>${esc(E.years)}</small><i>›</i></button>`;
}
// 일요일 쉼의 날: 이번 주 묵상 구절 모아 보기
function biWeekMedHTML(days) {
  const xs = days.filter((n) => BI_MED[n] && biIsDone(n)); if (!xs.length) return '';
  return `<div class="bi-wkmed"><small>이번 주 묵상 구절 — 마음에 남은 한 구절을 다시 열어 보세요</small><div>${xs.map((n) => { const [b, c, v] = BI_MED[n]; return `<button type="button" data-bi="open:${n}">${esc(BI_ABBR[b - 1])} ${c}:${v}</button>`; }).join('')}</div></div>`;
}

function renderBiEra(id) {
  ++viewToken; stopRec(); hideTip(); session = null; biTimerStop();
  const E = biEraById(id) || BI_ERAS[0], i = BI_ERAS.indexOf(E), prev = BI_ERAS[i - 1], next = BI_ERAS[i + 1];
  const ans = biEq()[E.id], answered = ans != null, Q = E.quiz;
  app.innerHTML = `<section class="panel bi-era"><div class="det-head"><button class="back-btn" data-bix="eraback" aria-label="돌아가기" title="돌아가기">←</button><h2>그때 세계는 <small class="muted">${i + 1} / ${BI_ERAS.length}</small></h2></div>
    <div class="bi-era-hd"><span>${E.icon}</span><div><b>${esc(E.name)}</b><small>${esc(E.years)} · ${BI_ERA_DAY[E.id]}일차부터</small></div></div>
    <h4>🌍 그때 주변 세계</h4><ul>${E.world.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    <h4>🔎 성경 밖의 흔적</h4><p>${esc(E.trace)}</p>
    <h4>🕰️ 같은 시기 다른 곳</h4><ul>${E.same.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    <div class="bi-eq"><h4>❓ 한 문제</h4><p>${esc(Q.q)}</p><div class="bi-eq-c">${Q.c.map((t, k) => `<button type="button" data-bix="eq:${E.id}.${k}"${answered ? ' disabled' : ''} class="${answered ? (k === Q.a ? 'ok' : k === ans ? 'no' : '') : ''}">${esc(t)}</button>`).join('')}</div>
      ${answered ? `<p class="small ${ans === Q.a ? 'good' : 'muted'}">${ans === Q.a ? '맞았어요!' : `정답은 「${esc(Q.c[Q.a])}」예요.`}</p>` : '<p class="muted small">처음 맞히면 🎋 3</p>'}</div>
    <p class="muted small">연대는 대략이며 학자마다 견해가 다른 곳이 있어요. 설명은 초안이에요.</p>
    <div class="row bi-era-nav">${prev ? `<button type="button" data-bix="era:${prev.id}">‹ ${esc(prev.name)}</button>` : '<span></span>'}${next ? (biEraOpen(next) ? `<button type="button" data-bix="era:${next.id}">${esc(next.name)} ›</button>` : `<button type="button" disabled>🔒 다음 시대는 읽으면 열려요</button>`) : '<span></span>'}</div>
  </section>`;
  window.scrollTo(0, 0);
}
let biEraBack = null;
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-bix]'); if (!el || curSubject() !== 'bi') return;
  const s = el.dataset.bix, k = s.slice(0, s.indexOf(':') < 0 ? s.length : s.indexOf(':')), v = s.slice(k.length + 1);
  if (k === 'era') { if (!document.querySelector('.bi-era')) biEraBack = document.querySelector('.bi-day') && biDayN ? biDayN : null; return renderBiEra(v); }
  if (k === 'eraback') { const n = biEraBack; biEraBack = null; return n ? renderBiDay(n, biDayBack) : go('home'); }
  if (k === 'eq') {
    const [id, kk] = v.split('.'), E = biEraById(id); if (!E || biEq()[id] != null) return;
    biEq()[id] = +kk; save();
    if (+kk === E.quiz.a && typeof bamOnce === 'function') { const g = bamOnce('bi:era:' + id, 3); if (g && typeof toast === 'function') toast(`맞았어요! 🎋 +${g}`, 'good'); }
    return renderBiEra(id);
  }
  if (k === 'goto') {
    const [b, c, vv] = v.split('.'), p = document.querySelector(`#bi-text p[data-b="${b}"][data-c="${c}"][data-v="${vv}"]`);
    if (p) { p.scrollIntoView({ behavior: 'smooth', block: 'center' }); p.classList.add('bi-flash'); setTimeout(() => p.classList.remove('bi-flash'), 1600); }
    return;
  }
  if (k === 'medsave') {
    const n = +v, M = BI_MED[n], D = biDayData; if (!M || !D) return;
    const [b, c, vv] = M, part = D.parts.find((p) => p.b === b && p.c === c), quote = part && part.v[vv - 1]; if (!quote) return;
    const x = { day: n, b1: b, c1: c, v1: vv, b2: b, c2: c, v2: vv, quote };
    x.ref = biRefOf(x);
    return biNoteDialog(x);
  }
});

/* ============ 모임방 대화 (2026-12-22 1단계: 앱 안 채팅) ============
 * rooms/{코드}/msgs/{id} = { uid, name, text, at(서버 시각) }. 방 멤버만 읽고 쓴다(Firestore 규칙, src/FIREBASE-SETUP.md).
 * 화면을 열어 둔 동안 onSnapshot 으로 바로 보이고, 내가 들어간 성경 방마다 최근 글을 지켜보며 안 읽은 수를 아래 메뉴 「모임방」에 띄운다.
 * 읽은 곳은 이 기기 S.chatSeen[코드] = 마지막으로 본 글 시각(ms). 휴대폰 알림(앱이 꺼져 있을 때)은 2단계. */
const CHAT = { watch: {}, unread: {}, last: {}, open: null };
const chatSeen = () => (S.chatSeen = S.chatSeen || {});
const chatMs = (d) => { const t = d.at; return t && t.toMillis ? t.toMillis() : (typeof t === 'number' ? t : Date.now()); };
const chatMuted = (code) => !!(S.chatMute && S.chatMute[code]);
// 알림을 눌렀는데 앱이 이미 열려 있으면 sw.js 가 주소를 알려 준다 → 그 방으로
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', (e) => {
  const d = e.data || {}; if (d.type !== 'open' || !d.url) return;
  const h = String(d.url).match(/#chat=([A-Z0-9]{6})$/); if (!h || curSubject() !== 'bi') return;
  if (CLOUD.rooms && CLOUD.rooms[h[1]]) renderBiChat(h[1]); else history.replaceState(null, '', '#chat=' + h[1]);   // 로그인 확인 뒤 chatWatch 가 연다
});
const chatBiRooms = () => (typeof myRooms === 'function' ? myRooms('bi') : []);

function chatWatch() {
  if (typeof CLOUD === 'undefined' || !CLOUD.db || !CLOUD.user || curSubject() !== 'bi') return;
  const want = new Set(chatBiRooms());
  for (const k of Object.keys(CHAT.watch)) if (!want.has(k)) { CHAT.watch[k](); delete CHAT.watch[k]; delete CHAT.unread[k]; }
  for (const k of want) {
    if (CHAT.watch[k]) continue;
    CHAT.watch[k] = CLOUD.db.collection(`rooms/${k}/msgs`).orderBy('at', 'desc').limit(30).onSnapshot((snap) => {
      const me = CLOUD.user && CLOUD.user.uid, seen = chatSeen()[k] || 0; let n = 0, last = 0;
      snap.forEach((d) => { const x = d.data({ serverTimestamps: 'estimate' }), t = chatMs(x); last = Math.max(last, t); if (x.uid !== me && t > seen) n++; });
      CHAT.last[k] = last;
      CHAT.unread[k] = CHAT.open === k ? 0 : n;
      chatBadges();
    }, () => { /* 방이 없어졌거나 규칙이 아직 없음 */ });
  }
  chatBadges();
  const h = location.hash.match(/^#chat=([A-Z0-9]{6})$/);   // 알림을 눌러 들어온 경우(2단계에서 씀)
  if (h && want.has(h[1])) { history.replaceState(null, '', location.pathname + location.search); renderBiChat(h[1]); }
}
function chatReset() { Object.values(CHAT.watch).forEach((f) => f()); CHAT.watch = {}; CHAT.unread = {}; chatStop(); chatBadges(); }
function chatBadges() {
  const tot = Object.values(CHAT.unread).reduce((a, b) => a + b, 0);
  const nb = document.querySelector('nav button[data-view="share"]');
  if (nb) { let e = nb.querySelector('.nav-badge'); if (!e) { e = document.createElement('span'); e.className = 'nav-badge'; nb.appendChild(e); } e.textContent = tot > 99 ? '99+' : tot; e.hidden = !tot; }
  document.querySelectorAll('[data-bix^="chat:"]').forEach((b) => { const n = CHAT.unread[b.dataset.bix.slice(5)] || 0; const s = b.querySelector('em'); if (s) { s.textContent = n > 99 ? '99+' : n; s.hidden = !n; } });
}
// 모임방 목록 한 줄에 붙는 대화 버튼 (cloud.js drawRooms 가 부른다)
// 「모임방」 탭을 누르면: 대화방을 열어 둔 채 다른 탭에 갔던 경우 그 대화방으로 (ko.js koShare 가 부른다)
function chatResume() {
  const k = CHAT.resume;
  if (!k || !CLOUD.user || !(CLOUD.rooms && CLOUD.rooms[k])) { CHAT.resume = null; return false; }
  renderBiChat(k); return true;
}
function chatBtnHTML(k) { const n = CHAT.unread[k] || 0; return `<button class="icon ch-open" data-bix="chat:${k}">💬 대화<em${n ? '' : ' hidden'}>${n}</em></button>`; }

const chatTime = (t) => { const d = new Date(t), h = d.getHours(); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`; };
const chatDay = (t) => { const d = new Date(t); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`; };
function chatAv(m) {
  const nm = (m && m.name) || '?', ini = esc([...nm.trim()][0] || '?');
  const src = m && typeof m.av === 'string' && (/^data:image\/jpeg;base64,/.test(m.av) || /^https:\/\//.test(m.av)) ? m.av : '';
  return `<span class="ch-av"><i>${ini}</i>${src ? `<img src="${esc(src)}" alt="" onerror="this.remove()">` : ''}</span>`;
}

let chatUnsub = null, chatMemUnsub = null, chatVis = null;
function chatStop() {
  if (chatUnsub) { chatUnsub(); chatUnsub = null; }
  if (chatMemUnsub) { chatMemUnsub(); chatMemUnsub = null; }
  if (chatVis) { document.removeEventListener('visibilitychange', chatVis); chatVis = null; }
  CHAT.open = null; document.body.classList.remove('ch-typing', 'ch-open');
  if (window.visualViewport) { window.visualViewport.onresize = null; window.visualViewport.onscroll = null; }
  window.onresize = null;
}
async function renderBiChat(code) {
  const tk = ++viewToken; stopRec(); hideTip(); session = null; if (typeof biTimerStop === 'function') biTimerStop(); chatStop();
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.view === 'share'));
  const name = (CLOUD.rooms && CLOUD.rooms[code]) || code;
  app.innerHTML = `<section class="panel bi-chat"><div class="det-head"><button class="back-btn" data-bix="chatback" aria-label="돌아가기" title="돌아가기">←</button><h2>💬 ${esc(name)} <small class="muted" id="ch-cnt"></small></h2><button type="button" class="ch-bell" id="ch-bell" data-bix="chatmute:${code}" aria-label="이 방 알림" title="이 방 알림">${chatMuted(code) ? '🔕' : '🔔'}</button></div>
    ${typeof pushHomeHtml === 'function' ? pushHomeHtml('bi', 'ch-push') : ''}
    <div class="ch-list" id="ch-list"><p class="muted">대화를 불러오는 중…</p></div>
    <form class="ch-form" id="ch-form"><textarea id="ch-in" rows="1" maxlength="500" placeholder="메시지 입력" enterkeyhint="send"></textarea><button type="submit" class="ch-send" id="ch-send" aria-label="보내기" title="보내기" disabled>↑</button></form>
    <p class="build-msg" id="ch-msg"></p></section>`;
  if (typeof pushWire === 'function') { pushWire(app); if (typeof pushRefresh === 'function') pushRefresh('bi'); }
  if (!CLOUD.user || !CLOUD.db) { document.getElementById('ch-list').innerHTML = '<p class="muted">로그인하면 방 사람들과 대화할 수 있어요.</p>'; return; }
  CHAT.open = code; CHAT.unread[code] = 0; chatBadges();
  const list = document.getElementById('ch-list'), inp = document.getElementById('ch-in'), form = document.getElementById('ch-form');
  // 대화 화면은 화면에 고정: 머리 아래부터 아래 메뉴(입력 중이면 키보드) 위까지. 글이 많아지면 목록 안에서만 스크롤
  window.scrollTo(0, 0);
  const sec = app.querySelector('.bi-chat');
  const topBase = Math.max(0, app.getBoundingClientRect().top);
  document.body.classList.add('ch-open');
  const mo = new MutationObserver(() => { if (!sec.isConnected) { mo.disconnect(); if (CHAT.open === code) chatStop(); else document.body.classList.remove('ch-open'); } });   // 다른 화면으로 가면 고정을 푼다
  mo.observe(app, { childList: true });
  const fit = () => {
    if (!sec.isConnected) return;
    const vv = window.visualViewport, vh = vv ? vv.height : window.innerHeight, off = vv ? vv.offsetTop : 0;
    const nav = document.body.classList.contains('ch-typing') ? 0 : ((document.querySelector('header nav') || {}).offsetHeight || 0);
    sec.style.top = (off + topBase) + 'px';
    sec.style.height = Math.max(220, vh - topBase - nav - 6) + 'px';
  };
  CHAT.resume = code;   // 다른 탭에 갔다가 「모임방」으로 돌아오면 이 대화방을 다시 연다
  let members = {}, msgsNow = null, first = true;
  // 방 멤버(이름·사진·읽은 곳 chatRead)를 실시간으로: 누가 읽으면 안 읽은 수가 바로 줄어든다
  chatMemUnsub = CLOUD.db.collection(`rooms/${code}/members`).onSnapshot((ms) => {
    if (tk !== viewToken) return;
    members = {}; ms.forEach((d) => { members[d.id] = d.data(); });
    const c = document.getElementById('ch-cnt'); if (c) c.textContent = Object.keys(members).length ? `${Object.keys(members).length}명` : '';
    if (msgsNow) draw(msgsNow);
  }, () => { /* 읽지 못해도 글은 보인다 */ });
  // 내가 읽은 곳을 방 멤버 문서에 남긴다(화면을 보고 있을 때만)
  let readSent = 0;
  const markRead = () => {
    if (!msgsNow || !msgsNow.length || document.visibilityState !== 'visible' || CHAT.open !== code) return;
    const last = msgsNow[msgsNow.length - 1].t, me = CLOUD.user.uid, mine = members[me];
    if (last <= Math.max(readSent, (mine && mine.chatRead) || 0)) return;
    readSent = last; if (mine) mine.chatRead = last;
    CLOUD.db.doc(`rooms/${code}/members/${me}`).set({ chatRead: last }, { merge: true }).catch(() => { readSent = 0; });
  };
  chatVis = () => { if (document.visibilityState === 'visible') { markRead(); if (msgsNow) draw(msgsNow); } };
  document.addEventListener('visibilitychange', chatVis);
  const unreadOf = (m) => { let n = 0; for (const [uid, v] of Object.entries(members)) if (uid !== m.uid && ((v && v.chatRead) || 0) < m.t) n++; return n; };
  const draw = (msgs) => {
    msgsNow = msgs;
    const me = CLOUD.user.uid, nearEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
    let html = '', prevDay = '', prevUid = '';
    msgs.forEach((m, i) => {
      const day = chatDay(m.t), nx = msgs[i + 1];
      if (day !== prevDay) { html += `<div class="ch-day"><span>${day}</span></div>`; prevDay = day; prevUid = ''; }
      const mine = m.uid === me, head = !mine && m.uid !== prevUid;
      const showT = !nx || nx.uid !== m.uid || chatTime(nx.t) !== chatTime(m.t) || chatDay(nx.t) !== day;
      const who = members[m.uid] || { name: m.name };
      html += `<div class="ch-row${mine ? ' me' : ''}${head ? ' head' : ''}">${mine ? '' : head ? chatAv(who) : '<span class="ch-av sp"></span>'}<div class="ch-col">${head ? `<small class="ch-nm">${esc(who.name || m.name || '-')}</small>` : ''}<div class="ch-line"><div class="ch-bub"${mine ? ` data-bix="chatdel:${m.id}"` : ''}>${esc(m.text)}</div>${(() => { const n = unreadOf(m); return n || showT ? `<div class="ch-meta">${n ? `<b class="ch-unr">${n}</b>` : ''}${showT ? `<time>${chatTime(m.t)}</time>` : ''}</div>` : ''; })()}</div></div></div>`;
      prevUid = m.uid;
    });
    list.innerHTML = html || '<p class="muted ch-empty">아직 대화가 없어요. 오늘 읽은 말씀 이야기로 먼저 인사해 보세요 🙂</p>';
    if (first || nearEnd) list.scrollTop = list.scrollHeight;
    first = false;
    const last = msgs.length ? msgs[msgs.length - 1].t : 0;
    if (last > (chatSeen()[code] || 0)) { chatSeen()[code] = last; save(); }
    markRead();
  };
  chatUnsub = CLOUD.db.collection(`rooms/${code}/msgs`).orderBy('at', 'desc').limit(200).onSnapshot((snap) => {
    if (tk !== viewToken) { chatStop(); return; }
    const msgs = []; snap.forEach((d) => { const x = d.data({ serverTimestamps: 'estimate' }); msgs.push({ id: d.id, uid: x.uid, name: x.name, text: String(x.text || ''), t: chatMs(x) }); });
    draw(msgs.reverse());
  }, (e) => { if (tk === viewToken) list.innerHTML = `<p class="build-msg bad">${esc(/permission/i.test(String(e && (e.code || e.message))) ? '대화를 열 수 없어요. 관리자가 Firebase 보안 규칙에 「모임방 대화」를 추가해야 해요.' : cloudErrText(e))}</p>`; });
  const grow = () => { inp.style.height = 'auto'; inp.style.height = Math.min(110, inp.scrollHeight) + 'px'; document.getElementById('ch-send').disabled = !inp.value.trim(); fit(); };
  inp.addEventListener('input', grow);
  inp.addEventListener('focus', () => { document.body.classList.add('ch-typing'); setTimeout(() => { fit(); list.scrollTop = list.scrollHeight; }, 250); });
  inp.addEventListener('blur', () => { setTimeout(() => { document.body.classList.remove('ch-typing'); fit(); }, 150); });
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) { e.preventDefault(); form.requestSubmit(); } });
  form.onsubmit = async (e) => {
    e.preventDefault();
    const text = inp.value.trim(); if (!text) return;
    const btn = document.getElementById('ch-send'); btn.disabled = true;
    const u = CLOUD.user;
    try {
      await CLOUD.db.collection(`rooms/${code}/msgs`).add({ uid: u.uid, name: (u.displayName || (u.email || '').split('@')[0]).slice(0, 40), text: text.slice(0, 500), at: firebase.firestore.FieldValue.serverTimestamp() });
      inp.value = ''; grow(); list.scrollTop = list.scrollHeight;
    } catch (err) { const m = document.getElementById('ch-msg'); if (m) { m.className = 'build-msg bad'; m.textContent = /permission/i.test(String(err && (err.code || err.message))) ? '보내지 못했어요. 이 방 멤버인지, 보안 규칙이 추가되었는지 확인해 주세요.' : cloudErrText(err); } }
    btn.disabled = !inp.value.trim(); inp.focus();
  };
  if (window.visualViewport) { window.visualViewport.onresize = fit; window.visualViewport.onscroll = fit; }
  window.onresize = fit;
  fit(); list.scrollTop = list.scrollHeight;
}
app.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-bix]'); if (!el || curSubject() !== 'bi') return;
  const s = el.dataset.bix;
  if (s.startsWith('chat:')) return renderBiChat(s.slice(5));
  if (s === 'chatback') { chatStop(); CHAT.resume = null; return go('share'); }
  if (s.startsWith('chatmute:')) {   // 이 방 휴대폰 알림 켜기/끄기 → private/{uid}.chatMute[코드] (알림 서버가 읽는다)
    const code = s.slice(9), m = !chatMuted(code);
    (S.chatMute = S.chatMute || {})[code] = m; save();
    el.textContent = m ? '🔕' : '🔔';
    toast(m ? '이 방 알림을 껐어요' : '이 방 알림을 켰어요', 'good');
    try { await CLOUD.db.doc(`private/${CLOUD.user.uid}`).set({ chatMute: { [code]: m } }, { merge: true }); } catch (err) { toast(cloudErrText(err), 'bad'); }
    return;
  }
  if (s.startsWith('chatdel:')) {
    const code = CHAT.open; if (!code) return;
    if (!(await askConfirm('이 메시지를 지울까요?'))) return;
    try { await CLOUD.db.doc(`rooms/${code}/msgs/${s.slice(8)}`).delete(); } catch (err) { toast(cloudErrText(err), 'bad'); }
  }
});
// 다른 화면으로 가면 대화 듣기를 끊는다(안 읽은 수 지켜보기는 계속)
document.addEventListener('click', (e) => { const b = e.target.closest('nav button[data-view]'); if (b && CHAT.open) chatStop(); }, true);

/* ============ 모임방 초대 (2026-12-23) ============
 * 「초대」 → 같은 과목 사용자 목록(dir/bi/members, 이름·사진) → 누르면 invites/{그 사람}/items/{방 코드} = {from, fromName, room, subject, at}.
 * 받은 사람은 앱(매일 성경)을 열어 두면 바로 초대 창이 뜨고, 수락하면 코드 입력 없이 그 방에 들어간다. 거절하면 초대를 지운다.
 * 앱이 꺼져 있을 때의 휴대폰 알림은 대화 알림과 함께 2단계. */
async function roomInvitePick(code, sj) {
  if (!CLOUD.user || !CLOUD.db) return;
  const room = (CLOUD.rooms && CLOUD.rooms[code]) || code;
  const inRoom = new Set(((CLOUD.cache && CLOUD.cache['room:' + code]) || []).map((r) => r.id));
  const ov = document.createElement('div'); ov.className = 'modal-ov';
  ov.innerHTML = `<div class="modal inv-pick" role="dialog" aria-modal="true"><h4>➕ 「${esc(room)}」에 초대하기</h4>
    <input type="search" class="inv-q" placeholder="이름으로 찾기" autocomplete="off">
    <div class="inv-list"><p class="muted">사용자 목록을 불러오는 중…</p></div>
    <p class="muted small">매일 성경을 쓰는 사람 가운데 초대 받기를 켠 사람만 보여요. 누르면 초대가 가고, 상대가 수락하면 이 방에 들어와요.</p>
    <div class="row"><button type="button" data-x>닫기</button></div></div>`;
  document.body.appendChild(ov);
  const close = () => ov.remove();
  ov.querySelector('[data-x]').onclick = close;
  ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
  const box = ov.querySelector('.inv-list'), q = ov.querySelector('.inv-q');
  let users = [];
  try {
    const snap = await CLOUD.db.collection(`dir/${sj}/members`).get();
    snap.forEach((d) => { if (d.id !== CLOUD.user.uid) users.push({ id: d.id, ...d.data() }); });
    users.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ko'));
  } catch (e) { box.innerHTML = `<p class="build-msg bad">${esc(/permission/i.test(String(e && (e.code || e.message))) ? '초대 목록을 열 수 없어요. 관리자가 Firebase 보안 규칙에 「모임방 초대」를 추가해야 해요.' : cloudErrText(e))}</p>`; return; }
  const sent = new Set();
  const draw = () => {
    const t = q.value.trim().toLowerCase(), xs = users.filter((u) => !t || String(u.name || '').toLowerCase().includes(t));
    box.innerHTML = xs.length ? xs.map((u) => {
      const st = inRoom.has(u.id) ? '참여 중' : sent.has(u.id) ? '초대함' : '';
      return `<button type="button" class="inv-u" data-u="${esc(u.id)}"${st ? ' disabled' : ''}>${chatAv(u)}<b>${esc(u.name || '-')}</b>${st ? `<small>${st}</small>` : '<i>초대</i>'}</button>`;
    }).join('') : `<p class="muted">${users.length ? '찾는 이름이 없어요.' : '아직 초대할 수 있는 사용자가 없어요.'}</p>`;
    box.querySelectorAll('.inv-u:not([disabled])').forEach((b) => {
      b.onclick = async () => {
        const u = users.find((x) => x.id === b.dataset.u); if (!u) return;
        if (!(await askConfirm(`${u.name || '이 사용자'}님을 「${room}」에 초대할까요?`))) return;
        b.disabled = true;
        try {
          const me = CLOUD.user;
          await CLOUD.db.doc(`invites/${u.id}/items/${code}`).set({ from: me.uid, fromName: (me.displayName || (me.email || '').split('@')[0]).slice(0, 40), room: String(room).slice(0, 40), subject: sj, at: firebase.firestore.FieldValue.serverTimestamp() });
          sent.add(u.id); toast(`${u.name || ''}님에게 초대를 보냈어요`, 'good'); draw();
        } catch (e) { b.disabled = false; toast(/permission/i.test(String(e && (e.code || e.message))) ? '이미 초대했거나(상대가 아직 답하지 않음) 보낼 수 없어요.' : cloudErrText(e), 'bad'); }
      };
    });
  };
  q.addEventListener('input', draw);
  draw();
}

const INV = { unsub: null, uid: null, shown: new Set(), queue: [], open: false };
function inviteWatch() {
  const u = typeof CLOUD !== 'undefined' && CLOUD.user;
  if (INV.unsub && (!u || INV.uid !== u.uid)) { INV.unsub(); INV.unsub = null; INV.uid = null; INV.queue = []; }
  if (!u || !CLOUD.db || INV.unsub || curSubject() !== 'bi') return;
  INV.uid = u.uid;
  INV.unsub = CLOUD.db.collection(`invites/${u.uid}/items`).onSnapshot((snap) => {
    snap.forEach((d) => { const x = d.data() || {}; if ((x.subject || 'bi') !== 'bi' || INV.shown.has(d.id)) return; INV.shown.add(d.id); INV.queue.push({ code: d.id, ...x }); });
    inviteNext();
  }, () => { /* 규칙이 아직 없음 */ });
}
function inviteNext() {
  if (INV.open || !INV.queue.length) return;
  const iv = INV.queue.shift(), code = iv.code;
  const del = () => CLOUD.db.doc(`invites/${INV.uid}/items/${code}`).delete().catch(() => {});
  if (CLOUD.rooms && CLOUD.rooms[code]) { del(); return inviteNext(); }   // 이미 들어간 방
  INV.open = true;
  const ov = document.createElement('div'); ov.className = 'modal-ov';
  ov.innerHTML = `<div class="modal inv-ask" role="dialog" aria-modal="true"><div class="inv-ic">📨</div><h4>모임방 초대</h4>
    <p><b></b>님이 <b></b> 모임방에 초대했어요.</p><p class="muted small">수락하면 코드 입력 없이 바로 들어가요.</p>
    <div class="row inv-btns"><button type="button" data-no>거절</button><button type="button" data-later>나중에</button><button type="button" class="primary" data-ok>수락</button></div></div>`;
  const bs = ov.querySelectorAll('p b'); bs[0].textContent = iv.fromName || '누군가'; bs[1].textContent = `「${iv.room || code}」`;
  const done = () => { ov.remove(); INV.open = false; setTimeout(inviteNext, 300); };
  ov.querySelector('[data-no]').onclick = () => { del(); done(); };
  ov.querySelector('[data-later]').onclick = () => done();   // 다음에 앱을 열면 다시 뜬다
  ov.querySelector('[data-ok]').onclick = async () => {
    const ok = ov.querySelector('[data-ok]'); ok.disabled = true; ok.textContent = '들어가는 중…';
    try {
      const snap = await CLOUD.db.doc(`rooms/${code}`).get();
      if (!snap.exists) { del(); toast('없어진 모임방이에요', 'bad'); return done(); }
      const name = snap.data().name || iv.room || code;
      await cloudJoinRoom(code, name, 'bi');
      await del();
      CLOUD.scope = 'room:' + code; CLOUD.cache = {};
      toast(`「${name}」 모임방에 들어왔어요`, 'good');
      done(); go('share');
    } catch (e) { ok.disabled = false; ok.textContent = '수락'; toast(cloudErrText(e), 'bad'); }
  };
  document.body.appendChild(ov);
}
