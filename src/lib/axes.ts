import type { AxisDef, Domain } from "./types";

const durability: AxisDef = {
  key: "durability",
  label: "내구성·AS",
  keys: ["내구", "고장", "파손", "수리", "a/s", "as센터", "as 받", "고질병", "불량", "갈라", "벗겨", "삐걱", "durab", "broke", "broken", "crack", "peel", "warranty", "repair", "rma", "defect", "hinge", "creak", "squeak", "fell apart", "wear"],
  parts: [["힌지", "힌지", "hinge"], ["이어패드", "이어패드", "earpad", "ear pad", "ear cushion"], ["헤드밴드", "헤드밴드", "headband"], ["외관 마감", "도장", "코팅", "finish", "coating", "paint"], ["충전 단자", "충전단자", "포트", "port", "usb-c"], ["케이스", "케이스", "case"]],
};

const battery: AxisDef = {
  key: "battery",
  label: "배터리",
  keys: ["배터리", "충전", "방전", "사용시간", "battery", "charge", "charging", "drain", "hours of"],
  parts: [["충전 속도", "고속충전", "충전 속도", "fast charg", "charging speed"], ["대기 전력", "대기", "standby", "idle drain"]],
};

export const AXES: Record<Domain, AxisDef[]> = {
  audio: [
    { key: "sound", label: "음질", keys: ["음질", "저음", "고음", "중음", "해상도", "사운드", "이퀄", "eq", "sound", "bass", "treble", "mids", "audio quality", "soundstage", "codec", "ldac"], parts: [["저음", "저음", "베이스", "bass"], ["고음", "고음", "treble", "highs"], ["음장", "음장", "공간감", "soundstage"], ["코덱", "ldac", "aac", "codec"]] },
    { key: "anc", label: "노이즈캔슬링", keys: ["노이즈캔슬링", "노이즈 캔슬링", "노캔", "차음", "주변음", "anc", "noise cancel", "noise-cancel", "transparency", "ambient", "isolation"], parts: [["바람 소리", "바람", "wind"], ["저역 소음 차단", "저역", "low frequency", "rumble"], ["주변음 모드", "주변음", "transparency", "ambient"]] },
    { key: "comfort", label: "착용감", keys: ["착용감", "무게", "압박", "귀가 아", "정수리", "땀", "열감", "comfort", "clamp", "heavy", "weight", "fit", "sweat", "hot ears"], parts: [["정수리 압박", "정수리", "top of head", "crown"], ["측압", "측압", "clamp"], ["이어패드", "이어패드", "earpad", "ear pad"], ["귀 안쪽 열감", "열감", "땀", "sweat", "hot"]] },
    battery,
    { key: "mic", label: "통화·마이크", keys: ["통화", "마이크", "목소리", "call", "mic", "microphone", "voice"], parts: [["실외 통화", "실외", "야외", "outdoor"], ["바람 속 통화", "바람", "wind"]] },
    { ...durability, keys: [...durability.keys, "접히", "접이", "fold"], parts: [...durability.parts, ["접이식 구조", "접이식", "접히", "fold"]] },
  ],
  laptop_pc: [
    { key: "performance", label: "성능", keys: ["성능", "속도", "렌더링", "인코딩", "멀티코어", "벤치", "performance", "fast", "speed", "render", "benchmark", "compile", "snappy"], parts: [["영상 편집", "편집", "프리미어", "파이널컷", "video edit", "final cut", "premiere"], ["코드 빌드", "빌드", "컴파일", "compile", "build"], ["로컬 AI", "llm", "로컬 ai", "local model"]] },
    { key: "thermals", label: "발열·소음", keys: ["발열", "팬", "소음", "뜨겁", "쓰로틀", "thermal", "fan", "throttl", "heat", "hot", "loud", "noise"], parts: [["팬 소음", "팬", "fan"], ["하판 발열", "하판", "bottom", "underside"], ["키보드 상단 발열", "키보드", "keyboard deck"]] },
    battery,
    { key: "display", label: "디스플레이", keys: ["디스플레이", "화면", "밝기", "노치", "글레어", "나노텍스처", "display", "screen", "brightness", "notch", "nano-texture", "glare", "mini-led", "bloom"], parts: [["노치", "노치", "notch"], ["블루밍", "블루밍", "bloom"], ["반사", "반사", "글레어", "glare", "reflect"]] },
    { key: "input", label: "키보드·트랙패드", keys: ["키보드", "트랙패드", "타건", "키감", "keyboard", "trackpad", "touchpad", "key travel"], parts: [["트랙패드", "트랙패드", "trackpad", "touchpad"], ["키캡", "키캡", "keycap"]] },
    { ...durability, parts: [...durability.parts, ["포트 구성", "포트", "port", "hdmi", "sd card"]] },
  ],
  camera: [
    { key: "image", label: "화질", keys: ["화질", "색감", "선예도", "노이즈", "jpeg", "필름시뮬", "image quality", "sharp", "color", "colour", "noise", "film simulation", "dynamic range", "raw"], parts: [["고감도 노이즈", "고감도", "iso", "high iso"], ["색감", "색감", "color", "colour", "film sim"], ["렌즈 선예도", "선예도", "sharpness", "sharp"]] },
    { key: "af", label: "AF·반응속도", keys: ["af", "초점", "포커스", "오토포커스", "셔터랙", "반응", "autofocus", "focus", "shutter lag", "startup", "slow"], parts: [["저조도 AF", "저조도", "low light"], ["접사 AF", "접사", "macro"], ["전원 기동", "기동", "부팅", "startup", "boot"]] },
    { key: "portability", label: "휴대성", keys: ["휴대", "주머니", "크기", "무게", "스냅", "pocket", "portable", "compact", "size", "weight", "carry"], parts: [["바지 주머니", "주머니", "pocket"], ["스트랩", "스트랩", "strap"]] },
    battery,
    { key: "handling", label: "조작성", keys: ["조작", "다이얼", "버튼", "메뉴", "그립", "뷰파인더", "손떨림", "handling", "dial", "button", "menu", "grip", "viewfinder", "ibis", "stabiliz", "ergonom"], parts: [["다이얼", "다이얼", "dial"], ["그립", "그립", "grip"], ["뷰파인더", "뷰파인더", "evf", "ovf", "viewfinder"]] },
    { ...durability, keys: [...durability.keys, "먼지", "dust", "센서 먼지", "sensor dust", "방진", "weather seal"], parts: [...durability.parts, ["센서 먼지", "센서 먼지", "먼지", "dust"], ["렌즈 경통", "경통", "barrel"]] },
  ],
  peripherals: [
    { key: "feel", label: "타건·클릭감", keys: ["타건", "키감", "클릭감", "스위치", "타건감", "소리", "feel", "typing", "switch", "click", "tactile", "thock", "sound"], parts: [["스위치", "스위치", "switch", "topre"], ["스페이스바", "스페이스바", "spacebar", "space bar"], ["클릭 버튼", "클릭", "click"]] },
    { key: "ergonomics", label: "인체공학", keys: ["인체공학", "손목", "그립", "손 크기", "배열", "레이아웃", "ergonom", "wrist", "grip", "layout", "hand size", "palm"], parts: [["손목 각도", "손목", "wrist"], ["배열", "배열", "layout"], ["엄지 휠", "엄지", "thumb"]] },
    { key: "connectivity", label: "연결성", keys: ["연결", "블루투스", "끊김", "지연", "동글", "페어링", "멀티페어링", "connect", "bluetooth", "dongle", "latency", "pairing", "disconnect", "lag"], parts: [["블루투스 연결", "블루투스", "bluetooth"], ["리시버", "동글", "리시버", "bolt", "dongle", "receiver"]] },
    { key: "software", label: "소프트웨어", keys: ["소프트웨어", "앱", "드라이버", "펌웨어", "키맵", "logi options", "software", "app", "firmware", "driver", "remap", "via", "options+"], parts: [["전용 앱", "앱", "옵션", "options", "app"], ["키 매핑", "키맵", "매핑", "remap", "keymap"]] },
    { key: "build", label: "빌드품질", keys: ["마감", "재질", "빌드", "플라스틱", "무게감", "build", "plastic", "quality", "material", "finish", "premium"], parts: [["하우징", "하우징", "housing", "case"], ["코팅", "코팅", "coating", "rubber"]] },
    { ...durability, keys: [...durability.keys, "더블클릭", "double click", "double-click", "번들거", "shiny", "번들"], parts: [...durability.parts, ["스크롤 휠", "휠", "스크롤", "scroll", "wheel"], ["고무 코팅", "고무", "rubber", "sticky", "끈적"], ["키캡 번들거림", "번들", "shine", "shiny"]] },
  ],
  mobile_handheld: [
    { key: "performance", label: "성능", keys: ["성능", "프레임", "게임", "속도", "버벅", "performance", "fps", "frame", "game", "fast", "stutter", "lag"], parts: [["고사양 게임", "게임", "aaa", "game"], ["프레임 유지", "프레임", "fps", "framerate"]] },
    battery,
    { key: "display", label: "디스플레이", keys: ["디스플레이", "화면", "oled", "밝기", "주사율", "display", "screen", "brightness", "hdr", "refresh"], parts: [["HDR 밝기", "hdr", "밝기"], ["주사율", "주사율", "hz", "refresh"]] },
    { key: "thermals", label: "발열·소음", keys: ["발열", "뜨겁", "팬", "소음", "thermal", "heat", "hot", "fan", "loud", "noise"], parts: [["팬 소음", "팬", "fan"], ["뒷면 발열", "뒷면", "back"]] },
    { key: "ergonomics", label: "휴대성·그립", keys: ["그립", "무게", "휴대", "손목", "크기", "grip", "weight", "heavy", "portable", "ergonom", "size", "hold"], parts: [["장시간 그립", "그립", "grip"], ["무게 부담", "무게", "heavy", "weight"]] },
    { ...durability, keys: [...durability.keys, "스틱", "드리프트", "drift", "stick"], parts: [...durability.parts, ["아날로그 스틱", "스틱", "drift", "stick"], ["액정", "액정", "glass", "screen crack"]] },
  ],
  display: [
    { key: "image", label: "화질", keys: ["화질", "색감", "선명", "명암비", "색재현", "image", "color", "colour", "sharp", "contrast", "text clarity"], parts: [["텍스트 선명도", "텍스트", "글자", "text"], ["색 정확도", "색", "color", "colour"]] },
    { key: "brightness", label: "밝기·HDR", keys: ["밝기", "hdr", "니트", "abl", "brightness", "nits", "dim"], parts: [["ABL 밝기 저하", "abl", "dimming"], ["HDR 모드", "hdr"]] },
    { key: "motion", label: "주사율·응답", keys: ["주사율", "응답속도", "잔상", "hz", "refresh", "response time", "ghosting", "motion", "vrr", "flicker"], parts: [["VRR 깜빡임", "vrr", "flicker", "깜빡"], ["잔상", "잔상", "ghosting", "smear"]] },
    { ...durability, label: "번인·내구성", keys: [...durability.keys, "번인", "burn-in", "burn in", "데드픽셀", "dead pixel"], parts: [...durability.parts, ["번인", "번인", "burn"], ["데드 픽셀", "데드픽셀", "dead pixel"]] },
    { key: "connectivity", label: "연결성", keys: ["연결", "포트", "hdmi", "dp", "usb-c", "kvm", "connect", "port", "displayport", "thunderbolt"], parts: [["HDMI 포트", "hdmi"], ["USB-C 연결", "usb-c", "thunderbolt"]] },
    { key: "build", label: "마감·스탠드", keys: ["스탠드", "마감", "베젤", "흔들", "build", "stand", "bezel", "wobble", "plastic"], parts: [["스탠드", "스탠드", "stand"], ["베젤", "베젤", "bezel"]] },
  ],
  general_gear: [
    { key: "performance", label: "성능·효과", keys: ["성능", "효과", "결과", "파워", "흡입", "바람", "속도", "performance", "result", "power", "suction", "airflow", "effective", "works"], parts: [["건조 속도", "건조", "dry"], ["열 손상", "열", "손상", "heat damage", "damage"]] },
    { key: "usability", label: "사용 편의", keys: ["사용법", "편의", "편하", "불편", "조작", "세팅", "익숙", "usab", "easy", "convenient", "learning curve", "setup"], parts: [["조작 버튼", "버튼", "button"], ["거치", "거치", "stand", "dock"]] },
    { key: "noise", label: "소음", keys: ["소음", "시끄", "조용", "noise", "loud", "quiet", "whine"], parts: [["고음 소음", "고주파", "고음", "whine", "pitch"]] },
    { key: "value", label: "가격 가치", keys: ["가격", "가성비", "비싸", "값어치", "price", "expensive", "worth", "value", "overpriced", "cost"], parts: [["정가", "정가", "msrp"], ["할인가", "할인", "sale", "discount"]] },
    { key: "build", label: "빌드품질", keys: ["마감", "재질", "무게", "빌드", "build", "material", "heavy", "weight", "premium", "plastic"], parts: [["무게", "무게", "weight", "heavy"], ["케이블", "케이블", "선", "cord", "cable"]] },
    durability,
  ],
};

export const DOMAIN_LABEL: Record<Domain, string> = {
  audio: "오디오",
  laptop_pc: "노트북·PC",
  camera: "카메라",
  peripherals: "입력장치",
  mobile_handheld: "모바일·핸드헬드",
  display: "디스플레이",
  general_gear: "생활·기타 기어",
};
