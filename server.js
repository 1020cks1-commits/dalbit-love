import PDFDocument from "pdfkit";
import "dotenv/config";
import crypto from "crypto";
import express from "express";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import { createClient } from "@supabase/supabase-js";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";
import { calculateFourPillars } from "manseryeok";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set("trust proxy", 1);
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
app.use("/images", express.static(path.join(__dirname, "images")));

const PORT = process.env.PORT || 3000;
const MODEL_CANDIDATES = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-4-hydrogen"];
const JWT_SECRET = process.env.JWT_SECRET || "dalbit_love_secret_2026";
const REQUIRE_CREDITS = process.env.REQUIRE_CREDITS !== "false";

const loveJobs = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [id, job] of loveJobs.entries()) {
    if (now - job.createdAt > 15 * 60 * 1000) loveJobs.delete(id);
  }
}, 5 * 60 * 1000);

const supabase =
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY
    ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY)
    : null;

app.get("/", (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get("/images/bg.png", (req, res) => res.sendFile(path.join(__dirname, "bg.png")));
app.get("/images/hero.png", (req, res) => res.sendFile(path.join(__dirname, "hero.png")));
app.get("/images/hero.mp4", (req, res) => res.sendFile(path.join(__dirname, "hero.mp4")));
for (let i = 1; i <= 5; i++) {
  app.get(`/images/p${i}.png`, async (req, res) => {
    const fs = await import("node:fs");
    const cands = [
      path.join(__dirname, "images", `P${i}.png`), path.join(__dirname, "images", `p${i}.png`),
      path.join(__dirname, `P${i}.png`), path.join(__dirname, `p${i}.png`),
    ];
    const found = cands.find((f) => fs.existsSync(f));
    res.sendFile(found || path.join(__dirname, "hero.png"));
  });
}
app.get("/robots.txt", (req, res) => {
  res.type("text/plain").send("User-agent: *\nAllow: /\n");
});

const POLICY_CSS = `body{font-family:-apple-system,BlinkMacSystemFont,"Malgun Gothic",sans-serif;max-width:780px;margin:30px auto;padding:20px;line-height:1.8;color:#1e293b;background:#f8fafc;}h1{font-size:21px;border-bottom:2px solid #4c1d95;padding-bottom:10px;}h3{margin-top:20px;font-size:15px;color:#3b0764;}p{margin:6px 0;font-size:14px;white-space:pre-line;}footer{margin-top:34px;padding-top:16px;border-top:1px solid #cbd5e1;font-size:12.5px;color:#475569;}`;
const POLICY_FOOTER = `<footer>상호명: 꽃길과비단길 | 대표자: 최우현 | 사업자등록번호: 216-05-72098<br/>사업장 소재지: 서울특별시 중랑구 망우로74길 58, 2동 지층205호(망우동, 현대빌라)<br/>고객센터: 010-4964-1660 (1020cks@naver.com) | <a href="/">← 달빛연애정원 홈으로 돌아가기</a></footer>`;

app.get("/terms", (req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>이용약관 | 달빛연애정원</title><style>${POLICY_CSS}</style></head><body>
<h1>📜 달빛연애정원 서비스 이용약관 (제1조 ~ 제12조)</h1>
<h3>제1조 (목적)</h3><p>본 약관은 꽃길과비단길(이하 "회사")이 운영하는 온라인 연애 심리·궁합 분석 플랫폼 '달빛연애정원'(이하 "서비스")의 이용과 관련하여 회사와 이용자 간의 권리, 의무 및 책임사항을 규정함을 목적으로 합니다.</p>
<h3>제2조 (용어의 정의)</h3><p>1. "회원"이란 카카오 간편 로그인 등을 통해 서비스에 접속하여 본 약관에 동의하고 이용 계약을 체결한 자를 말합니다.\n2. "이용권"이란 서비스 내 유료 디지털 리포트(MBTI·애착유형·KASI 사주 3중 교차 분석, PDF 소장, 평생 보관함 개방, 추가 질문 등)를 열람하기 위해 구매하는 전자적 증표를 말합니다.</p>
<h3>제3조 (약관의 게시 및 개정)</h3><p>회사는 본 약관의 내용을 서비스 초기 화면 하단에 게시하며, 관련 법령을 위배하지 않는 범위에서 개정할 수 있습니다.</p>
<h3>제4조 (회원가입 및 계정 관리)</h3><p>회원가입은 이용자가 카카오 계정 인증을 완료하고 서비스에 접속함으로써 성립되며, 타인의 정보를 도용하여 가입한 경우 서비스 이용이 제한될 수 있습니다.</p>
<h3>제5조 (서비스의 내용 및 제공)</h3><p>회사는 MBTI 성격유형, 애착유형 심리 문항 진단, 한국천문연구원(KASI) 기반 만세력 계산과 인공지능(AI) 분석 기술을 결합하여 커플 성향·궁합 리포트 및 대화 솔루션을 제공합니다.</p>
<h3>제6조 (유료 서비스 및 이용권 유효기간)</h3><p>1. 유료 콘텐츠는 회사가 정한 가격(1이용권 1,900원, 3이용권 4,900원, 5이용권 7,900원)에 따라 이용권을 구매한 후 사용할 수 있습니다.\n2. 유상으로 구매한 이용권의 유효기간은 결제일로부터 1년(12개월)으로 하며, 타인 양도 및 현금 환전은 불가합니다.</p>
<h3>제7조 (이용자의 의무)</h3><p>이용자는 서비스를 통해 얻은 결과물을 회사의 사전 승낙 없이 상업적으로 재판매하거나, 비정상적인 자동화 프로그램(매크로)으로 서버에 과부하를 주는 행위를 하여서는 안 됩니다.</p>
<h3>제8조 (서비스의 면책)</h3><p>본 서비스가 제공하는 연애 심리·애착유형·사주 궁합 리포트는 자기성찰 및 엔터테인먼트 참고 자료이며, 의학적·심리치료적·법률적 판단의 절대적 근거로 사용할 수 없습니다. 최종 의사결정에 따른 책임은 이용자 본인에게 있습니다.</p>
<h3>제9조 (지식재산권)</h3><p>서비스 내 디자인, 캐릭터 이미지, 영상, UI 및 시스템에 대한 저작권과 지식재산권은 회사에 귀속됩니다.</p>
<h3>제10조 (분쟁 해결 및 관할 법원)</h3><p>서비스 이용과 관련하여 회사와 이용자 간 분쟁이 발생한 경우 상호 원만한 협의를 원칙으로 하며, 소송이 제기될 경우 민사소송법상 관할 법원을 전속 관할로 합니다.</p>
<h3>제11조 (콘텐츠 제공 및 배송 규정: 제공 방법·기간·배송비)</h3><p>1. 제공 방법: 본 서비스의 모든 상품은 무형의 디지털 콘텐츠(온라인 웹 리포트 및 PDF 다운로드 파일)로 제공되며 실물 택배 배송 상품이 아닙니다.\n2. 제공 기간: 결제 완료 즉시 이용권이 지급되며, 커플 리포트 조회 시 즉시(약 15~50초 이내) 온라인 화면 및 PDF 파일로 제공됩니다.\n3. 배송비: 실물 배송이 없는 디지털 콘텐츠 서비스로 별도 배송비는 발생하지 않습니다(배송비 0원).</p>
<h3>제12조 (청약철회, 취소 및 환불 규정)</h3><p>1. 전액 환불: 이용권 구매 후 미사용 상태에서 결제일로부터 7일 이내 환불 요청 시 수수료 공제 없이 전액 환불됩니다.\n2. 청약철회 제한: 전자상거래법 제17조 제2항 제5호에 따라 이용권을 사용하여 리포트 생성 및 열람이 개시된 경우 청약철회가 제한됩니다.\n3. 묶음 상품 일부 사용 후 환불: 3·5이용권 패키지 구매 후 일부 횟수를 사용한 경우, 사용 횟수를 단건 정가(1회 1,900원)로 계산하여 공제한 잔액을 환불합니다.\n4. 오류 보상: 시스템 장애로 리포트가 정상 제공되지 않았음에도 이용권이 차감된 경우 100% 복구 또는 전액 환불합니다.\n5. 환불 문의: 고객센터(010-4964-1660 / 1020cks@naver.com) 접수 시 영업일 기준 3일 이내 취소 진행(카드사 반영 3~7영업일 소요).</p>
${POLICY_FOOTER}</body></html>`);
});

app.get("/privacy", (req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>개인정보처리방침 | 달빛연애정원</title><style>${POLICY_CSS}</style></head><body>
<h1>🔒 달빛연애정원 개인정보처리방침 (제1조 ~ 제9조)</h1>
<h3>제1조 (개인정보의 처리 목적)</h3><p>꽃길과비단길('달빛연애정원')은 회원 식별, 커플 심리·궁합 맞춤 리포트 생성, 보관함 저장, 유료 이용권 정산 및 고객 문의 대응을 목적으로 개인정보를 처리합니다.</p>
<h3>제2조 (수집하는 개인정보 항목)</h3><p>1. 필수 항목: 카카오 계정 고유 식별자(ID), 닉네임\n2. 서비스 이용 입력 항목: 이름(또는 별칭), 성별, 생년월일시, 양력/음력 여부, MBTI, 심리 문항 응답, 고민 내용\n3. 결제 및 접속 기록: 유료 결제 내역, 서비스 이용 기록, 접속 로그</p>
<h3>제3조 (개인정보의 보유 및 이용기간)</h3><p>1. 회원 탈퇴 요청 시 지체 없이 파기합니다.\n2. 단, 전자상거래 등에서의 소비자보호에 관한 법률에 따라 계약 또는 청약철회 기록은 5년, 대금결제 및 재화 공급 기록은 5년, 소비자 불만·분쟁처리 기록은 3년간 보관합니다.</p>
<h3>제4조 (개인정보의 제3자 제공)</h3><p>회사는 이용자의 동의 없이 개인정보를 외부에 판매하거나 제3자에게 제공하지 않습니다. (법령에 의한 적법한 요청 제외)</p>
<h3>제5조 (개인정보 처리 위탁)</h3><p>회사는 서비스 제공을 위해 클라우드 서버(Cloudtype), 데이터베이스(Supabase), AI 연산(Google Gemini API) 및 전자결제 대행사(PG)에 인프라 처리를 위탁할 수 있습니다.</p>
<h3>제6조 (정보주체의 권리 및 행사 방법)</h3><p>이용자는 언제든지 보관함 삭제 또는 고객센터(010-4964-1660 / 1020cks@naver.com)를 통해 개인정보 열람·정정·삭제 및 회원 탈퇴를 요청할 수 있습니다.</p>
<h3>제7조 (쿠키의 설치·운영 및 거부)</h3><p>회사는 로그인 유지를 위해 보안 쿠키(HttpOnly Cookie)를 사용하며, 이용자는 브라우저 설정으로 쿠키 저장을 거부할 수 있습니다.</p>
<h3>제8조 (개인정보의 안전성 확보조치)</h3><p>회사는 모든 통신 구간을 HTTPS(SSL)로 암호화하며, 인증 토큰 암호화 및 관리자 접근 통제를 적용합니다.</p>
<h3>제9조 (개인정보 보호책임자 및 문의처)</h3><p>• 상호명: 꽃길과비단길 / 책임자: 최우현\n• 이메일: 1020cks@naver.com / 연락처: 010-4964-1660</p>
${POLICY_FOOTER}</body></html>`);
});

app.get("/refund", (req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>환불규정 | 달빛연애정원</title><style>${POLICY_CSS}</style></head><body>
<h1>💳 달빛연애정원 환불 및 청약철회 규정 (제1조 ~ 제8조)</h1>
<h3>제1조 (목적)</h3><p>본 규정은 '달빛연애정원'에서 판매하는 유료 이용권 및 디지털 콘텐츠의 결제 취소, 청약철회 및 환불 기준을 명확히 규정함을 목적으로 합니다.</p>
<h3>제2조 (이용권의 유효기간)</h3><p>1. 유상 구매 이용권의 유효기간은 결제일로부터 1년(365일)입니다.\n2. 이벤트 등으로 무상 지급된 무료 이용권은 환불 대상에 해당하지 않습니다.</p>
<h3>제3조 (청약철회 및 전액 환불 기준)</h3><p>이용권 구매 후 단 1회도 사용하지 않은(미사용) 상태에서 결제일로부터 7일 이내에 환불을 요청하는 경우, 수수료 공제 없이 전액 환불(결제 취소) 처리됩니다.</p>
<h3>제4조 (청약철회 제한 사유 - 디지털 콘텐츠)</h3><p>전자상거래법 제17조 제2항 제5호에 따라 이용권을 사용하여 AI 커플 심리·사주 리포트의 생성 및 열람이 개시된 경우(사용 완료된 이용권)에는 디지털 콘텐츠 특성상 청약철회(환불)가 제한됩니다.</p>
<h3>제5조 (묶음·할인 상품 일부 사용 후 환불 기준)</h3><p>3이용권(4,900원) 또는 5이용권(7,900원) 패키지를 구매하여 일부 횟수를 사용한 뒤 남은 이용권 환불을 요청하는 경우, 이미 사용한 횟수는 할인 전 단건 정가(1회 1,900원)로 계산하여 공제한 잔액을 환불합니다.\n(예: 3이용권 4,900원 결제 후 1회 사용 시, 4,900원 - 1,900원 = 3,000원 환불)</p>
<h3>제6조 (시스템 오류 및 미제공 시 전액 보상)</h3><p>서버 장애, AI API 오류 등으로 리포트가 정상 제공되지 않았음에도 이용권이 차감된 경우 지체 없이 해당 이용권을 100% 복구하거나 전액 환불해 드립니다.</p>
<h3>제7조 (환불 신청 방법 및 처리 기한)</h3><p>1. 고객센터(010-4964-1660 / 1020cks@naver.com)로 닉네임과 결제 일시를 전달하여 신청할 수 있습니다.\n2. 접수일로부터 영업일 기준 3일 이내 취소 진행하며, 카드사·간편결제사 반영까지 영업일 기준 3~7일이 소요될 수 있습니다.</p>
<h3>제8조 (부정 이용 및 미성년자 결제)</h3><p>미성년자가 법정대리인 동의 없이 결제한 경우 관련 법령에 따라 취소를 요청할 수 있으며, 타인 명의 도용 등 부정 결제 시 서비스 이용이 영구 제한됩니다.</p>
${POLICY_FOOTER}</body></html>`);
});
async function getAuthUser(req) {
  try {
    const token = req.cookies?.dalbit_token;
    if (!token || !supabase) return null;
    const decoded = jwt.verify(token, JWT_SECRET);
    const { data, error } = await supabase.from("love_users").select("id, kakao_id, nickname, credits, vault_unlocked, followup_credits").eq("id", decoded.userId).single();
    return error || !data ? null : data;
  } catch { return null; }
}

function getBaseUrl(req) {
  const rawProto = req.headers["x-forwarded-proto"] || req.protocol || "https";
  return `${String(rawProto).split(",")[0].trim()}://${req.get("host")}`;
}

function setAuthCookie(req, res, user) {
  const token = jwt.sign({ userId: user.id, nickname: user.nickname }, JWT_SECRET, { expiresIn: "30d" });
  const isHttps = req.secure || String(req.headers["x-forwarded-proto"] || "").includes("https");
  res.cookie("dalbit_token", token, { httpOnly: true, sameSite: "lax", secure: isHttps, maxAge: 1000 * 60 * 60 * 24 * 30 });
}

app.get("/auth/kakao", (req, res) => {
  const clientId = process.env.KAKAO_CLIENT_ID;
  if (!clientId) return res.status(500).send("KAKAO_CLIENT_ID 미설정");
  const redirectUri = `${getBaseUrl(req)}/auth/kakao/callback`;
  res.redirect(`https://kauth.kakao.com/oauth/authorize?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code`);
});

app.get("/auth/kakao/callback", async (req, res) => {
  try {
    const { code, error } = req.query;
    if (error || !code || !supabase) return res.redirect("/");
    const bodyParams = new URLSearchParams({
      grant_type: "authorization_code",
      client_id: process.env.KAKAO_CLIENT_ID,
      redirect_uri: `${getBaseUrl(req)}/auth/kakao/callback`,
      code: String(code),
    });
    if (process.env.KAKAO_CLIENT_SECRET) bodyParams.append("client_secret", process.env.KAKAO_CLIENT_SECRET);
    const tokenData = await (await fetch("https://kauth.kakao.com/oauth/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" }, body: bodyParams,
    })).json();
    if (!tokenData.access_token) return res.redirect("/");
    const kakaoUser = await (await fetch("https://kapi.kakao.com/v2/user/me", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    })).json();
    const kakaoId = String(kakaoUser.id);
    const nickname = kakaoUser.kakao_account?.profile?.nickname || kakaoUser.properties?.nickname || "달빛회원";
    let { data: u } = await supabase.from("love_users").select("id, kakao_id, nickname, credits").eq("kakao_id", kakaoId).maybeSingle();
    if (!u) {
      const { data: created } = await supabase.from("love_users").insert({ kakao_id: kakaoId, nickname, credits: 0 }).select("id, kakao_id, nickname, credits").single();
      u = created;
    } else if (u.nickname !== nickname) {
      await supabase.from("love_users").update({ nickname }).eq("id", u.id);
      u.nickname = nickname;
    }
    if (u) setAuthCookie(req, res, u);
    res.redirect("/");
  } catch { res.redirect("/"); }
});

