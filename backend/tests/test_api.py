from datetime import date
import io
from PIL import Image


def _register_and_headers(client, name: str, email: str, password: str = "StrongPass123"):
    res = client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": password, "currency": "INR"},
    )
    assert res.status_code == 201, res.text
    token = res.json()["access_token"]
    user_id = res.json()["user"]["id"]
    return user_id, {"Authorization": f"Bearer {token}"}


def test_auth_register_login_and_me(client):
    uid, headers = _register_and_headers(client, "Aarav", "Aarav@Test.com")

    # Logout endpoint
    logout_res = client.post("/api/auth/logout", headers=headers)
    assert logout_res.status_code == 200

    # Login with case-insensitive email & exact password
    login_res = client.post(
        "/api/auth/login",
        json={"email": "aarav@test.com", "password": "StrongPass123"},
    )
    assert login_res.status_code == 200
    assert login_res.json()["user"]["id"] == uid
    fresh_headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

    # Session check via /auth/me
    me_res = client.get("/api/auth/me", headers=fresh_headers)
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "aarav@test.com"

    # Wrong password returns 401 with friendly detail
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "aarav@test.com", "password": "WrongPassword!"},
    )
    assert bad_login.status_code == 401
    assert bad_login.json()["detail"] == "Invalid email or password."


def test_group_authorization_and_splitting_modes(client):
    u1, h1 = _register_and_headers(client, "Alice", "alice@test.com")
    u2, h2 = _register_and_headers(client, "Bob", "bob@test.com")
    u3, h3 = _register_and_headers(client, "Charlie", "charlie@test.com")

    # Alice creates group and adds Bob
    g_res = client.post(
        "/api/groups",
        json={"name": "Goa Trip", "category": "Trip"},
        headers=h1,
    )
    assert g_res.status_code == 201
    gid = g_res.json()["id"]

    add_bob = client.post(f"/api/groups/{gid}/members", json={"email": "bob@test.com"}, headers=h1)
    assert add_bob.status_code == 200

    # Charlie (non-member) cannot access group
    forbidden = client.get(f"/api/groups/{gid}", headers=h3)
    assert forbidden.status_code == 403

    # 1. Equal split with rounding: 100.00 / 2 = 50.00 each
    eq_res = client.post(
        "/api/expenses",
        json={
            "group_id": gid,
            "title": "Cab",
            "category": "Transport",
            "amount": 100.00,
            "paid_by": u1,
            "split_method": "equal",
            "expense_date": date.today().isoformat(),
            "participants": [{"user_id": u1}, {"user_id": u2}],
        },
        headers=h1,
    )
    assert eq_res.status_code == 201
    shares = {p["user_id"]: float(p["share_amount"]) for p in eq_res.json()["participants"]}
    assert shares == {u1: 50.0, u2: 50.0}

    # 2. Custom split validation failure
    bad_custom = client.post(
        "/api/expenses",
        json={
            "group_id": gid,
            "title": "Bad Custom",
            "category": "Food",
            "amount": 200.00,
            "paid_by": u1,
            "split_method": "custom",
            "expense_date": date.today().isoformat(),
            "participants": [
                {"user_id": u1, "share_amount": 50},
                {"user_id": u2, "share_amount": 50},
            ],
        },
        headers=h1,
    )
    assert bad_custom.status_code == 422

    # 3. Percentage split
    pct_res = client.post(
        "/api/expenses",
        json={
            "group_id": gid,
            "title": "Hotel",
            "category": "Accommodation",
            "amount": 1000.00,
            "paid_by": u2,
            "split_method": "percentage",
            "expense_date": date.today().isoformat(),
            "participants": [
                {"user_id": u1, "share_percentage": 60},
                {"user_id": u2, "share_percentage": 40},
            ],
        },
        headers=h2,
    )
    assert pct_res.status_code == 201
    pct_shares = {p["user_id"]: float(p["share_amount"]) for p in pct_res.json()["participants"]}
    assert pct_shares == {u1: 600.0, u2: 400.0}

    # 4. Shares split with rounding (100.00 across 1:2 = 33.34 / 66.66 or 33.33 / 66.67)
    sh_res = client.post(
        "/api/expenses",
        json={
            "group_id": gid,
            "title": "Snacks",
            "category": "Food",
            "amount": 100.00,
            "paid_by": u1,
            "split_method": "shares",
            "expense_date": date.today().isoformat(),
            "participants": [
                {"user_id": u1, "share_units": 1},
                {"user_id": u2, "share_units": 2},
            ],
        },
        headers=h1,
    )
    assert sh_res.status_code == 201
    sh_sum = sum(float(p["share_amount"]) for p in sh_res.json()["participants"])
    assert round(sh_sum, 2) == 100.00

    # 5. Itemized split
    item_res = client.post(
        "/api/expenses",
        json={
            "group_id": gid,
            "title": "Dinner Bill",
            "category": "Food",
            "amount": 350.00,
            "paid_by": u1,
            "split_method": "itemized",
            "expense_date": date.today().isoformat(),
            "items": [
                {"name": "Pizza", "unit_price": 200, "quantity": 1, "tax": 0, "discount": 0, "assigned_user_ids": [u1, u2]},
                {"name": "Pasta", "unit_price": 150, "quantity": 1, "tax": 0, "discount": 0, "assigned_user_ids": [u2]},
            ],
        },
        headers=h1,
    )
    assert item_res.status_code == 201
    item_shares = {p["user_id"]: float(p["share_amount"]) for p in item_res.json()["participants"]}
    assert item_shares == {u1: 100.0, u2: 250.0}


