/* =====================================================================
 *  api/gpt-check.js — GPT 구성 점검 (Vercel Serverless Function)
 *  · 체크리스트 / 법령매핑 페이지의 내용이 "적절하게 구성"되었는지 GPT로 점검
 *  · GPT_API_KEY(.env, 서버 비밀키)는 이 서버 함수 안에서만 사용 → 브라우저 노출 X
 *  · 클라이언트는 결과(JSON)만 받아 오른쪽 패널에 표시
 * ===================================================================== */

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const MODEL = "gpt-4o-mini";

/* 점검 종류별 프롬프트 구성 */
function buildPrompt(kind, payload) {
  if (kind === "checklist") {
    const c = payload && payload.case;
    const caseLine = c
      ? `대상 계약: ${c.title} (계약번호 ${c.contract_no}, 발주부서 ${c.dept}, 발주금액 ${Number(c.amount || 0).toLocaleString("ko-KR")}원, 감사유형 ${c.audit_type})`
      : "대상 계약: (선택 정보 없음)";
    return [
      `당신은 공공기관 IT 계약발주 감사 전문가입니다. 아래 감사 "체크리스트"가 이 계약을 점검하기에 적절하게 구성되어 있는지 점검하세요.`,
      caseLine,
      `\n점검 관점:`,
      `- 점검 영역 누락 여부 (예: 계약방법 적정성, 보안성 검토, 원가산정, 과업심의, 산출물 검수, 중소기업/직접생산 등 핵심 영역)`,
      `- 각 항목에 매핑된 법령이 항목 성격에 맞고 현행 기준인지`,
      `- AI 사전판정(ai_verdict)과 점검내용(ai_note)이 항목과 논리적으로 일치하는지`,
      `- 중복/모호하거나 이 계약 성격에 부적합한 항목이 있는지`,
      `\n체크리스트 데이터(JSON):`,
      JSON.stringify(payload.items || [], null, 2),
    ].join("\n");
  }
  // kind === "law"
  return [
    `당신은 공공기관 IT 계약발주 감사 전문가입니다. 아래 "감사항목 × 법령 매핑"이 적절하게 구성되어 있는지 점검하세요.`,
    `\n점검 관점:`,
    `- 법령명·조문이 실재하고 정확한지, 감사항목 성격에 적합한지`,
    `- 버전(law_version)이 현행 기준인지, is_current=false(갱신필요) 항목의 현행화 필요성`,
    `- 핵심 감사항목인데 매핑된 법령이 누락된 영역이 있는지`,
    `- 동일 항목에 부정확하거나 중복된 법령 매핑이 있는지`,
    `\n법령 매핑 데이터(JSON):`,
    JSON.stringify((payload && payload.mappings) || [], null, 2),
  ].join("\n");
}

const SYSTEM_PROMPT =
  "당신은 대한민국 공공기관 IT 계약발주 감사 전문가입니다. 한국어로 간결하고 실무적으로 답합니다. " +
  '반드시 아래 JSON 스키마로만 응답하세요: {"summary": string(2~3문장 전반 평가), ' +
  '"score": number(0~100, 구성 적절성 점수), ' +
  '"findings": [{"level": "ok"|"warn"|"issue", "title": string(짧은 제목), "detail": string(근거·개선 제안)}]}. ' +
  "findings는 3~6개로 핵심만. level은 적정=ok, 확인필요=warn, 부적정/누락=issue.";

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "POST 메서드만 지원합니다." });
    return;
  }

  const apiKey = process.env.GPT_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "서버에 GPT_API_KEY가 설정되어 있지 않습니다. (.env / Vercel 환경변수 확인)" });
    return;
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body || "{}"); } catch (_e) { body = {}; }
  }
  const kind = body && body.kind;
  const payload = (body && body.payload) || {};
  if (kind !== "checklist" && kind !== "law") {
    res.status(400).json({ error: "kind는 'checklist' 또는 'law' 여야 합니다." });
    return;
  }

  try {
    const resp = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: buildPrompt(kind, payload) },
        ],
      }),
    });

    if (!resp.ok) {
      const errText = await resp.text();
      res.status(502).json({ error: `OpenAI 호출 실패 (${resp.status}): ${errText.slice(0, 300)}` });
      return;
    }

    const data = await resp.json();
    const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    let parsed;
    try {
      parsed = JSON.parse(content || "{}");
    } catch (_e) {
      res.status(502).json({ error: "GPT 응답을 JSON으로 해석하지 못했습니다.", raw: content });
      return;
    }

    res.status(200).json({
      summary: parsed.summary || "",
      score: typeof parsed.score === "number" ? parsed.score : null,
      findings: Array.isArray(parsed.findings) ? parsed.findings : [],
      model: MODEL,
    });
  } catch (err) {
    res.status(500).json({ error: "GPT 점검 중 오류가 발생했습니다: " + (err && err.message ? err.message : String(err)) });
  }
};
