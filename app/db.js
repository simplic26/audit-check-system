/* =====================================================================
 *  db.js — 감사시스템 데이터 레이어 (PRD 4. 데이터 아키텍처 구현)
 *  폐쇄망(망분리) 환경 가정: 외부 서버 없이 브라우저 localStorage에 영속.
 *  PRD 핵심 테이블: AUDIT_CASE / EVIDENCE / LAW_MAPPING / DISPOSITION /
 *                   FOLLOWUP / SIGNATURE / RISK_ITEM / REPORT_OUTPUT
 * ===================================================================== */
(function (global) {
  "use strict";

  const STORE_KEY = "audit_system_db_v4";

  /* ---- 원천 시스템(전자계약)이 API로 제공하는 계약 카탈로그 ----
   *  감사시스템은 이 목록에서 계약을 '선택'만 하고, 원본은 전자계약에 둔다.
   *  (PRD 3-1: 단일 출처 SSoT — 문서 ID / 참조 URL만 저장)            */
  const EC_CATALOG = [
    { contract_no: "CN-2026-0012", title: "AI 챗봇 고도화 및 구축 사업", dept: "정보화사업팀", amount: 450000000, audit_type: "정기", method: "협상에 의한 계약", signed_date: "2026-03-28", source_ref_id: "EC-2026-0012", source_url: "econtract://contract/2026-0012" },
    { contract_no: "CN-2026-0014", title: "차세대 통합 보안 관제 시스템 개발", dept: "보안운영과", amount: 1280000000, audit_type: "정기", method: "협상에 의한 계약", signed_date: "2026-04-30", source_ref_id: "EC-2026-0014", source_url: "econtract://contract/2026-0014" },
    { contract_no: "CN-2026-0008", title: "클라우드 데이터 센터 인프라 증설 용역", dept: "인프라운영팀", amount: 820000000, audit_type: "일상", method: "일반경쟁입찰", signed_date: "2026-03-05", source_ref_id: "EC-2026-0008", source_url: "econtract://contract/2026-0008" },
    { contract_no: "CN-2026-0021", title: "통합 그룹웨어 유지보수 용역", dept: "정보화사업팀", amount: 180000000, audit_type: "일상", method: "수의계약", signed_date: "2026-05-02", source_ref_id: "EC-2026-0021", source_url: "econtract://contract/2026-0021" },
    { contract_no: "CN-2026-0025", title: "빅데이터 분석 플랫폼 구축 사업", dept: "데이터정책팀", amount: 690000000, audit_type: "정기", method: "협상에 의한 계약", signed_date: "2026-05-11", source_ref_id: "EC-2026-0025", source_url: "econtract://contract/2026-0025" },
    { contract_no: "CN-2026-0030", title: "정보시스템 보안 취약점 진단 용역", dept: "보안운영과", amount: 95000000, audit_type: "일상", method: "제한경쟁입찰", signed_date: "2026-05-20", source_ref_id: "EC-2026-0030", source_url: "econtract://contract/2026-0030" },
  ];

  /* ---- 유틸 ---- */
  function uuid() {
    if (global.crypto && global.crypto.randomUUID) return global.crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      const r = (Math.random() * 16) | 0,
        v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
  function today() {
    return new Date().toISOString().slice(0, 10);
  }
  function addDays(dateStr, n) {
    const d = new Date(dateStr + "T00:00:00");
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  }

  /* ---- SHA-256 파일 해시 (PRD 3-1: 중복 감지) ---- */
  async function sha256Hex(arrayBuffer) {
    const digest = await crypto.subtle.digest("SHA-256", arrayBuffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  /* ---- 시드 데이터 (대시보드 화면과 정합) ---- */
  function seed() {
    const c1 = uuid(),
      c2 = uuid(),
      c3 = uuid();
    return {
      AUDIT_CASE: [
        {
          case_id: c1,
          contract_no: "CN-2026-0012",
          title: "AI 챗봇 고도화 및 구축 사업",
          audit_type: "정기",
          status: "종료",
          target_dept: "정보화사업팀",
          amount: 450000000,
          start_date: "2026-04-01",
          end_date: "2026-05-12",
          updated_at: "2026-05-12",
          source_system: "전자계약",
          source_ref_id: "EC-2026-0012",
          source_url: "econtract://contract/2026-0012",
        },
        {
          case_id: c2,
          contract_no: "CN-2026-0014",
          title: "차세대 통합 보안 관제 시스템 개발",
          audit_type: "정기",
          status: "진행중",
          target_dept: "보안운영과",
          amount: 1280000000,
          start_date: "2026-05-02",
          end_date: "",
          updated_at: "2026-05-14",
          source_system: "전자계약",
          source_ref_id: "EC-2026-0014",
          source_url: "econtract://contract/2026-0014",
        },
        {
          case_id: c3,
          contract_no: "CN-2026-0008",
          title: "클라우드 데이터 센터 인프라 증설 용역",
          audit_type: "일상",
          status: "사후관리",
          target_dept: "인프라운영팀",
          amount: 820000000,
          start_date: "2026-03-10",
          end_date: "2026-05-10",
          updated_at: "2026-05-10",
          source_system: "전자계약",
          source_ref_id: "EC-2026-0008",
          source_url: "econtract://contract/2026-0008",
        },
      ],
      EVIDENCE: [
        {
          evidence_id: uuid(),
          case_id: c1,
          name: "과업지시서.pdf",
          source_system: "그룹웨어",
          source_ref_id: "NW-DOC-88213",
          source_url: "nanum://doc/88213",
          file_hash: "a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2",
          is_duplicate: false,
          registered_at: "2026-04-03",
        },
        {
          evidence_id: uuid(),
          case_id: c3,
          name: "원가산정내역서.xlsx",
          source_system: "전자계약",
          source_ref_id: "EC-2026-0008-03",
          source_url: "econtract://2026/0008",
          file_hash: "f0e1d2c3b4a5968778695a4b3c2d1e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7",
          is_duplicate: false,
          registered_at: "2026-03-12",
        },
      ],
      LAW_MAPPING: [
        {
          mapping_id: uuid(),
          case_id: c1,
          audit_item_code: "AI-PLAN-01",
          audit_item_name: "과업심의위원회 심의 대상 여부",
          law_id: "법령-국가계약법-시행령",
          law_name: "국가를 당사자로 하는 계약에 관한 법률 시행령 제42조",
          law_version: "2026.01.01",
          is_current: true,
        },
        {
          mapping_id: uuid(),
          case_id: c3,
          audit_item_code: "COST-02",
          audit_item_name: "노임단가 적정성",
          law_id: "고시-SW사업대가",
          law_name: "소프트웨어사업 대가산정 가이드(2026)",
          law_version: "2026.01",
          is_current: true,
        },
        {
          mapping_id: uuid(),
          case_id: c2,
          audit_item_code: "SEC-01",
          audit_item_name: "보안성 검토 이행 여부",
          law_id: "지침-정보보안",
          law_name: "정보보안 업무규정 제17조",
          law_version: "2024.07",
          is_current: false,
        },
      ],
      DISPOSITION: [
        {
          disp_id: uuid(),
          case_id: c3,
          severity_level: "중",
          disp_type: "시정요구",
          disp_reason:
            "노임단가 산정 시 적용 등급 오류로 약 3,200만원 과다 산정. SW사업 대가산정 가이드 기준 미준수.",
          similar_case_ref: "CN-2025-0091, CN-2024-0142",
          created_at: "2026-05-10",
        },
      ],
      FOLLOWUP: [
        {
          followup_id: uuid(),
          disp_case_id: c3,
          disp_title: "클라우드 데이터 센터 인프라 증설 용역 — 원가 과다산정 시정",
          action_status: "이행중",
          due_date: addDays(today(), 5),
          completed_at: "",
          overdue_alert: false,
          dept: "인프라운영팀",
        },
        {
          followup_id: uuid(),
          disp_case_id: c1,
          disp_title: "AI 챗봇 사업 — 보안성 검토 결과 반영",
          action_status: "미이행",
          due_date: addDays(today(), -3),
          completed_at: "",
          overdue_alert: true,
          dept: "정보화사업팀",
        },
      ],
      SIGNATURE: [
        {
          sig_id: uuid(),
          case_id: c3,
          signer_id: "kim.audit",
          signer_name: "김감사",
          dept_code: "AUDIT",
          signed_at: "2026-05-10",
          is_objected: false,
        },
      ],
      RISK_ITEM: [
        {
          risk_id: uuid(),
          title: "원가산정 지적 반복 — 노임단가 적용오류 다발",
          source_type: "감사결과분석",
          priority_score: 84,
          suggested_audit_type: "일상",
          keyword: "원가산정, 노임단가",
          basis: "최근 지적 28건 중 원가산정 12건(43%)으로 최다. 동일 유형이 사업·부서를 가로질러 반복 발생.",
          created_at: today(),
        },
        {
          risk_id: uuid(),
          title: "대형 발주 보안성 검토 증빙 부재 (CN-2026-0014)",
          source_type: "레거시분석",
          priority_score: 81,
          suggested_audit_type: "정기",
          keyword: "보안성검토, 대형발주",
          basis: "발주금액 12.8억(보안운영과)에 보안성 검토 결과서가 증거 레지스트리에 미등록.",
          created_at: today(),
        },
        {
          risk_id: uuid(),
          title: "공공 생성형 AI 사업 보안사고 보도 증가",
          source_type: "뉴스분석",
          priority_score: 78,
          suggested_audit_type: "정기",
          keyword: "AI, 보안, 클라우드",
          basis: "외부 기사: 공공기관 생성형 AI 도입 사업의 보안성 검토 누락·정보유출 사례 연속 보도.",
          created_at: today(),
        },
        {
          risk_id: uuid(),
          title: "AX 전환 전략에 따른 신규 IT사업 관리포인트 확대",
          source_type: "전략분석",
          priority_score: 73,
          suggested_audit_type: "정기",
          keyword: "AX, 신규사업, 현행화",
          basis: "기관 중장기 경영전략의 AI·AX 사업 확대 기조 → 기존 감사 항목 미커버 영역 발생, 항목 현행화 필요.",
          created_at: today(),
        },
      ],
      CHECKLIST_RESULT: [],
      REPORT_OUTPUT: [
        {
          report_id: uuid(),
          case_id: c1,
          format_type: "html",
          is_official: true,
          created_at: "2026-05-12",
        },
        {
          report_id: uuid(),
          case_id: c1,
          format_type: "hwp",
          is_official: false,
          created_at: "2026-05-12",
        },
      ],
    };
  }

  /* ---- 영속 계층 ---- */
  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.warn("DB load 실패, 시드로 초기화", e);
    }
    const fresh = seed();
    persist(fresh);
    return fresh;
  }
  let state = null;
  function db() {
    if (!state) state = load();
    return state;
  }
  function persist(s) {
    state = s || state;
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  }

  /* ---- 테이블 헬퍼 ---- */
  function all(table) {
    return db()[table] || [];
  }
  function insert(table, record) {
    db()[table].push(record);
    persist();
    return record;
  }
  function update(table, idField, idValue, patch) {
    const row = db()[table].find((r) => r[idField] === idValue);
    if (row) Object.assign(row, patch);
    persist();
    return row;
  }
  function remove(table, idField, idValue) {
    db()[table] = db()[table].filter((r) => r[idField] !== idValue);
    persist();
  }
  function caseById(id) {
    return all("AUDIT_CASE").find((c) => c.case_id === id);
  }
  function resetAll() {
    state = seed();
    persist();
  }

  /* ---- 기한 초과 재계산 (PRD 3-7 사후관리) ---- */
  function recomputeOverdue() {
    const t = today();
    all("FOLLOWUP").forEach((f) => {
      if (f.action_status !== "완료" && f.due_date && f.due_date < t) {
        f.overdue_alert = true;
      }
    });
    persist();
  }

  global.DB = {
    EC_CATALOG,
    uuid,
    today,
    addDays,
    sha256Hex,
    all,
    insert,
    update,
    remove,
    caseById,
    persist,
    resetAll,
    recomputeOverdue,
  };
})(window);