app.post("/auth/test-login", async (req, res) => {
  try {
    const { id, pw } = req.body || {};
    const validId = process.env.REVIEW_ID || "pgtest01";
    const validPw = process.env.REVIEW_PW || "StarGarden990!";
    if (String(id || "").trim() !== validId || String(pw || "") !== validPw) {
      return res.status(401).json({ error: "테스트 아이디 또는 비밀번호가 일치하지 않습니다." });
    }
    if (!supabase) return res.status(500).json({ error: "DB 미연결" });
    const kakaoId = "9999990001";
    let { data: u } = await supabase.from("love_users").select("id, kakao_id, nickname, credits").eq("kakao_id", kakaoId).maybeSingle();
    if (!u) {
      const { data: created } = await supabase.from("love_users").insert({ kakao_id: kakaoId, nickname: "PG심사테스터", credits: 0 }).select("id, kakao_id, nickname, credits").single();
      u = created;
    }
    setAuthCookie(req, res, u);
    res.json({ ok: true, user: u });
  } catch { res.status(500).json({ error: "로그인 오류" }); }
});

app.get("/api/me", async (req, res) => res.json({ user: await getAuthUser(req) }));
app.post("/auth/logout", (req, res) => { res.clearCookie("dalbit_token"); res.json({ ok: true }); });

