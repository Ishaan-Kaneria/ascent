import pytest

from ascent import sheets


@pytest.mark.parametrize("ref,pid", [
    ("https://codeforces.com/problemset/problem/1903/C", "CF:1903C"),
    ("https://codeforces.com/contest/1903/problem/C", "CF:1903C"),
    ("codeforces.com/contest/1873/problem/F2", "CF:1873F2"),
    ("1903c", "CF:1903C"),
    ("https://leetcode.com/problems/two-sum/description/", "LC:two-sum"),
    ("https://www.geeksforgeeks.org/problems/x/1", "EXT:https://www.geeksforgeeks.org/problems/x/1"),
])
def test_to_pid(ref, pid):
    assert sheets.to_pid(ref)[0] == pid


def test_bad_ref():
    with pytest.raises(ValueError):
        sheets.to_pid("not a problem")


def test_parse_lines_with_sections():
    items = sheets.parse("# Arrays\n1903C\nhttps://leetcode.com/problems/two-sum/\n# Graphs\n1873F2\n")
    assert [i["section"] for i in items] == ["Arrays", "Arrays", "Graphs"]


def test_parse_csv():
    items = sheets.parse("url,title,section\nhttps://codeforces.com/contest/1903/problem/C,Foo,1400\n")
    assert items == [{"pid": "CF:1903C", "url": "https://codeforces.com/problemset/problem/1903/C",
                      "title": "Foo", "section": "1400"}]


def test_ascent_twelve_workbook_matches_import():
    from collections import defaultdict
    from pathlib import Path

    base = Path(__file__).resolve().parents[1] / "examples"
    items = sheets.parse((base / "ascent-12.csv").read_text(encoding="utf-8"))
    workbook = (base / "README.md").read_text(encoding="utf-8")
    assert len(items) == len({item["pid"] for item in items}) == 12
    sections = defaultdict(list)
    for item in items:
        sections[item["section"]].append(item["pid"].split(":")[0])
        assert f'[{item["title"]}]({item["url"]})' in workbook
        assert f'## {item["section"]}' in workbook
    assert len(sections) == 6
    assert all(pair == ["CF", "LC"] for pair in sections.values())
