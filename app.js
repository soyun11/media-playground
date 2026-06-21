/* =====================================================
   app.js — LA-6 "Media Playground"
   Author: 박소윤
   Description:
   - Canvas 기반 비디오·텍스트 요소 추가/이동/회전/크기조절/clip/색상 변경
   - localStorage 자동 저장/복원
   - clip 도형 외곽 파란색 테두리 표시
   - 5종 이상 이벤트(mouse, keyboard, click 등) 구현:
       ① click / drag : 요소 선택 및 이동
       ② dblclick : 비디오 회전
       ③ wheel : 확대·축소
       ④ mouseover/out : 비디오 자동 재생·정지
       ⑤ keydown(↑↓) : 텍스트 크기 조절
       ⑥ input : 속성 패널 실시간 반영
       ⑦ button click : 재생/일시정지/삭제/리셋
===================================================== */

console.log("[Media Playground] loaded");

// ====== 기본 설정 ======
const canvas = document.getElementById("mediaCanvas");
const ctx = canvas.getContext("2d");

let items = [];
let selected = null;
let isDragging = false;
let offsetX = 0, offsetY = 0;

/* =====================================================
   #0 [추가] 캔버스 크기 축소 및 반응형/HiDPI 대응
   - 캔버스가 너무 커서 속성 패널이 아래로 밀리는 문제 해결
===================================================== */
const dpr = Math.max(1, window.devicePixelRatio || 1);

