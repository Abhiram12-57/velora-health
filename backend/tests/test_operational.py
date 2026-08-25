def test_health_and_liveness_expose_request_metadata(client):
    health_response = client.get("/health")
    live_response = client.get("/live")

    assert health_response.status_code == 200
    assert health_response.json() == {"status": "healthy"}
    assert live_response.status_code == 200
    assert live_response.json() == {"status": "live"}
    assert health_response.headers["X-Request-ID"]
    assert health_response.headers["X-Content-Type-Options"] == "nosniff"
    assert health_response.headers["X-Frame-Options"] == "DENY"


def test_request_id_is_propagated(client):
    response = client.get("/health", headers={"X-Request-ID": "test-correlation-id"})

    assert response.status_code == 200
    assert response.headers["X-Request-ID"] == "test-correlation-id"
