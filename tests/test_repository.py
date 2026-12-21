"""The repository's own safety rules: workflows, Dependabot, CodeQL and the security policy."""

import re
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
WORKFLOWS = sorted((ROOT / ".github" / "workflows").glob("*.yml"))


def load(path: Path) -> dict:
    return yaml.safe_load(path.read_text(encoding="utf-8"))


def triggers(workflow: dict) -> dict:
    return workflow.get("on") or workflow.get(True) or {}  # YAML reads a bare `on` as True


def uses(workflow: dict):
    for job in workflow["jobs"].values():
        for step in job.get("steps", []):
            if "uses" in step:
                yield step


def test_there_are_workflows_to_check():
    assert {p.stem for p in WORKFLOWS} >= {"tests", "validate", "frontend", "audit", "release", "codeql"}


def test_every_workflow_asks_for_read_access_only_unless_a_job_says_otherwise():
    for path in WORKFLOWS:
        workflow = load(path)
        assert workflow.get("permissions") == {"contents": "read"}, f"{path.name}: set `permissions: contents: read` at the top"


def test_every_action_is_pinned_to_a_commit():
    for path in WORKFLOWS:
        for step in uses(load(path)):
            assert re.search(r"@[0-9a-f]{40}$", step["uses"]), f"{path.name}: {step['uses']} is not pinned to a commit SHA"


def test_checkouts_do_not_keep_the_token():
    for path in WORKFLOWS:
        for step in uses(load(path)):
            if step["uses"].startswith("actions/checkout@"):
                assert step.get("with", {}).get("persist-credentials") is False, f"{path.name}: checkout keeps the token"


def test_no_workflow_runs_with_the_secrets_of_a_fork():
    for path in WORKFLOWS:
        assert "pull_request_target" not in triggers(load(path)), path.name
        assert "secrets." not in path.read_text(encoding="utf-8"), path.name


def test_only_the_release_upload_gets_a_write_token():
    for path in WORKFLOWS:
        workflow = load(path)
        for name, job in workflow["jobs"].items():
            writes = {k: v for k, v in (job.get("permissions") or {}).items() if v == "write"}
            if path.stem == "release":
                assert writes == {"contents": "write"}, name
            elif path.stem == "codeql":
                assert writes == {"security-events": "write"}, name
            else:
                assert not writes, f"{path.name}/{name} can write"


def test_the_release_token_is_in_the_upload_step_only():
    workflow = load(ROOT / ".github" / "workflows" / "release.yml")
    (job,) = workflow["jobs"].values()
    assert "GH_TOKEN" not in (job.get("env") or {})
    with_token = [s for s in job["steps"] if "GH_TOKEN" in (s.get("env") or {})]
    assert len(with_token) == 1 and "gh release upload" in with_token[0]["run"]
    # nothing is installed or built in that job
    text = (ROOT / ".github" / "workflows" / "release.yml").read_text(encoding="utf-8")
    assert not re.search(r"npm (ci|install)|pip install", text)
    assert "TAG" in text and "is not a version tag" in text


def test_codeql_scans_python_and_javascript():
    workflow = load(ROOT / ".github" / "workflows" / "codeql.yml")
    matrix = workflow["jobs"]["analyze"]["strategy"]["matrix"]["language"]
    assert set(matrix) == {"python", "javascript-typescript"}
    assert (ROOT / ".github" / "codeql" / "codeql-config.yml").exists()


def test_dependabot_covers_npm_actions_and_pip():
    updates = load(ROOT / ".github" / "dependabot.yml")["updates"]
    assert {u["package-ecosystem"] for u in updates} == {"npm", "github-actions", "pip"}
    assert {u["package-ecosystem"]: u["directory"] for u in updates}["pip"] == "/tests/ha"


def test_the_test_requirements_are_pinned():
    lines = [l for l in (ROOT / "tests" / "ha" / "requirements.txt").read_text().splitlines() if l.strip() and not l.startswith("#")]
    assert lines and all("==" in l for l in lines), lines


def test_there_is_a_security_policy_that_says_how_to_report():
    text = (ROOT / "SECURITY.md").read_text(encoding="utf-8")
    assert "Report a vulnerability" in text and "latest release" in text


def test_the_integration_needs_no_packages_of_its_own():
    import json

    manifest = json.loads((ROOT / "custom_components" / "refract" / "manifest.json").read_text())
    assert manifest["requirements"] == []


def test_the_card_and_the_integration_have_the_same_version():
    """The card's own files (the editor, the flag font) are cache-busted with the card's version, the card
    itself with the integration's: browsers keep them for a month, so the two must move together."""
    import json
    from pathlib import Path

    root = Path(__file__).parents[1]
    manifest = json.loads((root / "custom_components" / "refract" / "manifest.json").read_text())["version"]
    package = json.loads((root / "frontend" / "package.json").read_text())["version"]
    assert manifest == package, f"manifest.json {manifest} vs frontend/package.json {package}"


def test_the_build_check_also_catches_files_never_committed():
    text = (Path(__file__).parents[1] / ".github" / "workflows" / "frontend.yml").read_text()
    assert 'git status --porcelain custom_components/refract/www/' in text
    assert "git diff --exit-code custom_components/refract/www/" not in text