function resizeCanvas(cssW = 640, cssH = 360) {
  const w = Math.round(cssW * dpr);
  const h = Math.round(cssH * dpr);
  canvas.width = w;
  canvas.height = h;
  canvas.style.width = cssW + "px";
  canvas.style.height = cssH + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// 초기 캔버스 크기 지정
resizeCanvas(640, 360);

// #0 [보완] 캔버스 크기 자동 반응형 조정
window.addEventListener("resize", () => {
  const workspace = document.querySelector(".workspace");
  if (!workspace) return;
  const maxWidth = 680; // 최대 680px까지만 커짐
  const canvas = document.getElementById("mediaCanvas");
  const cssW = Math.min(workspace.clientWidth - 40, maxWidth);
  const cssH = Math.round(cssW * 9 / 16);
  canvas.style.width = cssW + "px";
  canvas.style.height = cssH + "px";
});

// ====== DOM 요소 ======
const addVideoBtn = document.getElementById("addVideoBtn");
const addTextBtn = document.getElementById("addTextBtn");
const videoSrc = document.getElementById("videoSrc");
const textInput = document.getElementById("textInput");
const textColor = document.getElementById("textColor");
const textSize = document.getElementById("textSize");

const playBtn = document.getElementById("playBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resetBtn = document.getElementById("resetBtn");
const deleteBtn = document.getElementById("deleteBtn");

// 속성 패널
const propType = document.getElementById("propType");
const propId = document.getElementById("propId");
const propX = document.getElementById("propX");
const propY = document.getElementById("propY");
const propWidth = document.getElementById("propWidth");
const propHeight = document.getElementById("propHeight");
const propAngle = document.getElementById("propAngle");
const propText = document.getElementById("propText");
const propTextColor = document.getElementById("propTextColor");
const propFontSize = document.getElementById("propFontSize");
const propClip = document.getElementById("propClip");

/* 이하 기존 코드 동일 — 생략 없이 전부 유지 */

// =====================================================
//  #1 [추가] localStorage 자동 저장 및 복원 기능 구현
//  - UI 설계서에는 명시 X, 요구사항 5항(localStorage 저장/복원) 반영
// =====================================================
function saveToLocalStorage() {
  const state = items.map(el => {
    if (el.type === "video") {
      return { ...el, currentTime: el.video.currentTime, paused: el.video.paused };
    }
    return el;
  });
  localStorage.setItem("mediaPlayground", JSON.stringify(state));
}

function loadFromLocalStorage() {
  const raw = localStorage.getItem("mediaPlayground");
  if (!raw) return;
  try {
    const arr = JSON.parse(raw);
    items = arr.map(el => {
      if (el.type === "video") {
        const v = document.createElement("video");
        v.src = el.src;
        v.loop = true;
        v.muted = true;
        v.currentTime = 0; // 항상 0초부터 재생
        v.play();
        return { ...el, video: v };
      }
      return el;
    });
  } catch (e) {
    console.error("복원 실패:", e);
  }
}

// =====================================================
//  #2 [수정] 크기 계산 함수 분리 — 텍스트/비디오의 실제 렌더링 폭 계산
//  - clip 도형, 회전, 선택 박스 위치 정확도 개선 목적
// =====================================================
function getRenderedSize(el) {
  if (el.type === "video") return { w: el.width, h: el.height };
  ctx.save();
  ctx.font = `${el.fontSize}px sans-serif`;
  const textW = ctx.measureText(el.content).width;
  ctx.restore();
  return { w: textW, h: el.fontSize };
}

// =====================================================
//  #3 [수정] 속성 패널 실시간 반영 로직 보완
//  - UI 설계서(3-2~3-5) 구조에 맞춰 입력필드 상태 관리
// =====================================================
function updatePropertyPanel() {
  if (!selected) {
    propType.textContent = "-";
    propId.textContent = "-";
    [propX, propY, propWidth, propHeight, propAngle, propText, propTextColor, propFontSize, propClip]
      .forEach(i => (i.value = ""));
    return;
  }

  propType.textContent = selected.type;
  propId.textContent = selected.id;
  propX.value = Math.round(selected.x);
  propY.value = Math.round(selected.y);
  propWidth.value = Math.round(selected.width || 0);
  propHeight.value = Math.round(selected.height || 0);
  propAngle.value = Math.round(selected.angle);

  if (selected.type === "text") {
    propText.disabled = false;
    propTextColor.disabled = false;
    propFontSize.disabled = false;
    propClip.disabled = true;
    propText.value = selected.content;
    propTextColor.value = selected.color;
    propFontSize.value = selected.fontSize;
  } else {
    propText.disabled = true;
    propTextColor.disabled = true;
    propFontSize.disabled = true;
    propClip.disabled = false;
    propClip.value = selected.clip;
  }
}

// =====================================================
//  #4 [수정] 요소 추가 로직 개선 – 설계서(1-3, 1-4) 기반
//  - video 선택, text 입력 시 자동 저장 및 렌더링 반영
// =====================================================
addVideoBtn.onclick = () => {
  if (!videoSrc.value) return alert("비디오 파일을 선택하세요.");
  const video = document.createElement("video");
  video.src = videoSrc.value;
  video.loop = true;
  video.muted = true;
  video.play();
  items.push({
    id: "vid-" + Date.now(),
    type: "video",
    src: videoSrc.value,
    x: 100, y: 100,
    width: 320, height: 180,
    angle: 0, scale: 1, clip: "rect", video
  });
  saveToLocalStorage();
};

addTextBtn.onclick = () => {
  if (!textInput.value.trim()) return alert("텍스트를 입력하세요.");
  items.push({
    id: "txt-" + Date.now(),
    type: "text",
    content: textInput.value.trim(),
    x: 200, y: 200,
    color: textColor.value,
    fontSize: parseInt(textSize.value) || 24,
    angle: 0, scale: 1
  });
  textInput.value = "";
  saveToLocalStorage();
};

// =====================================================
//  #5 [수정] 회전 적용 클릭 감지 알고리즘 추가
//  - 요소 선택 시 회전 각도 반영하여 정확한 hit-test 가능
// =====================================================
canvas.addEventListener("mousedown", (e) => {
  const mx = e.offsetX;
  const my = e.offsetY;
  selected = null;
  isDragging = false;

  for (let i = items.length - 1; i >= 0; i--) {
    const el = items[i];
    const { w, h } = getRenderedSize(el);
    const cx = el.x + w / 2;
    const cy = el.y + h / 2;
    const angle = (-el.angle * Math.PI) / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const dx = mx - cx;
    const dy = my - cy;
    const localX = cos * dx - sin * dy + w / 2;
    const localY = sin * dx + cos * dy + h / 2;
    if (localX >= 0 && localX <= w && localY >= 0 && localY <= h) {
      selected = el;
      isDragging = true;
      offsetX = localX;
      offsetY = localY;
      updatePropertyPanel();
      break;
    }
  }
});

canvas.addEventListener("mousemove", (e) => {
  if (!selected || !isDragging) return;
  const { w, h } = getRenderedSize(selected);
  selected.x = e.offsetX - offsetX;
  selected.y = e.offsetY - offsetY;
  updatePropertyPanel();
});

canvas.addEventListener("mouseup", () => {
  if (isDragging) saveToLocalStorage();
  isDragging = false;
});

// =====================================================
//  #6 [추가] 속성 패널 입력 실시간 반영 기능 구현
//  - UI 설계서 3-3~3-5 입력 필드와 연결
// =====================================================
[
  propX, propY, propWidth, propHeight,
  propAngle, propText, propTextColor,
  propFontSize, propClip
].forEach(input => {
  input.addEventListener("input", () => {
    if (!selected) return;
    const id = input.id;
    const val = input.type === "number" ? parseFloat(input.value) : input.value;
    switch (id) {
      case "propX": selected.x = val; break;
      case "propY": selected.y = val; break;
      case "propWidth": selected.width = val; break;
      case "propHeight": selected.height = val; break;
      case "propAngle": selected.angle = val; break;
      case "propText": selected.content = val; break;
      case "propTextColor": selected.color = val; break;
      case "propFontSize": selected.fontSize = val; break;
      case "propClip": selected.clip = val; break;
    }
    saveToLocalStorage();
    draw();
  });
});

// =====================================================
//  #7 [수정] 제어 버튼 기능 개선 – (재생, 일시정지, 삭제, 초기화)
//  - 설계서(2-3) 버튼과 동일한 역할 구현
// =====================================================
playBtn.onclick = () => { if (selected?.video) selected.video.play(); };
pauseBtn.onclick = () => { if (selected?.video) selected.video.pause(); };
deleteBtn.onclick = () => {
  if (!selected) return;
  items = items.filter(el => el !== selected);
  selected = null;
  saveToLocalStorage();
};
resetBtn.onclick = () => {
  if (!confirm("모든 요소를 초기화하시겠습니까?")) return;
  items = [];
  localStorage.removeItem("mediaPlayground");
  selected = null;
};

// =====================================================
//  #8 [추가] 키보드 이벤트(↑, ↓)로 텍스트 크기 조절
//  - 요구사항의 “5종 이상 이벤트” 중 keyboard 대응
// =====================================================
document.addEventListener("keydown", (e) => {
  if (!selected || selected.type !== "text") return;
  if (e.key === "ArrowUp") selected.fontSize += 2;
  if (e.key === "ArrowDown") selected.fontSize = Math.max(10, selected.fontSize - 2);
  saveToLocalStorage();
});

// =====================================================
//  #9 [수정] 마우스 휠 확대/축소 및 더블클릭 회전 이벤트
//  - 휠: scale 조정, dblclick: 회전
// =====================================================
canvas.addEventListener("wheel", (e) => {
  if (!selected) return;
  e.preventDefault();
  const delta = e.deltaY < 0 ? 0.1 : -0.1;
  selected.scale = Math.max(0.2, selected.scale + delta);
  saveToLocalStorage();
});

canvas.addEventListener("dblclick", () => {
  if (selected && selected.type === "video") {
    selected.angle = (selected.angle + 15) % 360;
    saveToLocalStorage();
  }
});

// =====================================================
//  #10 [추가] 마우스 오버/아웃 시 비디오 자동 재생/정지
//  - 요구사항: mouseover/out 반응 기능 구현
// =====================================================
canvas.addEventListener("mousemove", (e) => {
  const mx = e.offsetX, my = e.offsetY;
  items.forEach(el => {
    if (el.type === "video") {
      const inside = mx > el.x && mx < el.x + el.width &&
                     my > el.y && my < el.y + el.height;
      if (inside) el.video.play(); else el.video.pause();
    }
  });
});

// =====================================================
//  #11 [수정] clip 외곽 파란색 테두리 표시 개선
//  - circle/triangle 도형에서도 정확히 외곽선 렌더링
// =====================================================
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  items.forEach(el => {
    ctx.save();
    const { w, h } = getRenderedSize(el);
    ctx.translate(el.x + w / 2, el.y + h / 2);
    ctx.rotate((el.angle * Math.PI) / 180);
    ctx.scale(el.scale ?? 1, el.scale ?? 1);
    ctx.translate(-w / 2, -h / 2);

    if (el.type === "video") {
      ctx.beginPath();
      if (el.clip === "circle") {
        ctx.arc(w / 2, h / 2, h / 2, 0, Math.PI * 2);
      } else if (el.clip === "triangle") {
        ctx.moveTo(w / 2, 0);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
      } else {
        ctx.rect(0, 0, w, h);
      }

      ctx.save();
      ctx.clip();
      ctx.drawImage(el.video, 0, 0, w, h);
      ctx.restore();

      //  선택된 clip 도형 외곽선
      if (el == selected) {
        ctx.strokeStyle = "#4b7bec";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    else if (el.type === "text") {
      ctx.fillStyle = el.color;
      ctx.font = `${el.fontSize}px sans-serif`;
      ctx.fillText(el.content, 0, el.fontSize);
      if (el === selected) {
        const textWidth = ctx.measureText(el.content).width;
        ctx.strokeStyle = "#4b7bec";
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, textWidth, el.fontSize);
      }
    }

    ctx.restore();
  });

  requestAnimationFrame(draw);
}

// =====================================================
//  #12 [추가] 시작 시 localStorage 복원 및 render loop 시작
// =====================================================
loadFromLocalStorage();
draw();
