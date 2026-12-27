import pytest

import chatbot
from app import app
from rate_limits import limiter


@pytest.fixture(autouse=True)
def limits_on(monkeypatch):
    monkeypatch.setattr(chatbot, "call_llm", None)  # nothing here may reach a real LLM
    monkeypatch.setattr("app.answer", lambda messages: {"reply": "Hi", "sources": []})
    limiter.reset()
    limiter.enabled = True
    yield
    limiter.enabled = False
    limiter.reset()


def ask(address):
    return app.test_client().post("/chat", json={"messages": []}, headers={"X-Forwarded-For": f"{address}, 10.0.0.1"})


def test_one_visitor_is_limited_but_others_are_not():
    assert [ask("1.1.1.1").status_code for _ in range(9)] == [200] * 8 + [429]
    assert "wait" in ask("1.1.1.1").get_json()["error"]
    assert ask("2.2.2.2").status_code == 200


def test_everyone_together_is_limited(monkeypatch):
    monkeypatch.setenv("CHAT_DAILY_LIMIT", "3")
    assert [ask(f"3.3.3.{i}").status_code for i in range(4)] == [200, 200, 200, 429]
    assert "tomorrow" in ask("3.3.3.9").get_json()["error"]


def test_limit_message_can_be_read_by_the_website():
    for _ in range(9):
        response = app.test_client().post("/chat", json={}, headers={"Origin": "https://example.com"})
    assert response.status_code == 429
    assert response.headers["Access-Control-Allow-Origin"]


def test_health_is_never_limited():
    assert all(app.test_client().get("/health").status_code == 200 for _ in range(50))
