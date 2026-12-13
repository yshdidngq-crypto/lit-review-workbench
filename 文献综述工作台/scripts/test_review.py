"""Run with python -B scripts/test_review.py, no network required."""
import unittest
from datetime import date
from discover import dedupe, since_reason, coverage, toks
from review_index import index_records

class ReviewTests(unittest.TestCase):
    def test_merge(self):
        a=dict(doi="10.1234/X", title="Visible—Thermal", year=2021, source="A")
        b=dict(doi="https://doi.org/10.1234/x", title="Other version", year=2022, source="B", abstract="Evidence")
        c=dict(title="Visible Thermal",year=2022,source="C")
        rows,log=dedupe([c,a,b], set(),set(),[dict(titleEn="visible thermal",year=2021)])
        self.assertEqual((len(rows),len(log)),(1,2))
        self.assertEqual(rows[0]["abstract"],"Evidence")
        self.assertTrue(rows[0]["alreadyInLocalLibrary"])
        self.assertEqual(rows[0]["sources"],["A","B","C"])
    def test_conflicting_dois(self):
        rows=[dict(title="Twin",year=2024,doi=x) for x in ("10.1234/a","10.1234/b","")]
        result,_=dedupe(rows,set(),set(),[dict(rows[0])])
        self.assertEqual(len(result),3)
        self.assertFalse(result[1]["alreadyInLocalLibrary"])
    def test_publication_precision(self):
        row = dict(title="Match", year=2024, doi="10.1234/example")
        result, _ = dedupe([dict(row, dateParts=parts) for parts in
                            [[2024], [2024, 3], [2024, 4, 1], [2024, 3, 21]]], set(), set(), [])
        self.assertEqual(result[0]["dateParts"], [2024, 3, 21])

    def test_cutoff(self):
        d=date(2020,6,8)
        self.assertFalse(since_reason({"dateParts":[2020,6,8]},d))
        for parts in [[],[2019],[2020],[2020,6],[2020,6,7]]:
            self.assertTrue(since_reason({"dateParts":parts},d))
    def test_lexical(self):
        self.assertEqual(coverage(toks("car car thermal"),"scar thermal"),.5)
        self.assertEqual(coverage(["building"],"Buildings"),1)
    def test_index(self):
        rows=[dict(id=i,title=t) for i,t in enumerate(["红外匹配 thermal","红外重建 thermal","中文综述"])]
        vec=index_records(rows)
        self.assertEqual(set(vec['0']),{"红外","thermal"})
        self.assertAlmostEqual(sum(x*x for x in vec['0'].values()),1,places=5)
        self.assertEqual(vec["2"],{})

if __name__=="__main__":
    unittest.main()
