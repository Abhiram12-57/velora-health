import httpx

base = "http://127.0.0.1:8001"
email = "aarav.sharma@example.com"
password = "Password123!"

with httpx.Client() as client:
    # 1. Register
    try:
        r = client.post(f"{base}/auth/register", json={"full_name": "Aarav Sharma", "email": email, "password": password})
        print("Register:", r.status_code)
    except Exception as e:
        print("Register err:", e)

    # 2. Login
    r = client.post(f"{base}/auth/login", json={"email": email, "password": password})
    print("Login:", r.status_code)
    token = r.json().get("access_token")

    # 3. Create Patient Profile
    if token:
        headers = {"Authorization": f"Bearer {token}"}
        profile_payload = {
            "first_name": "Aarav",
            "last_name": "Sharma",
            "date_of_birth": "1992-06-15",
            "gender": "Male",
            "blood_group": "B+",
            "phone": "+919876543210",
            "emergency_contact_name": "Neha Sharma",
            "emergency_contact_phone": "+919876543211",
            "address": "A-14 Hauz Khas",
            "city": "New Delhi",
            "state": "Delhi",
            "country": "India",
            "postal_code": "110016",
        }
        rp = client.post(f"{base}/patients", json=profile_payload, headers=headers)
        print("Profile create:", rp.status_code)
