import {test,expect} from "@playwright/test";
test("manual position moves a creator and pinning overrides follower order",async({page})=>{
 await page.goto("/influencer-order-preview");
 const beta=page.getByRole("article",{name:"Beta"});
 await beta.getByLabel("Manual position").fill("0");
 await beta.getByRole("button",{name:"Save position"}).click();
 await expect(page.getByRole("article").first()).toHaveAccessibleName("Beta");
 await page.getByLabel("Default directory order").selectOption("followers_desc");
 await expect(page.getByRole("article").first()).toHaveAccessibleName("Alpha");
 await beta.getByRole("button",{name:"Pin to top"}).click();
 await expect(page.getByRole("article").first()).toHaveAccessibleName("Beta");
 await expect(beta.getByRole("button",{name:"Unpin influencer"})).toHaveAttribute("aria-pressed","true");
 await beta.getByRole("button",{name:"Unpin influencer"}).click();
 await expect(page.getByRole("article").first()).toHaveAccessibleName("Alpha");
});
test("failed pin or order saves leave the current ordering intact",async({page})=>{
 await page.goto("/influencer-order-preview");
 await page.getByRole("button",{name:"Simulate order save failure"}).click();
 const beta=page.getByRole("article",{name:"Beta"});
 await beta.getByRole("button",{name:"Pin to top"}).click();
 await expect(beta.getByRole("alert")).toContainText("could not be saved");
 await expect(page.getByRole("article").first()).toHaveAccessibleName("Alpha");
 await expect(beta.getByRole("button",{name:"Pin to top"})).toHaveAttribute("aria-pressed","false");
});
