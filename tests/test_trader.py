"""Offline quant interview drills and their interaction with the coding plan."""
import json
import shutil

import pytest

from ascent.dashboard import render
from .test_web import run_node


def run(script):
    if not shutil.which("node"):
        pytest.skip("node not installed")
    return json.loads(run_node('const T=require("./trader.js");const print=x=>console.log(JSON.stringify(x));' + script))


def test_hosted_chat_is_opt_in(monkeypatch):
    monkeypatch.delenv("ASCENT_HOSTED_CHAT", raising=False)
    html = render({})
    assert 'value="ai"' not in html
    assert 'value="device"' in html and 'function mountTrader' in html
    monkeypatch.setenv("ASCENT_HOSTED_CHAT", "1")
    assert '<option value="ai">Hosted AI</option>' in render({})


def test_grading_fractions_percentages_and_rounding():
    assert run("""
        print([["1/4","25%",".25","−3","0", "1/0","2+2","","NaN","5/"].map(T.parse),
          T.correct(0.33,1/3),T.correct(0.34,1/3),T.correct(2.001,2),T.correct(null,0)]);
    """) == [[.25, .25, .25, -3, 0, None, None, None, None, None], True, False, False, False]


def test_generated_answers_with_smallest_parameters():
    # Choose each variant, then feed the lowest possible value to every parameter.
    data = run("""
      print([0,1].map(variant=>[1,2].map(level=>T.keys.map(key=>{
        let first=true;
        const q=T.question(key,level,()=>{if(first){first=false;return variant*.75;}return 0;});
        return q.answer;
      }))));
    """)
    assert data[0][0] == pytest.approx([12, 2/3, 10, -1.8, -10])
    assert data[0][1] == pytest.approx([65.268, 1/5, 6, 1/2, -3])
    assert data[1][0] == pytest.approx([150, 1-.9**3, 12, 4, 31])
    assert data[1][1] == pytest.approx([.24, 6/15, 4, 7/3, .7])


def test_all_drills_are_gradable_and_explained():
    assert run("""
      const prompts = new Set();
      for (const key of T.keys) for (const level of [1,2]) for (const r of [0,.999]) {
        const q=T.question(key,level,()=>r);
        prompts.add(q.prompt);
        if(!q.why || !q.follow || !T.correct(T.parse(q.answer.toFixed(2)),q.answer)) throw Error(q.prompt);
      }
      print(prompts.size);
    """) == 20


def test_first_five_sample_all_skills_then_prioritize_weakness():
    data = run("""
        const rows=[];
        for(let i=0;i<5;i++){
          const {key}=T.next(rows);
          rows.push({key,correct:i!==1,sure:i===1,seconds:10});
        }
        print([new Set(rows.map(r=>r.key)).size, T.next(rows).key,T.next(rows,"ev").key,T.advice(rows)]);
    """)
    assert data[:3] == [5, "probability", "ev"]
    assert "confident" in data[3]


def test_difficulty_uses_unaided_recent_answers_and_time():
    data = run("""
      const rows = [80,20,10,15].map(seconds => ({key:"mental", correct:true, seconds}));
      rows[0].hint=true;
      const first=T.next(rows,"mental");
      const slow=T.next(rows.map(r=>({...r,seconds:60})),"mental");
      const last=T.next([...rows,...Array(12).fill({key:"mental",correct:false,sure:true,seconds:4})],"mental");
      print([first,slow,last]);
    """)
    assert data[0]["pace"] == 15 and data[0]["clean"] == 3 and data[0]["level"] == 2
    assert data[1]["level"] == 1
    assert data[2]["attempts"] == data[2]["confidentMisses"] == 12 and data[2]["clean"] == 0


def test_quant_budget_and_cf_relevance_respect_manual_focus():
    data = run("""
      const C=require("./coach.js");
      const D={me:{level:1100,weak:[]},reviews:[],min_contest_id:1000,leetcode:{level:1500}};
      const pool=["greedy","math","dp"].map((tag,i)=>({plat:"CF",cid:1700+i,pid:"CF:"+i,rating:1200,tags:[tag]}));
      const prefs={minutes:60,energy:"Steady",track:"trader",platform:"CF"};
      const quiz={answered:2,minutes:4,tags:["math"]};
      const get=()=>C.plan(D,pool,{},prefs,[],"today",0,null,quiz);
      const adaptive=get();
      prefs.topic="dp";
      const manual=get();
      prefs.topic="";
      prefs.track="contests";
      const contests=get();
      prefs.track="trader"; quiz.answered=5;
      print([adaptive,manual,contests,get()]);
    """)
    adaptive, manual, contests, completed = data
    assert adaptive["items"][0]["p"]["tags"] == ["math"] and adaptive["reserved"] == 6
    assert sum(x["minutes"] for x in adaptive["items"]) + adaptive["reserved"] + adaptive["spent"] == 60
    assert manual["items"][0]["p"]["tags"] == ["dp"]
    assert contests["items"][0]["p"]["tags"] == ["greedy"]
    assert completed["reserved"] == contests["reserved"] == 0
    assert completed["spent"] == contests["spent"] == 4
