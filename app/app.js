/* =====================================================================
 *  app.js — 감사시스템 SPA 라우터 + 화면 (PRD 기반 동작 구현)
 *  · 대시보드: 원본 디자인(code.html)을 그대로 보존/복원 (디자인 변경 금지)
 *  · 그 외 모듈: 동일 디자인 토큰(bento-tile / 색상 / 타이포)으로 구현
 * ===================================================================== */
(function () {
  "use strict";

  const view = document.getElementById("view");
  const DASHBOARD_HTML = view.innerHTML; // 원본 대시보드 마크업 그대로 캡처

  /* ---------- 공통 유틸 ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  const won = (n) => Number(n || 0).toLocaleString("ko-KR") + "원";

  function toast(msg, kind) {
    const colors = {
      ok: "bg-teal-600", warn: "bg-orange-500", err: "bg-red-600", info: "bg-primary",
    };
    const el = document.createElement("div");
    el.className =
      "fixed top-6 left-1/2 -translate-x-1/2 z-[100] text-white px-5 py-3 rounded-2xl shadow-2xl font-label-md " +
      (colors[kind] || colors.info);
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  /* 상태/판정 배지 (원본 디자인 색상 규칙 준수) */
  function badge(text) {
    const map = {
      적정: "bg-teal-50 text-teal-700 border-teal-200",
      완료: "bg-blue-50 text-blue-700 border-blue-200",
      정상: "bg-teal-50 text-teal-700 border-teal-200",
      진행중: "bg-orange-50 text-orange-700 border-orange-200",
      사후관리: "bg-blue-50 text-blue-700 border-blue-200",
      종료: "bg-slate-100 text-slate-600 border-slate-200",
      개선필요: "bg-orange-50 text-orange-700 border-orange-200",
      확인필요: "bg-orange-50 text-orange-700 border-orange-200",
      부적정: "bg-red-50 text-red-700 border-red-200",
      갱신필요: "bg-red-50 text-red-700 border-red-200",
      미이행: "bg-red-50 text-red-700 border-red-200",
      이행중: "bg-orange-50 text-orange-700 border-orange-200",
      미점검: "bg-slate-100 text-slate-500 border-slate-200",
      경: "bg-teal-50 text-teal-700 border-teal-200",
      중: "bg-orange-50 text-orange-700 border-orange-200",
      중대: "bg-red-50 text-red-700 border-red-200",
    };
    const cls = map[text] || "bg-slate-100 text-slate-600 border-slate-200";
    return `<span class="${cls} border px-2.5 py-1 rounded-full font-label-xs">${esc(text)}</span>`;
  }

  /* ===================================================================
   *  GPT 구성 점검 — 체크리스트 / 법령매핑 페이지 내용이 적절히 구성됐는지
   *  서버 함수(/api/gpt-check)가 GPT_API_KEY로 OpenAI 호출 → 결과만 수신
   * =================================================================== */
  // 오른쪽 패널 카드(점검 실행 버튼 + 결과 영역) 마크업
  function gptPanelHtml(idPrefix, desc) {
    return tile("bg-violet-50/40 border-violet-100 relative overflow-hidden", `
      <div class="absolute right-[-20px] top-[-20px] text-violet-200/50 pointer-events-none"><span class="material-symbols-outlined text-[120px]">smart_toy</span></div>
      <div class="flex items-center gap-2 mb-2 relative z-10">
        <div class="w-8 h-8 rounded-lg bg-violet-600 text-white flex items-center justify-center shadow-md"><span class="material-symbols-outlined text-[18px]">fact_check</span></div>
        <h3 class="font-title-lg text-title-lg text-violet-900">GPT 구성 점검</h3>
      </div>
      <p class="font-label-xs text-on-surface-variant mb-3 relative z-10">${esc(desc)}</p>
      <button id="${idPrefix}Btn" class="w-full h-11 bg-violet-600 text-white rounded-lg font-label-md hover:bg-violet-700 transition-colors shadow-md flex items-center justify-center gap-2 relative z-10"><span class="material-symbols-outlined text-[20px]">smart_toy</span>GPT 점검 실행</button>
      <div id="${idPrefix}Out" class="mt-4 relative z-10"></div>
    `);
  }

  // GPT 점검 결과(JSON) → 패널 HTML
  function renderGptResult(data) {
    const levelMap = {
      ok: { cls: "bg-teal-50 text-teal-700 border-teal-200", icon: "check_circle" },
      warn: { cls: "bg-orange-50 text-orange-700 border-orange-200", icon: "warning" },
      issue: { cls: "bg-red-50 text-red-700 border-red-200", icon: "error" },
    };
    const findings = Array.isArray(data.findings) ? data.findings : [];
    const items = findings.map((f) => {
      const m = levelMap[f.level] || levelMap.warn;
      return `<div class="border ${m.cls} rounded-xl p-3 flex gap-2 items-start">
        <span class="material-symbols-outlined text-[18px] shrink-0">${m.icon}</span>
        <div class="min-w-0"><p class="font-label-md font-bold">${esc(f.title || "")}</p>
        <p class="font-label-xs mt-0.5 leading-relaxed">${esc(f.detail || "")}</p></div></div>`;
    }).join("");
    const score = typeof data.score === "number" ? data.score : null;
    const scoreColor = score == null ? "" : score >= 80 ? "text-teal-700" : score >= 60 ? "text-orange-600" : "text-red-600";
    return `
      <div class="bg-white rounded-xl border border-violet-100 p-3 mb-3">
        <div class="flex items-center justify-between mb-1">
          <span class="font-label-md font-bold text-violet-900 flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">summarize</span>점검 요약</span>
          ${score != null ? `<span class="font-label-xs font-bold ${scoreColor}">구성 점수 ${score}/100</span>` : ""}
        </div>
        <p class="font-label-xs text-on-surface-variant leading-relaxed">${esc(data.summary || "(요약 없음)")}</p>
      </div>
      <div class="space-y-2">${items || '<p class="font-label-xs text-outline">표시할 점검 항목이 없습니다.</p>'}</div>
      <p class="font-label-xs text-outline mt-3 flex items-center gap-1"><span class="material-symbols-outlined text-[14px]">info</span>GPT 점검 결과는 참고용 초안입니다. 최종 판단은 감사자가 확인하세요.${data.model ? " (모델: " + esc(data.model) + ")" : ""}</p>`;
  }

  // 점검 실행: 버튼/결과 영역을 받아 /api/gpt-check 호출
  async function runGptCheck(kind, payload, btnSel, outSel) {
    const btn = $(btnSel);
    const out = $(outSel);
    if (!btn || !out) return;
    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.classList.add("opacity-70", "cursor-not-allowed");
    btn.innerHTML = `<span class="material-symbols-outlined text-[20px] animate-spin">progress_activity</span>GPT 점검 중…`;
    out.innerHTML = `<div class="bg-white border border-violet-100 rounded-xl p-3 font-label-xs text-on-surface-variant flex items-center gap-2"><span class="material-symbols-outlined text-[18px] text-violet-600 animate-spin">progress_activity</span>GPT가 내용 구성을 점검하고 있습니다…</div>`;
    try {
      const res = await fetch("/api/gpt-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, payload }),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.error || `요청 실패 (HTTP ${res.status})`);
      }
      const data = await res.json();
      out.innerHTML = renderGptResult(data);
      toast("GPT 구성 점검이 완료되었습니다.", "ok");
    } catch (err) {
      out.innerHTML = `<div class="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 font-label-xs flex gap-2 items-start">
        <span class="material-symbols-outlined text-[18px] shrink-0">error</span>
        <div><b>GPT 점검을 사용할 수 없습니다.</b><br/>${esc(err.message)}<br/>
        <span class="text-outline">※ 정적 서버(python http.server)에서는 /api 함수가 동작하지 않습니다. Vercel 배포본 또는 <code>vercel dev</code>로 실행하세요.</span></div></div>`;
      toast("GPT 점검 호출에 실패했습니다.", "err");
    } finally {
      btn.disabled = false;
      btn.classList.remove("opacity-70", "cursor-not-allowed");
      btn.innerHTML = orig;
    }
  }

  /* ---------- 모듈 정의 (상단 서브내비) ---------- */
  const MODULES = [
    { route: "dashboard", label: "대시보드", icon: "dashboard" },
    { route: "contracts", label: "계약조회", icon: "inventory_2" },
    { route: "register", label: "계약등록", icon: "edit_note" },
    { route: "evidence", label: "자료관리", icon: "folder_open" },
    { route: "checklist", label: "체크리스트", icon: "fact_check" },
    { route: "disposition", label: "처분판단", icon: "gavel" },
    { route: "followup", label: "사후관리", icon: "track_changes" },
    { route: "risk", label: "리스크탐지", icon: "radar" },
    { route: "law", label: "법령매핑", icon: "balance" },
    { route: "report", label: "보고서", icon: "description" },
    { route: "case", label: "계약상세", icon: "receipt_long" },
  ];

  /* 모듈 페이지 공통 셸: 헤더 + 본문 (내비게이션은 좌측 패널) */
  function shell(route, title, subtitle, bodyHtml) {
    return `
    <div class="mb-6 flex items-center gap-3">
      <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-primary-container text-white flex items-center justify-center shadow-md">
        <span class="material-symbols-outlined text-[26px]">${
          (MODULES.find((m) => m.route === route) || {}).icon || "apps"
        }</span>
      </div>
      <div>
        <h1 class="font-headline-md text-headline-md">${esc(title)}</h1>
        <p class="font-body-sm text-on-surface-variant">${esc(subtitle)}</p>
      </div>
    </div>
    ${bodyHtml}`;
  }

  function tile(extra, inner) {
    return `<div class="bento-tile p-lg ${extra || ""}">${inner}</div>`;
  }

  /* ===================================================================
   *  대시보드 — 원본 디자인 그대로 복원 후, 기존 버튼에 동작만 연결
   * =================================================================== */
  function renderDashboard() {
    view.innerHTML = DASHBOARD_HTML;
    // 기존 버튼/요소에 라우팅 동작만 부여 (디자인은 변경하지 않음)
    const wire = (matchText, route) => {
      view.querySelectorAll("button").forEach((b) => {
        if (b.textContent.trim() === matchText) b.addEventListener("click", () => go(route));
      });
    };
    wire("상세보기", "disposition"); // 부적정 발견 KPI
    wire("갱신하기", "law"); // 기준정보 갱신
    // 자동 점검 제안 카드 → 체크리스트 / 리스크
    view.querySelectorAll(".cursor-pointer").forEach((el) => {
      if (el.textContent.includes("과업심의위")) el.addEventListener("click", () => go("checklist"));
      if (el.textContent.includes("보안성 검토")) el.addEventListener("click", () => go("risk"));
    });

    // 빠른 필터 버튼 → 계약 조회(필터 적용)
    const filterMap = { "2026년 상반기": "h1", "용역 계약": "service", "진행중인 점검": "ongoing" };
    view.querySelectorAll("button").forEach((b) => {
      const f = filterMap[b.textContent.trim()];
      if (f) b.addEventListener("click", () => go("contracts/" + f));
    });

    // 검색 → 계약 조회(키워드)
    const searchInput = view.querySelector('input[type="text"]');
    const searchBtn = Array.from(view.querySelectorAll("button")).find((b) => b.textContent.trim() === "검색");
    const doSearch = () => { pendingSearch = (searchInput && searchInput.value.trim()) || ""; go("contracts/search"); };
    if (searchBtn) searchBtn.addEventListener("click", doSearch);
    if (searchInput) searchInput.addEventListener("keydown", (e) => { if (e.key === "Enter") doSearch(); });

    // 최근 점검 계약 목록: 계약명 클릭 / 행 이동 버튼 → 계약 상세
    view.querySelectorAll("tbody tr").forEach((tr) => {
      const m = tr.textContent.match(/CN-\d{4}-\d{4}/);
      const c = m && DB.all("AUDIT_CASE").find((x) => x.contract_no === m[0]);
      if (!c) return;
      const nameDiv = tr.querySelector(".cursor-pointer");
      if (nameDiv) nameDiv.addEventListener("click", () => go("case/" + c.case_id));
      const arrow = tr.querySelector('[data-icon="arrow_forward"]');
      const arrowBtn = arrow && arrow.closest("button");
      if (arrowBtn) arrowBtn.addEventListener("click", () => go("case/" + c.case_id));
    });
  }

  /* ===================================================================
   *  계약조회 (AUDIT_CASE 필터/검색 목록) — 대시보드 필터 진입점
   * =================================================================== */
  let pendingSearch = "";
  function renderContracts(param) {
    const all = DB.all("AUDIT_CASE");
    const filters = {
      h1: { label: "2026년 상반기", test: (c) => c.start_date >= "2026-01-01" && c.start_date <= "2026-06-30" },
      service: { label: "용역 계약", test: (c) => /용역/.test(c.title) },
      ongoing: { label: "진행중인 점검", test: (c) => c.status === "진행중" },
      search: { label: pendingSearch ? `검색: "${pendingSearch}"` : "전체", test: (c) => {
        const q = pendingSearch.toLowerCase();
        return !q || (c.title + c.contract_no + c.target_dept).toLowerCase().includes(q);
      } },
    };
    const active = filters[param];
    const list = active ? all.filter(active.test) : all;

    const chips = [["", "전체"], ["h1", "2026년 상반기"], ["service", "용역 계약"], ["ongoing", "진행중인 점검"]]
      .map(([k, lab]) => `<a href="#contracts${k ? "/" + k : ""}" data-route="contracts" class="px-4 py-2 rounded-full font-label-md border transition-colors ${param === k || (!param && !k) ? "bg-primary text-white border-primary" : "bg-white text-on-surface-variant border-outline-variant/40 hover:bg-surface-container"}">${lab}</a>`)
      .join("");

    const rows = list.map((c) => `
      <tr class="hover:bg-white/80 transition-colors group cursor-pointer" data-open="${c.case_id}">
        <td class="px-6 py-4">
          <div class="font-body-sm font-bold text-slate-800 group-hover:text-primary transition-colors">${esc(c.title)}</div>
          <div class="font-label-xs text-outline mt-1">계약번호: ${esc(c.contract_no)}</div>
        </td>
        <td class="px-6 py-4 font-body-sm font-medium">${won(c.amount)}</td>
        <td class="px-6 py-4"><span class="bg-slate-100 text-slate-600 px-2 py-1 rounded-md font-label-xs">${esc(c.target_dept)}</span></td>
        <td class="px-6 py-4"><span class="bg-surface-container text-on-surface-variant px-2 py-1 rounded-md font-label-xs">${esc(c.audit_type)}</span></td>
        <td class="px-6 py-4">${badge(c.status)}</td>
        <td class="px-6 py-4 font-body-sm text-on-surface-variant">${esc(c.updated_at)}</td>
        <td class="px-6 py-4 text-right"><span class="material-symbols-outlined text-outline group-hover:text-primary">arrow_forward</span></td>
      </tr>`).join("");

    const body = `
      <div class="bento-tile p-md mb-4 bg-blue-50/50 border-blue-100 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="material-symbols-outlined text-primary bg-blue-100 p-2 rounded-lg">cloud_sync</span>
          <div>
            <p class="font-label-md text-blue-900 font-bold">계약은 원천 시스템(전자계약)에서 선택합니다</p>
            <p class="font-label-xs text-on-surface-variant">단일 출처(SSoT) 원칙 — 감사시스템은 전자계약의 문서 ID·참조 URL만 보관합니다.</p>
          </div>
        </div>
        <button id="ecPick" class="h-11 px-5 bg-primary text-white rounded-lg font-label-md hover:bg-primary/90 shadow-md flex items-center gap-2 shrink-0">
          <span class="material-symbols-outlined text-[20px]">link</span>전자계약에서 계약 선택</button>
      </div>
      <div class="flex flex-wrap gap-2 mb-4">${chips}</div>
      ${tile("p-0 overflow-hidden", `
        <div class="p-5 border-b border-outline-variant/30 bg-white/50 flex items-center justify-between">
          <h3 class="font-title-lg text-title-lg flex items-center gap-2"><span class="material-symbols-outlined text-primary">inventory_2</span>조회 결과 (${list.length})</h3>
          <span class="font-label-md text-on-surface-variant bg-surface-container-low px-3 py-1 rounded-full">${esc(active ? active.label : "전체")}</span>
        </div>
        <div class="overflow-x-auto"><table class="w-full text-left border-collapse">
          <thead><tr>${["계약명","발주금액","발주부서","유형","상태/판정","최종수정",""].map((h)=>`<th class="px-6 py-3 font-label-md text-on-surface-variant bg-slate-50/50">${h}</th>`).join("")}</tr></thead>
          <tbody class="divide-y divide-outline-variant/20">${rows || `<tr><td class="px-6 py-10 text-center text-outline" colspan="7">조건에 맞는 계약이 없습니다. 전자계약에서 계약을 선택해 등록하세요.</td></tr>`}</tbody>
        </table></div>
      `)}`;

    view.innerHTML = shell("contracts", "계약조회", "조건별 계약을 조회하고 계약을 선택해 상세 점검 내용을 확인합니다", body);
    view.querySelectorAll("[data-open]").forEach((tr) => tr.addEventListener("click", () => go("case/" + tr.getAttribute("data-open"))));
    $("#ecPick").addEventListener("click", openEcPicker);
  }

  /* ===================================================================
   *  전자계약(원천 시스템) 계약 선택 모달 — PRD 3-1 SSoT
   *  카탈로그에서 계약을 선택 → 미등록이면 참조 등록(import), 등록이면 상세 이동
   * =================================================================== */
  function isRegistered(contractNo) {
    return DB.all("AUDIT_CASE").find((c) => c.contract_no === contractNo);
  }

  function importFromEc(contractNo) {
    const ec = DB.EC_CATALOG.find((e) => e.contract_no === contractNo);
    if (!ec) return;
    const id = DB.uuid();
    DB.insert("AUDIT_CASE", {
      case_id: id,
      contract_no: ec.contract_no,
      title: ec.title,
      audit_type: ec.audit_type,
      status: "진행중",
      target_dept: ec.dept,
      amount: ec.amount,
      start_date: DB.today(),
      end_date: "",
      updated_at: DB.today(),
      source_system: "전자계약",
      source_ref_id: ec.source_ref_id,
      source_url: ec.source_url,
    });
    // 원천 시스템 참조만 저장 (원본은 전자계약에 존재) — 계약서 증거 자동 연계
    DB.insert("EVIDENCE", {
      evidence_id: DB.uuid(),
      case_id: id,
      name: ec.title + " 계약서",
      source_system: "전자계약",
      source_ref_id: ec.source_ref_id,
      source_url: ec.source_url,
      file_hash: "(원천 참조)",
      is_duplicate: false,
      registered_at: DB.today(),
    });
    const m = $("#ecModal");
    if (m) m.remove();
    toast(`전자계약에서 '${ec.contract_no}' 계약을 감사 등록했습니다.`, "ok");
    go("case/" + id);
  }

  function openEcPicker() {
    const rows = DB.EC_CATALOG.map((ec) => {
      const reg = isRegistered(ec.contract_no);
      return `
      <tr class="border-b border-outline-variant/20 hover:bg-surface-container-low/60 transition-colors">
        <td class="px-4 py-3">
          <div class="font-body-sm font-bold text-slate-800">${esc(ec.title)}</div>
          <div class="font-label-xs text-outline mt-0.5 flex items-center gap-1"><span class="material-symbols-outlined text-[14px]">tag</span>${esc(ec.contract_no)} · 원천ID ${esc(ec.source_ref_id)}</div>
        </td>
        <td class="px-4 py-3"><span class="bg-slate-100 text-slate-600 px-2 py-1 rounded-md font-label-xs">${esc(ec.dept)}</span></td>
        <td class="px-4 py-3 font-body-sm font-medium whitespace-nowrap">${won(ec.amount)}</td>
        <td class="px-4 py-3 font-label-xs text-on-surface-variant whitespace-nowrap">${esc(ec.method)}</td>
        <td class="px-4 py-3 whitespace-nowrap">${reg ? '<span class="bg-teal-50 text-teal-700 border border-teal-200 px-2.5 py-1 rounded-full font-label-xs">등록됨</span>' : '<span class="bg-slate-100 text-slate-500 border border-slate-200 px-2.5 py-1 rounded-full font-label-xs">미등록</span>'}</td>
        <td class="px-4 py-3 text-right whitespace-nowrap">${reg
          ? `<button data-ec-open="${reg.case_id}" class="px-3 py-1.5 rounded-lg font-label-xs border border-outline-variant/50 text-on-surface-variant hover:bg-surface-container inline-flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">visibility</span>상세보기</button>`
          : `<button data-ec-import="${ec.contract_no}" class="px-3 py-1.5 rounded-lg font-label-xs bg-primary text-white hover:bg-primary/90 inline-flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">download</span>선택·감사등록</button>`}
        </td>
      </tr>`;
    }).join("");

    const html = `
      <div class="fixed inset-0 z-[90] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" id="ecModal">
        <div class="bg-white rounded-2xl max-w-4xl w-full max-h-[85vh] overflow-hidden flex flex-col shadow-2xl">
          <div class="p-5 border-b border-outline-variant/30 flex items-center justify-between bg-gradient-to-r from-primary to-primary-container text-white">
            <div class="flex items-center gap-3">
              <span class="material-symbols-outlined">cloud_sync</span>
              <div><h3 class="font-title-lg text-title-lg text-white">전자계약 시스템 — 계약 선택</h3>
              <p class="font-label-xs text-white/80">원천 시스템 API 연동 (econtract://) · 계약을 선택하면 참조만 감사시스템에 등록됩니다</p></div>
            </div>
            <button id="ecClose" class="w-9 h-9 rounded-full hover:bg-white/20 flex items-center justify-center"><span class="material-symbols-outlined text-white">close</span></button>
          </div>
          <div class="overflow-auto">
            <table class="w-full text-left border-collapse">
              <thead><tr>${["계약명 / 원천 ID","발주부서","계약금액","계약방법","등록상태",""].map((h)=>`<th class="px-4 py-3 font-label-md text-on-surface-variant bg-slate-50 sticky top-0">${h}</th>`).join("")}</tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
          <div class="p-3 border-t border-outline-variant/20 bg-surface-container-low/50 text-center">
            <p class="font-label-xs text-outline">원본 계약 문서는 전자계약 시스템에 보관되며, 감사시스템은 문서 ID와 참조 URL만 저장합니다. (재업로드·중복 저장 방지)</p>
          </div>
        </div>
      </div>`;
    document.body.insertAdjacentHTML("beforeend", html);
    $("#ecClose").addEventListener("click", () => $("#ecModal").remove());
    $("#ecModal").addEventListener("click", (e) => { if (e.target.id === "ecModal") $("#ecModal").remove(); });
    document.querySelectorAll("[data-ec-import]").forEach((b) => b.addEventListener("click", () => importFromEc(b.getAttribute("data-ec-import"))));
    document.querySelectorAll("[data-ec-open]").forEach((b) => b.addEventListener("click", () => { $("#ecModal").remove(); go("case/" + b.getAttribute("data-ec-open")); }));
  }

  /* ===================================================================
   *  계약 상세 — 한 계약의 증거·법령·점검·처분·사후관리 통합 조회
   * =================================================================== */
  function renderCaseDetail(caseId) {
    const c = DB.caseById(caseId);
    if (!c) {
      view.innerHTML = shell("case", "계약 상세", "해당 계약을 찾을 수 없습니다", `
        ${tile("text-center", `<p class="font-body-sm text-on-surface-variant py-8">존재하지 않는 계약입니다.</p>
          <a href="#contracts" class="text-primary font-label-md">← 계약조회로 돌아가기</a>`)}`);
      return;
    }
    const ev = DB.all("EVIDENCE").filter((e) => e.case_id === caseId);
    const laws = DB.all("LAW_MAPPING").filter((m) => m.case_id === caseId);
    const chks = DB.all("CHECKLIST_RESULT").filter((r) => r.case_id === caseId);
    const disps = DB.all("DISPOSITION").filter((d) => (d.disp_case_id || d.case_id) === caseId);
    const fus = DB.all("FOLLOWUP").filter((f) => f.disp_case_id === caseId);

    const info = (label, val) => `<div><div class="font-label-xs text-outline">${label}</div><div class="font-body-sm font-medium text-on-surface mt-0.5">${val}</div></div>`;
    const section = (title, icon, route, inner, count) => tile("", `
      <div class="flex items-center justify-between mb-3">
        <h3 class="font-title-lg text-title-lg flex items-center gap-2"><span class="material-symbols-outlined text-primary">${icon}</span>${title} ${count != null ? `<span class="font-label-md text-on-surface-variant bg-surface-container-low px-2 py-0.5 rounded-full">${count}</span>` : ""}</h3>
        ${route ? `<a href="#${route}" class="text-primary font-label-md hover:underline flex items-center gap-0.5">바로가기<span class="material-symbols-outlined text-[16px]">chevron_right</span></a>` : ""}
      </div>${inner}`);

    const evList = ev.length ? ev.map((e) => `<div class="flex items-center justify-between py-2 border-b border-outline-variant/20 last:border-0">
      <span class="font-body-sm flex items-center gap-2"><span class="material-symbols-outlined text-[18px] text-outline">draft</span>${esc(e.name)}</span>
      <span class="font-label-xs text-on-surface-variant">${esc(e.source_system)}</span></div>`).join("") : `<p class="font-body-sm text-outline py-2">등록된 증거자료가 없습니다.</p>`;

    const lawList = laws.length ? laws.map((m) => `<div class="flex items-center justify-between py-2 border-b border-outline-variant/20 last:border-0">
      <span class="font-body-sm">${esc(m.law_name)}</span>${m.is_current ? '<span class="bg-teal-50 text-teal-700 border border-teal-200 px-2 py-0.5 rounded-full font-label-xs">현행</span>' : badge("갱신필요")}</div>`).join("") : `<p class="font-body-sm text-outline py-2">매핑된 법령이 없습니다.</p>`;

    const chkList = chks.length ? chks.map((r) => `<div class="flex items-center justify-between py-2 border-b border-outline-variant/20 last:border-0">
      <span class="font-body-sm">${esc(r.code)} <span class="text-on-surface-variant">· ${esc(r.note.slice(0, 40))}${r.note.length > 40 ? "…" : ""}</span></span>${badge(r.verdict)}</div>`).join("") : `<p class="font-body-sm text-outline py-2">감사자 점검 기록이 없습니다.</p>`;

    const dispList = disps.length ? disps.map((d) => `<div class="py-2 border-b border-outline-variant/20 last:border-0">
      <div class="flex items-center gap-2 mb-1">${badge(d.severity_level)}<span class="bg-surface-container text-on-surface-variant px-2 py-0.5 rounded-full font-label-xs">${esc(d.disp_type)}</span></div>
      <p class="font-body-sm text-on-surface-variant">${esc(d.disp_reason)}</p></div>`).join("") : `<p class="font-body-sm text-outline py-2">등록된 처분이 없습니다.</p>`;

    const fuList = fus.length ? fus.map((f) => `<div class="flex items-center justify-between py-2 border-b border-outline-variant/20 last:border-0">
      <span class="font-body-sm">${esc(f.disp_title)}</span><span class="flex items-center gap-2">${badge(f.action_status)}<span class="font-label-xs text-on-surface-variant">~${esc(f.due_date)}</span></span></div>`).join("") : `<p class="font-body-sm text-outline py-2">사후관리 항목이 없습니다.</p>`;

    const body = `
      <div class="mb-4"><a href="#contracts" class="text-on-surface-variant font-label-md hover:text-primary flex items-center gap-1 w-fit"><span class="material-symbols-outlined text-[18px]">arrow_back</span>계약조회</a></div>
      ${tile("mb-6", `
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div class="flex items-center gap-2 mb-1">${badge(c.status)}<span class="bg-surface-container text-on-surface-variant px-2.5 py-1 rounded-full font-label-xs">${esc(c.audit_type)}감사</span></div>
            <h2 class="font-headline-sm text-headline-sm">${esc(c.title)}</h2>
            <p class="font-label-xs text-outline mt-1">계약번호 ${esc(c.contract_no)}</p>
            ${c.source_system ? `<p class="font-label-xs text-primary mt-1 flex items-center gap-1"><span class="material-symbols-outlined text-[14px]">link</span>원천: ${esc(c.source_system)} · ${esc(c.source_ref_id || "-")} <span class="text-outline">(${esc(c.source_url || "")})</span></p>` : ""}
          </div>
          <div class="text-right"><div class="font-label-xs text-outline">발주금액</div><div class="font-display-lg text-headline-md text-primary">${won(c.amount)}</div></div>
        </div>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5 pt-5 border-t border-outline-variant/20">
          ${info("발주부서", esc(c.target_dept))}
          ${info("감사기간", esc(c.start_date) + " ~ " + esc(c.end_date || "진행중"))}
          ${info("증거자료", ev.length + "건")}
          ${info("최종수정", esc(c.updated_at))}
        </div>
      `)}
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        ${section("증거자료", "folder_open", "evidence", evList, ev.length)}
        ${section("적용 법령", "balance", "law", lawList, laws.length)}
        ${section("점검 결과", "fact_check", "checklist", chkList, chks.length)}
        ${section("처분", "gavel", "disposition", dispList, disps.length)}
        ${section("사후관리", "track_changes", "followup", fuList, fus.length)}
        ${section("보고서", "description", "report", `<a href="#report" class="text-primary font-body-sm hover:underline">이 계약의 보고서 생성·조회 →</a>`, null)}
      </div>`;

    view.innerHTML = shell("case", "계약 상세", esc(c.contract_no) + " · " + esc(c.target_dept), body);
  }

  /* ===================================================================
   *  계약등록 (AUDIT_CASE) — PRD 4-2
   * =================================================================== */
  function renderRegister() {
    const cases = DB.all("AUDIT_CASE").slice().reverse();
    const rows = cases.map((c) => `
      <tr class="hover:bg-white/80 transition-colors group">
        <td class="px-6 py-4">
          <div class="font-body-sm font-bold text-slate-800">${esc(c.title)}</div>
          <div class="font-label-xs text-outline mt-1">계약번호: ${esc(c.contract_no)}</div>
        </td>
        <td class="px-6 py-4 font-body-sm font-medium">${won(c.amount)}</td>
        <td class="px-6 py-4"><span class="bg-slate-100 text-slate-600 px-2 py-1 rounded-md font-label-xs">${esc(c.target_dept)}</span></td>
        <td class="px-6 py-4"><span class="bg-surface-container text-on-surface-variant px-2 py-1 rounded-md font-label-xs">${esc(c.audit_type)}</span></td>
        <td class="px-6 py-4">${badge(c.status)}</td>
        <td class="px-6 py-4 font-body-sm text-on-surface-variant">${esc(c.updated_at)}</td>
      </tr>`).join("");

    const body = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        ${tile("lg:col-span-5", `
          <h3 class="font-title-lg text-title-lg mb-1 flex items-center gap-2">
            <span class="material-symbols-outlined text-primary">add_circle</span>신규 감사 건 등록</h3>
          <p class="font-label-xs text-on-surface-variant mb-3">AUDIT_CASE — 감사계획에서 도출된 계약을 점검 대상으로 등록합니다.</p>
          <button type="button" id="ecPickReg" class="w-full h-11 mb-4 bg-primary text-white rounded-lg font-label-md hover:bg-primary/90 transition-colors shadow-md flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-[20px]">cloud_sync</span>전자계약에서 계약 선택 (권장)</button>
          <p class="font-label-xs text-outline mb-4 flex items-center gap-1"><span class="material-symbols-outlined text-[14px]">info</span>계약은 원천 시스템(전자계약)에서 선택하는 것을 원칙으로 합니다. 아래는 예외적 직접 입력용입니다.</p>
          <form id="caseForm" class="space-y-4">
            <div>
              <label class="font-label-md text-on-surface-variant">계약명</label>
              <input name="title" required class="mt-1 w-full h-11 px-4 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm" placeholder="예: 통합관제 시스템 유지보수 용역"/>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="font-label-md text-on-surface-variant">계약번호</label>
                <input name="contract_no" class="mt-1 w-full h-11 px-4 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm" placeholder="CN-2026-00NN"/>
              </div>
              <div>
                <label class="font-label-md text-on-surface-variant">발주부서</label>
                <input name="target_dept" class="mt-1 w-full h-11 px-4 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm" placeholder="예: 정보화사업팀"/>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="font-label-md text-on-surface-variant">감사유형</label>
                <select name="audit_type" class="mt-1 w-full h-11 px-3 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm">
                  <option>정기</option><option>일상</option><option>외부</option><option>신고</option>
                </select>
              </div>
              <div>
                <label class="font-label-md text-on-surface-variant">발주금액(원)</label>
                <input name="amount" type="number" min="0" class="mt-1 w-full h-11 px-4 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm" placeholder="450000000"/>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="font-label-md text-on-surface-variant">감사 시작일</label>
                <input name="start_date" type="date" class="mt-1 w-full h-11 px-4 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm"/>
              </div>
              <div>
                <label class="font-label-md text-on-surface-variant">상태</label>
                <select name="status" class="mt-1 w-full h-11 px-3 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm">
                  <option>진행중</option><option>종료</option><option>사후관리</option>
                </select>
              </div>
            </div>
            <button type="submit" class="w-full h-12 bg-primary text-white rounded-lg font-label-md hover:bg-primary/90 transition-colors shadow-md flex items-center justify-center gap-2">
              <span class="material-symbols-outlined text-[20px]">save</span>감사 건 등록</button>
          </form>
        `)}
        ${tile("lg:col-span-7 p-0 overflow-hidden", `
          <div class="p-5 border-b border-outline-variant/30 bg-white/50 flex items-center justify-between">
            <h3 class="font-title-lg text-title-lg flex items-center gap-2"><span class="material-symbols-outlined text-primary">folder_copy</span>등록된 감사 건 (${cases.length})</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead><tr>
                ${["계약명","발주금액","발주부서","유형","상태","최종수정"].map((h)=>`<th class="px-6 py-3 font-label-md text-on-surface-variant bg-slate-50/50">${h}</th>`).join("")}
              </tr></thead>
              <tbody class="divide-y divide-outline-variant/20">${rows || `<tr><td class="px-6 py-8 text-center text-outline" colspan="6">등록된 건이 없습니다.</td></tr>`}</tbody>
            </table>
          </div>
        `)}
      </div>`;

    view.innerHTML = shell("register", "계약등록", "감사 대상 계약을 등록하고 점검 건으로 관리합니다 (Layer 1 운영 데이터)", body);

    $("#ecPickReg").addEventListener("click", openEcPicker);

    $("#caseForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.target;
      DB.insert("AUDIT_CASE", {
        case_id: DB.uuid(),
        contract_no: f.contract_no.value || "CN-" + DB.today().replace(/-/g, "").slice(2) + "-" + Math.floor(Math.random() * 9000 + 1000),
        title: f.title.value.trim(),
        audit_type: f.audit_type.value,
        status: f.status.value,
        target_dept: f.target_dept.value || "-",
        amount: Number(f.amount.value || 0),
        start_date: f.start_date.value || DB.today(),
        end_date: "",
        updated_at: DB.today(),
      });
      toast("감사 건이 등록되었습니다.", "ok");
      renderRegister();
    });
  }

  /* ===================================================================
   *  자료관리 (EVIDENCE) — PRD 3-1: SSoT + SHA-256 중복 감지
   * =================================================================== */
  function renderEvidence() {
    const ev = DB.all("EVIDENCE").slice().reverse();
    const caseOptions = DB.all("AUDIT_CASE")
      .map((c) => `<option value="${c.case_id}">${esc(c.contract_no)} · ${esc(c.title)}</option>`).join("");

    const rows = ev.map((e) => {
      const c = DB.caseById(e.case_id);
      return `
      <tr class="hover:bg-white/80 transition-colors">
        <td class="px-5 py-3">
          <div class="font-body-sm font-bold text-slate-800 flex items-center gap-2">
            <span class="material-symbols-outlined text-[18px] text-outline">draft</span>${esc(e.name)}</div>
          <div class="font-label-xs text-outline mt-1">${c ? esc(c.contract_no) : "-"}</div>
        </td>
        <td class="px-5 py-3"><span class="bg-surface-container text-on-surface-variant px-2 py-1 rounded-md font-label-xs">${esc(e.source_system)}</span></td>
        <td class="px-5 py-3 font-label-xs text-on-surface-variant"><span class="font-mono">${esc((e.file_hash||"").slice(0,16))}…</span></td>
        <td class="px-5 py-3">${e.is_duplicate ? badge("부적정").replace("부적정","중복") : '<span class="bg-teal-50 text-teal-700 border border-teal-200 px-2.5 py-1 rounded-full font-label-xs">원본</span>'}</td>
        <td class="px-5 py-3 font-body-sm text-on-surface-variant">${esc(e.registered_at)}</td>
      </tr>`;
    }).join("");

    const body = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        ${tile("lg:col-span-5 bg-blue-50/40 border-blue-100", `
          <div class="flex items-center gap-2 mb-1">
            <span class="material-symbols-outlined text-primary">cloud_upload</span>
            <h3 class="font-title-lg text-title-lg">증거자료 등록</h3>
          </div>
          <p class="font-label-xs text-on-surface-variant mb-4">단일 출처(SSoT) 원칙: 원본은 원천 시스템, 감사시스템은 참조 링크와 해시만 저장합니다.</p>
          <form id="evForm" class="space-y-4">
            <div>
              <label class="font-label-md text-on-surface-variant">감사 건</label>
              <select name="case_id" required class="mt-1 w-full h-11 px-3 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm">${caseOptions}</select>
            </div>
            <div>
              <label class="font-label-md text-on-surface-variant">원천 시스템</label>
              <select name="source_system" class="mt-1 w-full h-11 px-3 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm">
                <option>그룹웨어</option><option>전자계약</option><option>직접업로드</option>
              </select>
            </div>
            <div>
              <label class="font-label-md text-on-surface-variant">원천 문서 ID / 참조 URL</label>
              <input name="source_ref" class="mt-1 w-full h-11 px-4 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm" placeholder="예: NW-DOC-88213"/>
            </div>
            <div>
              <label class="font-label-md text-on-surface-variant">파일 선택 (SHA-256 해시 생성)</label>
              <input name="file" type="file" class="mt-1 w-full text-body-sm file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-primary file:text-white file:font-label-md hover:file:bg-primary/90 cursor-pointer"/>
              <p class="font-label-xs text-outline mt-1">파일을 선택하면 해시를 계산해 기존 자료와 중복 여부를 자동 판정합니다.</p>
            </div>
            <button type="submit" class="w-full h-12 bg-primary text-white rounded-lg font-label-md hover:bg-primary/90 transition-colors shadow-md flex items-center justify-center gap-2">
              <span class="material-symbols-outlined text-[20px]">verified</span>해시 등록 / 중복 검사</button>
          </form>
          <div id="hashResult" class="mt-4"></div>
        `)}
        ${tile("lg:col-span-7 p-0 overflow-hidden", `
          <div class="p-5 border-b border-outline-variant/30 bg-white/50">
            <h3 class="font-title-lg text-title-lg flex items-center gap-2"><span class="material-symbols-outlined text-primary">inventory_2</span>증거자료 레지스트리 (${ev.length})</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead><tr>${["파일/계약","원천","파일해시","구분","등록일"].map((h)=>`<th class="px-5 py-3 font-label-md text-on-surface-variant bg-slate-50/50">${h}</th>`).join("")}</tr></thead>
              <tbody class="divide-y divide-outline-variant/20">${rows || `<tr><td class="px-5 py-8 text-center text-outline" colspan="5">등록된 자료가 없습니다.</td></tr>`}</tbody>
            </table>
          </div>
        `)}
      </div>`;

    view.innerHTML = shell("evidence", "자료관리", "증거자료 메타데이터 레지스트리 — 단일 출처(SSoT) + SHA-256 중복 감지", body);

    $("#evForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      const resBox = $("#hashResult");
      const fileInput = f.file;
      let hash = "";
      let name = "참조링크-" + (f.source_ref.value || DB.uuid().slice(0, 8));
      if (fileInput.files && fileInput.files[0]) {
        const file = fileInput.files[0];
        name = file.name;
        resBox.innerHTML = `<div class="text-body-sm text-on-surface-variant">해시 계산 중…</div>`;
        const buf = await file.arrayBuffer();
        hash = await DB.sha256Hex(buf);
      } else {
        // 파일 없으면 참조 ID 기반 의사 해시
        const buf = new TextEncoder().encode(f.source_ref.value + name).buffer;
        hash = await DB.sha256Hex(buf);
      }
      const dup = DB.all("EVIDENCE").find((x) => x.file_hash === hash);
      const record = {
        evidence_id: DB.uuid(),
        case_id: f.case_id.value,
        name,
        source_system: f.source_system.value,
        source_ref_id: f.source_ref.value || "-",
        source_url: f.source_ref.value || "-",
        file_hash: hash,
        is_duplicate: !!dup,
        registered_at: DB.today(),
      };
      if (dup) {
        resBox.innerHTML = `<div class="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 font-body-sm flex gap-2 items-start">
          <span class="material-symbols-outlined">block</span>
          <div><b>중복 자료 감지</b><br/>동일 해시의 자료가 이미 등록되어 있습니다. (재업로드 차단 대상)<br/><span class="font-mono font-label-xs">${esc(hash.slice(0,32))}…</span></div></div>`;
        toast("중복 자료가 감지되었습니다 (등록 차단).", "warn");
        return; // SSoT: 중복은 등록하지 않음
      }
      DB.insert("EVIDENCE", record);
      resBox.innerHTML = `<div class="bg-teal-50 border border-teal-200 text-teal-700 rounded-xl p-4 font-body-sm flex gap-2 items-start">
        <span class="material-symbols-outlined">check_circle</span>
        <div><b>원본 등록 완료</b><br/><span class="font-mono font-label-xs">${esc(hash.slice(0,32))}…</span></div></div>`;
      toast("증거자료가 등록되었습니다.", "ok");
      setTimeout(renderEvidence, 700);
    });
  }

  /* ===================================================================
   *  체크리스트 (표준 점검리스트 + LAW_MAPPING 법령 자동추천) — PRD 3-2 / 5
   * =================================================================== */
  // 각 점검 항목에 AI 사전 판정(verdict)과 점검 내용(근거)을 포함 — PRD 5: AI 보조, 최종 판단은 감사자
  const CHECKLIST_TEMPLATE = [
    {
      code: "PLAN-01",
      item: "과업심의위원회 심의 대상 여부 확인",
      law: "국가계약법 시행령 제42조",
      ai_verdict: "확인필요",
      ai_note:
        "발주금액이 과업심의 기준금액(개정 1억원)에 근접합니다. 심의 의결서 첨부 여부가 확인되지 않아 대상 여부 재확인이 필요합니다.",
      ai_confidence: 72,
    },
    {
      code: "COST-01",
      item: "원가산정 적정성 (노임단가 26.01 반영)",
      law: "SW사업 대가산정 가이드(2026)",
      ai_verdict: "개선필요",
      ai_note:
        "산정 내역서가 노임단가 25.01 기준으로 작성된 정황이 있습니다. 26.01 개정 단가 미반영으로 약 3,200만원 과다 산정이 추정됩니다.",
      ai_confidence: 81,
    },
    {
      code: "COST-02",
      item: "이윤·일반관리비 비율 적정 여부",
      law: "SW사업 대가산정 가이드(2026)",
      ai_verdict: "적정",
      ai_note:
        "일반관리비 5%, 이윤 10%로 가이드 허용 범위(일반관리비 ≤6%, 이윤 ≤10%) 내에서 산정되어 있습니다.",
      ai_confidence: 88,
    },
    {
      code: "SEC-01",
      item: "보안성 검토 이행 여부",
      law: "정보보안 업무규정 제17조",
      ai_verdict: "부적정",
      ai_note:
        "클라우드 기반 사업으로 보안성 검토 의무 대상이나, 보안성 검토 결과서가 증거자료에 첨부되어 있지 않습니다. 누락으로 판단됩니다.",
      ai_confidence: 90,
    },
    {
      code: "BIZ-01",
      item: "과업 범위와 산출물 일치 여부",
      law: "용역계약 일반조건",
      ai_verdict: "적정",
      ai_note:
        "과업지시서의 요구 산출물 목록과 납품 산출물 목록이 일치합니다. 추가·누락 항목이 발견되지 않았습니다.",
      ai_confidence: 84,
    },
    {
      code: "LAW-01",
      item: "중소기업 제한 / 직접생산 확인",
      law: "중소기업제품 구매촉진법",
      ai_verdict: "확인필요",
      ai_note:
        "중소기업자간 경쟁 대상 여부는 충족하나, 직접생산확인증명서의 유효기간이 계약일 기준 만료 임박입니다. 유효성 확인이 필요합니다.",
      ai_confidence: 68,
    },
  ];

  function aiRecommendLaws(text) {
    const t = (text || "").toLowerCase();
    const rules = [
      { kw: ["ai", "챗봇", "생성형", "클라우드"], law: "정보보안 업무규정 제17조 (보안성 검토)", item: "보안성 검토 이행 여부" },
      { kw: ["원가", "노임", "단가", "대가"], law: "SW사업 대가산정 가이드(2026)", item: "원가산정 적정성" },
      { kw: ["심의", "과업", "금액"], law: "국가계약법 시행령 제42조 (과업심의위)", item: "과업심의위 심의 대상 여부" },
      { kw: ["중소", "직접생산", "제한"], law: "중소기업제품 구매촉진법", item: "중소기업 제한 적정 여부" },
      { kw: ["수의", "경쟁", "입찰"], law: "국가계약법 제7조 (경쟁입찰 원칙)", item: "계약방법 적정성" },
    ];
    const hits = rules.filter((r) => r.kw.some((k) => t.includes(k)));
    return hits.length ? hits : [{ law: "국가계약법 일반 / 용역계약 일반조건", item: "일반 점검항목" }];
  }

  const VERDICT_OPTIONS = ["적정", "개선필요", "확인필요", "부적정"];
  function chkResult(caseId, code) {
    return DB.all("CHECKLIST_RESULT").find((r) => r.case_id === caseId && r.code === code);
  }

  function renderChecklist(caseId) {
    const cases = DB.all("AUDIT_CASE");
    const curId = caseId || (cases[0] && cases[0].case_id) || "";
    const curCase = DB.caseById(curId);
    const caseOptions = cases
      .map((c) => `<option value="${c.case_id}" ${c.case_id === curId ? "selected" : ""}>${esc(c.contract_no)} · ${esc(c.title)}</option>`)
      .join("");

    const items = CHECKLIST_TEMPLATE.map((c) => {
      const saved = chkResult(curId, c.code);
      const reviewed = !!saved;
      const verdictSel = (saved && saved.verdict) || c.ai_verdict;
      return `
      <div class="bg-white rounded-xl border border-outline-variant/40 overflow-hidden" data-code="${c.code}">
        <button type="button" data-toggle class="w-full text-left p-4 flex items-start gap-3 hover:bg-surface-container-low transition-colors">
          <span class="material-symbols-outlined mt-0.5 ${reviewed ? "text-teal-600" : "text-outline"}">${reviewed ? "check_circle" : "radio_button_unchecked"}</span>
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-body-sm font-medium text-on-surface">${esc(c.item)}</span>
              <span class="font-label-xs text-on-surface-variant flex items-center gap-1"><span class="material-symbols-outlined text-[14px]">auto_awesome</span>AI</span>
              ${badge(c.ai_verdict)}
              ${reviewed ? `<span class="font-label-xs text-teal-700 flex items-center gap-0.5"><span class="material-symbols-outlined text-[14px]">how_to_reg</span>감사자 ${esc(saved.verdict)}</span>` : ""}
            </div>
            <div class="font-label-xs text-outline mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-[14px]">balance</span>${esc(c.law)}
              <span class="ml-2 bg-surface-container px-2 py-0.5 rounded font-mono">${esc(c.code)}</span>
            </div>
            <!-- AI 사전 점검 내용 -->
            <div class="mt-2 bg-blue-50/70 border border-blue-100 rounded-lg p-3">
              <div class="flex items-center justify-between mb-1">
                <span class="font-label-xs text-blue-900 font-bold flex items-center gap-1"><span class="material-symbols-outlined text-[14px]">smart_toy</span>AI 사전 점검 결과</span>
                <span class="font-label-xs text-blue-700">신뢰도 ${c.ai_confidence}%</span>
              </div>
              <p class="font-label-xs text-on-surface-variant leading-relaxed">${esc(c.ai_note)}</p>
            </div>
          </div>
          <span class="material-symbols-outlined text-outline transition-transform" data-chevron>expand_more</span>
        </button>
        <!-- 감사자 점검 입력 -->
        <div data-panel class="hidden px-4 pb-4 pt-1 border-t border-outline-variant/20 bg-slate-50/40">
          <p class="font-label-md text-on-surface-variant mb-2 mt-3 flex items-center gap-1"><span class="material-symbols-outlined text-[16px] text-primary">edit_note</span>감사자 점검 입력</p>
          <div class="flex flex-wrap gap-2 mb-2" data-verdicts>
            ${VERDICT_OPTIONS.map((v) => `<button type="button" data-verdict="${v}" class="px-3 py-1.5 rounded-full font-label-xs border transition-colors ${v === verdictSel ? "bg-primary text-white border-primary" : "bg-white text-on-surface-variant border-outline-variant/50 hover:bg-surface-container"}">${v}</button>`).join("")}
          </div>
          <textarea data-note rows="3" class="w-full p-3 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm" placeholder="점검한 사항과 판단 근거를 입력하세요. (예: 산정내역서 확인 결과 노임단가 26.01 미반영 확인)">${esc(saved ? saved.note : "")}</textarea>
          <div class="flex items-center justify-between mt-2">
            <span class="font-label-xs text-outline">${saved ? "최종 점검: " + esc(saved.reviewed_at) + " (감사자)" : "AI 판정을 참고해 감사자가 최종 확인하세요."}</span>
            <div class="flex gap-2">
              <button type="button" data-adopt class="px-3 py-1.5 rounded-lg font-label-xs border border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">content_paste_go</span>AI 내용 반영</button>
              <button type="button" data-save class="px-4 py-1.5 rounded-lg font-label-xs bg-primary text-white hover:bg-primary/90 transition-colors flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">save</span>점검 저장</button>
            </div>
          </div>
        </div>
      </div>`;
    }).join("");

    // AI 종합 판정 분포
    const dist = {};
    VERDICT_OPTIONS.forEach((v) => (dist[v] = CHECKLIST_TEMPLATE.filter((c) => c.ai_verdict === v).length));
    const distBars = VERDICT_OPTIONS.map((v) => {
      const n = dist[v];
      const pct = Math.round((n / CHECKLIST_TEMPLATE.length) * 100);
      const color = { 적정: "bg-teal-500", 개선필요: "bg-orange-400", 확인필요: "bg-orange-400", 부적정: "bg-red-500" }[v];
      return `<div class="flex items-center gap-3">
        <div class="w-16 font-label-xs text-on-surface-variant">${v}</div>
        <div class="flex-1 h-3 bg-surface-container rounded-full overflow-hidden"><div class="${color} h-full rounded-full" style="width:${pct}%"></div></div>
        <div class="w-8 text-right font-label-md">${n}</div>
      </div>`;
    }).join("");

    const body = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        ${tile("lg:col-span-7", `
          <div class="flex items-center justify-between mb-3 flex-wrap gap-2">
            <h3 class="font-title-lg text-title-lg flex items-center gap-2"><span class="material-symbols-outlined text-primary">checklist</span>표준 점검리스트</h3>
            <span id="chkProgress" class="font-label-md text-on-surface-variant bg-surface-container-low px-3 py-1 rounded-full">감사자 점검 0 / ${CHECKLIST_TEMPLATE.length}</span>
          </div>
          <div class="mb-4">
            <label class="font-label-md text-on-surface-variant">점검 대상 감사 건</label>
            <select id="chkCase" class="mt-1 w-full h-11 px-3 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm">${caseOptions}</select>
          </div>
          <div class="space-y-3" id="chkItems">${items}</div>
          <div class="mt-5 h-2 bg-surface-container rounded-full overflow-hidden">
            <div id="chkBar" class="bg-primary h-full rounded-full transition-all" style="width:0%"></div>
          </div>
        `)}
        <div class="lg:col-span-5 flex flex-col gap-6">
          ${tile("bg-blue-50/40 border-blue-100 relative overflow-hidden", `
            <div class="absolute right-[-20px] top-[-20px] text-blue-200/50 pointer-events-none"><span class="material-symbols-outlined text-[120px]">smart_toy</span></div>
            <div class="flex items-center gap-2 mb-3 relative z-10">
              <div class="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-md"><span class="material-symbols-outlined text-[18px]">insights</span></div>
              <h3 class="font-title-lg text-title-lg text-blue-900">AI 사전 점검 종합</h3>
            </div>
            <p class="font-label-xs text-on-surface-variant mb-3 relative z-10">${curCase ? esc(curCase.title) : "선택된 계약"} 에 대해 AI가 ${CHECKLIST_TEMPLATE.length}개 항목을 사전 점검했습니다.</p>
            <div class="space-y-2 relative z-10">${distBars}</div>
            <p class="font-label-xs text-outline mt-3 relative z-10">⚠ AI 판정은 참고용 초안입니다. 각 항목을 클릭해 감사자가 직접 점검·확정하세요.</p>
          `)}
          ${tile("", `
            <div class="flex items-center gap-2 mb-2">
              <div class="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center shadow-md"><span class="material-symbols-outlined text-[18px]">lightbulb</span></div>
              <h3 class="font-title-lg text-title-lg">AI 법령 자동 추천</h3>
            </div>
            <p class="font-label-xs text-on-surface-variant mb-3">감사항목 텍스트를 입력하면 관련 법령을 추천합니다.</p>
            <textarea id="aiInput" rows="2" class="w-full p-3 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm" placeholder="예: 클라우드 기반 AI 챗봇 구축, 노임단가 산정"></textarea>
            <button id="aiBtn" class="mt-3 w-full h-11 bg-primary text-white rounded-lg font-label-md hover:bg-primary/90 transition-colors shadow-md flex items-center justify-center gap-2"><span class="material-symbols-outlined text-[20px]">search</span>관련 법령 추천</button>
            <div id="aiOut" class="mt-4 space-y-2"></div>
          `)}
          ${gptPanelHtml("gptChk", "GPT가 이 계약의 체크리스트(점검영역·법령 매핑·AI 판정)가 적절하게 구성되었는지 점검합니다.")}
        </div>
      </div>`;

    view.innerHTML = shell("checklist", "체크리스트", "AI 사전 점검 결과를 검토하고, 항목별로 감사자가 직접 점검 내용을 입력·확정합니다 (Layer 2 + AI 보조)", body);

    const updateProgress = () => {
      const done = DB.all("CHECKLIST_RESULT").filter((r) => r.case_id === curId).length;
      $("#chkProgress").textContent = `감사자 점검 ${done} / ${CHECKLIST_TEMPLATE.length}`;
      $("#chkBar").style.width = (done / CHECKLIST_TEMPLATE.length) * 100 + "%";
    };
    updateProgress();

    // 감사 건 변경 → 해당 건의 점검 결과로 다시 렌더
    $("#chkCase").addEventListener("change", (e) => renderChecklist(e.target.value));

    // 아코디언 + 입력 (이벤트 위임)
    $("#chkItems").addEventListener("click", (e) => {
      const card = e.target.closest("[data-code]");
      if (!card) return;
      const code = card.getAttribute("data-code");
      const tmpl = CHECKLIST_TEMPLATE.find((c) => c.code === code);

      // 펼치기/접기
      if (e.target.closest("[data-toggle]")) {
        const panel = card.querySelector("[data-panel]");
        const chev = card.querySelector("[data-chevron]");
        const open = panel.classList.toggle("hidden");
        chev.style.transform = open ? "" : "rotate(180deg)";
        return;
      }
      // 판정 선택
      const vbtn = e.target.closest("[data-verdict]");
      if (vbtn) {
        card.querySelectorAll("[data-verdict]").forEach((b) => {
          b.className = "px-3 py-1.5 rounded-full font-label-xs border transition-colors bg-white text-on-surface-variant border-outline-variant/50 hover:bg-surface-container";
        });
        vbtn.className = "px-3 py-1.5 rounded-full font-label-xs border transition-colors bg-primary text-white border-primary";
        return;
      }
      // AI 내용 반영
      if (e.target.closest("[data-adopt]")) {
        card.querySelector("[data-note]").value =
          `[AI 사전점검 반영] ${tmpl.ai_note}`;
        card.querySelectorAll("[data-verdict]").forEach((b) => {
          const on = b.getAttribute("data-verdict") === tmpl.ai_verdict;
          b.className = "px-3 py-1.5 rounded-full font-label-xs border transition-colors " + (on ? "bg-primary text-white border-primary" : "bg-white text-on-surface-variant border-outline-variant/50 hover:bg-surface-container");
        });
        toast("AI 점검 내용을 입력란에 반영했습니다.", "info");
        return;
      }
      // 저장
      if (e.target.closest("[data-save]")) {
        const verdictBtn = card.querySelector("[data-verdict].bg-primary");
        const verdict = verdictBtn ? verdictBtn.getAttribute("data-verdict") : tmpl.ai_verdict;
        const note = card.querySelector("[data-note]").value.trim();
        if (!note) { toast("점검 내용을 입력하세요.", "warn"); return; }
        const existing = chkResult(curId, code);
        if (existing) {
          DB.update("CHECKLIST_RESULT", "id", existing.id, { verdict, note, reviewed_at: DB.today() });
        } else {
          DB.insert("CHECKLIST_RESULT", { id: DB.uuid(), case_id: curId, code, verdict, note, reviewed_at: DB.today() });
        }
        toast("감사자 점검이 저장되었습니다.", "ok");
        renderChecklist(curId);
      }
    });

    $("#aiBtn").addEventListener("click", () => {
      const recs = aiRecommendLaws($("#aiInput").value);
      $("#aiOut").innerHTML = recs.map((r) => `
        <div class="bg-white p-3 rounded-xl shadow-sm border border-blue-100 flex gap-3 items-start">
          <span class="material-symbols-outlined text-blue-600 text-[20px]">gavel</span>
          <div><p class="font-label-md text-on-surface">${esc(r.law)}</p>
          <p class="font-label-xs text-on-surface-variant mt-0.5">관련 점검항목: ${esc(r.item)}</p></div>
        </div>`).join("") +
        `<p class="font-label-xs text-outline mt-2">⚠ AI 추천은 참고용 초안입니다. 최종 적용 법령은 감사자가 확인하세요.</p>`;
    });

    // GPT 구성 점검 — 체크리스트
    $("#gptChkBtn").addEventListener("click", () => {
      const payload = {
        case: curCase
          ? { title: curCase.title, contract_no: curCase.contract_no, amount: curCase.amount, dept: curCase.target_dept, audit_type: curCase.audit_type }
          : null,
        items: CHECKLIST_TEMPLATE.map((c) => {
          const saved = chkResult(curId, c.code);
          return {
            code: c.code, item: c.item, law: c.law,
            ai_verdict: c.ai_verdict, ai_note: c.ai_note,
            auditor_verdict: saved ? saved.verdict : null,
            auditor_note: saved ? saved.note : null,
          };
        }),
      };
      runGptCheck("checklist", payload, "#gptChkBtn", "#gptChkOut");
    });
  }

  /* ===================================================================
   *  처분판단 (DISPOSITION) + AI 유사사례 보조 — PRD 3-3 / 5
   * =================================================================== */
  function renderDisposition() {
    const cases = DB.all("AUDIT_CASE");
    const caseOptions = cases.map((c) => `<option value="${c.case_id}">${esc(c.contract_no)} · ${esc(c.title)}</option>`).join("");
    const disps = DB.all("DISPOSITION").slice().reverse();
    const cards = disps.map((d) => {
      const c = DB.caseById(d.disp_case_id || d.case_id);
      return `
      <div class="bg-white rounded-2xl border border-outline-variant/40 p-5 shadow-sm">
        <div class="flex items-center justify-between mb-2">
          <div class="font-body-sm font-bold text-slate-800">${c ? esc(c.title) : "(연결 없음)"}</div>
          <div class="flex gap-2">${badge(d.severity_level)}<span class="bg-surface-container text-on-surface-variant px-2.5 py-1 rounded-full font-label-xs">${esc(d.disp_type)}</span></div>
        </div>
        <p class="font-body-sm text-on-surface-variant mb-2">${esc(d.disp_reason)}</p>
        <div class="font-label-xs text-outline flex items-center gap-1"><span class="material-symbols-outlined text-[14px]">history</span>유사사례: ${esc(d.similar_case_ref || "-")} · ${esc(d.created_at)}</div>
      </div>`;
    }).join("");

    const body = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        ${tile("lg:col-span-5", `
          <h3 class="font-title-lg text-title-lg mb-1 flex items-center gap-2"><span class="material-symbols-outlined text-primary">gavel</span>처분 등록</h3>
          <p class="font-label-xs text-on-surface-variant mb-4">DISPOSITION — 판단 근거와 유사사례를 구조화해 축적합니다.</p>
          <form id="dispForm" class="space-y-4">
            <div><label class="font-label-md text-on-surface-variant">감사 건</label>
              <select name="case_id" required class="mt-1 w-full h-11 px-3 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm">${caseOptions}</select></div>
            <div class="grid grid-cols-2 gap-4">
              <div><label class="font-label-md text-on-surface-variant">중대성</label>
                <select name="severity" class="mt-1 w-full h-11 px-3 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm"><option>경</option><option>중</option><option>중대</option></select></div>
              <div><label class="font-label-md text-on-surface-variant">처분유형</label>
                <select name="disp_type" class="mt-1 w-full h-11 px-3 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm"><option>주의</option><option>시정요구</option><option>개선요구</option><option>징계요구</option></select></div>
            </div>
            <div><label class="font-label-md text-on-surface-variant">판단 근거</label>
              <textarea name="reason" rows="3" required class="mt-1 w-full p-3 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm" placeholder="위반 내용과 판단 근거를 기술"></textarea></div>
            <button type="button" id="simBtn" class="w-full h-11 bg-blue-600 text-white rounded-lg font-label-md hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"><span class="material-symbols-outlined text-[20px]">manage_search</span>AI 유사사례 검색</button>
            <div id="simOut" class="space-y-2"></div>
            <button type="submit" class="w-full h-12 bg-primary text-white rounded-lg font-label-md hover:bg-primary/90 transition-colors shadow-md flex items-center justify-center gap-2"><span class="material-symbols-outlined text-[20px]">save</span>처분 등록</button>
          </form>
        `)}
        ${tile("lg:col-span-7", `
          <h3 class="font-title-lg text-title-lg mb-4 flex items-center gap-2"><span class="material-symbols-outlined text-primary">gavel</span>처분 이력 (${disps.length})</h3>
          <div class="space-y-3">${cards || `<p class="text-outline font-body-sm text-center py-8">등록된 처분이 없습니다.</p>`}</div>
        `)}
      </div>`;

    view.innerHTML = shell("disposition", "처분판단", "중대성 판단 근거를 구조화·축적하고 유사사례를 비교합니다 (Layer 3 판단지원)", body);

    $("#simBtn").addEventListener("click", () => {
      const text = $("#dispForm").reason.value;
      const past = DB.all("DISPOSITION");
      const refs = past.length
        ? past.map((p) => p.similar_case_ref).join(", ")
        : "CN-2025-0091, CN-2024-0142";
      $("#simOut").innerHTML = `
        <div class="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <p class="font-label-md text-blue-900 flex items-center gap-1"><span class="material-symbols-outlined text-[18px]">auto_awesome</span>유사 과거사례 (BGE-M3 의미검색 가정)</p>
          <p class="font-body-sm text-on-surface-variant mt-1">${esc(refs)}</p>
          <p class="font-label-xs text-on-surface-variant mt-2">제안 중대성: <b>중</b> · 권고 처분: <b>시정요구</b></p>
          <p class="font-label-xs text-outline mt-1">⚠ 참고용 초안 — 최종 판단은 감사자 확인 필수.</p>
        </div>`;
    });

    $("#dispForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.target;
      DB.insert("DISPOSITION", {
        disp_id: DB.uuid(),
        disp_case_id: f.case_id.value,
        severity_level: f.severity.value,
        disp_type: f.disp_type.value,
        disp_reason: f.reason.value.trim(),
        similar_case_ref: ($("#simOut").textContent.match(/CN-\d{4}-\d{4}/g) || []).join(", "),
        created_at: DB.today(),
      });
      toast("처분이 등록되었습니다.", "ok");
      renderDisposition();
    });
  }

  /* ===================================================================
   *  사후관리 (FOLLOWUP) — PRD 3-7: 이행추적 + 기한초과 알림 대시보드
   * =================================================================== */
  function renderFollowup() {
    DB.recomputeOverdue();
    const fus = DB.all("FOLLOWUP");
    const total = fus.length;
    const done = fus.filter((f) => f.action_status === "완료").length;
    const overdue = fus.filter((f) => f.overdue_alert && f.action_status !== "완료").length;
    const rate = total ? Math.round((done / total) * 100) : 0;

    const rows = fus.map((f) => {
      const t = DB.today();
      const dleft = Math.round((new Date(f.due_date) - new Date(t)) / 86400000);
      const dlabel = f.action_status === "완료" ? "완료" : dleft < 0 ? `D+${-dleft} 초과` : `D-${dleft}`;
      return `
      <tr class="hover:bg-white/80 transition-colors">
        <td class="px-5 py-3"><div class="font-body-sm font-medium text-slate-800">${esc(f.disp_title)}</div>
          <div class="font-label-xs text-outline mt-0.5">${esc(f.dept || "-")}</div></td>
        <td class="px-5 py-3">${badge(f.action_status)}</td>
        <td class="px-5 py-3 font-body-sm text-on-surface-variant">${esc(f.due_date)}</td>
        <td class="px-5 py-3"><span class="${dleft < 0 && f.action_status!=='완료' ? 'text-red-600 font-bold' : 'text-on-surface-variant'} font-label-md">${dlabel}</span></td>
        <td class="px-5 py-3 text-right">
          <select data-fu="${f.followup_id}" class="h-9 px-2 rounded-lg border border-outline-variant bg-white text-body-sm focus:border-primary outline-none">
            ${["미이행","이행중","완료"].map((s)=>`<option ${s===f.action_status?"selected":""}>${s}</option>`).join("")}
          </select>
        </td>
      </tr>`;
    }).join("");

    const kpi = (label, val, color, icon) => tile("", `
      <div class="flex justify-between items-start mb-3">
        <span class="font-label-md text-on-surface-variant bg-surface-container-low px-3 py-1 rounded-full">${label}</span>
        <span class="material-symbols-outlined ${color}">${icon}</span></div>
      <span class="font-display-lg text-display-lg ${color}">${val}</span>`);

    const body = `
      <div class="grid grid-cols-2 md:grid-cols-4 gap-6 mb-6">
        ${kpi("전체 처분", total + "건", "text-on-surface", "assignment")}
        ${kpi("이행 완료", done + "건", "text-blue-600", "task_alt")}
        ${kpi("기한 초과", overdue + "건", "text-red-600", "running_with_errors")}
        ${kpi("이행률", rate + "%", "text-teal-600", "trending_up")}
      </div>
      ${overdue ? `<div class="bento-tile p-md mb-6 bg-red-50/60 border-red-100 flex items-center gap-3">
        <span class="material-symbols-outlined text-red-600">notifications_active</span>
        <p class="font-body-sm text-red-700"><b>${overdue}건</b>의 처분이 이행 기한을 초과했습니다. (D-7 / D-1 / D+1 자동 알림 대상 — 그룹웨어 연동)</p></div>` : ""}
      ${tile("p-0 overflow-hidden", `
        <div class="p-5 border-b border-outline-variant/30 bg-white/50">
          <h3 class="font-title-lg text-title-lg flex items-center gap-2"><span class="material-symbols-outlined text-primary">track_changes</span>처분 이행 현황</h3></div>
        <div class="overflow-x-auto"><table class="w-full text-left border-collapse">
          <thead><tr>${["처분/부서","이행상태","이행기한","잔여","상태변경"].map((h)=>`<th class="px-5 py-3 font-label-md text-on-surface-variant bg-slate-50/50">${h}</th>`).join("")}</tr></thead>
          <tbody class="divide-y divide-outline-variant/20">${rows || `<tr><td class="px-5 py-8 text-center text-outline" colspan="5">사후관리 항목이 없습니다.</td></tr>`}</tbody>
        </table></div>
      `)}`;

    view.innerHTML = shell("followup", "사후관리", "처분별 이행현황 실시간 추적 + 기한 초과 자동 알림", body);

    view.querySelectorAll("[data-fu]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const id = e.target.getAttribute("data-fu");
        const val = e.target.value;
        DB.update("FOLLOWUP", "followup_id", id, {
          action_status: val,
          completed_at: val === "완료" ? DB.today() : "",
          overdue_alert: val === "완료" ? false : undefined,
        });
        toast("이행 상태가 갱신되었습니다.", "ok");
        renderFollowup();
      });
    });
  }

  /* ===================================================================
   *  리스크탐지 (RISK_ITEM) — PRD 3-6 / 5: 비정형 신호 분류 + 감사 제안
   * =================================================================== */
  /* 4대 리스크 도출 소스 메타 */
  const RISK_SOURCES = {
    감사결과분석: { icon: "fact_check", grad: "from-blue-600 to-blue-500", chip: "bg-blue-50 text-blue-700 border-blue-200",
      title: "감사결과 지적사항 분석", desc: "누적 감사 지적·처분 데이터에서 반복·빈발 유형을 도출", mode: "internal" },
    레거시분석: { icon: "dataset", grad: "from-teal-600 to-teal-500", chip: "bg-teal-50 text-teal-700 border-teal-200",
      title: "레거시 데이터 이상 분석", desc: "계약·예산·증거 레거시 데이터를 끌어와 이상치를 탐지", mode: "internal" },
    뉴스분석: { icon: "newspaper", grad: "from-orange-500 to-orange-400", chip: "bg-orange-50 text-orange-700 border-orange-200",
      title: "뉴스기사 이상사항 분석", desc: "외부 기사·보도 텍스트에서 리스크 신호를 분류", mode: "text",
      ph: "예: 공공기관 생성형 AI 도입 사업에서 보안성 검토 누락으로 정보유출 사고 보도" },
    전략분석: { icon: "insights", grad: "from-indigo-500 to-violet-500", chip: "bg-indigo-50 text-indigo-700 border-indigo-200",
      title: "경영전략 분석", desc: "사내 경영전략·중장기 계획에서 감사 관리포인트를 도출", mode: "text",
      ph: "예: 향후 3년 AI·AX 전환 가속, 클라우드 전면 전환 및 신규 IT 투자 대폭 확대" },
  };

  function sourceChip(type) {
    const m = RISK_SOURCES[type];
    const cls = m ? m.chip : "bg-surface-container text-on-surface-variant border-outline-variant/40";
    const icon = m ? m.icon : "label";
    return `<span class="${cls} border px-2 py-1 rounded-md font-label-xs inline-flex items-center gap-1"><span class="material-symbols-outlined text-[14px]">${icon}</span>${esc(type)}</span>`;
  }

  function riskExists(title) {
    return DB.all("RISK_ITEM").some((r) => r.title === title);
  }
  function addRisks(candidates) {
    let added = 0;
    candidates.forEach((c) => {
      if (riskExists(c.title)) return;
      DB.insert("RISK_ITEM", Object.assign({ risk_id: DB.uuid(), created_at: DB.today() }, c));
      added++;
    });
    return added;
  }

  /* 소스 1) 감사결과 지적사항 분석 — DISPOSITION + CHECKLIST_RESULT 빈도 */
  function deriveAuditFindingRisks() {
    const catMap = { PLAN: "심의절차", COST: "원가산정", SEC: "보안성검토", BIZ: "업무측면", LAW: "법령적용" };
    const freq = { 원가산정: 12, 업무측면: 10, 법령적용: 6 }; // 대시보드 누적 지적 베이스라인
    DB.all("CHECKLIST_RESULT")
      .filter((r) => r.verdict === "부적정" || r.verdict === "개선필요")
      .forEach((r) => { const cat = catMap[(r.code || "").split("-")[0]] || "기타"; freq[cat] = (freq[cat] || 0) + 1; });
    DB.all("DISPOSITION").forEach((d) => {
      const reason = d.disp_reason || "";
      if (/노임|원가|단가/.test(reason)) freq["원가산정"] = (freq["원가산정"] || 0) + 1;
      if (/보안/.test(reason)) freq["보안성검토"] = (freq["보안성검토"] || 0) + 1;
    });
    const total = Object.values(freq).reduce((a, b) => a + b, 0);
    const sorted = Object.entries(freq).sort((a, b) => b[1] - a[1]);
    return sorted.slice(0, 2).map(([cat, n], i) => {
      const pct = Math.round((n / total) * 100);
      const score = Math.min(95, 60 + n * 2 + (i === 0 ? 8 : 0));
      return {
        title: `${cat} 지적 ${cat === sorted[0][0] ? "최다" : "빈발"} — ${n}건 누적 (${pct}%)`,
        source_type: "감사결과분석",
        priority_score: score,
        suggested_audit_type: score >= 80 ? "일상" : "정기",
        keyword: cat,
        basis: `누적 감사 지적·처분 ${total}건 중 '${cat}' ${n}건(${pct}%). 동일 유형이 반복되어 표준 점검항목 강화 및 집중 점검이 필요합니다.`,
      };
    });
  }

  /* 소스 2) 레거시 데이터 이상 분석 — AUDIT_CASE / EVIDENCE 이상치 */
  function deriveLegacyAnomalies() {
    const out = [];
    const cases = DB.all("AUDIT_CASE");
    const ev = DB.all("EVIDENCE");
    // (a) 대형 발주 + 증빙 빈약
    cases.filter((c) => c.amount >= 1000000000).forEach((c) => {
      const cnt = ev.filter((e) => e.case_id === c.case_id).length;
      out.push({
        title: `대형 발주 증빙 부족 — ${c.contract_no} (${(c.amount / 100000000).toFixed(1)}억)`,
        source_type: "레거시분석",
        priority_score: cnt === 0 ? 85 : 76,
        suggested_audit_type: "정기",
        keyword: "대형발주, 증빙",
        basis: `${c.target_dept} 발주 ${won(c.amount)} 사업의 등록 증거자료 ${cnt}건. 금액 대비 증빙이 부족해 보안성 검토·산출물 검증 누락 가능성이 있습니다.`,
      });
    });
    // (b) 증빙 0건 계약
    cases.filter((c) => ev.every((e) => e.case_id !== c.case_id)).slice(0, 1).forEach((c) => {
      out.push({
        title: `증거자료 미등록 계약 탐지 — ${c.contract_no}`,
        source_type: "레거시분석",
        priority_score: 74,
        suggested_audit_type: "일상",
        keyword: "증빙누락, SSoT",
        basis: `${c.title} 건은 레지스트리에 등록된 증거자료가 없습니다. 원천 시스템 자료 미연계 또는 점검 누락이 의심됩니다.`,
      });
    });
    // (c) 금액 라운드 이상치 (분할발주 의심)
    const big = cases.slice().sort((a, b) => b.amount - a.amount)[0];
    if (big) out.push({
      title: `발주금액 편중 — 상위 계약 ${(big.amount / 100000000).toFixed(1)}억 집중`,
      source_type: "레거시분석",
      priority_score: 70,
      suggested_audit_type: "일상",
      keyword: "금액편중, 분할수의",
      basis: `최고 발주금액(${big.contract_no})이 전체 평균 대비 높아 분할발주·수의계약 전환 여부 점검이 권고됩니다.`,
    });
    return out;
  }

  /* 소스 3·4) 텍스트 분석 — 뉴스 / 경영전략 */
  function analyzeText(sourceType, text) {
    const t = (text || "").toLowerCase();
    const kws = [];
    [["ai", "AI"], ["보안", "보안성검토"], ["클라우드", "클라우드"], ["노임", "노임단가"], ["원가", "원가산정"],
     ["수의", "수의계약"], ["입찰", "경쟁입찰"], ["ax", "AX"], ["전환", "디지털전환"], ["투자", "신규투자"], ["확대", "사업확대"]]
      .forEach(([k, label]) => { if (t.includes(k)) kws.push(label); });
    const risky = /누락|위반|유출|사고|미반영|급증|확대|증가/.test(text);
    const score = Math.min(95, 62 + kws.length * 6 + (risky ? 10 : 0));
    const suggested = sourceType === "전략분석" ? "정기" : score >= 80 ? "정기" : "일상";
    const head = sourceType === "뉴스분석" ? "외부 보도 분석" : "경영전략 분석";
    return [{
      title: (text.length > 50 ? text.slice(0, 50) + "…" : text) || `${head} 리스크`,
      source_type: sourceType,
      priority_score: score,
      suggested_audit_type: suggested,
      keyword: kws.join(", ") || "일반",
      basis: `${head}: 입력 텍스트에서 ${kws.length ? "[" + kws.join(", ") + "] 키워드를 식별" : "리스크 신호를 식별"}하여 ${suggested}감사 항목으로 제안합니다.`,
    }];
  }

  function renderRisk() {
    const risks = DB.all("RISK_ITEM").slice().sort((a, b) => b.priority_score - a.priority_score);
    const high = risks.filter((r) => r.priority_score >= 80).length;
    const byType = {};
    Object.keys(RISK_SOURCES).forEach((k) => (byType[k] = risks.filter((r) => r.source_type === k).length));

    // 4대 소스 카드
    const sourceCards = Object.entries(RISK_SOURCES).map(([key, m]) => `
      <div class="bento-tile p-md flex flex-col">
        <div class="flex items-center gap-2 mb-2">
          <div class="w-9 h-9 rounded-lg bg-gradient-to-br ${m.grad} text-white flex items-center justify-center shadow-md"><span class="material-symbols-outlined text-[20px]">${m.icon}</span></div>
          <div class="flex-1">
            <h4 class="font-label-md font-bold text-on-surface leading-tight">${esc(m.title)}</h4>
            <span class="font-label-xs text-outline">도출 ${byType[key]}건</span>
          </div>
        </div>
        <p class="font-label-xs text-on-surface-variant mb-3 flex-1">${esc(m.desc)}</p>
        ${m.mode === "internal"
          ? `<button data-analyze="${key}" class="w-full h-10 bg-primary text-white rounded-lg font-label-md hover:bg-primary/90 transition-colors flex items-center justify-center gap-1"><span class="material-symbols-outlined text-[18px]">play_arrow</span>분석 실행</button>`
          : `<textarea data-text="${key}" rows="2" class="w-full p-2 mb-2 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm" placeholder="${esc(m.ph)}"></textarea>
             <button data-analyze="${key}" class="w-full h-10 bg-primary text-white rounded-lg font-label-md hover:bg-primary/90 transition-colors flex items-center justify-center gap-1"><span class="material-symbols-outlined text-[18px]">auto_awesome</span>분석 실행</button>`}
      </div>`).join("");

    // 리스크 레이더 리스트
    const cards = risks.map((r) => `
      <div class="bg-white rounded-2xl border border-outline-variant/40 p-5 shadow-sm flex gap-4 items-start" data-risk="${r.risk_id}">
        <div class="flex flex-col items-center justify-center w-16 shrink-0">
          <div class="font-display-lg text-headline-md ${r.priority_score>=80?'text-red-600':r.priority_score>=70?'text-orange-500':'text-blue-600'}">${r.priority_score}</div>
          <div class="font-label-xs text-outline">우선순위</div>
        </div>
        <div class="flex-1 min-w-0">
          <div class="font-body-sm font-bold text-slate-800 mb-1">${esc(r.title)}</div>
          <p class="font-label-xs text-on-surface-variant mb-2">${esc(r.basis || "")}</p>
          <div class="flex flex-wrap gap-2 items-center">
            ${sourceChip(r.source_type)}
            <span class="bg-blue-50 text-blue-700 border border-blue-200 px-2 py-1 rounded-md font-label-xs">제안: ${esc(r.suggested_audit_type)}감사</span>
            <span class="font-label-xs text-outline">#${esc(r.keyword)}</span>
          </div>
        </div>
        <button data-del="${r.risk_id}" class="w-8 h-8 rounded-full hover:bg-red-50 text-outline hover:text-red-600 flex items-center justify-center shrink-0 transition-colors" title="삭제"><span class="material-symbols-outlined text-[18px]">delete</span></button>
      </div>`).join("");

    const kpi = (label, val, color, icon) => `
      <div class="bento-tile p-md flex items-center justify-between">
        <div><div class="font-label-md text-on-surface-variant">${label}</div><div class="font-display-lg text-headline-md ${color}">${val}</div></div>
        <span class="material-symbols-outlined ${color}">${icon}</span></div>`;

    const body = `
      <div class="mb-6">
        <h3 class="font-title-lg text-title-lg mb-3 flex items-center gap-2"><span class="material-symbols-outlined text-primary">hub</span>리스크 도출 소스 (4)</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">${sourceCards}</div>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
        ${kpi("전체 리스크", risks.length + "건", "text-on-surface", "radar")}
        ${kpi("고위험 (80↑)", high + "건", "text-red-600", "priority_high")}
        ${kpi("감사 제안", risks.length + "건", "text-teal-600", "assignment_turned_in")}
      </div>
      ${tile("", `
        <h3 class="font-title-lg text-title-lg mb-4 flex items-center gap-2"><span class="material-symbols-outlined text-primary">radar</span>리스크 레이더 (${risks.length}) — 우선순위순</h3>
        <div class="space-y-3" id="riskList">${cards || `<p class="text-outline font-body-sm text-center py-8">도출된 리스크가 없습니다. 위 소스에서 분석을 실행하세요.</p>`}</div>
        <p class="font-label-xs text-outline mt-4">⚠ AI 분석 결과는 감사계획 수립의 참고 신호입니다. 최종 감사 항목 채택은 감사자가 결정합니다. (PRD 3-6: AUDIT_PLAN → RISK_ITEM → AUDIT_CASE 연계)</p>
      `)}`;

    view.innerHTML = shell("risk", "리스크탐지", "감사결과·레거시 데이터·뉴스·경영전략 4대 소스를 분석해 리스크를 도출하고 감사계획에 반영합니다", body);

    // 분석 실행 버튼
    view.querySelectorAll("[data-analyze]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-analyze");
        const m = RISK_SOURCES[key];
        let candidates = [];
        if (key === "감사결과분석") candidates = deriveAuditFindingRisks();
        else if (key === "레거시분석") candidates = deriveLegacyAnomalies();
        else {
          const ta = view.querySelector(`[data-text="${key}"]`);
          const text = ta ? ta.value.trim() : "";
          if (!text) { toast("분석할 텍스트를 입력하세요.", "warn"); return; }
          candidates = analyzeText(key, text);
        }
        const added = addRisks(candidates);
        toast(added ? `${m.title}: 리스크 ${added}건 도출` : "새로 도출된 리스크가 없습니다 (중복).", added ? "ok" : "info");
        renderRisk();
      });
    });

    // 삭제
    view.querySelectorAll("[data-del]").forEach((b) => {
      b.addEventListener("click", () => {
        DB.remove("RISK_ITEM", "risk_id", b.getAttribute("data-del"));
        toast("리스크 항목을 삭제했습니다.", "info");
        renderRisk();
      });
    });
  }

  /* ===================================================================
   *  법령매핑 (LAW_MAPPING) — PRD 3-2: 개정 추적 + 현행화 알림
   * =================================================================== */
  function renderLaw() {
    const maps = DB.all("LAW_MAPPING");
    const needUpdate = maps.filter((m) => !m.is_current).length;
    const rows = maps.map((m) => {
      const c = DB.caseById(m.case_id);
      return `
      <tr class="hover:bg-white/80 transition-colors">
        <td class="px-5 py-3"><span class="font-mono bg-surface-container px-2 py-0.5 rounded font-label-xs">${esc(m.audit_item_code)}</span>
          <div class="font-body-sm font-medium text-slate-800 mt-1">${esc(m.audit_item_name)}</div></td>
        <td class="px-5 py-3 font-body-sm">${esc(m.law_name)}</td>
        <td class="px-5 py-3 font-label-xs text-on-surface-variant">${esc(m.law_version)}</td>
        <td class="px-5 py-3">${m.is_current ? '<span class="bg-teal-50 text-teal-700 border border-teal-200 px-2.5 py-1 rounded-full font-label-xs">현행</span>' : badge("갱신필요")}</td>
        <td class="px-5 py-3 font-body-sm text-on-surface-variant">${c ? esc(c.contract_no) : "-"}</td>
        <td class="px-5 py-3 text-right">${m.is_current ? "" : `<button data-renew="${m.mapping_id}" class="bg-orange-500 text-white px-3 py-1 rounded-md font-label-xs shadow-sm hover:bg-orange-600 transition-colors">현행화</button>`}</td>
      </tr>`;
    }).join("");

    const body = `
      ${needUpdate ? `<div class="bento-tile p-md mb-6 bg-orange-50/60 border-orange-100 flex items-center gap-3">
        <span class="material-symbols-outlined text-orange-500">update</span>
        <p class="font-body-sm text-orange-700"><b>${needUpdate}건</b>의 매핑이 구버전 법령 기준입니다. 법제처 동기화 결과 개정이 감지되어 현행화가 필요합니다.</p></div>` : ""}
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        ${tile("lg:col-span-8 p-0 overflow-hidden", `
          <div class="p-5 border-b border-outline-variant/30 bg-white/50 flex items-center justify-between">
            <h3 class="font-title-lg text-title-lg flex items-center gap-2"><span class="material-symbols-outlined text-primary">balance</span>감사항목 × 법령 매핑 (${maps.length})</h3>
            <span class="font-label-xs text-outline flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">sync</span>법제처 Open API 정기 동기화</span>
          </div>
          <div class="overflow-x-auto"><table class="w-full text-left border-collapse">
            <thead><tr>${["감사항목","적용 법령","버전","현행여부","연결 계약",""].map((h)=>`<th class="px-5 py-3 font-label-md text-on-surface-variant bg-slate-50/50">${h}</th>`).join("")}</tr></thead>
            <tbody class="divide-y divide-outline-variant/20">${rows}</tbody>
          </table></div>
        `)}
        <div class="lg:col-span-4">
          ${gptPanelHtml("gptLaw", "GPT가 감사항목과 법령 매핑이 정확하고 현행 기준에 맞게 적절하게 구성되었는지 점검합니다.")}
        </div>
      </div>`;

    view.innerHTML = shell("law", "법령매핑", "감사항목과 법령의 매핑을 조직 자산화 + 개정 이력 추적·현행화 (Layer 2)", body);

    view.querySelectorAll("[data-renew]").forEach((b) => {
      b.addEventListener("click", () => {
        DB.update("LAW_MAPPING", "mapping_id", b.getAttribute("data-renew"), {
          is_current: true,
          law_version: DB.today().slice(0, 7).replace("-", "."),
        });
        toast("법령 매핑을 현행화했습니다.", "ok");
        renderLaw();
      });
    });

    // GPT 구성 점검 — 법령매핑
    $("#gptLawBtn").addEventListener("click", () => {
      const payload = {
        mappings: maps.map((m) => ({
          code: m.audit_item_code,
          item: m.audit_item_name,
          law_name: m.law_name,
          law_version: m.law_version,
          is_current: m.is_current,
        })),
      };
      runGptCheck("law", payload, "#gptLawBtn", "#gptLawOut");
    });
  }

  /* ===================================================================
   *  보고서 (REPORT_OUTPUT) — PRD 3-5: HTML 공식 / HWP 참고 이원화
   * =================================================================== */
  function renderReport() {
    const cases = DB.all("AUDIT_CASE");
    const caseOptions = cases.map((c) => `<option value="${c.case_id}">${esc(c.contract_no)} · ${esc(c.title)}</option>`).join("");
    const reports = DB.all("REPORT_OUTPUT").slice().reverse();
    const rows = reports.map((r) => {
      const c = DB.caseById(r.case_id);
      return `
      <tr class="hover:bg-white/80 transition-colors">
        <td class="px-5 py-3"><div class="font-body-sm font-medium text-slate-800">${c ? esc(c.title) : "-"}</div>
          <div class="font-label-xs text-outline">${c ? esc(c.contract_no) : ""}</div></td>
        <td class="px-5 py-3"><span class="${r.format_type==='html'?'bg-blue-50 text-blue-700 border-blue-200':'bg-slate-100 text-slate-600 border-slate-200'} border px-2.5 py-1 rounded-full font-label-xs uppercase">${esc(r.format_type)}</span></td>
        <td class="px-5 py-3">${r.is_official ? '<span class="bg-teal-50 text-teal-700 border border-teal-200 px-2.5 py-1 rounded-full font-label-xs">공식기록</span>' : '<span class="bg-slate-100 text-slate-500 border border-slate-200 px-2.5 py-1 rounded-full font-label-xs">참고용</span>'}</td>
        <td class="px-5 py-3 font-body-sm text-on-surface-variant">${esc(r.created_at)}</td>
        <td class="px-5 py-3 text-right">
          ${r.format_type==='html'
            ? `<button data-prev="${r.report_id}" class="bg-primary text-white px-3 py-1.5 rounded-lg font-label-xs hover:bg-primary/90 transition-colors">미리보기</button>`
            : `<span class="font-label-xs text-outline flex items-center gap-1 justify-end"><span class="material-symbols-outlined text-[16px]">lock</span>수정금지 워터마크</span>`}
        </td>
      </tr>`;
    }).join("");

    const body = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        ${tile("lg:col-span-5", `
          <h3 class="font-title-lg text-title-lg mb-1 flex items-center gap-2"><span class="material-symbols-outlined text-primary">post_add</span>보고서 생성</h3>
          <p class="font-label-xs text-on-surface-variant mb-4">원본 데이터는 시스템 DB 고정. HTML 그룹웨어 발송본 = 공식 기록, HWP = 인쇄·참고용.</p>
          <form id="rptForm" class="space-y-4">
            <div><label class="font-label-md text-on-surface-variant">감사 건</label>
              <select name="case_id" class="mt-1 w-full h-11 px-3 rounded-lg border border-outline-variant bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm">${caseOptions}</select></div>
            <div><label class="font-label-md text-on-surface-variant">출력 형식</label>
              <div class="mt-1 flex gap-3">
                <label class="flex-1 flex items-center gap-2 p-3 rounded-lg border border-outline-variant bg-white cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-blue-50">
                  <input type="radio" name="fmt" value="html" checked class="text-primary"/><span class="font-body-sm">HTML <span class="font-label-xs text-teal-600">(공식)</span></span></label>
                <label class="flex-1 flex items-center gap-2 p-3 rounded-lg border border-outline-variant bg-white cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-blue-50">
                  <input type="radio" name="fmt" value="hwp" class="text-primary"/><span class="font-body-sm">HWPX <span class="font-label-xs text-outline">(참고)</span></span></label>
              </div></div>
            <button type="submit" class="w-full h-12 bg-primary text-white rounded-lg font-label-md hover:bg-primary/90 transition-colors shadow-md flex items-center justify-center gap-2"><span class="material-symbols-outlined text-[20px]">auto_awesome</span>보고서 생성</button>
          </form>
          <div class="mt-4 bg-surface-container-low rounded-xl p-4">
            <table class="w-full text-left">
              <tr class="border-b border-outline-variant/20"><td class="py-2 font-label-md">감사시스템 DB</td><td class="py-2 font-label-xs text-on-surface-variant">원본 · 기준 데이터</td></tr>
              <tr class="border-b border-outline-variant/20"><td class="py-2 font-label-md">HTML → 그룹웨어</td><td class="py-2 font-label-xs text-teal-700">공식 발송 기록 (수정불가)</td></tr>
              <tr><td class="py-2 font-label-md">HWP 파일</td><td class="py-2 font-label-xs text-outline">인쇄·보관용 (참고)</td></tr>
            </table>
          </div>
        `)}
        ${tile("lg:col-span-7 p-0 overflow-hidden", `
          <div class="p-5 border-b border-outline-variant/30 bg-white/50">
            <h3 class="font-title-lg text-title-lg flex items-center gap-2"><span class="material-symbols-outlined text-primary">description</span>생성된 보고서 (${reports.length})</h3></div>
          <div class="overflow-x-auto"><table class="w-full text-left border-collapse">
            <thead><tr>${["감사 건","형식","구분","생성일",""].map((h)=>`<th class="px-5 py-3 font-label-md text-on-surface-variant bg-slate-50/50">${h}</th>`).join("")}</tr></thead>
            <tbody class="divide-y divide-outline-variant/20">${rows || `<tr><td class="px-5 py-8 text-center text-outline" colspan="5">생성된 보고서가 없습니다.</td></tr>`}</tbody>
          </table></div>
        `)}
      </div>`;

    view.innerHTML = shell("report", "보고서", "보고서 이중관리 해소 — HTML 공식기록 / HWP 참고용 역할 분리", body);

    $("#rptForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.target;
      const fmt = f.fmt.value;
      DB.insert("REPORT_OUTPUT", {
        report_id: DB.uuid(),
        case_id: f.case_id.value,
        format_type: fmt,
        is_official: fmt === "html",
        created_at: DB.today(),
      });
      toast(fmt === "html" ? "HTML 공식 보고서 생성 완료" : "HWPX 참고용 보고서 생성 완료", "ok");
      renderReport();
    });

    view.querySelectorAll("[data-prev]").forEach((b) => {
      b.addEventListener("click", () => {
        const r = DB.all("REPORT_OUTPUT").find((x) => x.report_id === b.getAttribute("data-prev"));
        const c = DB.caseById(r.case_id);
        openReportPreview(c);
      });
    });
  }

  function openReportPreview(c) {
    const disp = DB.all("DISPOSITION").find((d) => (d.disp_case_id || d.case_id) === (c && c.case_id));
    const html = `
      <div class="fixed inset-0 z-[90] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" id="rptModal">
        <div class="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl" style="box-shadow:0 4px 12px rgba(0,0,0,0.08)">
          <div class="p-5 border-b border-outline-variant/30 flex items-center justify-between sticky top-0 bg-white">
            <h3 class="font-title-lg text-title-lg flex items-center gap-2"><span class="material-symbols-outlined text-primary">description</span>감사보고서 (HTML 공식 발송본)</h3>
            <button id="rptClose" class="w-9 h-9 rounded-full hover:bg-surface-container flex items-center justify-center"><span class="material-symbols-outlined">close</span></button>
          </div>
          <div class="p-8">
            <div class="text-center border-b-2 border-primary pb-4 mb-6">
              <p class="font-label-md text-on-surface-variant">IT 계약발주 점검 — 감사결과 보고서</p>
              <h2 class="font-headline-md text-headline-md mt-1">${esc(c ? c.title : "")}</h2>
              <p class="font-label-xs text-outline mt-1">계약번호 ${esc(c ? c.contract_no : "")} · 발주부서 ${esc(c ? c.target_dept : "")}</p>
            </div>
            <table class="w-full text-left mb-6">
              <tr class="border-b border-outline-variant/20"><td class="py-2 font-label-md w-32 text-on-surface-variant">감사유형</td><td class="py-2 font-body-sm">${esc(c ? c.audit_type : "")}</td></tr>
              <tr class="border-b border-outline-variant/20"><td class="py-2 font-label-md text-on-surface-variant">발주금액</td><td class="py-2 font-body-sm">${won(c ? c.amount : 0)}</td></tr>
              <tr class="border-b border-outline-variant/20"><td class="py-2 font-label-md text-on-surface-variant">감사기간</td><td class="py-2 font-body-sm">${esc(c ? c.start_date : "")} ~ ${esc(c && c.end_date ? c.end_date : "진행중")}</td></tr>
              <tr><td class="py-2 font-label-md text-on-surface-variant">처분결과</td><td class="py-2 font-body-sm">${disp ? esc(disp.severity_level + " / " + disp.disp_type) : "해당 없음"}</td></tr>
            </table>
            ${disp ? `<div class="bg-surface-container-low rounded-xl p-4 mb-6"><p class="font-label-md text-on-surface-variant mb-1">판단 근거</p><p class="font-body-sm">${esc(disp.disp_reason)}</p></div>` : ""}
            <div class="text-center bg-red-50 border border-red-200 rounded-xl p-3">
              <p class="font-label-xs text-red-600">⚠ 이 문서는 감사시스템 자동 생성본입니다. 수정 금지.</p>
              <p class="font-label-xs text-outline mt-1">HTML 그룹웨어 발송본 = 공문 효력 (is_official = true)</p>
            </div>
          </div>
        </div>
      </div>`;
    document.body.insertAdjacentHTML("beforeend", html);
    $("#rptClose").addEventListener("click", () => $("#rptModal").remove());
    $("#rptModal").addEventListener("click", (e) => { if (e.target.id === "rptModal") $("#rptModal").remove(); });
  }

  /* ===================================================================
   *  라우터
   * =================================================================== */
  const ROUTES = {
    dashboard: renderDashboard,
    contracts: renderContracts,
    case: renderCaseDetail,
    register: renderRegister,
    evidence: renderEvidence,
    checklist: renderChecklist,
    disposition: renderDisposition,
    followup: renderFollowup,
    risk: renderRisk,
    law: renderLaw,
    report: renderReport,
  };

  function setActiveNav(route) {
    document.querySelectorAll(".sidebar-link").forEach((a) => {
      a.classList.toggle("active", a.getAttribute("data-route") === route);
    });
  }

  function parseHash() {
    const raw = location.hash.slice(1) || "dashboard";
    const i = raw.indexOf("/");
    return i === -1 ? { route: raw, param: "" } : { route: raw.slice(0, i), param: raw.slice(i + 1) };
  }

  function render(route, param) {
    (ROUTES[route] || renderDashboard)(param);
    window.scrollTo(0, 0);
    // 계약상세는 '계약조회', 그 외 미정의 라우트는 대시보드를 활성 표시
    const navRoute = ROUTES[route] ? (route === "case" ? "contracts" : route) : "dashboard";
    setActiveNav(navRoute);
  }

  function go(route) {
    if (location.hash.slice(1) === route) {
      const p = parseHash();
      render(p.route, p.param);
    } else location.hash = route;
  }

  window.addEventListener("hashchange", () => {
    const p = parseHash();
    render(p.route, p.param);
  });

  // 부팅
  DB.recomputeOverdue();
  (function () { const p = parseHash(); render(p.route, p.param); })();

  // 전역 노출 (대시보드 동작 연결용)
  window.__audit_go = go;
})();