let fallbackVisits = 0;
app.post("/api/visit", async (req, res) => {
  try {
    if (supabase) {
      const { data } = await supabase.from("love_stats").select("count").eq("id", "visits").maybeSingle();
      const nextCount = (data?.count ? Number(data.count) : 0) + 1;
      await supabase.from("love_stats").upsert({ id: "visits", count: nextCount });
      return res.json({ count: nextCount });
    }
  } catch {}
  fallbackVisits += 1;
  res.json({ count: fallbackVisits });
});

app.get("/api/history", async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: "로그인이 필요합니다." });
  if (!user.vault_unlocked) return res.status(403).json({ locked: true, error: "보관함은 이용권 2매로 영구 개방 후 이용 가능합니다." });
  const { data, error } = await supabase.from("love_history").select("id, subject_name, summary, result_json, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20);
  if (error) return res.status(500).json({ error: "보관함 조회 실패" });
  res.json({ items: data || [] });
});

app.post("/api/history/unlock", async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: "로그인이 필요합니다." });
  if (user.vault_unlocked) return res.json({ ok: true, vault_unlocked: true, credits: user.credits });
  if (Number(user.credits || 0) < 2) return res.status(402).json({ error: "보관함 영구 개방에는 이용권 2매가 필요합니다." });
  const nextCredits = Number(user.credits) - 2;
  await supabase.from("love_users").update({ credits: nextCredits, vault_unlocked: true }).eq("id", user.id);
  res.json({ ok: true, vault_unlocked: true, credits: nextCredits });
});