def test_debt_simplification_settlements_analytics_and_exports(client):
    u1, h1 = _register_and_headers(client, "User1", "u1@test.com")
    u2, h2 = _register_and_headers(client, "User2", "u2@test.com")
    u3, h3 = _register_and_headers(client, "User3", "u3@test.com")

    g_res = client.post("/api/groups", json={"name": "Hostel", "category": "Hostel"}, headers=h1)
    gid = g_res.json()["id"]
    client.post(f"/api/groups/{gid}/members", json={"email": "u2@test.com"}, headers=h1)
    client.post(f"/api/groups/{gid}/members", json={"email": "u3@test.com"}, headers=h1)

    # User1 pays 300 equally for 3 people -> User2 owes 100, User3 owes 100
    client.post(
        "/api/expenses",
        json={
            "group_id": gid,
            "title": "Groceries",
            "category": "Groceries",
            "amount": 300.00,
            "paid_by": u1,
            "split_method": "equal",
            "expense_date": date.today().isoformat(),
            "participants": [{"user_id": u1}, {"user_id": u2}, {"user_id": u3}],
        },
        headers=h1,
    )

    bal = client.get(f"/api/groups/{gid}/balances", headers=h1).json()
    assert len(bal["suggested_settlements"]) == 2
    assert not bal["is_settled"]

    # User2 settles 100 to User1 and confirms
    st_res = client.post(
        "/api/settlements",
        json={
            "group_id": gid,
            "payer_id": u2,
            "receiver_id": u1,
            "amount": 100.00,
            "payment_method": "UPI",
        },
        headers=h2,
    )
    assert st_res.status_code == 201
    sid = st_res.json()["id"]
    conf_res = client.patch(f"/api/settlements/{sid}", json={"status": "completed"}, headers=h1)
    assert conf_res.status_code == 200
    assert conf_res.json()["status"] == "completed"

    bal_after = client.get(f"/api/groups/{gid}/balances", headers=h1).json()
    assert len(bal_after["suggested_settlements"]) == 1

    # Analytics overview
    ov = client.get("/api/analytics/overview", headers=h1).json()
    assert float(ov["total_paid_by_user"]) == 300.0
    assert ov["total_transactions"] == 1

    # CSV & PDF exports
    csv_res = client.get("/api/reports/expenses?format=csv", headers=h1)
    assert csv_res.status_code == 200
    assert "Groceries" in csv_res.text

    pdf_res = client.get("/api/reports/expenses?format=pdf", headers=h1)
    assert pdf_res.status_code == 200
    assert pdf_res.content[:4] == b"%PDF"


def test_receipt_upload_validation(client):
    _, h1 = _register_and_headers(client, "Scanner", "scan@test.com")

    # Reject unsupported file type
    bad = client.post(
        "/api/receipts/upload",
        files={"file": ("evil.txt", b"hello", "text/plain")},
        headers=h1,
    )
    assert bad.status_code == 415

    # Accept valid PNG image
    buf = io.BytesIO()
    Image.new("RGB", (200, 100), color="white").save(buf, format="PNG")
    buf.seek(0)
    ok = client.post(
        "/api/receipts/upload",
        files={"file": ("receipt.png", buf.read(), "image/png")},
        headers=h1,
    )
    assert ok.status_code == 201
    rid = ok.json()["id"]

    proc = client.post(f"/api/receipts/{rid}/process", headers=h1)
    assert proc.status_code == 200
    assert proc.json()["ocr_status"] in ("processed", "fallback")
