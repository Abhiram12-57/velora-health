import httpx

base = "http://localhost:3000"

print("--- TESTING NEXT.JS FRONTEND PAGES AND BFF ROUTES ---")

with httpx.Client(base_url=base, follow_redirects=True, timeout=15.0) as client:
    # 1. Test HTML routes
    pages = [
        "/dashboard/abdm",
        "/dashboard/abdm/abha",
        "/dashboard/abdm/consent",
        "/dashboard/abdm/facilities",
        "/dashboard/abdm/professionals",
        "/dashboard/abdm/timeline",
    ]
    for page in pages:
        r = client.get(page)
        print(f"Page {page}: HTTP {r.status_code} ({len(r.text)} bytes)")
        assert r.status_code == 200, f"Page {page} failed with status {r.status_code}"

    # 2. Test ABDM Status through BFF
    r_status = client.get("/api/abdm/status")
    print(f"BFF /api/abdm/status: HTTP {r_status.status_code}")
    status_data = r_status.json()
    print("Certification Status:", status_data.get("certification_status"))
    print("Gateway Mode:", status_data.get("mode"))
    print("Components Ready:", list(status_data.get("components", {}).keys()))
    assert status_data.get("certification_status") == "Not Certified"

    # 3. Login through BFF
    r_login = client.post(
        "/api/auth/login",
        json={"email": "aarav.sharma@example.com", "password": "Password123!"},
    )
    print(f"BFF /api/auth/login: HTTP {r_login.status_code}")
    assert r_login.status_code == 200, "Login failed"

    # 4. Check ABHA status through BFF
    r_abha = client.get("/api/abdm/abha/status")
    print(f"BFF /api/abdm/abha/status: HTTP {r_abha.status_code} - is_connected: {r_abha.json().get('is_connected')}")

    # 5. Connect ABHA (init + verify)
    r_init = client.post(
        "/api/abdm/abha/init",
        json={"auth_method": "MOBILE_OTP", "value": "+919876543210"},
    )
    print(f"BFF /api/abdm/abha/init: HTTP {r_init.status_code} - txn: {r_init.json().get('transaction_id')}")
    txn_id = r_init.json().get("transaction_id")

    r_verify = client.post(
        "/api/abdm/abha/verify",
        json={
            "transaction_id": txn_id,
            "otp": "123456",
            "abha_address_preference": "aarav.sharma",
        },
    )
    print(f"BFF /api/abdm/abha/verify: HTTP {r_verify.status_code} - ABHA Address: {r_verify.json().get('abha_address')}")
    assert r_verify.status_code == 200

    # 6. Check ABHA status again
    r_abha_after = client.get("/api/abdm/abha/status")
    print(f"BFF /api/abdm/abha/status (after link): is_connected = {r_abha_after.json().get('is_connected')}, abha = {r_abha_after.json().get('abha_number')}")
    assert r_abha_after.json().get("is_connected") is True

    # 7. Consent requests
    r_consents = client.get("/api/abdm/consent/requests")
    print(f"BFF /api/abdm/consent/requests: HTTP {r_consents.status_code} - Count: {len(r_consents.json())}")
    req_id = r_consents.json()[0]["consent_request_id"]

    # 8. Grant consent
    r_grant = client.post(
        f"/api/abdm/consent/requests/{req_id}/grant",
        json={"selected_categories": ["Prescription", "DiagnosticReport"], "duration": "48_HOURS"},
    )
    print(f"BFF /api/abdm/consent/grant: HTTP {r_grant.status_code} - Artefact: {r_grant.json().get('consent_artefact_id')}")
    assert r_grant.status_code == 200

    # 9. Unified timeline
    r_timeline = client.get("/api/abdm/records/unified-timeline")
    print(f"BFF /api/abdm/records/unified-timeline: HTTP {r_timeline.status_code} - Items: {len(r_timeline.json())}")
    for item in r_timeline.json()[:2]:
        print(f"  - [{item['source_origin']}] {item['title']} ({item['date'][:10]})")
    assert r_timeline.status_code == 200

    # 10. HFR Facilities search
    r_hfr = client.get("/api/abdm/facilities/search?type=Hospital")
    print(f"BFF /api/abdm/facilities/search: HTTP {r_hfr.status_code} - Facilities: {len(r_hfr.json())}")
    print(f"  First: {r_hfr.json()[0]['facility_name']} (DEMO DATA: {r_hfr.json()[0]['is_demo_data']})")
    assert r_hfr.status_code == 200

    # 11. HPR Professionals search
    r_hpr = client.get("/api/abdm/professionals/search?system=Allopathy")
    print(f"BFF /api/abdm/professionals/search: HTTP {r_hpr.status_code} - Doctors: {len(r_hpr.json())}")
    print(f"  First: {r_hpr.json()[0]['name']} ({r_hpr.json()[0]['system_of_medicine']})")
    assert r_hpr.status_code == 200

print("--- ALL NEXT.JS BFF & PAGE ENDPOINTS PASSED VERIFICATION ---")
