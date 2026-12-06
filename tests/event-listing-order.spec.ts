import { test, expect } from "@playwright/test";
test("single-day events lead multi-day events until an admin pins the multi-day event",async({page})=>{
 await page.goto("http://127.0.0.1:4173/event-order");
 await expect(page.getByRole("article").first()).toHaveAttribute("aria-label","single");
 const multi=page.getByRole("article",{name:"multi",exact:true});
 await multi.getByRole("button",{name:"Pin to top",exact:true}).click();
 await expect(page.getByRole("article").first()).toHaveAttribute("aria-label","multi");
 await multi.getByRole("button",{name:"Unpin",exact:true}).click();
 await expect(page.getByRole("article").first()).toHaveAttribute("aria-label","single");
});
test("pin failures keep the original event order and expose a retryable error",async({page})=>{
 await page.goto("http://127.0.0.1:4173/event-order");
 await page.getByRole("button",{name:"Toggle event pin failure"}).click();
 const multi=page.getByRole("article",{name:"multi",exact:true});
 await multi.getByRole("button",{name:"Pin to top",exact:true}).click();
 await expect(multi.getByRole("alert")).toHaveText("Event pin could not be saved.");
 await expect(page.getByRole("article").first()).toHaveAttribute("aria-label","single");
 await expect(multi.getByRole("button",{name:"Pin to top",exact:true})).toBeEnabled();
});