app.delete("/api/history/:id", async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: "로그인이 필요합니다." });
  await supabase.from("love_history").delete().eq("id", Number(req.params.id)).eq("user_id", user.id);
  res.json({ ok: true });
});

const STEM_INFO = {
  갑: { hanja: "甲", element: "목" }, 을: { hanja: "乙", element: "목" },
  병: { hanja: "丙", element: "화" }, 정: { hanja: "丁", element: "화" },
  무: { hanja: "戊", element: "토" }, 기: { hanja: "己", element: "토" },
  경: { hanja: "庚", element: "금" }, 신: { hanja: "辛", element: "금" },
  임: { hanja: "壬", element: "수" }, 계: { hanja: "癸", element: "수" },
};
const BRANCH_INFO = {
  자: { hanja: "子", element: "수" }, 축: { hanja: "丑", element: "토" },
  인: { hanja: "寅", element: "목" }, 묘: { hanja: "卯", element: "목" },
  진: { hanja: "辰", element: "토" }, 사: { hanja: "巳", element: "화" },
  오: { hanja: "午", element: "화" }, 미: { hanja: "未", element: "토" },
  신: { hanja: "申", element: "금" }, 유: { hanja: "酉", element: "금" },
  술: { hanja: "戌", element: "토" }, 해: { hanja: "亥", element: "수" },
};

function parsePillar(kor) {
  if (!kor || kor.length < 2) return null;
  const s = kor[0], b = kor[1];
  const sI = STEM_INFO[s] || { hanja: "?", element: "토" };
  const bI = BRANCH_INFO[b] || { hanja: "?", element: "토" };
  return { korean: kor, hanja: `${sI.hanja}${bI.hanja}`, stem: { korean: s, ...sI }, branch: { korean: b, ...bI } };
}

function buildChart(input) {
  const raw = calculateFourPillars({
    year: Number(input.year), month: Number(input.month), day: Number(input.day),
    hour: input.unknownTime ? 12 : Number(input.hour ?? 12), minute: input.unknownTime ? 0 : Number(input.minute ?? 0),
    isLunar: Boolean(input.isLunar), isLeapMonth: Boolean(input.isLunar && input.isLeapMonth),
    gender: input.gender === "male" ? "male" : "female", dayBoundary: "midnight",
    ...(input.unknownTime ? {} : { trueSolarTime: { longitude: 127.5, applyEquationOfTime: true, applyHistoricalDst: true } }),
  });
  const o = raw.toObject();
  const pillars = { year: parsePillar(o.year), month: parsePillar(o.month), day: parsePillar(o.day), hour: input.unknownTime ? null : parsePillar(o.hour) };
  const counts = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  [pillars.year, pillars.month, pillars.day, pillars.hour].filter(Boolean).forEach((p) => {
    counts[p.stem.element] = (counts[p.stem.element] || 0) + 1;
    counts[p.branch.element] = (counts[p.branch.element] || 0) + 1;
  });
  const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
  const distribution = Object.entries(counts).map(([name, count]) => ({ name, count, percent: Math.round((count / total) * 100) }));
 return { pillars, tenGods: raw.tenGods || {}, counts, distribution, voidBranches: raw.voidBranches || [], relations: raw.relations || {} };
}

function computeAttachment(answers) {
  const score = { anxious: 0, avoidant: 0, secure: 0 };
  (Array.isArray(answers) ? answers : []).forEach((a) => {
    if (score[a] !== undefined) score[a] += 1;
  });
  let type = "안정형";
  if (score.anxious >= 2 && score.avoidant >= 2) type = "혼란형(불안+회피)";
  else if (score.anxious >= score.avoidant && score.anxious >= score.secure) type = "불안형";
  else if (score.avoidant >= score.anxious && score.avoidant >= score.secure) type = "회피형";
  return { type, score };
}

