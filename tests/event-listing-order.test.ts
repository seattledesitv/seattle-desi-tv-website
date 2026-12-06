import assert from "node:assert/strict";
import { test } from "node:test";
import { eventSpansMultipleDays, sortEventListing } from "../app/lib/eventListingOrder";

test("a second calendar day qualifies, including DST and leap-day boundaries", () => {
  for (const [date,end_date] of [["2026-12-01","2026-12-02"],["2026-03-07","2026-03-08"],["2026-11-01","2026-11-02"],["2028-02-28","2028-02-29"]]) {
    assert.equal(eventSpansMultipleDays({date,end_date}), true);
  }
  for (const end_date of [undefined,null,"","2026-12-01","2026-11-30","invalid","2026-02-30"]) {
    assert.equal(eventSpansMultipleDays({date:"2026-12-01",end_date}), false);
  }
});
const rows = [
  {id:"long",date:"2026-12-01",end_date:"2026-12-31"},
  {id:"later",date:"2026-12-20"},
  {id:"soon",date:"2026-12-10"},
  {id:"pin-long",date:"2026-12-15",end_date:"2026-12-30",is_pinned:true},
  {id:"pin-single",date:"2026-12-16",is_pinned:true},
  {id:"missing-end",date:"2026-12-05"},
  {id:"same-day",date:"2026-12-06",end_date:"2026-12-06"},
];
test("pinned dates lead, then single-day dates, then unpinned multi-day dates; input is not mutated", () => {
  const original=rows.map(row=>row.id);
  assert.deepEqual(sortEventListing(rows).map(row=>row.id),["pin-long","pin-single","missing-end","same-day","soon","later","long"]);
  assert.deepEqual(rows.map(row=>row.id),original);
});
test("unpinning a multi-day event moves it below all single-day events", () => {
  assert.deepEqual(sortEventListing(rows.map(row=>({...row,is_pinned:false}))).map(row=>row.id),
    ["missing-end","same-day","soon","pin-single","later","long","pin-long"]);
});
test("previous events remain reverse chronological, regardless of duration or old pins", () => {
  assert.deepEqual(sortEventListing(rows,"previous").map(row=>row.id),["later","pin-single","pin-long","soon","same-day","missing-end","long"]);
});
test("same-date ordering uses local start time and deterministic ID ties", () => {
  const sample=[{id:"b",date:"2026-12-01",local_start_time:"10:00"},{id:"z",date:"2026-12-01",local_start_time:"09:00"},{id:"a",date:"2026-12-01",local_start_time:"10:00"}];
  assert.deepEqual(sortEventListing(sample).map(row=>row.id),["z","a","b"]);
});
