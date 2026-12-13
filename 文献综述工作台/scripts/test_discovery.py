"""Offline command-level fixture exercising each search adapter and the funnel."""
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import discover


def reply(url):
    if "crossref.org" in url:
        return {"message":{"items":[{"title":["Thermal images"], "issued":{"date-parts":[[2018]]}},
                  {"title":["Facade thermal"],"issued":{"date-parts":[[2024,3]]},"DOI":"10.1234/TEST"}]}}
    return {"results":[{"display_name":"Facade thermal","title":"Facade thermal","doi":"10.1234/test",
            "publication_year":2024,"publication_date":"2024-03-01","authorships":[]}]}


class Discovery(unittest.TestCase):
    def test_funnel(self):
        xml="<entry><title>Thermal facade analysis</title><published>2022-06-02</published></entry>"
        with tempfile.TemporaryDirectory() as tmp, patch.object(sys,"argv",["discover",tmp,"--en","thermal facade","--since","2020-01-01"]), patch.object(discover,"fetch_json",reply), patch.object(discover,"fetch",return_value=xml), patch.object(discover.time,"sleep"), patch.object(discover,"enrich_open_access",return_value=0):
            d=Path(tmp)/"data"
            d.mkdir()
            (d/"papers.json").write_text('[{"title":"Local paper","year":2020}]')
            discover.main()
            s=json.loads((d/"search_session.json").read_text(encoding="utf8"))
            self.assertFalse(s["sourcesFailed"])
            self.assertEqual([s[k] for k in ["rawHitCount","duplicateCount","excludedCount","recommendedCount","localLibraryCount"]],[4,1,1,2,1])
            self.assertIn("2020-01-01",s["exclusionLog"][0]["reason"])

if __name__=="__main__":
    unittest.main()