const LOVE_LITE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    coupleTitle: { type: Type.STRING },
    chemistryScore: { type: Type.INTEGER },
    oneLineHook: { type: Type.STRING, description: "MBTI·애착·사주 3중 핵심 진단 (450자 이상)" },
    coreConflictPreview: { type: Type.STRING, description: "가장 자주 부딪히는 핵심 원인 #1 심층 분석 (500자 이상)" },
    partnerMindHint: { type: Type.STRING, description: "상대방 속마음 힌트 (350자 이상)" },
    quickTip: { type: Type.STRING, description: "현실 조언 (250자 이상)" },
  },
  required: ["coupleTitle", "chemistryScore", "oneLineHook", "coreConflictPreview", "partnerMindHint", "quickTip"],
};

const LOVE_PART1_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    coupleTitle: { type: Type.STRING },
    chemistryScore: { type: Type.INTEGER },
    keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
    executiveSummary: { type: Type.STRING, description: "커플 관계 핵심 총평 (최소 1,100자 이상)" },
    deepPsychAnalysis: { type: Type.STRING, description: "MBTI 4글자별 차이 × 애착유형 역학 × 감정 소통 구조 심층 심리 분석 (최소 2,800자 이상, [소제목] 구분)" },
    top3FightReasons: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: { title: { type: Type.STRING }, cause: { type: Type.STRING, description: "최소 350자 이상 구체적 원인" }, solution: { type: Type.STRING, description: "최소 250자 이상 해법" } },
        required: ["title", "cause", "solution"],
      },
    },
    innerThoughts: {
      type: Type.OBJECT,
      properties: {
        personA: { type: Type.OBJECT, properties: { surface: { type: Type.STRING }, realHeart: { type: Type.STRING } }, required: ["surface", "realHeart"] },
        personB: { type: Type.OBJECT, properties: { surface: { type: Type.STRING }, realHeart: { type: Type.STRING } }, required: ["surface", "realHeart"] },
      },
      required: ["personA", "personB"],
    },
    kakaoScripts: {
      type: Type.ARRAY,
      items: { type: Type.OBJECT, properties: { situation: { type: Type.STRING }, message: { type: Type.STRING } }, required: ["situation", "message"] },
    },
    forbiddenWords: {
      type: Type.ARRAY,
      items: { type: Type.OBJECT, properties: { bad: { type: Type.STRING }, why: { type: Type.STRING }, better: { type: Type.STRING } }, required: ["bad", "why", "better"] },
    },
  },
  required: ["coupleTitle", "chemistryScore", "keywords", "executiveSummary", "deepPsychAnalysis", "top3FightReasons", "innerThoughts", "kakaoScripts", "forbiddenWords"],
};

const LOVE_PART2_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    sajuBadges: { type: Type.ARRAY, items: { type: Type.STRING }, description: "두 사람 사주 궁합 핵심 키워드 배지 4~5개 (예: ✨ 일간 상생, 💛 오행 보완)" },
    deepSajuAnalysis: { type: Type.STRING, description: "KASI 만세력 기반 두 사람의 일간·일지·오행·합충형파해·속궁합·재물합 초정밀 사주 궁합 분석 (최소 3,200자 이상, [소제목]과 줄바꿈 구분)" },
    sajuTimingAnalysis: { type: Type.STRING, description: "2026~2027년 두 사람의 세운·대운 흐름, 관계 전환점, 조심할 시기 (최소 1,800자 이상, [소제목] 구분)" },
    longTermRoadmap: { type: Type.STRING, description: "장기 연애·결혼 현실 로드맵 및 두 사람 맞춤 개운 처방 (최소 1,600자 이상, [소제목] 구분)" },
  },
  required: ["sajuBadges", "deepSajuAnalysis", "sajuTimingAnalysis", "longTermRoadmap"],
};
async function callGeminiFast({ apiKey, systemInstruction, prompt, schema, maxTokens }) {
  const ai = new GoogleGenAI({ apiKey });
  for (const model of MODEL_CANDIDATES) {
    for (let r = 0; r < 2; r++) {
      try {
        const res = await ai.models.generateContent({
          model, contents: prompt,
          config: { systemInstruction, temperature: 0.78, maxOutputTokens: maxTokens, httpOptions: { timeout: 60000 }, ...(schema ? { responseMimeType: "application/json", responseSchema: schema } : {}) },
        });
        return { text: res.text, model };
      } catch (e) {
        if ((e?.message || "").includes("404")) break;
        await new Promise((res2) => setTimeout(res2, 2000));
      }
    }
  }
  throw new Error("AI 분석 지연. 잠시 후 다시 시도해주세요.");
}

app.post("/api/love", async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: "GEMINI_API_KEY 미설정" });
    const authUser = await getAuthUser(req);
    const body = req.body || {};
    const isLite = body.mode === "lite";

    if (!isLite && !authUser) return res.status(401).json({ error: "정밀 커플 리포트는 로그인 후 이용 가능합니다." });
    if (!isLite && REQUIRE_CREDITS && Number(authUser.credits || 0) <= 0) return res.status(402).json({ error: "보유한 이용권이 부족합니다." });

    let chartA, chartB;
    try {
      chartA = buildChart(body.personA);
      chartB = buildChart(body.personB);
    } catch { return res.status(400).json({ error: "생년월일 정보를 확인해주세요." }); }

