"""Coach behavior, independent of the browser and live APIs."""
import json
import shutil

import pytest

from ascent import db
from ascent.config import Config
from ascent.dashboard import build_data, render
from ascent.sources import leetcode
from ascent.state import load

from .test_web import run_node


def test_coach_dashboard_context(home, monkeypatch):
    cfg, conn = Config(daily_minutes=35), db.connect()
    conn.execute("INSERT INTO submissions VALUES ('CF:1','CF','CF:1900A',1,'WRONG_ANSWER','PRACTICE',NULL,NULL)")
    conn.execute("INSERT INTO rating_history(platform,contest_id,time,new_rating,rank) VALUES ('LC','1',1,1500,0)")
    monkeypatch.setenv("ASCENT_AI_KEY", "never-export-this")
    data = build_data(conn, load(conn, cfg))
    assert data["target"] == 1900 and data["daily_minutes"] == 35
    assert data["leetcode"]["level_assumed"] and data["me"]["lc_rating"] is None
    assert data["recent_cf"][0]["wrong"] == 1
    page = render(data)
    assert "function mountCoach" in page and "/*__COACH__*/" not in page
    assert "never-export-this" not in page


def test_guardian_badge_is_read_from_profile(monkeypatch):
    monkeypatch.setattr(leetcode, "profile", lambda _: {
        "matchedUser": {"submitStatsGlobal": {"acSubmissionNum": []}},
        "userContestRanking": {"badge": {"name": "Guardian"}, "topPercentage": 4.1}})
    assert leetcode.profile_summary("user")["badge"] == "Guardian"


BASE = """
const C = require("./coach.js");
const D = { target:1900, me:{level:1100, weak:["dp"], cf_rating:1014, last_delta:-17},
  leetcode:{profile:{top_percentage:1},level:1500}, reviews:[], min_contest_id:1000,
  history:[{id:"2301", name:"Round", r:1014}], recent_cf:[
    {pid:"CF:2301B",timed:true,minutes:46},{pid:"CF:2300B",timed:true,minutes:80}] };
const cf = (cid, rating, extra={}) => ({plat:"CF",pid:"CF:"+cid+"B",cid,rating,tags:["dp"],...extra});
const problems = [cf(500,1200),cf(1600,1200,{special:true}),cf(1601,1200,{status:"solved"}),
  cf(1602,1200,{status:"attempted"}),cf(1603,1000),cf(1604,1100),cf(1605,1200),cf(1606,1300),
  {plat:"LC",pid:"LC:abc",name:"abc",rating:1600,tags:[]}];
const byPid = Object.fromEntries(problems.map(p=>[p.pid,p]));
const prefs = {minutes:80,energy:"Steady",platform:"Both",topic:""};
const plan = (logs=[], timer=null) => C.plan(D, problems, byPid, prefs, logs, "today", 2e8, timer);
const print = x => console.log(JSON.stringify(x));
"""


def js(code):
    if not shutil.which("node"):
        pytest.skip("node not installed")
    return json.loads(run_node(BASE + code))


def test_badge_and_debrief_follow_evidence():
    data = js("""
    const before = C.goals(D);
    D.leetcode.profile.badge="Guardian";
    print([before,C.goals(D).guardian,C.debrief(D)]);
    """)
    assert not data[0]["guardian"] and data[0]["next"] == 1200 and data[1]
    assert "46 min" in data[2] and "2301B" in data[2] and "80 min" not in data[2]


def test_parser_and_plan_respect_budget_platform_and_difficulty():
    data = js("""
    const both = plan();
    Object.assign(prefs,C.parse("I'm tired, 30 minutes of Codeforces dynamic programming",["dp"]));
    const light = plan();
    prefs.topic="graphs";
    print([both,light,plan()]);
    """)
    assert [i["p"]["pid"] for i in data[0]["items"]] == ["CF:1605B", "LC:abc"]
    assert data[1]["items"][0]["p"]["rating"] == 1100
    assert sum(i["minutes"] for i in data[1]["items"]) == 30
    assert data[2]["items"] == []


def test_feedback_and_one_review_per_day():
    data = js("""
    prefs.platform="CF";
    const log = {pid:"CF:1602B",at:1.9e8,outcome:"Clean",minutes:20,day:"today"};
    const raised = plan([log,{...log,pid:"CF:1601B"}]);
    const stuck = {...log,outcome:"Stuck",pid:"CF:1605B"};
    const easier = plan([stuck]);
    const retry = plan([{...stuck,at:1,day:"yesterday"}]);
    D.reviews=[{pid:"CF:1602B",reason:"attempted, not solved"}];
    const done=plan([{...stuck,review:true}]);
    print([raised,easier,retry,done]);
    """)
    assert data[0]["spent"] == 40 and data[0]["items"][0]["p"]["rating"] == 1300
    assert data[1]["items"][0]["p"]["rating"] == 1100
    assert data[2]["items"][0]["review"] and data[2]["items"][0]["p"]["pid"] == "CF:1605B"
    assert not any(i["review"] for i in data[3]["items"])


def test_live_acceptance_does_not_discard_timer():
    data = js("""
    const p=plan().items[0].p;
    p.status="solved";
    print([plan([],{pid:p.pid,minutes:40,review:false}),plan()]);
    """)
    assert data[0]["items"][0]["p"]["pid"] == "CF:1605B"
    assert all(x["p"]["pid"] != "CF:1605B" for x in data[1]["items"])


def test_week_keeps_local_check_ins_separate_from_synced_solves():
    data = js("""
    D.daily={"2026-02-15":1,"2026-02-09":3,"2026-02-08":2,"2026-02-01":8};
    print(C.week(D, "2026-02-15", [{day:"2026-02-14",outcome:"Clean"},{day:"2026-02-13",outcome:"Hint"}]));
    """)
    assert data == {"trackedSolves7d": 4, "previous7d": 2, "checkIns7d": 2, "clean7d": 1}
