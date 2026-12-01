#!/usr/bin/env bash
# End-to-end smoke test against a running API (real HTTP calls, real DB).
# Usage: bash tests/e2e-smoke.sh [base-url]
set -euo pipefail

BASE="${1:-http://localhost:4000/api/v1}"
STAMP=$(date +%s)
# Unique-but-valid Egyptian mobiles per run (11 digits, 01 prefix)
PHONE_A="01$(printf '%09d' $(( (STAMP % 100000000) )))"
PHONE_B="01$(printf '%09d' $(( ((STAMP + 77777) % 100000000) )))"
PHONE_PATIENT="01$(printf '%09d' $(( ((STAMP + 55555) % 100000000) )))"
PASS=0
FAIL=0

say()  { printf '\n\033[1;36m▸ %s\033[0m\n' "$1"; }
ok()   { PASS=$((PASS+1)); printf '\033[32m  ✓ %s\033[0m\n' "$1"; }
bad()  { FAIL=$((FAIL+1)); printf '\033[31m  ✗ %s\033[0m\n' "$1"; }

# jq-lite: extract a top-level-ish JSON string/number path via node
jsonval() { node -e '
const d=JSON.parse(require("fs").readFileSync(0,"utf8"));
const p=process.argv[1].split(".");
let v=d; for(const k of p){ if(v===undefined||v===null){console.log("");process.exit(0);} v=v[k]; }
console.log(v===null||v===undefined?"":String(v));' "$1"; }

req() { # method path token body
  local method="$1" path="$2" token="$3" body="${4:-}"
  local args=(-sS -X "$method" "$BASE$path" -H 'Content-Type: application/json')
  [ -n "$token" ] && args+=(-H "Authorization: Bearer $token")
  [ -n "$body" ] && args+=(-d "$body")
  [ "$#" -ge 5 ] && args+=("${@:5}")
  curl "${args[@]}"
}

say "1. Health check"
HEALTH=$(curl -sS "$BASE/health")
[ "$(echo "$HEALTH" | jsonval data.status)" = "ok" ] && ok "GET /health → ok" || bad "health: $HEALTH"

say "2. Register clinic owner (tenant A)"
EMAIL_A="owner.a.$STAMP@example.test"
REG_A=$(req POST /auth/register "" "{\"fullName\":\"مالك أ\",\"email\":\"$EMAIL_A\",\"password\":\"Str0ngPass!23\",\"phone\":\"$PHONE_A\"}")
TOKEN_A=$(echo "$REG_A" | jsonval data.accessToken)
[ -n "$TOKEN_A" ] && ok "registered + access token" || bad "register: $REG_A"

say "3. Create clinic A + branch"
CLINIC_A=$(req POST /clinics "$TOKEN_A" '{"name":"عيادة ألف","phone":"0221111111","governorate":"CAIRO","city":"القاهرة"}')
CLINIC_A_ID=$(echo "$CLINIC_A" | jsonval data.id)
[ -n "$CLINIC_A_ID" ] && ok "clinic A created ($CLINIC_A_ID)" || bad "clinic: $CLINIC_A"

BRANCH_A=$(req POST /branches "$TOKEN_A" '{"name":"فرع أ الرئيسي","phone":"0221111112"}' -H "X-Clinic-Id: $CLINIC_A_ID")
BRANCH_A_ID=$(echo "$BRANCH_A" | jsonval data.id)
[ -n "$BRANCH_A_ID" ] && ok "branch A created" || bad "branch: $BRANCH_A"

say "4. Create patient A"
PATIENT_A=$(req POST /patients "$TOKEN_A" '{"fullName":"مريض تجريبي أ","phone":"01099998888","gender":"MALE","dateOfBirth":"1990-05-10"}' -H "X-Clinic-Id: $CLINIC_A_ID")
PATIENT_A_ID=$(echo "$PATIENT_A" | jsonval data.id)
MRN_A=$(echo "$PATIENT_A" | jsonval data.mrn)
[ -n "$PATIENT_A_ID" ] && ok "patient A created (MRN=$MRN_A)" || bad "patient: $PATIENT_A"

say "5. Create doctor + appointment"
DOCTOR_A=$(req POST /doctors "$TOKEN_A" '{"fullName":"د. أحمد تجريبي","consultationFee":300,"durationMinutes":20}' -H "X-Clinic-Id: $CLINIC_A_ID")
DOCTOR_A_ID=$(echo "$DOCTOR_A" | jsonval data.id)
[ -n "$DOCTOR_A_ID" ] && ok "doctor A created" || bad "doctor: $DOCTOR_A"

START=$(date -u -d '+2 days' +%Y-%m-%dT10:00:00.000Z)
END=$(date -u -d '+2 days' +%Y-%m-%dT10:20:00.000Z)
APPT_A=$(req POST /appointments "$TOKEN_A" "{\"patientId\":\"$PATIENT_A_ID\",\"doctorId\":\"$DOCTOR_A_ID\",\"branchId\":\"$BRANCH_A_ID\",\"startsAt\":\"$START\",\"endsAt\":\"$END\"}" -H "X-Clinic-Id: $CLINIC_A_ID")
APPT_A_ID=$(echo "$APPT_A" | jsonval data.id)
[ -n "$APPT_A_ID" ] && ok "appointment A created" || bad "appointment: $APPT_A"

say "6. Conflict prevention (same doctor, same slot)"
CONFLICT=$(req POST /appointments "$TOKEN_A" "{\"patientId\":\"$PATIENT_A_ID\",\"doctorId\":\"$DOCTOR_A_ID\",\"branchId\":\"$BRANCH_A_ID\",\"startsAt\":\"$START\",\"endsAt\":\"$END\"}" -H "X-Clinic-Id: $CLINIC_A_ID")
if echo "$CONFLICT" | grep -qi "CONFLICT\|تعارض\|APPOINTMENT_CONFLICT\|409"; then ok "double-booking rejected"; else bad "conflict not rejected: $CONFLICT"; fi

say "7. Encounter + prescription"
ENC_A=$(req POST /encounters "$TOKEN_A" "{\"patientId\":\"$PATIENT_A_ID\",\"doctorId\":\"$DOCTOR_A_ID\",\"appointmentId\":\"$APPT_A_ID\",\"chiefComplaint\":\"صداع\"}" -H "X-Clinic-Id: $CLINIC_A_ID")
ENC_A_ID=$(echo "$ENC_A" | jsonval data.id)
[ -n "$ENC_A_ID" ] && ok "encounter created" || bad "encounter: $ENC_A"

RX_A=$(req POST /prescriptions "$TOKEN_A" "{\"patientId\":\"$PATIENT_A_ID\",\"doctorId\":\"$DOCTOR_A_ID\",\"encounterId\":\"$ENC_A_ID\",\"items\":[{\"medicationName\":\"باراسيتامول\",\"dosage\":\"500mg\",\"frequency\":\"كل 8 ساعات\",\"duration\":\"5 أيام\"}]}" -H "X-Clinic-Id: $CLINIC_A_ID")
RX_A_ID=$(echo "$RX_A" | jsonval data.id)
[ -n "$RX_A_ID" ] && ok "prescription created" || bad "prescription: $RX_A"

say "8. Invoice + payment"
INV_A=$(req POST /invoices "$TOKEN_A" "{\"patientId\":\"$PATIENT_A_ID\",\"branchId\":\"$BRANCH_A_ID\",\"items\":[{\"description\":\"كشف\",\"quantity\":1,\"unitPrice\":300}]}" -H "X-Clinic-Id: $CLINIC_A_ID")
INV_A_ID=$(echo "$INV_A" | jsonval data.id)
INV_TOTAL=$(echo "$INV_A" | jsonval data.total)
[ -n "$INV_A_ID" ] && ok "invoice created (total=$INV_TOTAL)" || bad "invoice: $INV_A"

PAY_KEY="pay-$STAMP"
PAY1=$(req POST /payments "$TOKEN_A" "{\"invoiceId\":\"$INV_A_ID\",\"amount\":100,\"method\":\"CASH\",\"idempotencyKey\":\"$PAY_KEY\"}" -H "X-Clinic-Id: $CLINIC_A_ID")
PAY1_ID=$(echo "$PAY1" | jsonval data.id)
[ -n "$PAY1_ID" ] && ok "partial payment recorded (100)" || bad "payment: $PAY1"

say "9. Idempotency: replay identical payment"
PAY2=$(req POST /payments "$TOKEN_A" "{\"invoiceId\":\"$INV_A_ID\",\"amount\":100,\"method\":\"CASH\",\"idempotencyKey\":\"$PAY_KEY\"}" -H "X-Clinic-Id: $CLINIC_A_ID")
PAY2_ID=$(echo "$PAY2" | jsonval data.id)
[ "$PAY2_ID" = "$PAY1_ID" ] && ok "replay returned same payment (no duplicate)" || bad "duplicate payment created: $PAY1_ID vs $PAY2_ID"

INV_AFTER=$(req GET "/invoices/$INV_A_ID" "$TOKEN_A" "" -H "X-Clinic-Id: $CLINIC_A_ID")
PAID_AFTER=$(echo "$INV_AFTER" | jsonval data.paidAmount)
[ "$PAID_AFTER" = "100" ] && ok "invoice paidAmount = 100 (single charge)" || bad "invoice paidAmount = $PAID_AFTER"

say "10. Overpayment rejected"
OVER=$(req POST /payments "$TOKEN_A" "{\"invoiceId\":\"$INV_A_ID\",\"amount\":99999,\"method\":\"CASH\"}" -H "X-Clinic-Id: $CLINIC_A_ID")
echo "$OVER" | grep -qi "OVERPAYMENT\|يتجاوز" && ok "overpayment rejected" || bad "overpayment accepted: $OVER"

say "11. Tenant isolation (tenant B cannot read tenant A data)"
EMAIL_B="owner.b.$STAMP@example.test"
REG_B=$(req POST /auth/register "" "{\"fullName\":\"مالك ب\",\"email\":\"$EMAIL_B\",\"password\":\"Str0ngPass!23\",\"phone\":\"$PHONE_B\"}")
TOKEN_B=$(echo "$REG_B" | jsonval data.accessToken)
[ -n "$TOKEN_B" ] && ok "tenant B registered" || bad "register B: $REG_B"

CLINIC_B=$(req POST /clinics "$TOKEN_B" '{"name":"عيادة باء","governorate":"GIZA"}')
CLINIC_B_ID=$(echo "$CLINIC_B" | jsonval data.id)
[ -n "$CLINIC_B_ID" ] && ok "clinic B created" || bad "clinic B: $CLINIC_B"

LEAK1=$(req GET "/patients/$PATIENT_A_ID" "$TOKEN_B" "" -H "X-Clinic-Id: $CLINIC_B_ID")
echo "$LEAK1" | grep -qi "PATIENT_NOT_FOUND\|غير موجود\|FORBIDDEN" && ok "cross-tenant patient read blocked" || bad "TENANT LEAK: $LEAK1"

LEAK2=$(req GET "/invoices/$INV_A_ID" "$TOKEN_B" "" -H "X-Clinic-Id: $CLINIC_B_ID")
echo "$LEAK2" | grep -qi "INVOICE_NOT_FOUND\|غير موجود\|FORBIDDEN" && ok "cross-tenant invoice read blocked" || bad "TENANT LEAK: $LEAK2"

LEAK3=$(req GET "/patients" "$TOKEN_B" "" -H "X-Clinic-Id: $CLINIC_A_ID")
echo "$LEAK3" | grep -qi "FORBIDDEN\|غير مصرح\|لا تملك\|CLINIC_ACCESS" && ok "spoofed X-Clinic-Id rejected" || bad "TENANT LEAK via header: $LEAK3"

say "12. RBAC: unauthenticated access blocked"
UNAUTH=$(curl -sS "$BASE/patients")
echo "$UNAUTH" | grep -qi "UNAUTHORIZED\|غير مصرح" && ok "unauthenticated request rejected" || bad "unauthenticated allowed: $UNAUTH"

say "13. Audit trail written for sensitive action"
AUDIT=$(req GET /audit-logs "$TOKEN_A" "" -H "X-Clinic-Id: $CLINIC_A_ID")
echo "$AUDIT" | grep -qi "payment.create\|invoice.create\|encounter" && ok "audit entries present" || bad "audit missing: $(echo $AUDIT | head -c 200)"

say "14. Reports dashboard"
REP=$(req GET /reports/dashboard "$TOKEN_A" "" -H "X-Clinic-Id: $CLINIC_A_ID")
echo "$REP" | grep -q "totalPatients" && ok "dashboard report returns metrics" || bad "report: $(echo $REP | head -c 200)"

say "15. Subscription + plans (public)"
PLANS=$(curl -sS "$BASE/plans")
echo "$PLANS" | grep -q "monthlyPrice" && ok "public plans endpoint returns configured plans" || bad "plans: $(echo $PLANS | head -c 200)"

printf '\n\033[1m━━━ RESULT: %d passed, %d failed ━━━\033[0m\n' "$PASS" "$FAIL"
[ "$FAIL" -eq 0 ] || exit 1
