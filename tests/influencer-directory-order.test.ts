import test from "node:test";
import assert from "node:assert/strict";
import {followerCount,orderInfluencers,directoryMode,influencerDirectoryModes} from "../app/lib/influencers/directoryOrder";
test("parses stored follower counts without guessing missing or malformed values",()=>{
 for(const [input,expected] of [["15K",15000],["1.2M",1200000],["12,345",12345],["2.5k followers",2500],["0",0],["2B+",2000000000]] as const)assert.equal(followerCount(input),expected);
 for(const input of ["","N/A","unknown","about 50K","-10","12K or 20K"])assert.equal(followerCount(input),null);
});
const rows=[
 {id:"a",full_name:"Alpha",display_order:20,follower_count:"20K",created_at:"2026-01-01"},
 {id:"b",full_name:"Beta",display_order:10,follower_count:"1.2M",created_at:"2026-02-01"},
 {id:"c",full_name:"Gamma",display_order:0,follower_count:"",created_at:"2026-03-01"},
 {id:"p1",full_name:"Pinned One",is_pinned:true,display_order:3,follower_count:"10"},
 {id:"p2",full_name:"Pinned Two",is_pinned:true,display_order:1,follower_count:"5"},
];
test("pins override every sort and preserve manual priority among pins",()=>{
 for(const mode of influencerDirectoryModes)assert.deepEqual(orderInfluencers(rows,mode).slice(0,2).map(row=>row.id),["p2","p1"]);
});
test("manual, followers, name and newest modes are deterministic and nonmutating",()=>{
 const ids=(mode:Parameters<typeof orderInfluencers>[1])=>orderInfluencers(rows,mode).slice(2).map(row=>row.id);
 assert.deepEqual(ids("manual"),["c","b","a"]);assert.deepEqual(ids("followers_desc"),["b","a","c"]);assert.deepEqual(ids("followers_asc"),["a","b","c"]);assert.deepEqual(ids("name"),["a","b","c"]);assert.deepEqual(ids("newest"),["c","b","a"]);
 assert.deepEqual(rows.map(row=>row.id),["a","b","c","p1","p2"]);
});
test("equal followers fall back to manual position, name and ID",()=>{
 assert.deepEqual(orderInfluencers([{id:"z",full_name:"Same",follower_count:"10K",display_order:1},{id:"a",full_name:"Same",follower_count:"10000",display_order:1}], "followers_desc").map(row=>row.id),["a","z"]);
 assert.throws(()=>directoryMode("untrusted"));assert.equal(directoryMode("manual"),"manual");
});