const attachA = computeAttachment(body.quizA);
    const attachB = { type: body.partnerAttach || "미상(추정 필요)" };
    const relStatus = body.relationStatus || "연애 중";
    const summaryPrompt = `
[두 사람의 현재 관계] ${relStatus}
[궁금한 주제] ${body.focusTopic || "전체 연애 심리·궁합"}
[추가 고민] ${body.customQuestion || "없음"}
[나(A): ${body.personA.name || "나"} / ${body.personA.gender === "male" ? "남" : "여"} / MBTI: ${body.personA.mbti || "미상"} / 애착유형(5문항 진단): ${attachA.type}]
- 사주 원국: ${chartA.pillars.year?.korean} ${chartA.pillars.month?.korean} ${chartA.pillars.day?.korean} ${chartA.pillars.hour?.korean || "시주미상"} (일간 ${chartA.pillars.day?.stem?.korean}/${chartA.pillars.day?.stem?.element}, 오행 ${JSON.stringify(chartA.counts)})
[상대(B): ${body.personB.name || "상대방"} / ${body.personB.gender === "male" ? "남" : "여"} / MBTI: ${body.personB.mbti || "미상"} / 추정 성향: ${attachB.type}]
- 사주 원국: ${chartB.pillars.year?.korean} ${chartB.pillars.month?.korean} ${chartB.pillars.day?.korean} ${chartB.pillars.hour?.korean || "시주미상"} (일간 ${chartB.pillars.day?.stem?.korean}/${chartB.pillars.day?.stem?.element}, 오행 ${JSON.stringify(chartB.counts)})`;

    const jobId = crypto.randomUUID();
    loveJobs.set(jobId, { status: "processing", createdAt: Date.now() });

    (async () => {
      try {
        const sys = isLite
          ? `당신은 연애심리학자이자 명리학 대가 '달빛연애정원'입니다. 두 사람의 현재 관계("${relStatus}")에 100% 맞춰서 MBTI, 애착유형, 사주 기질을 교차 분석해 소름 돋게 정확한 무료 맛보기 진단을 작성하세요. 마크다운(**) 금지.`
          : `당신은 연애심리학(MBTI·애착이론)과 KASI 명리학 대가 '달빛연애정원'입니다. 두 사람의 현재 관계("${relStatus}")와 행동 패턴, 사주 원국을 교차 분석해 짝사랑·썸이면 호감도와 진전 타이밍, 헤어진 사이면 재회 가능성과 연락법, 연애·결혼·부부면 갈등 해결과 카톡 대본 중심으로 8,000자 이상의 심층 연애 사용설명서를 작성하세요. 마크다운(**) 기호는 절대 쓰지 마세요.`;

       let reading = {};
        if (isLite) {
          const aiRes = await callGeminiFast({
            apiKey, systemInstruction: sys,
            prompt: `${summaryPrompt}\n\n[요청] 무료 맛보기지만 소름 돋게 구체적으로 oneLineHook(450자+), coreConflictPreview(500자+), partnerMindHint(350자+), quickTip(250자+)을 총 1,500자 이상 채워 JSON 작성.`,
            schema: LOVE_LITE_SCHEMA, maxTokens: 3600,
          });
          reading = JSON.parse(String(aiRes.text || "{}").replace(/^```json\s*/i, "").replace(/```$/g, "").trim());
        } else {
          const p1 = await callGeminiFast({
            apiKey, systemInstruction: sys + " 반드시 Part 1 심리·갈등 분량을 공백 포함 5,500자 이상으로 아주 풍부하게 작성하세요.",
            prompt: `${summaryPrompt}\n\n[Part 1 요청] executiveSummary(1,100자+), deepPsychAnalysis(2,800자+), top3FightReasons(각 600자+ 3개), innerThoughts, kakaoScripts(3개), forbiddenWords(4개) JSON 작성.`,
            schema: LOVE_PART1_SCHEMA, maxTokens: 12288,
          });
          await new Promise((r) => setTimeout(r, 600));
          const p2 = await callGeminiFast({
            apiKey, systemInstruction: sys + " 반드시 Part 2 KASI 정밀 사주궁합 분량을 공백 포함 6,000자 이상으로 전문 명리학자 수준으로 깊이 있게 작성하세요.",
            prompt: `${summaryPrompt}\n\n[Part 2 요청] sajuBadges(4~5개), deepSajuAnalysis(3,200자+ 일주/오행/합충/재물합/속궁합), sajuTimingAnalysis(1,800자+ 2026~2027 흐름), longTermRoadmap(1,600자+) JSON 작성.`,
            schema: LOVE_PART2_SCHEMA, maxTokens: 12288,
          });
          const part1 = JSON.parse(String(p1.text || "{}").replace(/^```json\s*/i, "").replace(/```$/g, "").trim());
          const part2 = JSON.parse(String(p2.text || "{}").replace(/^```json\s*/i, "").replace(/```$/g, "").trim());
          reading = { ...part1, ...part2 };
        }

        const totalChars = isLite
          ? [reading.oneLineHook, reading.coreConflictPreview, reading.partnerMindHint, reading.quickTip].filter(Boolean).join("").length
          : [
              reading.executiveSummary, reading.deepPsychAnalysis, reading.deepSajuAnalysis, reading.sajuTimingAnalysis, reading.longTermRoadmap,
              ...(reading.top3FightReasons || []).map((f) => `${f.title}${f.cause}${f.solution}`),
              ...(reading.kakaoScripts || []).map((k) => `${k.situation}${k.message}`),
              ...(reading.forbiddenWords || []).map((w) => `${w.bad}${w.why}${w.better}`),
            ].filter(Boolean).join("").length;
        const payload = {
          mode: isLite ? "lite" : "full",
          meta: {
            nameA: body.personA.name || "나", mbtiA: body.personA.mbti || "미상", attachA: attachA.type,
            nameB: body.personB.name || "상대방", mbtiB: body.personB.mbti || "미상", attachB: attachB.type,
            focusTopic: body.focusTopic || "커플 3중 교차 분석", totalChars,
          },
          chartA, chartB, reading,
        };

        if (authUser && supabase) {
          await supabase.from("love_history").insert({
            user_id: authUser.id,
            subject_name: `${payload.meta.nameA} ♥ ${payload.meta.nameB} (${payload.meta.mbtiA}·${payload.meta.mbtiB})`,
            summary: `${payload.meta.attachA} · 케미 ${reading.chemistryScore || 88}점`,
            result_json: payload,
          });
          if (!isLite && REQUIRE_CREDITS) {
            await supabase.from("love_users").update({ credits: Number(authUser.credits) - 1 }).eq("id", authUser.id);
          }
        }
        loveJobs.set(jobId, { status: "done", result: payload, createdAt: Date.now() });
      } catch (e) {
        loveJobs.set(jobId, { status: "error", error: e?.message || "분석 실패", createdAt: Date.now() });
      }
    })();

    res.json({ jobId });
  } catch (e) { res.status(500).json({ error: e?.message }); }
});

