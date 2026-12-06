import assert from "node:assert/strict";
import { test } from "node:test";
import { eventSpansMultipleDays, sortEventListing, groupHomepageEvents } from "../app/lib/eventListingOrder";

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


test("homepage excludes carry-over events, honors pins, and prioritizes fresh single-day events", () => {
  const monday = new Date(2026, 11, 7), sunday = new Date(2026, 11, 13, 23, 59);
  const events = [
    {id:"carry-over", date:"2026-11-01", end_date:"2026-12-31"},
    {id:"new-multi", date:"2026-12-07", end_date:"2026-12-20"},
    {id:"single-sunday", date:"2026-12-13"},
    {id:"single-monday", date:"2026-12-07"},
    {id:"pinned-ongoing", date:"2026-12-01", end_date:"2026-12-10", is_pinned:true},
    {id:"pinned-new", date:"2026-12-09", is_pinned:true},
    {id:"expired-pin", date:"2026-12-01", end_date:"2026-12-06", is_pinned:true},
    {id:"next-week", date:"2026-12-14", is_pinned:true},
    {id:"invalid", date:"bad", is_pinned:true},
  ];
  const original = [...events];
  const result = groupHomepageEvents(events, monday, sunday);
  assert.deepEqual(result.thisWeek.map(row => row.id), ["pinned-ongoing","pinned-new","single-monday","single-sunday","new-multi"]);
  assert.deepEqual(result.later.map(row => row.id), ["next-week"]);
  assert.deepEqual(events, original);
  assert.deepEqual(groupHomepageEvents(events.map(row => ({...row,is_pinned:false})), monday, sunday).thisWeek.map(row => row.id), ["single-monday","pinned-new","single-sunday","new-multi"]);
});

test("homepage week boundaries handle DST and a new year using calendar days", () => {
  for (const [monday,sunday,prior,first,last,next] of [
    [new Date(2026,2,2), new Date(2026,2,8), "2026-03-01","2026-03-02","2026-03-08","2026-03-09"],
    [new Date(2026,11,28), new Date(2027,0,3), "2026-12-27","2026-12-28","2027-01-03","2027-01-04"],
  ] as const) {
    const result = groupHomepageEvents([
      {id:"prior",date:prior,end_date:next},
      {id:"first",date:first},
      {id:"last",date:last},
      {id:"next",date:next},
    ], monday, sunday);
    assert.deepEqual(result.thisWeek.map(row => row.id), ["first","last"]);
    assert.deepEqual(result.later.map(row => row.id), ["next"]);
  }
});