app.get("/api/love/status/:jobId", async (req, res) => {
  const job = loveJobs.get(req.params.jobId);
  if (!job) return res.status(404).json({ status: "error", error: "작업 시간이 초과되었습니다." });
  if (job.status === "done") {
    loveJobs.delete(req.params.jobId);
    if (job.result?.mode !== "lite" && supabase) {
      const authUser = await getAuthUser(req);
      if (authUser) await supabase.from("love_users").update({ followup_credits: Number(authUser.followup_credits || 0) + 1 }).eq("id", authUser.id);
    }
    return res.json({ status: "done", data: job.result });
  }
  if (job.status === "error") { loveJobs.delete(req.params.jobId); return res.json({ status: "error", error: job.error }); }
  res.json({ status: "processing" });
});

app.post("/api/love/followup", async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: "로그인 후 이용 가능합니다." });
    if (Number(user.followup_credits || 0) <= 0) return res.status(402).json({ needUnlock: true, error: "무료 추가 질문 1회를 모두 사용하셨습니다." });
    const { contextSummary, question } = req.body || {};
    if (!String(question || "").trim()) return res.status(400).json({ error: "질문을 입력해주세요." });
    const aiRes = await callGeminiFast({
      apiKey: process.env.GEMINI_API_KEY,
      systemInstruction: "당신은 커플 연애심리·명리 상담가 '달빛연애정원'입니다. 상대방 속마음과 실제 대처법을 4~6문장으로 명쾌하게 답해주세요.",
      prompt: `[커플 요약]\n${contextSummary}\n\n[질문]\n${question}`, schema: null, maxTokens: 1024,
    });
    const nextF = Math.max(0, Number(user.followup_credits || 0) - 1);
    if (supabase) await supabase.from("love_users").update({ followup_credits: nextF }).eq("id", user.id);
    res.json({ answer: String(aiRes.text || "").replace(/\*\*/g, ""), followup_credits: nextF });
  } catch { res.status(500).json({ error: "잠시 후 다시 시도해주세요." }); }
});

app.post("/api/love/followup/unlock", async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: "로그인 후 이용 가능합니다." });
  if (Number(user.credits || 0) < 1) return res.status(402).json({ error: "보유 이용권이 부족합니다." });
  const nextCredits = Number(user.credits) - 1;
  const nextF = Number(user.followup_credits || 0) + 2;
  await supabase.from("love_users").update({ credits: nextCredits, followup_credits: nextF }).eq("id", user.id);
  res.json({ ok: true, credits: nextCredits, followup_credits: nextF });
});

app.post("/api/report/unlock", async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: "로그인 후 이용 가능합니다." });
  if (Number(user.credits || 0) < 1) return res.status(402).json({ error: "PDF 소장에는 이용권 1매가 필요합니다." });
  const nextCredits = Number(user.credits) - 1;
  await supabase.from("love_users").update({ credits: nextCredits }).eq("id", user.id);
  res.json({ ok: true, credits: nextCredits });
});

const reportDownloads = new Map();
async function ensureKoreanFonts() {
  const fs = await import("node:fs/promises");
  const regPath = "/tmp/NanumGothic-Regular.ttf", boldPath = "/tmp/NanumGothic-Bold.ttf";
  const fetchIf = async (p, u) => {
    try { const st = await fs.stat(p); if (st.size > 100000) return; } catch {}
    const r = await fetch(u);
    if (!r.ok) throw new Error("폰트 오류");
    await fs.writeFile(p, Buffer.from(await r.arrayBuffer()));
  };
  await Promise.all([
    fetchIf(regPath, "https://github.com/google/fonts/raw/main/ofl/nanumgothic/NanumGothic-Regular.ttf"),
    fetchIf(boldPath, "https://github.com/google/fonts/raw/main/ofl/nanumgothic/NanumGothic-Bold.ttf"),
  ]);
  return { regPath, boldPath };
}
const cleanPdfText = (s) => String(s || "").replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").trim();

app.post("/api/report/prepare", async (req, res) => {
  try {
    const { name = "커플", title = "달빛연애정원 리포트", sections = [] } = req.body || {};
    const { regPath, boldPath } = await ensureKoreanFonts();
    const pdfBuffer = await new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: "A4", margin: 48, bufferPages: true });
      const chunks = [];
      doc.on("data", (c) => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);
      doc.registerFont("KR", regPath); doc.registerFont("KR-Bold", boldPath);
      doc.font("KR-Bold").fontSize(11).fillColor("#6d28d9").text("달빛연애정원 · MBTI × 애착유형 × 사주 3중 교차 리포트");
      doc.moveDown(0.3);
      doc.font("KR-Bold").fontSize(18).fillColor("#111827").text(cleanPdfText(title), { lineGap: 4 });
      doc.moveDown(0.4);
      doc.moveTo(48, doc.y).lineTo(doc.page.width - 48, doc.y).strokeColor("#7c3aed").lineWidth(1.2).stroke();
      doc.moveDown(1);
      for (const sec of sections) {
        const txt = cleanPdfText(sec?.text);
        if (!txt) continue;
        if (doc.y > doc.page.height - 130) doc.addPage();
        doc.font("KR-Bold").fontSize(13).fillColor("#5b21b6").text(cleanPdfText(sec?.heading), { lineGap: 3 });
        doc.moveDown(0.3);
        doc.font("KR").fontSize(10.5).fillColor("#1f2937").text(txt, { lineGap: 5 });
        doc.moveDown(1.1);
      }
      const range = doc.bufferedPageRange();
      for (let i = 0; i < range.count; i++) {
        doc.switchToPage(i);
        doc.font("KR").fontSize(9).fillColor("#6b7280").text(`- ${i + 1} / ${range.count} -`, 48, doc.page.height - 34, { width: doc.page.width - 96, align: "center", lineBreak: false });
      }
      doc.end();
    });
    const id = crypto.randomUUID();
    reportDownloads.set(id, { pdfBuffer, name: String(name).replace(/[\\/:*?"<>|]/g, ""), createdAt: Date.now() });
    res.json({ downloadUrl: `/api/report/download/${id}` });
  } catch { res.status(500).json({ error: "PDF 생성 오류" }); }
});

app.get("/api/report/download/:id", (req, res) => {
  const item = reportDownloads.get(req.params.id);
  if (!item) return res.status(404).send("만료된 링크입니다.");
  const encoded = encodeURIComponent(`달빛연애정원_${item.name}_커플설명서.pdf`);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="dalbit_report.pdf"; filename*=UTF-8''${encoded}`);
  res.send(item.pdfBuffer);
});

const PRICE_MAP = { 1: 1900, 3: 4900, 5: 7900 };
app.post("/api/payment/complete", async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: "로그인 후 이용해 주세요." });
    const { paymentId, amount } = req.body || {};
    const addCredits = Number(amount), expectedPrice = PRICE_MAP[addCredits];
    if (!paymentId || !expectedPrice) return res.status(400).json({ error: "잘못된 결제 요청입니다." });
    const secret = process.env.PORTONE_API_SECRET;
    if (!secret) return res.status(500).json({ error: "PORTONE_API_SECRET 미설정" });
    const pRes = await fetch(`https://api.portone.io/payments/${encodeURIComponent(String(paymentId))}`, { headers: { Authorization: `PortOne ${secret}` } });
    const payment = await pRes.json();
    if (!pRes.ok || payment.status !== "PAID" || Number(payment.amount?.total) !== expectedPrice) return res.status(400).json({ error: "결제 검증 실패" });
    const isTest = payment.channel?.type === "TEST";
    if (isTest && String(user.kakao_id) !== "9999990001") return res.status(403).json({ error: "심사용 테스트 모드입니다." });
    const { data: dup } = await supabase.from("love_payments").select("id").eq("order_id", String(paymentId)).maybeSingle();
    if (dup) return res.json({ ok: true, credits: user.credits });
    await supabase.from("love_payments").insert({ user_id: user.id, order_id: String(paymentId), amount: expectedPrice, credits_added: addCredits, product_name: `${addCredits}이용권`, method: payment.method?.provider || "간편결제/카드", status: isTest ? "test" : "paid" });
    const nextCredits = Number(user.credits || 0) + addCredits;
    await supabase.from("love_users").update({ credits: nextCredits }).eq("id", user.id);
    res.json({ ok: true, credits: nextCredits });
  } catch { res.status(500).json({ error: "결제 검증 오류" }); }
});

function maskNickname(name) {
  const s = String(name || "달빛회원").trim();
  if (s.length <= 1) return s + "*";
  if (s.length === 2) return s[0] + "*";
  return s[0] + "*".repeat(Math.min(4, s.length - 2)) + s[s.length - 1];
}

app.get("/api/reviews", async (req, res) => {
  if (!supabase) return res.json({ reviews: [], avgRating: 0, totalCount: 0 });
  const { data } = await supabase.from("love_reviews").select("id, nickname, rating, product_name, content, created_at").order("created_at", { ascending: false }).limit(30);
  const list = (data || []).map((r) => ({ ...r, nickname: maskNickname(r.nickname) }));
  const avg = list.length ? Number((list.reduce((s, r) => s + Number(r.rating || 5), 0) / list.length).toFixed(1)) : 0;
  res.json({ reviews: list, avgRating: avg, totalCount: list.length });
});

app.post("/api/reviews", async (req, res) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: "로그인 후 작성 가능합니다." });
  const rating = Math.min(5, Math.max(1, Number(req.body?.rating || 5)));
  const product_name = String(req.body?.product_name || "커플 3중 분석").slice(0, 30);
  const content = String(req.body?.content || "").trim();
  if (content.length < 5) return res.status(400).json({ error: "후기는 5자 이상 작성해주세요." });
  const { data, error } = await supabase.from("love_reviews").insert({ user_id: user.id, nickname: user.nickname || "달빛회원", rating, product_name, content }).select("id, nickname, rating, product_name, content, created_at").single();
  if (error) return res.status(500).json({ error: "후기 저장 실패" });
  res.json({ review: { ...data, nickname: maskNickname(data.nickname) } });
});

function checkAdmin(req, res) {
  const pin = req.headers["x-admin-pin"] || req.query.pin || req.body?.adminPin;
  if (String(pin) !== String(process.env.ADMIN_PIN || "9900")) { res.status(403).json({ error: "관리자 PIN 오류" }); return false; }
  return true;
}

app.get("/api/admin/dashboard", async (req, res) => {
  if (!checkAdmin(req, res)) return;
  const [{ data: users }, { data: history }, { data: stats }, { data: payments }] = await Promise.all([
    supabase.from("love_users").select("id, kakao_id, nickname, credits, created_at").order("created_at", { ascending: false }).limit(300),
    supabase.from("love_history").select("id, user_id, subject_name, summary, created_at").order("created_at", { ascending: false }).limit(50),
    supabase.from("love_stats").select("count").eq("id", "visits").maybeSingle(),
    supabase.from("love_payments").select("id, user_id, amount, credits_added, product_name, method, status, created_at").order("created_at", { ascending: false }).limit(300),
  ]);
  res.json({ visits: stats?.count || fallbackVisits, users: users || [], history: history || [], payments: payments || [] });
});

app.get("/api/admin/users/:id/detail", async (req, res) => {
  if (!checkAdmin(req, res)) return;
  const userId = Number(req.params.id);
  const [{ data: user }, { data: payments }, { data: history }] = await Promise.all([
    supabase.from("love_users").select("id, kakao_id, nickname, credits, created_at").eq("id", userId).maybeSingle(),
    supabase.from("love_payments").select("id, order_id, amount, credits_added, product_name, method, status, created_at").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("love_history").select("id, subject_name, summary, created_at").eq("user_id", userId).order("created_at", { ascending: false }),
  ]);
  if (!user) return res.status(404).json({ error: "회원 없음" });
  res.json({ user, payments: payments || [], history: history || [] });
});

app.post("/api/admin/users/:id/credits", async (req, res) => {
  if (!checkAdmin(req, res)) return;
  const userId = Number(req.params.id), delta = Number(req.body.delta || 0);
  const { data: u } = await supabase.from("love_users").select("credits").eq("id", userId).single();
  if (!u) return res.status(404).json({ error: "회원 없음" });
  const nextCredits = Math.max(0, Number(u.credits || 0) + delta);
  await supabase.from("love_users").update({ credits: nextCredits }).eq("id", userId);
  res.json({ credits: nextCredits });
});

app.listen(PORT, "0.0.0.0", () => console.log(`🌙 달빛연애정원 서버 실행: http://0.0.0.0:${PORT}`));
